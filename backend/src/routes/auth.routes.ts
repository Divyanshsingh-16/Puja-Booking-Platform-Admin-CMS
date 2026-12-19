import { Router } from 'express';
import {
  changePassword,
  forgotPassword,
  login,
  logout,
  me,
  refresh,
  register,
  resetPassword,
} from '../controllers/auth.controller';
import { protect } from '../middleware/auth';
import { authRateLimiter } from '../middleware/rateLimit';
import { validate } from '../middleware/validate';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  logoutSchema,
  refreshSchema,
  registerSchema,
  resetPasswordSchema,
} from '../validators/auth.validators';

export const authRouter = Router();

authRouter.post('/register', authRateLimiter, validate({ body: registerSchema }), register);
authRouter.post('/login', authRateLimiter, validate({ body: loginSchema }), login);
authRouter.post('/refresh', validate({ body: refreshSchema }), refresh);
authRouter.post('/logout', validate({ body: logoutSchema }), logout);
authRouter.get('/me', protect, me);
authRouter.post('/forgot-password', authRateLimiter, validate({ body: forgotPasswordSchema }), forgotPassword);
authRouter.post('/reset-password', authRateLimiter, validate({ body: resetPasswordSchema }), resetPassword);
authRouter.patch('/change-password', protect, validate({ body: changePasswordSchema }), changePassword);
