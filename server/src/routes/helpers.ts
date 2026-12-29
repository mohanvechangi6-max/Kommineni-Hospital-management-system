import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../middleware/errorHandler.ts';
import { sendSuccess } from '../utils/response.ts';
import { objectId } from '../validators/appointmentValidators.ts';

/** Sends the handler's result, and forwards any rejection to the error handler. */
export function respond(handler: (req: Request, res: Response) => Promise<unknown>, status = 200) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await handler(req, res);
      if (!res.headersSent) sendSuccess(res, data, {}, status);
    } catch (err) {
      next(err);
    }
  };
}

export function idParam(req: Request, name = 'id'): string {
  const parsed = objectId.safeParse(req.params[name]);
  if (!parsed.success) throw new AppError(404, 'NOT_FOUND', 'Record not found.');
  return parsed.data;
}
