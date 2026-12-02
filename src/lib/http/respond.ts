export const MESSAGES = {
  NO_FILE: "Sube tu CV en PDF o Word.",
  TOO_LARGE: "El archivo pesa más de 5 MB. Prueba con una versión más liviana.",
  UNSUPPORTED_TYPE: "Solo aceptamos archivos PDF o Word (.docx).",
  EMPTY: "El archivo está vacío.",
  EXTRACTION_FAILED: "No pudimos leer tu CV. Puedes llenar tus datos a mano.",
  AI_UNAVAILABLE: "Nuestro analizador está ocupado. Intenta en un minuto o llena tus datos a mano.",
  LIMIT_REACHED: "Llegaste al límite de hoy. Vuelve mañana o continúa editando a mano.",
  INVALID_INPUT: "Los datos enviados no son válidos.",
  INVALID_RESUME: "Revisa tu CV: hay datos con un formato no válido.",
  NOT_FOUND: "No encontramos esa orden.",
  NOT_PAID: "Esta orden todavía no está pagada.",
  EXPIRED: "El enlace de descarga venció (7 días).",
  INVALID_SIGNATURE: "Firma inválida.",
  INTERNAL: "Ocurrió un error inesperado. Intenta de nuevo.",
} as const;

export type ErrorCode = keyof typeof MESSAGES;

export function jsonError(code: ErrorCode, status: number): Response {
  return Response.json({ error: code, message: MESSAGES[code] }, { status, headers: { "Cache-Control": "no-store" } });
}

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "0.0.0.0";
}

/** Logs without request bodies, so CV content never ends up in logs. */
export function logError(where: string, error: unknown) {
  console.error(`[${where}]`, error instanceof Error ? `${error.name}: ${error.message}` : "unknown error");
}
