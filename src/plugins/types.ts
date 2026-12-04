import type { RateLimitPluginOptions as LimiterPluginOptions } from '@fastify/rate-limit';
import type { BaseRecord, RecordFindCursor, FindResult } from '@salamandradevs/core';
import type { IAccessTokenVerifier, IExecutionCtxProvider } from '@salamandradevs/core';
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
 * Options required to register the bearer access authentication boundary.
 *
 * - TokenVerifier: Verifier that turns a bearer access token into a session grant.
 */
export type AuthenticationPluginOptions = Readonly<{
  tokenVerifier: IAccessTokenVerifier;
}>;

/**
 * Options required to register the common authorization hooks.
 *
 * - DefaultTenantId: Tenant a session must belong to for default-tenant routes.
 */
export type AuthorizationPluginOptions = Readonly<{
  defaultTenantId: string;
}>;

/**
 * Options required to bind the baseline execution context of each request.
 *
 * - DefaultActorId: Actor bound before authentication establishes a session grant.
 * - DefaultTenantId: Tenant bound before authentication establishes a session grant.
 * - ExecutionCtx: Service-owned provider that binds the context to each request's async
 *   scope.
 */
export type ExecutionContextPluginOptions = Readonly<{
  defaultActorId: string;
  defaultTenantId: string;
  executionCtx: IExecutionCtxProvider;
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

/**
 * Reply-local cursor codec state prepared by the pagination decorator.
 *
 * - NextCursor: Opaque transport cursor to append to the successful response payload.
 */
export type RecordCursor = Readonly<{
  nextCursor: string;
}>;

/** Minimal record page item shape needed to prepare outgoing cursor metadata. */
export type RecordCursorSource = Pick<BaseRecord, 'createdAt' | 'recordId'>;

/** Request decorator that translates an optional HTTP cursor into Core pagination input. */
export type DecodeCursor = (cursor: string | undefined) => RecordFindCursor | null;

/** Reply decorator that prepares outgoing record pagination metadata. */
export type EncodeCursor = <T extends RecordCursorSource>(result: FindResult<T>) => void;
