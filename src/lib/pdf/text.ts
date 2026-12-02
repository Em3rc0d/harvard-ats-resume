/** Removes emoji and pictographs, which the embedded font cannot draw, and normalizes whitespace. */
export function cleanPdfText(value: string): string {
  return value
    .normalize("NFC")
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "")
    .replace(/[\t ]+/g, " ")
    .trim();
}
