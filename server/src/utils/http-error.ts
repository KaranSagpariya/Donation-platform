export interface HttpError extends Error {
  status?: number;
  details?: unknown;
}

export function createHttpError(status: number, message: string, details?: unknown) {
  const error = new Error(message) as HttpError;
  error.status = status;
  if (details) {
    error.details = details;
  }
  return error;
}

