import { ZodError } from 'zod';

export class AppError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.details = details;
  }
}

export const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

export function notFoundHandler(req, res) {
  res.status(404).json({ error: { message: 'The requested endpoint was not found.' } });
}

export function errorHandler(err, req, res, _next) {
  if (res.headersSent) return;

  if (err instanceof ZodError) {
    return res.status(422).json({
      error: {
        message: 'Please check the highlighted fields.',
        details: err.issues.map((issue) => ({
          field: issue.path.join('.') || 'form',
          message: issue.message,
        })),
      },
    });
  }

  if (err?.name === 'MulterError') {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'The file is larger than the allowed upload limit.'
        : `Upload error: ${err.message}`;
    return res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ error: { message } });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'The request body is not valid JSON.' } });
  }

  if (err?.code === 'LIMIT_FILE_TYPE') {
    return res.status(415).json({ error: { message: err.message } });
  }

  const status = Number.isInteger(err?.status) ? err.status : 500;
  if (status >= 500) {
    console.error('[server error]', err);
  }

  return res.status(status).json({
    error: {
      message: status >= 500 ? 'Something went wrong on the server. Please try again.' : err.message,
      ...(err?.details ? { details: err.details } : {}),
    },
  });
}
