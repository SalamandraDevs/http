import { z } from 'zod';

/**
 * One rate-limit policy.
 *
 * - Max: Requests allowed per key within the window.
 * - TimeWindow: Window length in milliseconds.
 */
export const rateLimitPolicySchema = z
  .object({
    max: z.number().int().positive(),
    timeWindow: z.number().int().positive()
  })
  .strict();
