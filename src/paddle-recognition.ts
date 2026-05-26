import type { OcrResult } from "@bob-translate/types";
import {
  fetchJsonlResult,
  submitJob,
  waitForJsonlUrl,
} from "./paddle-ocr-client.ts";
import { createServiceError } from "./service-error.ts";
import { parseRegionInfos } from "./ocr-region-parser.ts";
import type { RecognizeParams } from "./types.ts";

export async function recognizeImage(
  params: RecognizeParams,
): Promise<OcrResult> {
  const jobId = await submitJob(params);
  const jsonlUrl = await waitForJsonlUrl(jobId, params.token);
  const result = await fetchJsonlResult(jsonlUrl);
  const regionInfos = parseRegionInfos(result);

  if (regionInfos.length === 0) {
    throw createServiceError(
      "notFound",
      "PaddleOCR did not return any recognized text.",
      result,
    );
  }

  return {
    from: params.from,
    regionInfos,
    raw: result,
  };
}
