import type { SessionGrant } from '@salamandradevs/core';

import type { DecodeCursor, EncodeCursor } from './plugins/types.js';
import type { RateLimitHook, RateLimitKeyGenerator } from './plugins/types.js';
import type { RateLimitPolicy } from './schemas/types.js';

declare module 'fastify' {
  /** Decorations published by the shared HTTP plugins. */
  interface FastifyInstance {
    authenticateRequest: (request: import('fastify').FastifyRequest) => Promise<void>;
    requireAdminRole: (request: import('fastify').FastifyRequest) => void;
    requireDefaultTenantSession: (request: import('fastify').FastifyRequest) => void;
    rateLimitHook: (
      policy: RateLimitPolicy,
      keyGenerator?: RateLimitKeyGenerator
    ) => RateLimitHook;
    publicRateLimit: RateLimitHook;
    exemptRateLimit: RateLimitHook;
    bindExecutionContext: (
      request: import('fastify').FastifyRequest,
      reply: import('fastify').FastifyReply,
      done: (error?: Error) => void
    ) => void;
  }

  /** Request state set by the shared authentication and cursor codec plugins. */
  interface FastifyRequest {
    sessionGrant?: SessionGrant;
    decodeCursor: DecodeCursor;
  }

  /** Reply decorations that prepare transport metadata for outgoing responses. */
  interface FastifyReply {
    encodeCursor: EncodeCursor;
  }
}
