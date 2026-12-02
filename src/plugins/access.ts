import fastifyPlugin from 'fastify-plugin';
import { z } from 'zod';
import { CustomError } from '@salamandradevs/tools/shared';
import type { FastifyInstance, FastifyPluginAsync, RouteOptions } from 'fastify';

import type { AccessPluginOptions } from './types.js';

/**
 * Registers the access hook that gives every later route the tier hooks of its declared
 * access level.
 *
 * @remarks
 * Builds a Zod enum from the configured level names, with `options.defaultLevel` as its
 * default. An `onRoute` hook parses each route's `config.access` with it and puts the
 * level's hooks before the route's own `onRequest` hooks, so a route never lists its tier
 * by hand and a forgotten declaration takes the default level. Routes registered before
 * this plugin are not changed, so register it after the plugins whose routes keep their own
 * hooks and before every other route.
 * @param fastify - Fastify registration scope.
 * @param options - Tier hooks of each level and the level of an undeclared route.
 * @returns Completed plugin registration.
 * @throws {CustomError} CONFIG_ERROR when `options.defaultLevel` is not a configured level,
 *   or when a route declares an unknown access level.
 */
function accessPluginImpl(
  fastify: FastifyInstance,
  options: AccessPluginOptions<string>
): Promise<void> {
  const levelSchema: z.ZodEnum<Record<string, string>> = z.enum(
    Object.keys(options.levels)
  );
  const defaultLevel: z.ZodSafeParseResult<string> = levelSchema.safeParse(
    options.defaultLevel
  );

  if (!defaultLevel.success) {
    throw new CustomError({
      name: 'CONFIG_ERROR',
      message: `Default access level '${options.defaultLevel}' is not a configured level`,
      cause: defaultLevel.error
    });
  }

  const routeAccessSchema: z.ZodDefault<z.ZodEnum<Record<string, string>>> =
    levelSchema.default(defaultLevel.data);

  fastify.addHook('onRoute', (routeOptions: RouteOptions): void => {
    const parsedConfig: z.ZodSafeParseResult<string> = routeAccessSchema.safeParse(
      routeOptions.config?.access
    );

    if (!parsedConfig.success) {
      throw new CustomError({
        name: 'CONFIG_ERROR',
        message: `Route ${String(routeOptions.method)} ${routeOptions.url} declares an unknown access level`,
        cause: parsedConfig.error
      });
    }

    // Tier hooks run first, so the route's own hooks see a verified and counted request.
    routeOptions.onRequest = [
      ...options.levels[parsedConfig.data],
      ...[routeOptions.onRequest ?? []].flat()
    ];
  });

  return Promise.resolve();
}

/** Infrastructure plugin that gives every later route the tier hooks of its access. */
export const accessPlugin: FastifyPluginAsync<AccessPluginOptions> = fastifyPlugin(
  accessPluginImpl,
  { name: 'http-access' }
);
