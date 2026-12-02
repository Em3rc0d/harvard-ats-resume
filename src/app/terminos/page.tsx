import type { Metadata } from "next";
import { LegalPage, ownerLine } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Términos y condiciones | CVEngine" };

export default function Terms() {
  const { owner, ruc, email } = ownerLine();
  return (
    <LegalPage title="Términos y condiciones">
      <p>CVEngine es un servicio operado por {owner}, RUC {ruc}, con domicilio en Perú. Contacto: {email}.</p>
      <h2>1. El servicio</h2>
      <p>CVEngine analiza el CV que subes, te muestra un diagnóstico gratuito (el «Puntaje CVEngine») y te permite editarlo en formato Harvard. El Puntaje CVEngine es una evaluación propia basada en criterios públicos; no es un puntaje oficial de ningún sistema ATS ni garantiza que obtengas una entrevista o un empleo.</p>
      <h2>2. Uso de inteligencia artificial</h2>
      <p>Las sugerencias de redacción se generan con IA y solo se aplican si tú las aceptas. Eres responsable de que la información de tu CV sea veraz.</p>
      <h2>3. Precio y pago</h2>
      <p>La descarga del CV en PDF sin marca de agua cuesta S/ 9.90 (incluye impuestos), en un pago único procesado por Mercado Pago. No guardamos datos de tu tarjeta.</p>
      <h2>4. Entrega</h2>
      <p>El PDF se entrega de forma digital e inmediata al confirmarse el pago. Puedes volver a descargarlo con tu link de orden durante 7 días.</p>
      <h2>5. Devoluciones</h2>
      <p>Al ser un producto digital entregado al instante y que pudiste revisar completo en la vista previa antes de pagar, no se aceptan devoluciones por cambio de opinión. Si pagaste y no pudiste descargar tu CV, te lo entregamos o te devolvemos el dinero: escríbenos a {email} o usa el Libro de Reclamaciones.</p>
      <h2>6. Uso aceptable</h2>
      <p>No está permitido usar el servicio de forma automatizada o abusiva. Podemos limitar el número de análisis por día.</p>
      <h2>7. Ley aplicable</h2>
      <p>Estos términos se rigen por las leyes de la República del Perú, incluido el Código de Protección y Defensa del Consumidor.</p>
    </LegalPage>
  );
}
