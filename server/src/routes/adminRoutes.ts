import express, { Router } from 'express';
import { PERMISSIONS } from '../config/permissions.ts';
import { requireHospitalWide, requireUser } from '../middleware/auth.ts';
import { requireSameOrigin } from '../middleware/sameOrigin.ts';
import { validateBody, validateQuery } from '../middleware/validate.ts';
import * as content from '../services/adminContentService.ts';
import * as appointments from '../services/appointmentService.ts';
import * as care from '../services/careService.ts';
import * as photos from '../services/contentPhotoService.ts';
import * as schedules from '../services/scheduleService.ts';
import * as staff from '../services/staffService.ts';
import { getHospitalSettings } from '../services/publicContentService.ts';
import {
  contentSchemas,
  departmentStatusSchema,
  enquiryStatusSchema,
  photoDetailsSchema,
  settingsSchema,
  staffRoleSchema,
  type ContentKind,
} from '../validators/adminValidators.ts';
import {
  appointmentFilterSchema,
  paymentUpdateSchema,
  scheduleSchema,
  statusChangeSchema,
} from '../validators/appointmentValidators.ts';
import { requestStatusSchema } from '../validators/careValidators.ts';
import { normalizePhone } from '../validators/authValidators.ts';
import { idParam, respond } from './helpers.ts';

export function createAdminRouter() {
  const router = Router();
  router.use(requireSameOrigin, requireUser);

  const desk = requireHospitalWide(PERMISSIONS.APPOINTMENTS_MANAGE);
  router.get(
    '/appointments',
    desk,
    validateQuery(appointmentFilterSchema),
    respond((_req, res) => appointments.search(res.locals.validatedQuery))
  );
  router.patch(
    '/appointments/:id/status',
    desk,
    validateBody(statusChangeSchema),
    respond((req, res) =>
      appointments.changeStatus(res.locals.user, idParam(req), res.locals.validatedBody.status, res.locals.validatedBody.note)
    )
  );
  router.patch(
    '/appointments/:id/payment',
    desk,
    validateBody(paymentUpdateSchema),
    respond((req, res) => appointments.recordPayment(res.locals.user, idParam(req), res.locals.validatedBody.status))
  );
  router.get('/schedules', desk, respond(() => schedules.listSchedules()));
  router.put(
    '/schedules/:id',
    desk,
    validateBody(scheduleSchema),
    respond((req, res) => schedules.saveSchedule(idParam(req), res.locals.validatedBody, res.locals.user.id))
  );

  const manageStaff = requireHospitalWide(PERMISSIONS.STAFF_MANAGE);
  router.get('/staff', manageStaff, respond(() => staff.listStaff()));
  router.get(
    '/staff/lookup',
    manageStaff,
    respond((req) => staff.findByPhone(normalizePhone(String(req.query.phone ?? '')) ?? ''))
  );
  router.put(
    '/staff/:id',
    manageStaff,
    validateBody(staffRoleSchema),
    respond((req, res) =>
      staff.setRole(res.locals.user, idParam(req), res.locals.validatedBody.role, res.locals.validatedBody.doctorId)
    )
  );
  router.get('/enquiries', desk, respond(() => content.listEnquiries()));
  router.patch(
    '/enquiries/:id',
    desk,
    validateBody(enquiryStatusSchema),
    respond((req, res) => content.setEnquiryStatus(idParam(req), res.locals.validatedBody.status))
  );

  router.get('/requests', desk, respond(() => care.listRequests()));
  router.patch(
    '/requests/:id',
    desk,
    validateBody(requestStatusSchema),
    respond((req, res) => care.setRequestStatus(idParam(req), res.locals.validatedBody.status))
  );
  router.get('/donors', desk, respond(() => care.listDonors()));

  const settings = requireHospitalWide(PERMISSIONS.SETTINGS_MANAGE);
  router.get('/settings', settings, respond(() => getHospitalSettings()));
  router.put(
    '/settings',
    settings,
    validateBody(settingsSchema),
    respond((_req, res) => content.saveSettings(res.locals.validatedBody, res.locals.user.id))
  );

  // Saving can publish straight to the website, so it needs the publish permission.
  const publish = requireHospitalWide(PERMISSIONS.CONTENT_PUBLISH);
  router.patch(
    '/departments/:id/status',
    publish,
    validateBody(departmentStatusSchema),
    respond((req, res) =>
      content.setDepartmentStatus(idParam(req), res.locals.validatedBody.status, res.locals.user.id)
    )
  );
  for (const kind of photos.PHOTO_KINDS) {
    router.put(
      `/${kind}/:id/photo`,
      publish,
      validateQuery(photoDetailsSchema),
      express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '10mb' }),
      respond((req, res) => photos.savePhoto(kind, idParam(req), req.body, res.locals.validatedQuery, res.locals.user.id))
    );
    router.delete(
      `/${kind}/:id/photo`,
      publish,
      respond((req, res) => photos.removePhoto(kind, idParam(req), res.locals.user.id))
    );
    router.get(
      `/${kind}/:id/photo`,
      publish,
      respond(async (req, res) => {
        const data = await photos.readPhoto(kind, idParam(req), 'small', true);
        res.type('image/webp').setHeader('Cache-Control', 'private, no-store').send(data);
      })
    );
  }
  for (const kind of Object.keys(contentSchemas) as ContentKind[]) {
    const validate = validateBody(contentSchemas[kind]);
    router.get(`/${kind}`, publish, respond(() => content.listContent(kind)));
    router.post(
      `/${kind}`,
      publish,
      validate,
      respond((_req, res) => content.saveContent(kind, null, res.locals.validatedBody, res.locals.user.id), 201)
    );
    router.put(
      `/${kind}/:id`,
      publish,
      validate,
      respond((req, res) => content.saveContent(kind, idParam(req), res.locals.validatedBody, res.locals.user.id))
    );
  }

  return router;
}
