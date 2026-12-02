import type { preHandlerHookHandler } from 'fastify';
import type { SessionGrant } from '@salamandradevs/core';

import type { DecodeCursor, EncodeCursor } from './plugins/types.js';
import type { RateLimitHook, RateLimitKeyGenerator } from './plugins/types.js';
import type { RouteAccessLevel } from './plugins/types.js';
import type { RateLimitPolicy } from './schemas/types.js';

declare module 'fastify' {
  /** Decorations published by the shared HTTP plugins. */
  interface FastifyInstance {
    authenticateRequest: (request: FastifyRequest) => Promise<void>;
    requireAdminRole: (request: FastifyRequest) => Promise<void>;
    requireDefaultTenantSession: (request: FastifyRequest) => Promise<void>;
    rateLimitHook: (
      policy: RateLimitPolicy,
      keyGenerator?: RateLimitKeyGenerator
    ) => RateLimitHook;
    publicRateLimit: RateLimitHook;
    exemptRateLimit: RateLimitHook;
    bindExecutionContext: preHandlerHookHandler;
  }

  /** Request state set by the shared authentication and cursor codec plugins. */
  interface FastifyRequest {
    sessionGrant?: SessionGrant;
    decodeCursor: DecodeCursor;
  }

  /** Route configuration read by the shared access plugin. */
  interface FastifyContextConfig {
    access?: RouteAccessLevel;
  }

  /** Reply decorations that prepare transport metadata for outgoing responses. */
  interface FastifyReply {
    encodeCursor: EncodeCursor;
  }
}
