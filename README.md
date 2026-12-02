# CVEngine

Sube tu CV, recibe un diagnóstico gratis (Puntaje CVEngine 0–100), mejóralo en formato Harvard con IA que no inventa datos y descárgalo en PDF por **S/ 9.90**.

- Diseño: `docs/superpowers/specs/2026-12-02-cvengine-express-design.md`
- Plan de construcción: `docs/superpowers/plans/2026-12-02-cvengine-express.md`

## Probarlo en tu computadora (sin cuentas)

Con `SERVICES_MODE=mock` la IA, los pagos y la base de datos se simulan.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Abre http://localhost:3000. El botón de pago te lleva directo a "¡Pago confirmado!".

Comprobaciones:

```bash
npm run verify              # tipos, lint, 96 pruebas, build
npm run e2e -- --trace off  # flujo completo en navegador (escritorio y móvil)
```

## Ponerlo en producción

### 1. Cuentas (una sola vez)

| Servicio | Qué hacer | Variable(s) |
|---|---|---|
| SUNAT | Sacar RUC (Nuevo RUS suele ser lo más simple; confírmalo con un contador) | `NEXT_PUBLIC_OWNER_NAME`, `NEXT_PUBLIC_OWNER_RUC` |
| Correo | Un correo de contacto para clientes y reclamos | `NEXT_PUBLIC_CONTACT_EMAIL` |
| Google AI Studio | Crear API key con facturación activa | `GEMINI_API_KEY` |
| Supabase | Crear proyecto nuevo → Settings → API | `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` |
| Mercado Pago Perú | Tus integraciones → crear aplicación (Checkout Pro) → credenciales de producción | `MP_ACCESS_TOKEN` |
| — | Texto aleatorio largo (p. ej. `openssl rand -hex 32`) | `IP_HASH_SALT` |

### 2. Base de datos

En Supabase → SQL Editor, pega y ejecuta `supabase/migrations/0001_express.sql`. Se puede ejecutar más de una vez sin problema.

### 3. Vercel

1. Importa el repositorio en Vercel y elige la rama de producción.
2. En Settings → Environment Variables, carga todas las variables de arriba más:
   - `SERVICES_MODE=live`
   - `NEXT_PUBLIC_SITE_URL=https://tu-dominio` (sin `/` al final)
3. Conecta tu dominio (Settings → Domains).
4. Plan: el plan gratuito de Vercel (Hobby) no permite uso comercial; usa Pro.

### 4. Webhook de Mercado Pago

En tu aplicación de Mercado Pago → Webhooks:
- URL: `https://tu-dominio/api/webhooks/mercadopago`
- Evento: **Pagos**
- Copia la **clave secreta** que muestra Mercado Pago a `MP_WEBHOOK_SECRET` en Vercel y vuelve a desplegar.

Sin esa clave, los pagos no se confirman (por seguridad, en producción el sistema rechaza notificaciones sin firma válida).

### 5. Prueba real

Haz tú mismo una compra de S/ 9.90 con tu tarjeta o Yape y verifica que:
1. vuelves a `/listo` y aparece "¡Pago confirmado!",
2. el PDF se descarga,
3. la orden aparece como `paid` en la tabla `orders` de Supabase.

### Antes de lanzar

- Pide a un abogado o contador que revise `/terminos`, `/privacidad` y `/reclamaciones` (son una plantilla razonable, no asesoría legal).
- Revisa a diario la tabla `claims` (Libro de Reclamaciones): hay 15 días hábiles para responder.

## Cómo está hecho

- Next.js 16 (App Router) + TypeScript, desplegado en Vercel.
- Un solo esquema de CV (`src/lib/resume/schema.ts`) para IA, diagnóstico, editor, PDF y base de datos.
- Diagnóstico por reglas en código (`src/lib/diagnosis/diagnose.ts`); la IA no pone el puntaje.
- IA: Gemini 2.5 Flash (`src/lib/ai/`), con un filtro que descarta mejoras que agregan cifras, años o nombres nuevos.
- PDF: `@react-pdf/renderer` con EB Garamond embebida (`src/lib/pdf/`).
- Pagos: Mercado Pago Checkout Pro; solo el webhook verificado marca una orden como pagada (`src/lib/orders/`, `src/lib/pay/`).
- Límites: 5 análisis y 40 mejoras por IP al día.
