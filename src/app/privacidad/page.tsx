import type { Metadata } from "next";
import { LegalPage, ownerLine } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Política de privacidad | CVEngine" };

export default function Privacy() {
  const { owner, ruc, email } = ownerLine();
  return (
    <LegalPage title="Política de privacidad">
      <p>Responsable del tratamiento: {owner}, RUC {ruc}. Contacto: {email}. Tratamos tus datos conforme a la Ley N.º 29733, Ley de Protección de Datos Personales.</p>
      <h2>Qué datos tratamos y para qué</h2>
      <ul>
        <li><b>El archivo de tu CV:</b> se procesa para generar tu diagnóstico y <b>no se guarda</b>; se descarta al terminar el análisis.</li>
        <li><b>Tu borrador:</b> se guarda solo en tu navegador (almacenamiento local). No lo recibimos hasta que pagas.</li>
        <li><b>Tu CV al pagar:</b> guardamos el contenido de tu CV y los datos de la orden para generar tu PDF y permitir la re-descarga durante 7 días, y para atender reclamos.</li>
        <li><b>Tu dirección IP:</b> se guarda de forma anonimizada (hash) para limitar el uso diario y evitar abusos.</li>
        <li><b>Libro de Reclamaciones:</b> los datos que ingreses se usan para atender tu reclamo o queja.</li>
      </ul>
      <h2>Con quién compartimos datos</h2>
      <ul>
        <li><b>Google (Gemini):</b> procesa el contenido de tu CV para extraerlo y sugerir mejoras de redacción.</li>
        <li><b>Mercado Pago:</b> procesa tu pago. No recibimos los datos de tu tarjeta.</li>
        <li><b>Supabase y Vercel:</b> alojan la base de datos y la aplicación.</li>
      </ul>
      <p>Estos proveedores pueden procesar datos fuera del Perú.</p>
      <h2>Tus derechos</h2>
      <p>Puedes ejercer tus derechos de acceso, rectificación, cancelación y oposición escribiendo a {email}, indicando tu número de orden si lo tienes.</p>
      <h2>Analítica</h2>
      <p>Usamos analítica sin cookies (Vercel Analytics) para contar visitas y pasos del proceso de forma agregada.</p>
    </LegalPage>
  );
}
