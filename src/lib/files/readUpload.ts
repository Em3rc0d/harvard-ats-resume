import { extractText, getDocumentProxy } from "unpdf";
import mammoth from "mammoth";

/** Below Vercel's 4.5 MB request body limit, so oversized files get our own message. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export const PDF_MIME = "application/pdf";
export const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export class UploadRejected extends Error {
  constructor(public code: "TOO_LARGE" | "UNSUPPORTED_TYPE" | "EMPTY") {
    super(code);
  }
}

export type Upload = { mime: typeof PDF_MIME | typeof DOCX_MIME; bytes: Uint8Array; text: string; pageCount: number };

const startsWith = (bytes: Uint8Array, sig: number[]) => sig.every((b, i) => bytes[i] === b);

export async function readUpload(file: File): Promise<Upload> {
  if (file.size === 0) throw new UploadRejected("EMPTY");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadRejected("TOO_LARGE");
  const bytes = new Uint8Array(await file.arrayBuffer());

  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46])) {
    try {
      const pdf = await getDocumentProxy(new Uint8Array(bytes));
      const { text } = await extractText(pdf, { mergePages: true });
      return { mime: PDF_MIME, bytes, text, pageCount: pdf.numPages };
    } catch {
      throw new UploadRejected("UNSUPPORTED_TYPE");
    }
  }

  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) {
    try {
      const { value } = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
      const words = value.split(/\s+/).filter(Boolean).length;
      if (words === 0) throw new Error("empty docx");
      return { mime: DOCX_MIME, bytes, text: value, pageCount: Math.max(1, Math.ceil(words / 500)) };
    } catch {
      throw new UploadRejected("UNSUPPORTED_TYPE");
    }
  }

  throw new UploadRejected("UNSUPPORTED_TYPE");
}
