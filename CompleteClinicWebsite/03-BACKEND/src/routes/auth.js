import { Router } from 'express';
import { asyncHandler } from '../utils/errors.js';
import { createRequireAdmin } from '../middleware/auth.js';
import {
  changePasswordSchema,
  loginSchema,
  profileSchema,
  refreshSchema,
} from '../utils/validation.js';

export function createAuthRouter(authService, loginLimiter) {
  const router = Router();
  const requireAdmin = createRequireAdmin(authService);

  router.post(
    '/login',
    loginLimiter,
    asyncHandler(async (req, res) => {
      const { email, password } = loginSchema.parse(req.body);
      const result = await authService.login(email, password);
      res.json(result);
    }),
  );

  router.post(
    '/refresh',
    asyncHandler(async (req, res) => {
      const { refresh_token } = refreshSchema.parse(req.body);
      const result = await authService.refresh(refresh_token);
      res.json(result);
    }),
  );

  router.get('/me', requireAdmin, (req, res) => {
    res.json({ profile: req.admin });
  });

  router.post(
    '/logout',
    requireAdmin,
    asyncHandler(async (req, res) => {
      const result = await authService.logout(req.adminToken);
      res.json(result);
    }),
  );

  router.put(
    '/profile',
    requireAdmin,
    asyncHandler(async (req, res) => {
      const { full_name } = profileSchema.parse(req.body);
      const profile = await authService.updateProfile(full_name, req.admin);
      res.json({ profile });
    }),
  );

  router.post(
    '/change-password',
    requireAdmin,
    asyncHandler(async (req, res) => {
      const { current_password, new_password } = changePasswordSchema.parse(req.body);
      const result = await authService.changePassword(current_password, new_password, req.admin);
      res.json(result);
    }),
  );

  return router;
}
