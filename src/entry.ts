import type {
  Ocr,
  OcrQuery,
  OcrResult,
  ServiceError,
  SupportBoundingBox,
} from "@bob-translate/types";
import { DEFAULT_MODEL, SUPPORTED_LANGUAGES } from "./constants.ts";
import { recognizeImage } from "./paddle-recognition.ts";

export const supportLanguages = (): OcrQuery["from"][] => SUPPORTED_LANGUAGES;

export const supportBoundingBox: SupportBoundingBox = () => true;

export const pluginTimeoutInterval = () => 300;

export const ocr: Ocr = (query, completion) => {
  runOcr(query).then((result) => {
    completion({ result });
  }).catch((error) => {
    const serviceError = toServiceError(error);
    $log.error(`[PaddleOCR] ${serviceError.message}`);
    completion({ error: serviceError });
  });
};

async function runOcr(query: OcrQuery): Promise<OcrResult> {
  const { model, token } = readOptions();

  return await recognizeImage({
    image: query.image,
    from: query.detectFrom,
    model,
    token,
  });
}

function readOptions(): { model: string; token: string } {
  return {
    model: $option.model?.trim() || DEFAULT_MODEL,
    token: readToken(),
  };
}

function readToken(): string {
  const token = $option.token?.trim();

  if (!token) {
    throw {
      type: "secretKey",
      message: "Please set the PaddleOCR API token.",
    } satisfies ServiceError;
  }

  return token;
}

function toServiceError(error: unknown): ServiceError {
  if (isServiceError(error)) {
    return error;
  }

  return {
    type: "unknown",
    message: error instanceof Error ? error.message : String(error),
  };
}

function isServiceError(error: unknown): error is ServiceError {
  return (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    "message" in error
  );
}
