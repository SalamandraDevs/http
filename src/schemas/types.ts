import type { z } from 'zod';

import type { recordParamsSchema } from './common.js';
import type { openApiDocumentSchema, openApiOperationSchema } from './openapi.js';
import type { openApiPathItemSchema } from './openapi.js';
import type { openApiSecurityRequirementSchema } from './openapi.js';
import type { problemDetailsSchema } from './problems.js';
import type { rateLimitPolicySchema } from './rate-limit.js';

/** RFC 9457 problem representation returned by API error handling. */
export type ProblemDetails = z.infer<typeof problemDetailsSchema>;

/** OpenAPI 3.1 document of a platform service, as the gateway reads it. */
export type OpenApiDocument = z.infer<typeof openApiDocumentSchema>;

/** One documented path with at most one operation per HTTP method. */
export type OpenApiPathItem = z.infer<typeof openApiPathItemSchema>;

/** One documented operation, with the security and responses the gateway extends. */
export type OpenApiOperation = z.infer<typeof openApiOperationSchema>;

/** One security alternative: scheme names mapped to their required scopes. */
export type OpenApiSecurityRequirement = z.infer<typeof openApiSecurityRequirementSchema>;

/** Item-route path parameters addressing a single record by identifier. */
export type RecordParams = z.infer<typeof recordParamsSchema>;

/** One rate-limit policy: requests allowed per key within a millisecond window. */
export type RateLimitPolicy = z.infer<typeof rateLimitPolicySchema>;
