// main.ts
import { Ocr, OcrResult, ServiceError } from "@bob-translate/types";

export const ocr: Ocr = (query, completion) => {
  const { token, model } = $option;
  $log.info(`[token] ${token}, [model] ${model}`)
  try {
    
    const result: OcrResult = {
      texts: [
        { text: "test" }
      ]
    };

    completion({ result });

  } catch (_error) {
    $log.error(`error: ${_error instanceof Error ? _error.message : _error}`);

    const error: ServiceError = {
      type: "api",
      message: `[token] ${token}, [model] ${model}`
    };

    completion({ error });
  }
};