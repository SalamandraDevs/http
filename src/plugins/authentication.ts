import type { FastifyInstance, FastifyPluginAsync, FastifyRequest } from 'fastify';
import fastifyPlugin from 'fastify-plugin';
import { CustomError } from '@salamandradevs/tools/shared';
import type { BearerToken } from '@salamandradevs/core';

import type { AuthenticationPluginOptions } from './types.js';

/**
 * Registers the bearer access authentication boundary used by protected route declarations.
 *
 * @param fastify - Fastify registration scope.
 * @param options - Authentication options carrying the access-token verification port.
 * @returns - Completed plugin registration.
 */
function authenticationPluginImpl(
  fastify: FastifyInstance,
  options: AuthenticationPluginOptions
): Promise<void> {
  /**
   * Verifies route-selected bearer access credentials and establishes a trusted session
   * grant.
   *
   * @param request - Protected request to authenticate.
   */
  async function authenticateRequest(request: FastifyRequest): Promise<void> {
    const token: string | undefined = readBearerToken(request);
    if (!token)
      throw new CustomError({
        name: 'AUTHENTICATION_FAILED',
        message: 'Authentication failed',
        cause: 'bearer-token-missing'
      });

    const credential: BearerToken = { token };
    request.sessionGrant = await options.tokenVerifier.verify(credential);
  }

  fastify.decorate('authenticateRequest', authenticateRequest);

  return Promise.resolve();
}

/** Infrastructure plugin that publishes authentication to sibling protected-route scopes. */
export const authenticationPlugin: FastifyPluginAsync<AuthenticationPluginOptions> =
  fastifyPlugin(authenticationPluginImpl, { name: 'http-authentication' });

/**
 * Extracts a bearer token only when the Authorization header uses the Bearer scheme.
 *
 * @param request - Incoming Fastify request.
 * @returns Bearer token or undefined when absent.
 */
function readBearerToken(request: FastifyRequest): string | undefined {
  const authorization: string | undefined = request.headers.authorization;

  if (!authorization?.startsWith('Bearer ')) {
    return undefined;
  }

  const token: string = authorization.slice('Bearer '.length).trim();
  return token.length > 0 ? token : undefined;
}
