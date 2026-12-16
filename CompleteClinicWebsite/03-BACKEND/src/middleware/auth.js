import { AppError, asyncHandler } from '../utils/errors.js';

export function createRequireAdmin(authService) {
  return asyncHandler(async (req, _res, next) => {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      throw new AppError(401, 'Sign in as an administrator to continue.');
    }
    const token = header.slice(7).trim();
    if (!token) throw new AppError(401, 'Sign in as an administrator to continue.');

    try {
      req.admin = await authService.verifyToken(token);
      req.adminToken = token;
      next();
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(401, 'Your session is invalid or has expired.');
    }
  });
}
