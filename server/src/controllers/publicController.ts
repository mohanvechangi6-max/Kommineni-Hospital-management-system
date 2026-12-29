import type { Request, Response, NextFunction } from 'express';
import * as publicContentService from '../services/publicContentService.ts';
import * as contactService from '../services/contactService.ts';
import { sendSuccess } from '../utils/response.ts';
import type {
  ContactSubmissionInput,
  ListQueryInput,
} from '../validators/publicValidators.ts';

export async function getHomepage(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await publicContentService.getHomepageAggregate();
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}

export async function getSettings(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await publicContentService.getHospitalSettings();
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}

export async function getDepartments(_req: Request, res: Response, next: NextFunction) {
  try {
    const query = res.locals.validatedQuery as ListQueryInput;
    const result = await publicContentService.listDepartments(query);
    return sendSuccess(res, result.items, {
      pagination: result.pagination,
      draftTemplateCount: result.draftTemplateCount,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getDoctors(_req: Request, res: Response, next: NextFunction) {
  try {
    const query = res.locals.validatedQuery as ListQueryInput;
    const result = await publicContentService.listDoctors(query);
    return sendSuccess(res, result.items, { pagination: result.pagination });
  } catch (err) {
    return next(err);
  }
}

export async function getFacilities(_req: Request, res: Response, next: NextFunction) {
  try {
    const query = res.locals.validatedQuery as ListQueryInput;
    const result = await publicContentService.listFacilities(query);
    return sendSuccess(res, result.items, { pagination: result.pagination });
  } catch (err) {
    return next(err);
  }
}

export async function getHealthPackages(_req: Request, res: Response, next: NextFunction) {
  try {
    const query = res.locals.validatedQuery as ListQueryInput;
    const result = await publicContentService.listHealthPackages(query);
    return sendSuccess(res, result.items, { pagination: result.pagination });
  } catch (err) {
    return next(err);
  }
}

export async function getArticles(_req: Request, res: Response, next: NextFunction) {
  try {
    const query = res.locals.validatedQuery as ListQueryInput;
    const result = await publicContentService.listArticles(query);
    return sendSuccess(res, result.items, { pagination: result.pagination });
  } catch (err) {
    return next(err);
  }
}

export async function getTestimonials(_req: Request, res: Response, next: NextFunction) {
  try {
    const query = res.locals.validatedQuery as ListQueryInput;
    const result = await publicContentService.listTestimonials(query);
    return sendSuccess(res, result.items, { pagination: result.pagination });
  } catch (err) {
    return next(err);
  }
}

export async function submitContact(req: Request, res: Response, next: NextFunction) {
  try {
    const body = res.locals.validatedBody as ContactSubmissionInput;
    const result = await contactService.createContactMessage(body, {
      requestId: res.locals.requestId as string | undefined,
      ip: req.ip,
    });
    return sendSuccess(res, result, {}, 201);
  } catch (err) {
    return next(err);
  }
}
