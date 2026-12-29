import express, { Router } from 'express';
import { ROLES } from '../config/permissions.ts';
import { requireRole, requireUser } from '../middleware/auth.ts';
import { createAuthRateLimiter } from '../middleware/rateLimiter.ts';
import { requireSameOrigin } from '../middleware/sameOrigin.ts';
import { validateBody, validateQuery } from '../middleware/validate.ts';
import * as care from '../services/careService.ts';
import * as profilePhoto from '../services/profilePhotoService.ts';
import {
  bloodRequestSchema,
  carePlanSchema,
  documentQuerySchema,
  donorSchema,
  feedbackSchema,
  reminderSchema,
  secondOpinionSchema,
} from '../validators/careValidators.ts';
import { idParam, respond } from './helpers.ts';

/** Health locker, reminders, requests and feedback for signed-in people; documents and plans for doctors. */
export function createCareRouter(options?: { rateLimitMax?: number }) {
  const router = Router();
  const limit = createAuthRateLimiter(options?.rateLimitMax ?? 40);
  router.use(['/me', '/doctor'], requireSameOrigin, requireUser);

  router.get(
    '/me/photo',
    respond(async (_req, res) => {
      const data = await profilePhoto.readProfilePhoto(res.locals.user.id);
      res.type('image/webp').setHeader('Cache-Control', 'private, no-store').send(data);
    })
  );
  router.put(
    '/me/photo',
    limit,
    express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '10mb' }),
    respond((req, res) => profilePhoto.saveProfilePhoto(res.locals.user.id, req.body))
  );
  router.delete('/me/photo', respond((_req, res) => profilePhoto.removeProfilePhoto(res.locals.user.id)));

  router.get('/me/documents', respond((_req, res) => care.listMyDocuments(res.locals.user)));
  router.get(
    '/me/documents/:id',
    respond(async (req, res) => {
      const { contentType, data } = await care.openDocument(res.locals.user, idParam(req));
      // Always a download, so an uploaded file can never run inside the website.
      res
        .setHeader('Content-Type', contentType)
        .setHeader('Content-Disposition', `attachment; filename="document.${contentType.split('/')[1]}"`)
        .send(data);
    })
  );

  router.get('/me/reminders', respond((_req, res) => care.listReminders(res.locals.user)));
  router.post(
    '/me/reminders',
    limit,
    validateBody(reminderSchema),
    respond((_req, res) => care.addReminder(res.locals.user, res.locals.validatedBody), 201)
  );
  router.delete('/me/reminders/:id', respond((req, res) => care.removeReminder(res.locals.user, idParam(req))));

  router.get('/me/requests', respond((_req, res) => care.listMyRequests(res.locals.user)));
  router.post(
    '/me/requests/second-opinion',
    limit,
    validateBody(secondOpinionSchema),
    respond((_req, res) => care.createRequest(res.locals.user, 'second_opinion', res.locals.validatedBody), 201)
  );
  router.post(
    '/me/requests/blood',
    limit,
    validateBody(bloodRequestSchema),
    respond((_req, res) => care.createRequest(res.locals.user, 'blood', res.locals.validatedBody), 201)
  );

  router.get('/me/donor', respond((_req, res) => care.getMyDonor(res.locals.user)));
  router.put(
    '/me/donor',
    limit,
    validateBody(donorSchema),
    respond((_req, res) => care.saveDonor(res.locals.user, res.locals.validatedBody))
  );
  router.delete('/me/donor', respond((_req, res) => care.removeDonor(res.locals.user)));

  router.post(
    '/me/appointments/:id/feedback',
    limit,
    validateBody(feedbackSchema),
    respond((req, res) => care.leaveFeedback(res.locals.user, idParam(req), res.locals.validatedBody), 201)
  );

  const doctor = requireRole(ROLES.DOCTOR);
  router.patch(
    '/doctor/appointments/:id/plan',
    doctor,
    validateBody(carePlanSchema),
    respond((req, res) => care.saveCarePlan(res.locals.user, idParam(req), res.locals.validatedBody))
  );
  router.get('/doctor/appointments/:id/documents', doctor, respond((req, res) => care.listVisitDocuments(res.locals.user, idParam(req))));
  router.post(
    '/doctor/appointments/:id/documents',
    doctor,
    limit,
    validateQuery(documentQuerySchema),
    express.raw({ type: ['application/pdf', 'image/jpeg', 'image/png'], limit: '5mb' }),
    respond((req, res) => care.addDocument(res.locals.user, idParam(req), res.locals.validatedQuery, req.body), 201)
  );
  router.delete('/doctor/documents/:id', doctor, respond((req, res) => care.removeDocument(res.locals.user, idParam(req))));
  return router;
}
