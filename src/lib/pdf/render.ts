import path from "node:path";
import { Font, renderToBuffer } from "@react-pdf/renderer";
import { createElement } from "react";
import type { Lang, Resume } from "../resume/schema";
import { HarvardDocument } from "./HarvardDocument";

let fontsRegistered = false;

function registerFonts() {
  if (fontsRegistered) return;
  const dir = path.join(process.cwd(), "src/lib/pdf/fonts");
  Font.register({
    family: "EB Garamond",
    fonts: [
      { src: path.join(dir, "EBGaramond-400-normal.woff"), fontWeight: 400 },
      { src: path.join(dir, "EBGaramond-400-italic.woff"), fontWeight: 400, fontStyle: "italic" },
      { src: path.join(dir, "EBGaramond-700-normal.woff"), fontWeight: 700 },
      { src: path.join(dir, "EBGaramond-700-italic.woff"), fontWeight: 700, fontStyle: "italic" },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]);
  fontsRegistered = true;
}

export async function renderResumePdf(resume: Resume, lang: Lang): Promise<Uint8Array> {
  registerFonts();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const buffer = await renderToBuffer(createElement(HarvardDocument, { resume, lang }) as any);
  return new Uint8Array(buffer);
}
