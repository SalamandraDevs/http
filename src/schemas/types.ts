import type { z } from 'zod';

import type { problemDetailsSchema } from './problems.js';
import type { rateLimitPolicySchema } from './rate-limit.js';

/** RFC 9457 problem representation returned by API error handling. */
export type ProblemDetails = z.infer<typeof problemDetailsSchema>;

/** One rate-limit policy: requests allowed per key within a millisecond window. */
export type RateLimitPolicy = z.infer<typeof rateLimitPolicySchema>;
