import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import type { HydratedDocument } from 'mongoose';
import { ROLE_PERMISSIONS, type AdminRole } from '@pandit/shared';
import { env, isProd } from '../config/env';
import { logger } from '../config/logger';
import { User, type UserAttrs, type UserMethods } from '../models/User';
import { Customer } from '../models/Customer';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/apiResponse';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../middleware/auth';
import { isEmailConfigured, sendEmail } from '../integrations/email';

const REFRESH_COOKIE = 'refreshToken';
const REFRESH_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

function cookieOptions() {
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax' as const,
    path: '/api/v1/auth',
    maxAge: REFRESH_MAX_AGE,
  };
}

function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function safeHashEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

export function publicUser(user: UserAttrs & { _id: unknown }) {
  const base = {
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
  };
  if (user.role === 'customer') return base;
  return { ...base, permissions: ROLE_PERMISSIONS[user.role as AdminRole] ?? [] };
}

async function issueSession(user: HydratedDocument<UserAttrs, UserMethods>, res: Response) {
  const accessToken = signAccessToken(String(user._id), user.role);
  const refreshToken = signRefreshToken(String(user._id));
  user.refreshTokenHash = sha256(refreshToken);
  await user.save();
  res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions());
  return { accessToken, user: publicUser(user) };
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, password, phone } = req.body as {
    name: string;
    email: string;
    password: string;
    phone?: string;
  };
  const existing = await User.findOne({ email });
  if (existing) throw ApiError.conflict('An account with this email already exists', 'EMAIL_TAKEN');

  const user = new User({ name, email, phone: phone ?? '', passwordHash: password, role: 'customer' });
  await user.save();

  if (phone) {
    await Customer.updateOne(
      { phone },
      { $setOnInsert: { name, email, phone, userId: user._id, totalBookings: 0 } },
      { upsert: true },
    ).catch(() => undefined);
  }

  const session = await issueSession(user, res);
  sendSuccess(res, session, { status: 201, message: 'Account created' });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password, scope } = req.body as { email: string; password: string; scope?: 'customer' | 'admin' };
  const user = await User.findOne({ email, isDeleted: false }).select('+passwordHash');
  if (!user) throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  const matches = await user.comparePassword(password);
  if (!matches) throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  if (user.status !== 'active') throw ApiError.forbidden('This account is not active');
  if (scope === 'admin' && user.role === 'customer') throw ApiError.forbidden('Admin access required');
  if (scope === 'customer' && user.role !== 'customer') throw ApiError.forbidden('Use the admin login for staff accounts');

  user.lastLoginAt = new Date();
  const session = await issueSession(user, res);
  sendSuccess(res, session, { message: 'Signed in' });
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const token: string | undefined = req.cookies?.[REFRESH_COOKIE] ?? req.body?.refreshToken;
  if (!token) throw ApiError.unauthorized('Refresh token missing', 'REFRESH_MISSING');

  let sub: string;
  try {
    sub = verifyRefreshToken(token).sub;
  } catch {
    res.clearCookie(REFRESH_COOKIE, cookieOptions());
    throw ApiError.unauthorized('Invalid refresh token', 'REFRESH_INVALID');
  }

  const user = await User.findOne({ _id: sub, isDeleted: false }).select('+refreshTokenHash');
  if (!user || !user.refreshTokenHash || !safeHashEqual(sha256(token), user.refreshTokenHash)) {
    res.clearCookie(REFRESH_COOKIE, cookieOptions());
    throw ApiError.unauthorized('Refresh token has been revoked', 'REFRESH_REVOKED');
  }
  if (user.status !== 'active') throw ApiError.forbidden('This account is not active');

  const session = await issueSession(user, res);
  sendSuccess(res, session);
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const token: string | undefined = req.cookies?.[REFRESH_COOKIE] ?? req.body?.refreshToken;
  if (token) {
    try {
      const { sub } = verifyRefreshToken(token);
      await User.updateOne({ _id: sub }, { $set: { refreshTokenHash: null } });
    } catch {
      // Expired/invalid token: nothing to revoke.
    }
  }
  res.clearCookie(REFRESH_COOKIE, cookieOptions());
  sendSuccess(res, { loggedOut: true }, { message: 'Signed out' });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const user = await User.findOne({ _id: req.user.id, isDeleted: false }).lean();
  if (!user) throw ApiError.unauthorized();
  sendSuccess(res, publicUser(user as never));
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body as { email: string };
  const user = await User.findOne({ email, isDeleted: false, status: 'active' });

  let devToken: string | undefined;
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    user.passwordResetTokenHash = sha256(token);
    user.passwordResetExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();

    const resetUrl = `${env.FRONTEND_URL}/en/reset-password?token=${token}`;
    if (isEmailConfigured()) {
      await sendEmail({
        to: user.email,
        subject: 'Reset your password',
        text: `Reset your password using this link (valid for 1 hour): ${resetUrl}`,
        html: `<p>Reset your password using this link (valid for 1 hour):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
      });
    } else {
      logger.warn('Password reset requested but email is not configured');
      if (!isProd) devToken = token;
    }
  }

  sendSuccess(
    res,
    { sent: true, ...(devToken ? { devToken } : {}) },
    { message: 'If the account exists, a password reset email has been sent' },
  );
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const { token, password } = req.body as { token: string; password: string };
  const user = await User.findOne({
    passwordResetTokenHash: sha256(token),
    passwordResetExpiresAt: { $gt: new Date() },
    isDeleted: false,
  }).select('+passwordResetTokenHash +passwordResetExpiresAt');
  if (!user) throw ApiError.badRequest('This reset link is invalid or has expired', undefined, 'RESET_TOKEN_INVALID');

  user.passwordHash = password;
  user.passwordResetTokenHash = null;
  user.passwordResetExpiresAt = null;
  user.refreshTokenHash = null;
  await user.save();
  sendSuccess(res, { reset: true }, { message: 'Password updated. Please sign in again.' });
});

export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const { currentPassword, newPassword } = req.body as { currentPassword: string; newPassword: string };
  const user = await User.findById(req.user.id).select('+passwordHash');
  if (!user) throw ApiError.unauthorized();
  if (!(await user.comparePassword(currentPassword))) {
    throw ApiError.badRequest('Current password is incorrect', undefined, 'WRONG_PASSWORD');
  }
  user.passwordHash = newPassword;
  user.refreshTokenHash = null;
  await user.save();
  sendSuccess(res, { changed: true }, { message: 'Password changed. Please sign in again.' });
});
