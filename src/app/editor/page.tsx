import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { Editor } from "./Editor";

export const metadata: Metadata = {
  title: "Editor de CV formato Harvard | CVEngine",
  description: "Edita tu CV con vista previa en formato Harvard y descárgalo en PDF compatible con ATS.",
};

export default function EditorPage() {
  return (
    <>
      <SiteHeader cta={false} />
      <Suspense>
        <Editor />
      </Suspense>
    </>
  );
}
