import type { Metadata } from "next";
import { LegalPage, ownerLine } from "@/components/LegalPage";
import { ClaimForm } from "./ClaimForm";

export const metadata: Metadata = { title: "Libro de Reclamaciones | CVEngine" };

export default function Claims() {
  const { owner, ruc } = ownerLine();
  return (
    <LegalPage title="📕 Libro de Reclamaciones">
      <p>Proveedor: {owner} · RUC {ruc}. Conforme al Código de Protección y Defensa del Consumidor, responderemos en un plazo máximo de 15 días hábiles.</p>
      <p className="hint"><b>Reclamo:</b> disconformidad con el producto o servicio. <b>Queja:</b> disconformidad con la atención, no relacionada al producto.</p>
      <ClaimForm />
    </LegalPage>
  );
}
