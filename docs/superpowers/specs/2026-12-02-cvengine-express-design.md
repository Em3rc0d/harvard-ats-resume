# CVEngine Express — Plan completo

> Por qué · Para qué · Qué · Cómo · Con qué · Cuánto cuesta · Qué hacemos

---

## 1. Por qué

- CVEngine tiene mucha ingeniería (169 archivos, 31 migraciones, 13 workflows) y **0 ventas**.
  El problema no es técnico: no existe un camino corto entre "llego a la web" y "pago".
- La gente ya tiene un CV y **no sabe qué tiene de malo**. Buscar trabajo es urgente y doloroso:
  pagar S/ 9.90 para mejorar las chances es una decisión fácil.
- En español y en Perú/LatAm hay poca oferta buena, barata y con Yape. En inglés hay mucha.

## 2. Para qué (metas medibles)

| Meta | Indicador |
|---|---|
| Primera venta real | 1 pago confirmado en las 2 semanas posteriores al lanzamiento |
| Cubrir costos fijos | ≥ 12 ventas/mes (ver §7) |
| Embudo sano | ≥ 30 % de visitantes sube su CV · ≥ 8 % de quienes ven el diagnóstico pagan |
| Estabilidad | 0 errores 500 en el flujo de pago · la descarga nunca falla por caracteres |

**No-metas (por ahora):** cuentas de usuario, suscripciones, varias plantillas, análisis contra ofertas,
"Career Intelligence", app móvil.

**Anti-metas (fracaso aunque funcione):**
- Que la IA invente empresas, cargos, fechas o cifras.
- Que se pueda descargar el PDF limpio sin pagar.
- Que alguien gaste la cuota de IA sin límite.
- Prometer "puntaje oficial de ATS" (no existe; el puntaje es nuestro y lo decimos).
- Construir más arquitectura antes de la primera venta.

## 3. Qué (el producto)

### Flujo principal
```
Landing  →  "Sube tu CV y recibe tu diagnóstico gratis"
         →  Subir PDF/DOCX (máx. 5 MB)   ·   alternativa: "No tengo CV" → formulario
         →  Diagnóstico gratis (≈10 s)
              Puntaje 0–100 + semáforo por criterio + los 3 problemas principales
         →  "Ver mi CV mejorado"
              Editor + vista previa Harvard (marca de agua "VISTA PREVIA")
              Cada cambio de la IA aparece marcado: Aceptar / Rechazar
              Idioma del CV: español / inglés
         →  "Descargar PDF — S/ 9.90"  →  Mercado Pago (tarjeta, Yape)
         →  /listo?orden=…  →  PDF limpio · re-descarga 7 días
```

### Diagnóstico (cómo se calcula el puntaje)
La IA **solo extrae** el CV a un JSON estructurado. El puntaje lo calcula **nuestro código**
con reglas fijas: es estable, explicable y no cambia entre intentos.

| Criterio | Peso | Regla |
|---|---|---|
| Datos de contacto completos (correo, teléfono, ciudad, LinkedIn) | 10 | -2.5 por dato faltante |
| Secciones esenciales (experiencia, educación, habilidades) | 10 | -4 por sección faltante |
| Viñetas con verbo de acción al inicio | 15 | % de viñetas que cumplen |
| Viñetas con resultados medibles (números, %, S/, tiempo) | 20 | % de viñetas con cifra (meta ≥ 40 %) |
| Longitud adecuada (1 página < 10 años de exp., ≤ 2 si más) | 10 | según páginas del PDF original |
| Fechas completas y consistentes (orden cronológico inverso) | 10 | -2 por inconsistencia |
| Legible por ATS (texto extraíble, sin tablas/columnas/imágenes con texto) | 15 | detectado al leer el PDF |
| Redacción (sin 1.ª persona, viñetas ≤ 2 líneas, sin errores ortográficos) | 10 | reglas + revisión IA |

### Mejora con IA
- Reescribe viñetas: verbo de acción + qué hiciste + resultado **solo si el usuario lo dio**.
- Si falta una cifra, **no la inventa**: deja una sugerencia "¿Puedes agregar cuánto/cuántos?".
- Validación en código: si la versión mejorada contiene números, empresas o fechas que no estaban
  en el original, se descarta esa sugerencia.

### PDF Harvard
Nombre centrado · contacto en una línea · títulos en mayúsculas con línea · empresa/lugar y
cargo/fechas alineados a los lados · viñetas · fuente serif embebida (tildes, ñ, cualquier Unicode) ·
texto seleccionable (ATS) · 1 página cuando el contenido lo permite.

