import type { Data, HttpResponse } from "@bob-translate/types";
import {
  JOB_URL,
  MAX_POLL_ATTEMPTS,
  OPTIONAL_PAYLOAD,
  POLL_INTERVAL_MS,
} from "./constants.ts";
import {
  assertOkResponse,
  createServiceError,
  expectObject,
} from "./service-error.ts";
import type {
  JsonlLine,
  PaddleExtractProgress,
  PaddleJobResponse,
  PaddleJobResultResponse,
  PaddleJobState,
  PaddleResult,
  RecognizeParams,
} from "./types.ts";

export async function submitJob(
  { image, model, token }: RecognizeParams,
): Promise<string> {
  const request = createSubmitJobRequest({
    image,
    model,
    token,
  });

  const response = await $http.request<PaddleJobResponse>(request);
  const jobId = readSubmittedJobId(response);

  $log.info(`[PaddleOCR] Job submitted: ${jobId}`);
  return jobId;
}

export async function waitForJsonlUrl(
  jobId: string,
  token: string,
): Promise<string> {
  for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt += 1) {
    const request = createJobStatusRequest(jobId, token);
    const response = await $http.request<PaddleJobResultResponse>(request);

    const data = readJobStatus(response);
    const state = data.data?.state;

    if (state === "done") {
      const jsonlUrl = readCompletedJsonlUrl(data);
      $log.info(`[PaddleOCR] Job completed: ${jobId}`);
      return jsonlUrl;
    }

    if (state === "failed") {
      throwJobFailed(data);
    }

    logProgress(jobId, state, data.data?.extractProgress);
    await delay(POLL_INTERVAL_MS);
  }

  throw createServiceError(
    "api",
    "PaddleOCR job timed out before completion.",
    { jobId },
  );
}

export async function fetchJsonlResult(
  jsonlUrl: string,
): Promise<PaddleResult[]> {
  const request = createJsonlResultRequest(jsonlUrl);
  const response = await $http.request<string>(request);

  const text = readJsonlResponseText(response);
  return parseJsonlResults(text);
}

type SubmitJobRequestParams = Pick<
  RecognizeParams,
  "image" | "model" | "token"
>;

function createSubmitJobRequest(
  { image, model, token }: SubmitJobRequestParams,
) {
  const boundary = createMultipartBoundary();
  const optionalPayload = formatOptionalPayload();
  const body = createMultipartBody({
    boundary,
    file: image,
    filename: "bob.png",
    model,
    optionalPayload,
  });

  return {
    method: "POST" as const,
    url: JOB_URL,
    header: {
      Authorization: `bearer ${token}`,
      "Content-Type": `multipart/form-data; boundary=${boundary}`,
    },
    body,
  };
}

function readSubmittedJobId(response: HttpResponse<PaddleJobResponse>): string {
  assertOkResponse(response, "Failed to submit PaddleOCR job.");

  const data = expectObject<PaddleJobResponse>(
    response.data,
    "Unexpected PaddleOCR job response.",
  );
  const jobId = data.data?.jobId;

  if (!jobId) {
    throw createServiceError(
      "api",
      "PaddleOCR job response did not include a jobId.",
      data,
    );
  }

  return jobId;
}

function createJobStatusRequest(jobId: string, token: string) {
  return {
    method: "GET" as const,
    url: `${JOB_URL}/${jobId}`,
    header: {
      Authorization: `bearer ${token}`,
    },
  };
}

function readJobStatus(
  response: HttpResponse<PaddleJobResultResponse>,
): PaddleJobResultResponse {
  assertOkResponse(response, "Failed to query PaddleOCR job status.");

  return expectObject<PaddleJobResultResponse>(
    response.data,
    "Unexpected PaddleOCR job status response.",
  );
}

function readCompletedJsonlUrl(data: PaddleJobResultResponse): string {
  const jsonlUrl = data.data?.resultUrl?.jsonUrl;

  if (!jsonlUrl) {
    throw createServiceError(
      "api",
      "PaddleOCR job completed without a JSON result URL.",
      data,
    );
  }

  return jsonlUrl;
}

function throwJobFailed(data: PaddleJobResultResponse): never {
  throw createServiceError(
    "api",
    data.data?.errorMsg || data.errorMsg || "PaddleOCR job failed.",
    data,
  );
}

function createJsonlResultRequest(jsonlUrl: string) {
  return {
    method: "GET" as const,
    url: jsonlUrl,
    header: {
      "Content-Type": "",
    },
  };
}

function readJsonlResponseText(response: HttpResponse<string>): string {
  assertOkResponse(response, "Failed to download PaddleOCR JSONL result.");

  const text: string = typeof response.data === "string"
    ? response.data
    : response.rawData?.toUTF8() ?? "";
  if (!text) {
    throw createServiceError("api", "PaddleOCR JSONL result was empty.");
  }

  return text;
}

function parseJsonlResults(text: string): PaddleResult[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line) as JsonlLine)
    .map((line) => line.result)
    .filter((result): result is PaddleResult => Boolean(result));
}

function logProgress(
  jobId: string,
  state: PaddleJobState | undefined,
  progress: PaddleExtractProgress | undefined,
) {
  if (state === "running" && progress?.totalPages !== undefined) {
    $log.info(
      `[PaddleOCR] Job ${jobId} running: ${
        progress.extractedPages ?? 0
      }/${progress.totalPages} pages`,
    );
    return;
  }

  $log.info(`[PaddleOCR] Job ${jobId} status: ${state ?? "unknown"}`);
}

type MultipartBodyParams = {
  boundary: string;
  file: Data;
  filename: string;
  model: string;
  optionalPayload: string;
};

function createMultipartBody(
  { boundary, file, filename, model, optionalPayload }: MultipartBodyParams,
): Data {
  const body = $data.fromUTF8("");
  appendMultipartField(body, boundary, "model", model);
  appendMultipartField(body, boundary, "optionalPayload", optionalPayload);
  body.appendData(
    $data.fromUTF8(
      `--${boundary}\r\n` +
        `Content-Disposition: form-data; name="file"; filename="${filename}"\r\n` +
        "\r\n",
    ),
  );
  body.appendData(file);
  body.appendData($data.fromUTF8(`\r\n--${boundary}--\r\n`));
  return body;
}

function appendMultipartField(
  body: Data,
  boundary: string,
  name: string,
  value: string,
) {
  body.appendData(
    $data.fromUTF8(
      `--${boundary}\r\n` +
        `Content-Disposition: form-data; name="${name}"\r\n` +
        "\r\n" +
        `${value}\r\n`,
    ),
  );
}

function createMultipartBoundary(): string {
  return `BobPaddleOCR${Date.now().toString(16)}${
    Math.random().toString(16).slice(2)
  }`;
}

function formatOptionalPayload(): string {
  return JSON.stringify(OPTIONAL_PAYLOAD, null, 0)
    .replace(/:/g, ": ")
    .replace(/,/g, ", ");
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    const timerId = $timer.schedule({
      interval: ms / 1000,
      repeats: false,
      handler: () => {
        $timer.invalidate(timerId);
        resolve();
      },
    });
  });
}
