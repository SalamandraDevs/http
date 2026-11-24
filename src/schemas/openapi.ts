import { z } from 'zod';

/** OpenAPI 3.1 HTTP methods a path item can hold an operation for. */
export const openApiMethodSchema = z.enum([
  'get',
  'put',
  'post',
  'delete',
  'options',
  'head',
  'patch',
  'trace'
]);

/** OpenAPI security requirement schema: scheme names mapped to their required scopes. */
export const openApiSecurityRequirementSchema = z.record(z.string(), z.array(z.string()));

/**
 * OpenAPI operation schema, checked on the fields the gateway reads; other fields pass
 * through unchanged.
 *
 * - Security: Operation requirements, overriding the document's root requirements.
 * - Responses: Responses keyed by status code or `default`.
 * - Servers: Rejected; the gateway is the only origin of a published operation.
 */
export const openApiOperationSchema = z.looseObject({
  security: z.array(openApiSecurityRequirementSchema).optional(),
  responses: z.record(z.string(), z.unknown()).default({}),
  servers: z.never().optional()
});

/**
 * OpenAPI path item schema with one optional operation per HTTP method.
 *
 * - Get, Put, Post, Delete, Options, Head, Patch, Trace: Operation for that method.
 * - Servers: Rejected; the gateway is the only origin of a published path.
 */
export const openApiPathItemSchema = z.looseObject({
  get: openApiOperationSchema.optional(),
  put: openApiOperationSchema.optional(),
  post: openApiOperationSchema.optional(),
  delete: openApiOperationSchema.optional(),
  options: openApiOperationSchema.optional(),
  head: openApiOperationSchema.optional(),
  patch: openApiOperationSchema.optional(),
  trace: openApiOperationSchema.optional(),
  servers: z.never().optional()
});

/**
 * OpenAPI 3.1 document schema of a platform service, checked on the fields the gateway
 * reads.
 *
 * - Openapi: Specification version; only 3.1.x is republished.
 * - Servers: Service locations, removed by the gateway rewrite.
 * - Security: Root requirements inherited by operations without their own.
 * - Components: Reusable objects; the gateway reads and extends `securitySchemes`.
 * - Paths: Origin-absolute paths of the service's routes.
 */
export const openApiDocumentSchema = z.looseObject({
  openapi: z.string().regex(/^3\.1\.\d+$/),
  servers: z.array(z.unknown()).optional(),
  security: z.array(openApiSecurityRequirementSchema).optional(),
  components: z
    .looseObject({ securitySchemes: z.record(z.string(), z.unknown()).optional() })
    .optional(),
  paths: z.record(z.string(), openApiPathItemSchema)
});

/**
 * Creates the schema a service's OpenAPI document must meet to be republished.
 *
 * @remarks
 * Adds to {@link openApiDocumentSchema} the two rules that depend on the service: the
 * document declares no `apiKey` scheme, because the gateway owns that name, and documents
 * only paths under the service's prefix, the only paths the gateway forwards to it. The
 * gateway validates each fetched document with it, and each service checks its own document
 * with it at startup.
 * @param prefix - Service path prefix, such as `/auth`.
 * @returns Document schema for that service.
 */
export function createServiceDocumentSchema(
  prefix: string
): typeof openApiDocumentSchema {
  return openApiDocumentSchema
    .refine(
      (document: z.infer<typeof openApiDocumentSchema>): boolean =>
        document.components?.securitySchemes?.apiKey === undefined,
      {
        path: ['components', 'securitySchemes', 'apiKey'],
        error: 'The apiKey scheme is owned by the gateway'
      }
    )
    .refine(
      (document: z.infer<typeof openApiDocumentSchema>): boolean =>
        Object.keys(document.paths).every((path: string): boolean =>
          path.startsWith(`${prefix}/`)
        ),
      { path: ['paths'], error: `Every path must start with ${prefix}/` }
    );
}
