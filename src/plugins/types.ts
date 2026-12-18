import type { RateLimitPluginOptions as LimiterPluginOptions } from '@fastify/rate-limit';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

import type { OnRequestHooks } from '../hooks/types.js';
import type { RateLimitPolicy } from '../schemas/types.js';

/** Rate-limit hook that rejects a request whose counter is over its limit. */
export type RateLimitHook = (
  request: FastifyRequest,
  reply: FastifyReply
) => Promise<void>;

/** Derives the key a rate-limit counter counts by. */
export type RateLimitKeyGenerator = (request: FastifyRequest) => string;

/**
 * Limiter check built by `fastify.createRateLimit`, counted in its own store.
 *
 * @remarks
 * Derived from the library's signature because `@fastify/rate-limit` exports no type for
 * it.
 * @internal
 */
export type RateLimitCheck = ReturnType<FastifyInstance['createRateLimit']>;

/**
 * Outcome of one {@link RateLimitCheck} for a request.
 *
 * @remarks
 * Derived from the library's signature because `@fastify/rate-limit` exports no type for
 * it.
 * @internal
 */
export type RateLimitCheckResult = Awaited<ReturnType<RateLimitCheck>>;

/**
 * Access levels a service's routes declare in `config.access`, filled by the service.
 *
 * @remarks
 * Empty in this package. A service lists its level names by augmenting this interface, so
 * `config.access` and {@link AccessPluginOptions} accept only those names:
 *
 * ```ts
 * declare module '@salamandradevs/http' {
 *   interface RouteAccessLevels {
 *     keyed: true;
 *     public: true;
 *     exempt: true;
 *   }
 * }
 * ```
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- augmented by services
export interface RouteAccessLevels {}

/** Access level name a route declares; one of the service's {@link RouteAccessLevels}. */
export type RouteAccessLevel = Extract<keyof RouteAccessLevels, string>;

/**
 * Options required to register the access plugin.
 *
 * - Levels: Tier hooks of each access level, put first in a route's `onRequest`.
 * - DefaultLevel: Level of a route that declares no `config.access`; the most restrictive
 *   one, so a forgotten declaration fails closed.
 * - TLevel: Level names the options accept; the service's {@link RouteAccessLevel}.
 */
export type AccessPluginOptions<TLevel extends string = RouteAccessLevel> = Readonly<{
  levels: Readonly<Record<TLevel, OnRequestHooks>>;
  defaultLevel: TLevel;
}>;

/**
 * Options required to register the shared rate-limit tiers.
 *
 * - PublicRateLimit: Policy of the per-IP public tier.
 * - Store: Limiter store options forwarded to `@fastify/rate-limit`; when omitted, every
 *   check keeps its counters in process memory.
 */
export type RateLimitPluginOptions = Readonly<{
  publicRateLimit: RateLimitPolicy;
  store?: Pick<LimiterPluginOptions, 'redis' | 'skipOnError' | 'nameSpace'>;
}>;

/**
 * Options required to register the shared RFC 9457 error boundary.
 *
 * - RaiseError: When true, the boundary logs the full serialized error, including the stack
 *   and `cause` chain; when false it logs a compact line.
 * - ProblemTypeBase: Base every problem `type` URI is resolved against
 *   (`<publicUrls.api>/problems/`), so the host is configured, not fixed in code.
 */
export type ErrorsPluginOptions = Readonly<{
  raiseError: boolean;
  problemTypeBase: URL;
}>;