## 4. Cómo (arquitectura)

```
Navegador ── Next.js (Vercel) ──┬── Gemini 2.5 Flash  (extraer, diagnosticar, mejorar)
  borrador en                   ├── Supabase Postgres (órdenes + límites de uso)
  localStorage                  ├── Mercado Pago Checkout Pro + webhook
                                └── @react-pdf/renderer (PDF en servidor)
```

- **Un solo esquema del CV (zod)** compartido por IA, diagnóstico, editor, PDF y base de datos.
- **Sin cuentas.** El borrador vive en el navegador. Se guarda en servidor solo al pagar.
- **Base de datos (2 tablas):**
  - `orders(id, resume jsonb, lang, status pending|paid|expired, amount_cents, mp_payment_id, created_at, paid_at)`
  - `usage(ip_hash, day, analyses, improvements)` → límite: 5 análisis y 40 mejoras por IP por día.
  - RLS cerrada: solo el servidor accede (service role).
- **Pago seguro:** se crea la orden `pending` con el CV congelado. El webhook de Mercado Pago se
  verifica (firma + consulta a la API) y marca `paid`. La URL de retorno **nunca** marca pagado.
  La ruta del PDF responde 402 si la orden no está pagada.
- **Archivos subidos:** se procesan en memoria y **no se guardan**. Se valida tipo y tamaño.
- **Si la IA falla:** reintento 1 vez → mensaje claro → el usuario sigue con el formulario manual.
- **Observabilidad:** logs de errores (Vercel) + eventos del embudo (Vercel Analytics o Plausible).

### Código
- Rama `cvengine-express` del repo actual, app nueva. `main` y el código antiguo quedan intactos.
- Pruebas (Vitest): esquema, reglas del diagnóstico, PDF con caracteres difíciles, validador
  anti-invención, webhook, 402 sin pago, límites de uso.
- E2E (Playwright): subir PDF de ejemplo → diagnóstico → editar → pago simulado → descarga.
- CI: un solo workflow (typecheck, lint, tests, build).

## 5. Con qué (herramientas y servicios)

| Necesidad | Herramienta | Por qué |
|---|---|---|
| Web + API | Next.js + TypeScript | Ya lo usas; front y back en un solo proyecto |
| Hosting | Vercel | Ya lo usas; despliegue al hacer push |
| Base de datos | Supabase (Postgres) | Ya lo usas; plan gratis basta al inicio |
| IA | Gemini 2.5 Flash | Lee PDFs (incluso escaneados), barato, ya integrado antes |
| Pagos | Mercado Pago Checkout Pro | Funciona en Perú, acepta tarjeta y Yape, sin integrar tarjetas tú |
| PDF | @react-pdf/renderer | Maquetación real sin navegador en servidor |
| Validación | zod | Ya lo usas |
| Analítica | Vercel Analytics o Plausible | Medir el embudo |

## 6. Qué necesitamos (lo que debe hacer el dueño)

| # | Tarea | Tiempo | Costo |
|---|---|---|---|
| 1 | **RUC** como persona natural con negocio (Nuevo RUS es lo más simple). Confirmar régimen con SUNAT o un contador | 1 día | S/ 0 + cuota RUS (desde S/ 20/mes) |
| 2 | Cuenta **Mercado Pago Perú** vendedor + credenciales (prueba y producción) | 1 h | S/ 0 |
| 3 | **Clave de Gemini** con facturación activa (Google AI Studio) | 15 min | por uso |
| 4 | Proyecto **Supabase** (nuevo, recomendado) + clave de servicio | 15 min | S/ 0 |
| 5 | **Dominio** (p. ej. `cvengine.pe` ≈ S/ 110/año o un `.com` ≈ S/ 50/año) | 30 min | ver arriba |
| 6 | Conectar la rama en **Vercel** y cargar variables de entorno | 30 min | ver §7 |
| 7 | **Libro de Reclamaciones virtual** (obligatorio en Perú para vender) — lo construimos, tú lo atiendes | — | S/ 0 |
| 8 | Darme **permiso de escritura** al repo para subir la rama | 5 min | S/ 0 |

## 7. Cuánto cuesta y cuánto deja

*Tipo de cambio usado: US$ 1 ≈ S/ 3.70. Tarifas de terceros: confirmar al contratar.*

