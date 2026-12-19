import type { Request, Response } from 'express';
import { Notification } from '../models/Notification';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPaginationMeta, parsePagination, sendSuccess } from '../utils/apiResponse';

export const listNotifications = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter: Record<string, unknown> = {};
  if (typeof req.query.channel === 'string' && req.query.channel) filter.channel = req.query.channel;
  if (typeof req.query.status === 'string' && req.query.status) filter.status = req.query.status;
  if (typeof req.query.event === 'string' && req.query.event) filter.event = req.query.event;
  const [items, total] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments(filter),
  ]);
  sendSuccess(res, items, { meta: buildPaginationMeta(page, limit, total) });
});
