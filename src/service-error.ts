import type { HttpResponse, ServiceError } from "@bob-translate/types";

export function assertOkResponse(
  response: HttpResponse<any>,
  message: string,
) {
  if (response.error) {
    throw createServiceError(
      "network",
      getHttpErrorMessage(response.error) || message,
      response.error,
    );
  }

  const statusCode = response.response?.statusCode as number | undefined;
  if (statusCode && statusCode !== 200) {
    throw createServiceError(
      "network",
      `${message} HTTP ${statusCode}.`,
      response.data,
    );
  }
}

export function expectObject<T>(value: unknown, message: string): T {
  if (typeof value !== "object" || value === null) {
    throw createServiceError("api", message, value);
  }

  return value as T;
}

export function createServiceError(
  type: ServiceError["type"],
  message: string,
  addition?: unknown,
): ServiceError {
  return {
    type,
    message,
    ...(addition === undefined ? {} : { addition: JSON.stringify(addition) }),
  };
}

function getHttpErrorMessage(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  if ("message" in error && typeof error.message === "string") {
    return error.message;
  }
  if (
    "localizedDescription" in error &&
    typeof error.localizedDescription === "string"
  ) {
    return error.localizedDescription;
  }
  return undefined;
}