### Costo por cliente
| Concepto | Cálculo | Costo |
|---|---|---|
| Análisis IA (≈4 000 tokens entrada + 3 000 salida) | $0.30/M × 4k + $2.50/M × 3k ≈ $0.009 | ≈ S/ 0.03 |
| Mejoras IA (≈10 llamadas pequeñas) | ≈ $0.01 | ≈ S/ 0.04 |
| **IA por visitante que analiza** | | **≈ S/ 0.07** |

### Por cada venta de S/ 9.90
| Concepto | Monto |
|---|---|
| Precio | S/ 9.90 |
| Comisión Mercado Pago (≈ 4.49 % + IGV en crédito; menos en débito/Yape) | − S/ 0.52 |
| IA de esa venta + de los ~12 que analizaron y no pagaron (8 % de conversión) | − S/ 0.85 |
| **Margen antes de costos fijos e impuestos** | **≈ S/ 8.50** |

### Costos fijos mensuales
| Concepto | Mensual |
|---|---|
| Vercel Pro (el plan gratis no permite uso comercial) | ≈ S/ 75 |
| Supabase (plan gratis) | S/ 0 |
| Dominio (.pe prorrateado) | ≈ S/ 10 |
| Nuevo RUS (categoría mínima) | ≈ S/ 20 |
| **Total** | **≈ S/ 105** |

**Punto de equilibrio:** S/ 105 ÷ S/ 8.50 ≈ **13 ventas al mes**.

### Escenarios (mensual)
| Visitantes | Suben CV (30 %) | Pagan (8 %) | Ventas | Ganancia neta aprox. |
|---|---|---|---|---|
| 500 | 150 | 12 | 12 | ≈ S/ 0 (equilibrio) |
| 2 000 | 600 | 48 | 48 | ≈ S/ 300 |
| 10 000 | 3 000 | 240 | 240 | ≈ S/ 1 935 |

Lo que mueve el número es **el tráfico**, no el código. Por eso el plan incluye distribución (§9).

## 8. Qué hacemos: fases de construcción

| Fase | Entrega | Quién |
|---|---|---|
| F0 | Cuentas y claves de §6 | Dueño |
| F1 | Proyecto nuevo, esquema del CV, **PDF Harvard** con pruebas de caracteres | Claude |
| F2 | **Subir PDF → extracción IA → diagnóstico** con puntaje y reglas probadas | Claude |
| F3 | **Editor** con vista previa, mejoras IA con Aceptar/Rechazar, anti-invención, ES/EN | Claude |
| F4 | **Pago**: orden, Mercado Pago, webhook, descarga protegida, re-descarga 7 días | Claude |
| F5 | **Landing SEO**, términos, privacidad, Libro de Reclamaciones, analítica | Claude |
| F6 | Pruebas E2E, CI, despliegue en Vercel con credenciales de prueba → producción | Claude + dueño |
| F7 | Primera compra real tuya de S/ 9.90 para verificar todo de punta a punta | Dueño |

## 9. Cómo llega la gente (primeros 30 días)

1. **Grupos de empleo** de Facebook y LinkedIn en Perú: publicar "¿Cuánto saca tu CV? Diagnóstico gratis".
2. **Universidades e institutos:** bolsas de trabajo y grupos de egresados (el diagnóstico gratis es fácil de compartir).
3. **TikTok / Reels:** "Analicé un CV real y sacó 42/100 — así lo arreglé" (antes/después).
4. **SEO:** páginas para "CV formato Harvard", "CV para practicante", "CV que pase el ATS", "plantilla CV Harvard Word".
5. Compartir el puntaje: botón "Comparte tu puntaje" al terminar el diagnóstico.

## 10. Riesgos y respuesta

| Riesgo | Respuesta |
|---|---|
| Nadie llega | El plan §9 empieza el día del lanzamiento; medir cada canal |
| Llegan pero no pagan | Probar precio (S/ 7.90 / 12.90) y textos; mirar en qué paso abandonan |
| La IA lee mal un PDF | Mensaje claro + formulario manual; guardar casos (sin datos personales) para mejorar |
| Abuso de la IA | Límite por IP + tamaño máximo + Captcha si aparece abuso |
| Contracargos / reclamos | Vista previa completa antes de pagar; Libro de Reclamaciones; re-descarga 7 días |

## 11. Decisiones tomadas por Claude (corregibles)
- Precio S/ 9.90, pago único. Re-descarga 7 días.
- Solo plantilla Harvard al inicio.
- Supabase: proyecto nuevo, no el del rebuild.
- Puntaje calculado por reglas en código, no por la IA.
- Límites: 5 análisis y 40 mejoras por IP al día.
- Archivos subidos no se guardan.
