import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import fastifyPlugin from 'fastify-plugin';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';

/**
 * Registers API-wide HTTP security policy: security headers and CORS.
 *
 * @remarks
 * Applies `@fastify/helmet` headers to every response and registers `@fastify/cors` with
 * cross-origin requests and credentials refused. Rate limits are a separate topic,
 * published by {@link rateLimitPlugin}.
 * @param fastify - Fastify registration scope.
 * @returns Completed plugin registration.
 */
async function securityPluginImpl(fastify: FastifyInstance): Promise<void> {
  await fastify.register(helmet);
  await fastify.register(cors, { origin: false, credentials: false });
}

/** Infrastructure plugin that applies security headers and CORS to every route. */
export const securityPlugin: FastifyPluginAsync = fastifyPlugin(securityPluginImpl, {
  name: 'http-security'
});
