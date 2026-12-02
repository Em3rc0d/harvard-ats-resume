const fold = (v: string) => v.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function numbers(text: string): string[] {
  return (text.match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) => n.replace(",", "."));
}

function properNouns(text: string): string[] {
  const found: string[] = [];
  for (const sentence of text.split(/[.!?;:]\s+/)) {
    const words = sentence.trim().split(/\s+/).map((w) => w.replace(/[^\p{L}\p{N}]/gu, "")).filter(Boolean);
    for (const word of words.slice(1)) if (/^\p{Lu}/u.test(word)) found.push(word);
  }
  return found;
}

/**
 * True when the candidate mentions a number, year or proper noun that the original does not contain.
 * Used to discard AI rewrites that would invent facts about the candidate.
 */
export function introducesNewFacts(original: string, candidate: string): boolean {
  const originalNumbers = new Set(numbers(original));
  if (numbers(candidate).some((n) => !originalNumbers.has(n))) return true;
  const originalWords = new Set(fold(original).split(/[^\p{L}\p{N}]+/u).filter(Boolean));
  return properNouns(candidate).some((w) => !originalWords.has(fold(w)));
}
