import type { z } from 'zod';

import type { recordParamsSchema } from './common.js';
import type { problemDetailsSchema } from './problems.js';
import type { rateLimitPolicySchema } from './rate-limit.js';

/** RFC 9457 problem representation returned by API error handling. */
export type ProblemDetails = z.infer<typeof problemDetailsSchema>;

/** Item-route path parameters addressing a single record by identifier. */
export type RecordParams = z.infer<typeof recordParamsSchema>;

/** One rate-limit policy: requests allowed per key within a millisecond window. */
export type RateLimitPolicy = z.infer<typeof rateLimitPolicySchema>;
