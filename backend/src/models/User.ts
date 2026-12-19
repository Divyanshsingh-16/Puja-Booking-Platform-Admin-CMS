import { Schema, model, type Model } from 'mongoose';
import bcrypt from 'bcryptjs';
import { ADMIN_ROLES, type AdminRole } from '@pandit/shared';
import { baseSchemaOptions, softDeleteFields } from './common';

export const USER_ROLES = [...ADMIN_ROLES, 'customer'] as const;
export type UserRole = AdminRole | 'customer';

export interface UserAttrs {
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: UserRole;
  status: 'active' | 'disabled' | 'pending';
  refreshTokenHash?: string | null;
  passwordResetTokenHash?: string | null;
  passwordResetExpiresAt?: Date | null;
  lastLoginAt?: Date | null;
  isDeleted: boolean;
  deletedAt: Date | null;
}

export interface UserMethods {
  comparePassword(candidate: string): Promise<boolean>;
}

export type UserModel = Model<UserAttrs, Record<string, never>, UserMethods>;

const userSchema = new Schema<UserAttrs, UserModel, UserMethods>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, default: '', trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, default: 'customer', index: true },
    status: { type: String, enum: ['active', 'disabled', 'pending'], default: 'active', index: true },
    refreshTokenHash: { type: String, default: null, select: false },
    passwordResetTokenHash: { type: String, default: null, select: false },
    passwordResetExpiresAt: { type: Date, default: null, select: false },
    lastLoginAt: { type: Date, default: null },
    ...softDeleteFields,
  },
  baseSchemaOptions,
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('passwordHash') || this.passwordHash.startsWith('$2')) return next();
  this.passwordHash = await bcrypt.hash(this.passwordHash, 12);
  next();
});

userSchema.methods.comparePassword = function comparePassword(candidate: string): Promise<boolean> {
  return bcrypt.compare(candidate, this.passwordHash);
};

userSchema.index({ isDeleted: 1, role: 1, status: 1 });

export const User: UserModel = model<UserAttrs, UserModel>('User', userSchema);
