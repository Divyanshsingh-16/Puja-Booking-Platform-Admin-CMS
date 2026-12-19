import { Schema, model } from 'mongoose';
import { baseSchemaOptions } from './common';

const auditLogSchema = new Schema(
  {
    actorId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    actorEmail: { type: String, default: '' },
    action: { type: String, required: true, index: true },
    resource: { type: String, required: true, index: true },
    resourceId: { type: String, default: '' },
    before: { type: Schema.Types.Mixed, default: null },
    after: { type: Schema.Types.Mixed, default: null },
    ip: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now, index: true },
  },
  { ...baseSchemaOptions, timestamps: false },
);

auditLogSchema.index({ resource: 1, resourceId: 1, createdAt: -1 });

export const AuditLog = model('AuditLog', auditLogSchema);
