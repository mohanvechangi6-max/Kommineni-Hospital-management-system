import express, { Router } from 'express';
import { ROLES } from '../config/permissions.ts';
import { requireRole, requireUser } from '../middleware/auth.ts';
import { createAuthRateLimiter } from '../middleware/rateLimiter.ts';
import { requireSameOrigin } from '../middleware/sameOrigin.ts';
import { validateBody, validateQuery } from '../middleware/validate.ts';
import * as appointments from '../services/appointmentService.ts';
import * as notifications from '../services/notificationService.ts';
import { getHospitalSettings } from '../services/publicContentService.ts';
import * as schedules from '../services/scheduleService.ts';
import { buildSlip } from '../services/slipService.ts';
import {
  appointmentFilterSchema,
  bookingSchema,
  paymentVerifySchema,
  rescheduleSchema,
  scheduleSchema,
  slotsQuerySchema,
  statusChangeSchema,
} from '../validators/appointmentValidators.ts';
import { idParam, respond } from './helpers.ts';

/** Needs the untouched request bytes, so it is mounted before the JSON body parser. */
export function createPaymentWebhookRouter() {
  const router = Router();
  router.post(
    '/razorpay',
    express.raw({ type: '*/*', limit: '200kb' }),
    respond((req) => appointments.handleWebhook(req.body as Buffer, String(req.headers['x-razorpay-signature'] ?? '')))
  );
  return router;
}

export function createAppointmentRouter(options?: { rateLimitMax?: number }) {
  const router = Router();

  router.get('/public/doctors/:id/calendar', respond((req) => schedules.getCalendar(idParam(req))));
  router.get(
    '/public/doctors/:id/slots',
    validateQuery(slotsQuerySchema),
    respond((req, res) => schedules.getSlots(idParam(req), res.locals.validatedQuery.date))
  );

  router.use(['/appointments', '/notifications', '/doctor'], requireSameOrigin, requireUser);

  router.get('/notifications', respond((_req, res) => notifications.listNotifications(res.locals.user.id)));
  router.post('/notifications/read', respond((_req, res) => notifications.markAllRead(res.locals.user.id)));

  const limit = createAuthRateLimiter(options?.rateLimitMax ?? 40);
  router.get('/appointments/mine', respond((_req, res) => appointments.listMine(res.locals.user)));
  router.post(
    '/appointments',
    limit,
    validateBody(bookingSchema),
    respond((_req, res) => appointments.book(res.locals.user, res.locals.validatedBody), 201)
  );
  router.get('/appointments/:id/checkout', respond((req, res) => appointments.getCheckout(res.locals.user, idParam(req))));
  router.post(
    '/appointments/:id/verify-payment',
    validateBody(paymentVerifySchema),
    respond((req, res) => appointments.verifyPayment(res.locals.user, idParam(req), res.locals.validatedBody))
  );
  router.post('/appointments/:id/cancel', respond((req, res) => appointments.cancelMine(res.locals.user, idParam(req))));
  router.post(
    '/appointments/:id/reschedule',
    limit,
    validateBody(rescheduleSchema),
    respond((req, res) => {
      const { date, time } = res.locals.validatedBody;
      return appointments.reschedule(res.locals.user, idParam(req), date, time);
    })
  );
  router.get(
    '/appointments/:id/slip.pdf',
    respond(async (req, res) => {
      const appointment = await appointments.getForSlip(res.locals.user, idParam(req));
      const pdf = await buildSlip(appointment, await getHospitalSettings());
      res
        .setHeader('Content-Type', 'application/pdf')
        .setHeader('Content-Disposition', `attachment; filename="${appointment.referenceId}.pdf"`)
        .send(pdf);
    })
  );
  router.post(
    '/appointments/:id/report',
    limit,
    express.raw({ type: ['application/pdf', 'image/jpeg', 'image/png'], limit: '5mb' }),
    respond((req, res) => appointments.attachReport(res.locals.user, idParam(req), req.body), 201)
  );
  router.get(
    '/appointments/:id/report',
    respond(async (req, res) => {
      const { contentType, data } = await appointments.getReport(res.locals.user, idParam(req));
      // Always a download, so an uploaded file can never run inside the website.
      res
        .setHeader('Content-Type', contentType)
        .setHeader('Content-Disposition', `attachment; filename="report.${contentType.split('/')[1]}"`)
        .send(data);
    })
  );

  router.use('/doctor', requireRole(ROLES.DOCTOR));
  router.get(
    '/doctor/appointments',
    validateQuery(appointmentFilterSchema),
    respond(async (_req, res) =>
      appointments.search(res.locals.validatedQuery, await appointments.doctorProfileId(res.locals.user))
    )
  );
  router.patch(
    '/doctor/appointments/:id/status',
    validateBody(statusChangeSchema),
    respond((req, res) =>
      appointments.changeStatus(res.locals.user, idParam(req), res.locals.validatedBody.status, res.locals.validatedBody.note)
    )
  );
  router.get(
    '/doctor/schedule',
    respond(async (_req, res) => schedules.getSchedule(await appointments.doctorProfileId(res.locals.user)))
  );
  router.put(
    '/doctor/schedule',
    validateBody(scheduleSchema),
    respond(async (_req, res) =>
      schedules.saveSchedule(await appointments.doctorProfileId(res.locals.user), res.locals.validatedBody, res.locals.user.id)
    )
  );

  return router;
}
