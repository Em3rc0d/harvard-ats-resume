type ErrorBody = { error?: string; message?: string } | null;

const MANUAL_CODES = new Set(["EXTRACTION_FAILED", "AI_UNAVAILABLE", "LIMIT_REACHED", "INTERNAL"]);

/** Maps an /api/analyze failure (including platform errors with no JSON body) to what the user sees. */
export function analyzeErrorState(status: number, body: ErrorBody): { message: string; offerManual: boolean } {
  if (body?.error && body.message) return { message: body.message, offerManual: MANUAL_CODES.has(body.error) };
  if (status === 413) return { message: "El archivo pesa más de 4 MB. Prueba con una versión más liviana.", offerManual: false };
  return { message: "No pudimos analizar tu CV en este momento. Intenta de nuevo o llena tus datos a mano.", offerManual: true };
}
