import { Schema, model } from 'mongoose';
import { ADMIN_ROLES } from '@pandit/shared';
import { baseSchemaOptions, bilingualRequiredSchema } from './common';

const roleSchema = new Schema(
  {
    name: { type: String, enum: ADMIN_ROLES, required: true, unique: true, index: true },
    label: { type: bilingualRequiredSchema, required: true },
    description: { type: bilingualRequiredSchema, required: true },
    permissions: { type: [String], default: [] },
    isSystem: { type: Boolean, default: true },
  },
  baseSchemaOptions,
);

export const Role = model('Role', roleSchema);

const permissionSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    label: { type: bilingualRequiredSchema, required: true },
    group: { type: String, required: true, index: true },
  },
  baseSchemaOptions,
);

export const Permission = model('Permission', permissionSchema);
