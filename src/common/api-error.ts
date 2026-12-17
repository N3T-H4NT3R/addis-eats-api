export interface ApiErrorResponse {
  statusCode: number;
  message: unknown;
  path: string;
  timestamp: string;
  requestId: string | null;
}

export function createApiError(
  statusCode: number,
  message: unknown,
  path: string,
  requestId: string | null,
  timestamp = new Date().toISOString(),
): ApiErrorResponse {
  return { statusCode, message, path, timestamp, requestId };
}