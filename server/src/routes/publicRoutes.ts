import { Router } from 'express';
import * as publicController from '../controllers/publicController.ts';
import { PHOTO_KINDS, readPhoto } from '../services/contentPhotoService.ts';
import { getArticle } from '../services/publicContentService.ts';
import { getPublicQueue } from '../services/queueService.ts';
import { idParam, respond } from './helpers.ts';
import { validateBody, validateQuery } from '../middleware/validate.ts';
import { createContactRateLimiter } from '../middleware/rateLimiter.ts';
import {
  contactSubmissionSchema,
  listQuerySchema,
} from '../validators/publicValidators.ts';

export function createPublicRouter(options?: { contactRateLimitMax?: number }) {
  const router = Router();

  router.get('/public/homepage', publicController.getHomepage);
  router.get('/public/settings', publicController.getSettings);
  router.get(
    '/public/departments',
    validateQuery(listQuerySchema),
    publicController.getDepartments
  );
  for (const kind of PHOTO_KINDS) {
    router.get(
      `/public/${kind}/:id/photo`,
      respond(async (req, res) => {
        const data = await readPhoto(kind, idParam(req), req.query.size === 'small' ? 'small' : 'large', false);
        // The address changes with every upload. Kept short so a hidden record's photo disappears.
        res.type('image/webp').setHeader('Cache-Control', 'public, max-age=3600').send(data);
      })
    );
  }
  router.get(
    '/public/queue',
    respond((_req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      return getPublicQueue();
    })
  );
  router.get('/public/articles/:slug', respond((req) => getArticle(String(req.params.slug))));
  router.get(
    '/public/doctors',
    validateQuery(listQuerySchema),
    publicController.getDoctors
  );
  router.get(
    '/public/facilities',
    validateQuery(listQuerySchema),
    publicController.getFacilities
  );
  router.get(
    '/public/packages',
    validateQuery(listQuerySchema),
    publicController.getHealthPackages
  );
  router.get(
    '/public/articles',
    validateQuery(listQuerySchema),
    publicController.getArticles
  );
  router.get(
    '/public/testimonials',
    validateQuery(listQuerySchema),
    publicController.getTestimonials
  );

  router.post(
    '/contact',
    createContactRateLimiter(options?.contactRateLimitMax ?? 10),
    validateBody(contactSubmissionSchema),
    publicController.submitContact
  );

  return router;
}
