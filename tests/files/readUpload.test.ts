import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { readUpload, UploadRejected } from "@/lib/files/readUpload";

const fixture = (name: string) => readFileSync(`tests/fixtures/${name}`);
const file = (bytes: Uint8Array, name: string, type = "") => new File([bytes], name, { type });

async function rejection(p: Promise<unknown>) {
  try { await p; } catch (e) { return e as UploadRejected; }
  throw new Error("expected rejection");
}

describe("readUpload", () => {
  it("rejects files over 5 MB (and anything over 4 MB)", async () => {
    const big = new Uint8Array(5 * 1024 * 1024 + 1); big.set([0x25, 0x50, 0x44, 0x46]);
    expect((await rejection(readUpload(file(big, "cv.pdf")))).code).toBe("TOO_LARGE");
  });
  it("rejects non PDF/DOCX bytes even with a .pdf name", async () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]);
    expect((await rejection(readUpload(file(png, "cv.pdf", "application/pdf")))).code).toBe("UNSUPPORTED_TYPE");
  });
  it("rejects empty files", async () => {
    expect((await rejection(readUpload(file(new Uint8Array(), "cv.pdf")))).code).toBe("EMPTY");
  });
  it("reads a PDF", async () => {
    const u = await readUpload(file(fixture("cv.pdf"), "cv.pdf"));
    expect(u.mime).toBe("application/pdf");
    expect(u.pageCount).toBe(1);
    expect(u.text).toContain("Banco Andino");
  });
  it("reads a DOCX", async () => {
    const u = await readUpload(file(fixture("cv.docx"), "cv.docx"));
    expect(u.mime).toBe("application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    expect(u.text).toContain("Banco Andino");
    expect(u.pageCount).toBe(1);
  });
  it("rejects a corrupt PDF as unsupported", async () => {
    const bad = new TextEncoder().encode("%PDF-1.4 garbage");
    expect((await rejection(readUpload(file(bad, "cv.pdf")))).code).toBe("UNSUPPORTED_TYPE");
  });
});

describe("upload size limit fits Vercel's 4.5 MB body cap", () => {
  it("rejects files over 4 MB", async () => {
    const big = new Uint8Array(4 * 1024 * 1024 + 1); big.set([0x25, 0x50, 0x44, 0x46]);
    expect((await rejection(readUpload(file(big, "cv.pdf")))).code).toBe("TOO_LARGE");
  });
});
