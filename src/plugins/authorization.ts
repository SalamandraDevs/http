import { CustomError } from '@salamandradevs/tools/shared';
import type { FastifyInstance, FastifyPluginAsync, FastifyRequest } from 'fastify';
import fastifyPlugin from 'fastify-plugin';
import type { SessionGrant } from '@salamandradevs/core';

import type { AuthorizationPluginOptions } from './types.js';

/**
 * Registers common authorization hooks for protected route declarations.
 *
 * @param fastify - Fastify registration scope.
 * @param options - Default-tenant policy for the shared authorization hooks.
 * @returns Completed plugin registration.
 */
function authorizationPluginImpl(
  fastify: FastifyInstance,
  options: AuthorizationPluginOptions
): Promise<void> {
  /**
   * Requires the verified administrator role for privileged operations.
   *
   * @param request - Request carrying the verified session grant.
   * @returns Resolves when the session grant carries the administrator role.
   * @throws {CustomError} AUTHORIZATION_DENIED, as the rejection, when the session grant
   *   lacks the administrator role.
   */
  function requireAdminRole(request: FastifyRequest): Promise<void> {
    const sessionGrant: SessionGrant | undefined = request.sessionGrant;

    if (!sessionGrant?.roles.includes('admin')) {
      return Promise.reject(
        new CustomError({
          name: 'AUTHORIZATION_DENIED',
          message: 'Administrator role is required'
        })
      );
    }

    return Promise.resolve();
  }

  /**
   * Requires the verified session to belong to the default tenant.
   *
   * @remarks
   * Compares the session grant's tenant with `options.defaultTenantId`, so a route that
   * manages a default-tenant resource cannot be used from another tenant.
   * @param request - Request carrying the verified session grant.
   * @returns Resolves when the session belongs to the default tenant.
   * @throws {CustomError} AUTHORIZATION_DENIED, as the rejection, when the session's tenant
   *   is not the default tenant.
   */
  function requireDefaultTenantSession(request: FastifyRequest): Promise<void> {
    const sessionGrant: SessionGrant | undefined = request.sessionGrant;

    if (sessionGrant?.tenantId !== options.defaultTenantId) {
      return Promise.reject(
        new CustomError({
          name: 'AUTHORIZATION_DENIED',
          message: 'Key administration is restricted to the default-tenant administrator'
        })
      );
    }

    return Promise.resolve();
  }

  fastify.decorate('requireAdminRole', requireAdminRole);
  fastify.decorate('requireDefaultTenantSession', requireDefaultTenantSession);

  return Promise.resolve();
}

/** Infrastructure plugin that publishes common authorization hooks to route scopes. */
export const authorizationPlugin: FastifyPluginAsync<AuthorizationPluginOptions> =
  fastifyPlugin(authorizationPluginImpl, {
    name: 'http-authorization',
    dependencies: ['http-authentication']
  });
