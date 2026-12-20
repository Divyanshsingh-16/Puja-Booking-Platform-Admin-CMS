import type { NextFunction, Request, RequestHandler, Response } from 'express';
import jwt from 'jsonwebtoken';
import { ROLE_PERMISSIONS, type AdminRole } from '@pandit/shared';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';
import { User } from '../models/User';
import type { AuthUser } from '../types/express';

export interface AccessTokenPayload {
  sub: string;
  role: string;
  type: 'access';
}

export function signAccessToken(userId: string, role: string): string {
  const payload: AccessTokenPayload = { sub: userId, role, type: 'access' };
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export function signRefreshToken(userId: string): string {
  return jwt.sign({ sub: userId, type: 'refresh' }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export function verifyRefreshToken(token: string): { sub: string } {
  const payload = jwt.verify(token, env.JWT_REFRESH_SECRET);
  if (typeof payload === 'string' || payload.type !== 'refresh' || typeof payload.sub !== 'string') {
    throw ApiError.unauthorized('Invalid refresh token');
  }
  return { sub: payload.sub };
}

function permissionsForRole(role: string): AuthUser['permissions'] {
  if (role === 'customer') return [];
  const permissions = ROLE_PERMISSIONS[role as AdminRole];
  return permissions ? [...permissions] : [];
}

async function resolveAuthUser(req: Request): Promise<AuthUser | null> {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length);
  let payload: jwt.JwtPayload;
  try {
    payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as jwt.JwtPayload;
  } catch {
    return null;
  }
  if (payload.type !== 'access' || typeof payload.sub !== 'string') return null;
  const user = await User.findOne({ _id: payload.sub, isDeleted: false }).select('_id email name role status').lean();
  if (!user || user.status !== 'active') return null;
  return {
    id: String(user._id),
    email: user.email,
    name: user.name,
    role: user.role as AuthUser['role'],
    permissions: permissionsForRole(user.role),
  };
}

export const protect: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    next(ApiError.unauthorized());
    return;
  }
  resolveAuthUser(req)
    .then((user) => {
      if (!user) {
        next(ApiError.unauthorized('Invalid or expired access token', 'TOKEN_INVALID'));
        return;
      }
      req.user = user;
      next();
    })
    .catch(next);
};

/** Attaches the user when a valid bearer token is present, but never rejects. */
export const optionalAuth: RequestHandler = (req, _res, next) => {
  resolveAuthUser(req)
    .then((user) => {
      if (user) req.user = user;
      next();
    })
    .catch(next);
};

/** Requires an authenticated admin (any staff role). */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (!req.user || req.user.role === 'customer') {
    next(ApiError.forbidden('Admin access required'));
    return;
  }
  next();
};

/** Requires at least one of the given permissions. Super admin bypasses checks. */
export function requirePermission(...required: AuthUser['permissions']): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(ApiError.unauthorized());
      return;
    }
    if (req.user.role === 'super_admin') {
      next();
      return;
    }
    const granted = req.user.permissions;
    if (!required.some((permission) => granted.includes(permission))) {
      next(ApiError.forbidden());
      return;
    }
    next();
  };
}
