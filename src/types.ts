import type { RateLimitHook, RateLimitKeyGenerator } from './plugins/types.js';
import type { RouteAccessLevel } from './plugins/types.js';
import type { RateLimitPolicy } from './schemas/types.js';

declare module 'fastify' {
  // Decorations published by the shared rate-limit plugin.
  interface FastifyInstance {
    rateLimitHook: (
      policy: RateLimitPolicy,
      keyGenerator: RateLimitKeyGenerator
    ) => RateLimitHook;
    publicRateLimit: RateLimitHook;
    exemptRateLimit: RateLimitHook;
  }

  // Route configuration read by the shared access plugin.
  interface FastifyContextConfig {
    access?: RouteAccessLevel;
  }
}
