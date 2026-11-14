import fastifyPlugin from 'fastify-plugin';
import type { FastifyError, FastifyInstance } from 'fastify';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { FastifyPluginAsync } from 'fastify';

import type { ProblemDetails } from '../schemas/types.js';
import type { ErrorsPluginOptions } from './types.js';

/**
 * Maps one API error into a safe RFC 9457 response without exposing implementation details.
 *
 * @param error - Error produced by validation, policy, or application code.
 * @param request - Request carrying correlation metadata.
 * @param reply - Fastify response builder.
 * @param options - Problem-type base URL and error-logging verbosity.
 */
function handleApiError(
  error: FastifyError | Error,
  request: FastifyRequest,
  reply: FastifyReply,
  options: ErrorsPluginOptions
): void {
  let status: number = 500;
  let slug: string = 'internal-error';
  let title: string = 'Internal server error';
  let detail: string | undefined;

  if (error.name === 'ARCHITECTURE_NOT_IMPLEMENTED') {
    status = 501;
    slug = 'capability-not-implemented';
    title = 'Capability not implemented';
    detail = error.message;
  } else if (error.name === 'RESOURCE_NOT_FOUND') {
    status = 404;
    slug = 'resource-not-found';
    title = 'Resource not found';
    detail = error.message;
  } else if (error.name === 'VALIDATION_ERROR') {
    status = 400;
    slug = 'validation-error';
    title = 'Request validation failed';
    detail = error.message;
  } else if (error.name === 'DB_DUPLICATE_KEY_ERROR') {
    status = 409;
    slug = 'resource-conflict';
    title = 'Resource conflict';
    detail = error.message;
  } else if (error.name === 'AUTHENTICATION_FAILED') {
    status = 401;
    slug = 'authentication-failed';
    title = 'Authentication failed';
    detail = error.message;
  } else if (error.name === 'AUTHORIZATION_DENIED') {
    status = 403;
    slug = 'authorization-denied';
    title = 'Authorization denied';
    detail = error.message;
  } else if (error.name === 'OAUTH_FLOW_ERROR') {
    status = 400;
    slug = 'oauth-flow-error';
    title = 'OAuth flow could not be completed';
    detail = error.message;
  } else if (error.name === 'EXTERNAL_API_ERROR') {
    status = 502;
    slug = 'external-service-error';
    title = 'External service error';
    detail = error.message;
  } else if (error.name === 'RATE_LIMIT_EXCEEDED') {
    status = 429;
    slug = 'rate-limit-exceeded';
    title = 'Too many requests';
    detail = error.message;
  } else if (
    error.name === 'INTERNAL_ERROR' ||
    error.name === 'CONFIG_ERROR' ||
    error.name === 'EXECUTION_CONTEXT_ERROR'
  ) {
    // CONFIG_ERROR covers invalid durable infrastructure state, such as a signing-key lifecycle
    // document that violates its invariants. EXECUTION_CONTEXT_ERROR means a route or task
    // runs without a bound context, a wiring fault. Both are server faults whose messages may
    // name internals, so the client sees only the generic title.
    status = 500;
    slug = 'internal-error';
    title = 'Internal server error';
  } else if ('validation' in error && error.validation) {
    status = 400;
    slug = 'validation-error';
    title = 'Request validation failed';
    detail = error.message;
  }

  const logPayload: Record<string, unknown> = options.raiseError
    ? { err: error, requestId: request.id }
    : { reason: error.message, requestId: request.id };

  if (status === 500 || status === 502) {
    request.log.error(logPayload, 'Unhandled API error');
  } else if (status === 401 || status === 403 || status === 429) {
    request.log.warn(logPayload, 'Authentication API error');
  }

  const problem: ProblemDetails = {
    // The problem type is the slug resolved against the configured base, never a fixed host.
    type: new URL(slug, options.problemTypeBase).toString(),
    title,
    status,
    instance: request.url,
    requestId: request.id,
    ...(detail ? { detail } : {})
  };

  void reply.type('application/problem+json').code(status).send(problem);
}

/**
 * Installs the shared RFC 9457 error boundary for all descendant API routes.
 *
 * @param fastify - Fastify registration scope.
 * @param options - Error-logging verbosity resolved from the environment.
 * @returns Completed plugin registration.
 */
function errorsPluginImpl(
  fastify: FastifyInstance,
  options: ErrorsPluginOptions
): Promise<void> {
  fastify.setErrorHandler(
    (error: FastifyError | Error, request: FastifyRequest, reply: FastifyReply): void => {
      handleApiError(error, request, reply, options);
    }
  );

  return Promise.resolve();
}

/** Infrastructure plugin that publishes the shared error boundary to sibling route scopes. */
export const errorsPlugin: FastifyPluginAsync<ErrorsPluginOptions> = fastifyPlugin(
  errorsPluginImpl,
  { name: 'http-errors' }
);
