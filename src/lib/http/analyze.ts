import { extractResume, ExtractionFailed, type ExtractResult } from "../ai/extract";
import { AIUnavailable } from "../ai/gemini";
import { diagnose } from "../diagnosis/diagnose";
import { readUpload, UploadRejected, type Upload } from "../files/readUpload";
import type { UsageStore } from "../store/types";
import { consume } from "../usage/limit";
import { clientIp, jsonError, logError } from "./respond";

export type AnalyzeDeps = { usage?: UsageStore; extract?: (u: Upload) => Promise<ExtractResult> };

export async function handleAnalyze(req: Request, deps: AnalyzeDeps = {}): Promise<Response> {
  try {
    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      return jsonError("NO_FILE", 400);
    }
    const file = form.get("file");
    if (!(file instanceof File)) return jsonError("NO_FILE", 400);

    const upload = await readUpload(file);
    if (!(await consume("analyses", clientIp(req), { usage: deps.usage }))) return jsonError("LIMIT_REACHED", 429);

    const { resume, meta } = await (deps.extract ?? extractResume)(upload);
    return Response.json({ resume, diagnosis: diagnose(resume, meta) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof UploadRejected) {
      if (error.code === "TOO_LARGE") return jsonError("TOO_LARGE", 413);
      if (error.code === "EMPTY") return jsonError("EMPTY", 400);
      return jsonError("UNSUPPORTED_TYPE", 415);
    }
    if (error instanceof ExtractionFailed) return jsonError("EXTRACTION_FAILED", 422);
    if (error instanceof AIUnavailable) {
      logError("analyze", error);
      return jsonError("AI_UNAVAILABLE", 503);
    }
    logError("analyze", error);
    return jsonError("INTERNAL", 500);
  }
}
