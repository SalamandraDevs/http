import fastifyPlugin from 'fastify-plugin';
import { runWithExecutionCtx } from '@salamandradevs/core';
import { CustomError } from '@salamandradevs/tools/shared';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { ExecutionContext } from '@salamandradevs/core';

import type { ExecutionContextPluginOptions } from './types.js';

/**
 * Registers the bridge from trusted Fastify session grants to Core AsyncLocalStorage
 * context.
 *
 * @param fastify - Fastify registration scope.
 * @param options - Baseline public context bound before authentication.
 * @returns - Completed plugin registration.
 */
function executionContextPluginImpl(
  fastify: FastifyInstance,
  options: ExecutionContextPluginOptions
): Promise<void> {
  fastify.addHook('onRequest', (request, reply, done): void => {
    void reply;
    const executionContext: ExecutionContext = {
      authenticated: {
        actorId: options.defaultActorId,
        tenantId: options.defaultTenantId
      },
      request: {
        requestId: request.id
      }
    };

    runWithExecutionCtx(executionContext, done);
  });

  /**
   * Starts the downstream Fastify lifecycle inside the Core execution context.
   *
   * @param request - Authenticated request carrying a trusted session grant.
   * @param reply - Unused Fastify response required by the pre-handler contract.
   * @param done - Continuation that creates downstream async work in the bound scope.
   */
  function bindExecutionContext(
    request: FastifyRequest,
    reply: FastifyReply,
    done: (error?: Error) => void
  ): void {
    void reply;

    if (!request.sessionGrant) {
      done(
        new CustomError({
          name: 'AUTHENTICATION_FAILED',
          message: 'Authenticated session grant is required before context binding'
        })
      );
      return;
    }

    const executionContext: ExecutionContext = {
      authenticated: {
        actorId: request.sessionGrant.actorId,
        tenantId: request.sessionGrant.tenantId
      },
      request: {
        requestId: request.id
      }
    };

    runWithExecutionCtx(executionContext, done);
  }

  fastify.decorate('bindExecutionContext', bindExecutionContext);

  return Promise.resolve();
}

/** Infrastructure plugin that publishes Core execution-context binding to protected routes. */
export const executionContextPlugin: FastifyPluginAsync<ExecutionContextPluginOptions> =
  fastifyPlugin(executionContextPluginImpl, {
    name: 'http-execution-context',
    dependencies: ['http-authentication']
  });
