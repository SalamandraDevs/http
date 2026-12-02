import rateLimit from '@fastify/rate-limit';
import fastifyPlugin from 'fastify-plugin';
import { CustomError } from '@salamandradevs/tools/shared';
import type { FastifyInstance, FastifyPluginAsync, RouteOptions } from 'fastify';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { RateLimitPolicy } from '../schemas/types.js';
import type { RateLimitCheck, RateLimitCheckResult } from './types.js';
import type { RateLimitHook, RateLimitKeyGenerator } from './types.js';
import type { RateLimitPluginOptions } from './types.js';

/**
 * Registers the shared rate-limit tiers.
 *
 * @remarks
 * Registers `@fastify/rate-limit` in a private child scope and publishes, on the
 * registering scope, only `rateLimitHook` and the shared `publicRateLimit` and
 * `exemptRateLimit` hooks. The library's `createRateLimit` and its `onRoute` hook stay in
 * the private scope, which holds no route, so a route's `config.rateLimit` attaches no
 * library limiter and the published tiers are the only way to limit a route. Counters live
 * in the store from `options.store`, or in process memory when it is omitted. With
 * `options.tierGuard`, an `onRoute` guard rejects at startup a route whose `onRequest`
 * lacks exactly one public or exempt tier, so no route ships without a deliberate limit.
 * @param fastify - Fastify registration scope.
 * @param options - Public tier policy, limiter store, and tier guard settings.
 * @throws {CustomError} CONFIG_ERROR when the tier guard is set and a route declares no
 *   tier, both tiers, or a `config.rateLimit`.
 */
async function rateLimitPluginImpl(
  fastify: FastifyInstance,
  options: RateLimitPluginOptions
): Promise<void> {
  // A plain `register` opens an encapsulated scope: the library's decorations and hooks
  // stay inside it. The tiers are built there and published on `fastify`, the registering
  // scope, because a check keeps its own store and works for a request from any route.
  await fastify.register(async (limits: FastifyInstance): Promise<void> => {
    await limits.register(rateLimit, { ...options.store, global: false });

    /**
     * Builds a hook from one limiter check.
     *
     * @remarks
     * In memory every check has its own store; with Redis every check shares one key space,
     * so each tier's keys must carry the tier's own prefix.
     * @param policy - Requests allowed per key within the window.
     * @param keyGenerator - Counter key; the client IP when omitted.
     * @returns Hook that throws when the request's counter is over the limit.
     * @throws {CustomError} RATE_LIMIT_EXCEEDED from the returned hook when the limit is
     *   exceeded.
     */
    function rateLimitHook(
      policy: RateLimitPolicy,
      keyGenerator?: RateLimitKeyGenerator
    ): RateLimitHook {
      const check: RateLimitCheck = limits.createRateLimit({
        ...policy,
        ...(keyGenerator && { keyGenerator })
      });

      return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
        const result: RateLimitCheckResult = await check(request);

        if (result.isAllowed || !result.isExceeded) {
          return;
        }

        void reply.header('retry-after', result.ttlInSeconds);

        throw new CustomError({
          name: 'RATE_LIMIT_EXCEEDED',
          message: `Rate limit exceeded, retry in ${String(result.ttlInSeconds)} seconds`
        });
      };
    }

    /**
     * Marks a route as deliberately unlimited; the guard recognizes it by identity.
     *
     * @returns Resolved promise; the hook counts nothing.
     */
    function exemptRateLimit(): Promise<void> {
      return Promise.resolve();
    }

    // The public tier counts per client IP, under a `public:` prefix so it never shares a
    // Redis key with another tier.
    const publicRateLimit: RateLimitHook = rateLimitHook(
      options.publicRateLimit,
      (request: FastifyRequest): string => `public:${request.ip}`
    );

    fastify.decorate('rateLimitHook', rateLimitHook);
    fastify.decorate('publicRateLimit', publicRateLimit);
    fastify.decorate('exemptRateLimit', exemptRateLimit);
  });

  if (!options.tierGuard) {
    return;
  }

  const docsPrefix: string | undefined = options.tierGuard.docsPrefix;

  fastify.addHook('onRoute', (routeOptions: RouteOptions): void => {
    const url: string = routeOptions.url;

    // The docs scope receives the public tier from a scope-level hook, invisible here.
    if (docsPrefix && (url === docsPrefix || url.startsWith(`${docsPrefix}/`))) {
      return;
    }

    const onRequest: unknown[] = [routeOptions.onRequest ?? []].flat();
    const tiers: number = onRequest.filter(
      (hook: unknown): boolean =>
        hook === fastify.publicRateLimit || hook === fastify.exemptRateLimit
    ).length;

    // `config.rateLimit` attaches no limiter here, but the library's checks still append
    // its `groupId` to their counter key, so a route could split its own tier counter.
    if (tiers !== 1 || routeOptions.config?.rateLimit !== undefined) {
      throw new CustomError({
        name: 'CONFIG_ERROR',
        message: `Route ${String(routeOptions.method)} ${url} needs one rate-limit tier`
      });
    }
  });
}

/** Infrastructure plugin that publishes the shared rate-limit tiers to sibling scopes. */
export const rateLimitPlugin: FastifyPluginAsync<RateLimitPluginOptions> = fastifyPlugin(
  rateLimitPluginImpl,
  { name: 'http-rate-limit' }
);
