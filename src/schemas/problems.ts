import { z } from 'zod';

/**
 * Shared RFC 9457 problem response schema.
 *
 * - Type: Machine-readable problem type URI or identifier.
 * - Title: Short human-readable problem summary.
 * - Status: HTTP status code associated with the problem.
 * - Detail: Optional request-specific detail.
 * - Instance: Optional URI identifying this occurrence.
 * - RequestId: Optional request identifier for support correlation.
 */
export const problemDetailsSchema = z
  .object({
    type: z.string(),
    title: z.string(),
    status: z.number().int().min(400).max(599),
    detail: z.string().optional(),
    instance: z.string().optional(),
    requestId: z.string().optional()
  })
  .strict()
  .meta({
    example: {
      type: 'https://auth.example.com/problems/resource-not-found',
      title: 'Resource not found',
      status: 404,
      detail: 'The requested user does not exist.',
      instance: '/auth/v1/users/6a1c3d8e-2b4f-4a9c-8e7d-1f2a3b4c5d6e',
      requestId: '1f0b7c9a-3d2e-4f5a-8b6c-7d8e9f0a1b2c'
    }
  });

/** Reusable problem response schemas for common API failure statuses. */
export const problemResponses = {
  400: problemDetailsSchema,
  401: problemDetailsSchema,
  403: problemDetailsSchema,
  404: problemDetailsSchema,
  429: problemDetailsSchema,
  500: problemDetailsSchema,
  501: problemDetailsSchema,
  502: problemDetailsSchema
};
