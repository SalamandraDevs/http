import type { onRequestHookHandler, preHandlerHookHandler } from 'fastify';
import type { RouteGenericInterface } from 'fastify';
import type { RawReplyDefaultExpression } from 'fastify';
import type { RawRequestDefaultExpression, RawServerDefault } from 'fastify';

/**
 * What is this file for: shared type aliases for composing and specializing v1 pre-handler
 * hook arrays. They let a route-local hook array carry a route def so its hooks read the
 * request without assertions.
 */

/**
 * Ordered pre-handler hook array whose composed hooks receive a request typed by the route
 * def. The route def rides the hook handler's fourth generic, so params, body and query are
 * typed.
 *
 * - TRouteDef: Route generic whose typed request parts the composed hooks receive.
 */
export type PreHandlerHooks<
  TRouteDef extends RouteGenericInterface = RouteGenericInterface
> = preHandlerHookHandler<
  RawServerDefault,
  RawRequestDefaultExpression,
  RawReplyDefaultExpression,
  TRouteDef
>[];

/**
 * Ordered on-request hook array whose composed hooks receive a request typed by the route
 * def.
 *
 * - TRouteDef: Route generic whose typed request parts the composed hooks receive.
 */
export type OnRequestHooks<
  TRouteDef extends RouteGenericInterface = RouteGenericInterface
> = onRequestHookHandler<
  RawServerDefault,
  RawRequestDefaultExpression,
  RawReplyDefaultExpression,
  TRouteDef
>[];
