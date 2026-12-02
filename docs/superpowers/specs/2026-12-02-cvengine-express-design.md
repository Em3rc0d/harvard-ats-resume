# CVEngine Express — Diseño

## Intención (el porqué)
CVEngine tiene mucha ingeniería y cero ventas. El objetivo es **generar ingresos lo antes posible**:
una persona llega desde Google o un grupo de empleo, arma su CV formato Harvard en minutos,
lo ve gratis y **paga para descargarlo**. Todo autoservicio, sin intervención del dueño.

## Metas
- Del ingreso a la vista previa del CV en < 5 minutos, **sin crear cuenta**.
- PDF de calidad profesional (formato Harvard, 1 página cuando sea posible, compatible con ATS).
- Cobro único (~S/ 9.90) y descarga inmediata tras el pago.
- Estable: si la IA falla, el producto sigue funcionando (el usuario edita a mano).
- Landing en español, orientada a búsquedas tipo "CV formato Harvard", "CV que pase el ATS".

## No-metas (por ahora)
- Cuentas de usuario, historial de CVs, suscripciones.
- Análisis contra ofertas de trabajo, "Career Evidence", inteligencia de mercado, BYOK.
- Varias plantillas visuales (solo Harvard; quizá una segunda después de las primeras ventas).

## Anti-metas (sería un fracaso aunque "funcione")
- Que el usuario tenga que pasar por pantallas antes de ver su CV.
- Que la IA invente empresas, cargos, fechas o métricas que el usuario no dio.
- Que se pueda descargar el PDF limpio sin pagar (p. ej. armando la URL a mano).
- Que alguien pueda gastar la cuota de Gemini sin límite.
- Volver a construir arquitectura antes de tener la primera venta.

## Enfoques considerados
1. **Modo express dentro de la app actual**: reutiliza código, pero arrastra 169 archivos,
   31 migraciones y 13 workflows que hay que mantener estables. Descartado por estabilidad.
2. **Solo arreglar el PDF + paywall en el flujo actual**: mantiene 6 pasos antes del pago. Descartado.
3. **Reconstrucción enfocada** (elegido; el usuario delegó la decisión): app nueva y pequeña en la rama
   `cvengine-express` del mismo repo; `main` queda intacto. Reutiliza los servicios (Vercel, Supabase,
   Gemini), no el código.

## Flujo del usuario
```
Landing (/)  →  /crear
                 ├─ Opción A: pegar CV actual (texto) o subir PDF → IA lo estructura
                 └─ Opción B: formulario guiado (datos, experiencia, educación, habilidades)
              →  Editor con vista previa en vivo (HTML, con marca de agua "VISTA PREVIA")
                 · Botón "Mejorar redacción con IA" por viñeta (opcional)
                 · Idioma del CV: español / inglés
              →  "Descargar PDF — S/ 9.90"  →  Checkout de Mercado Pago (tarjeta, Yape)
              →  /listo?orden=…  →  descarga del PDF limpio (y link para volver a descargar 7 días)
```

## Arquitectura
- **Next.js (App Router) + TypeScript**, desplegado en Vercel.
- **Estado del borrador en el navegador** (localStorage); no se guarda nada en servidor hasta pagar.
- **Supabase (Postgres)**, una sola tabla `orders`:
  `id uuid, resume jsonb, lang text, status ('pending'|'paid'), amount, mp_payment_id, created_at, paid_at`.
  Acceso solo desde el servidor (service role); RLS cerrada para el público.
- **Pago**: Mercado Pago Checkout Pro. Se crea la orden `pending` con el CV congelado; el webhook
  verifica el pago consultando la API de Mercado Pago (nunca confiando en la URL de retorno) y marca `paid`.
- **PDF**: `@react-pdf/renderer` en una ruta del servidor, fuente embebida (tildes, ñ, cualquier Unicode),
  maquetación Harvard: nombre centrado, contacto, secciones con línea, empresa/cargo a la izquierda y
  fechas/lugar a la derecha, viñetas. Texto seleccionable (ATS).
  La descarga exige `orders.status = 'paid'`. La vista previa nunca es un PDF.
- **IA (Gemini Flash)** en dos rutas: `estructurar` (texto → JSON del CV validado con zod) y
  `mejorar` (una viñeta → versión más fuerte). El prompt prohíbe agregar hechos; la salida se valida.
  Límite por IP (p. ej. 20 llamadas/hora) y tamaño máximo de entrada. Si falla: mensaje claro y edición manual.
- **SEO**: landing con metadatos, ejemplo de CV, preguntas frecuentes, sitemap.

## Estabilidad y pruebas
- Esquema único del CV (zod) compartido por editor, IA, PDF y base de datos.
- Pruebas: esquema, generación de PDF con caracteres difíciles (tildes, comillas tipográficas, emojis),
  verificación del webhook, que la descarga sin pago devuelva 402, límite de IA.
- Una prueba end-to-end con Playwright del flujo completo (pago simulado).
- Un solo workflow de CI: typecheck, lint, tests, build.

## Lo que necesita el dueño (no lo puede hacer el código)
- Cuenta de Mercado Pago Perú y su Access Token (producción y pruebas).
- Proyecto de Supabase (puede ser el actual) y su clave de servicio.
- `GEMINI_API_KEY`.
- Conectar la rama/proyecto en Vercel y, idealmente, un dominio.

## Decisiones tomadas por Claude (corregibles)
- Precio S/ 9.90 por CV.
- Re-descarga gratuita durante 7 días con el link de la orden.
- Solo formato Harvard al inicio.
- La app vieja no se borra; queda en `main`.
