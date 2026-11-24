# Salamandra Devs Community Platform HTTP

`@salamandradevs/http` is the shared transport layer used by the Salamandra Devs Community
Platform services. It provides the Fastify plugins, rate-limit tiers, hook types, and
RFC 9457 transport schemas that the services share, plus the outbound HTTP client, so both
directions of the platform's HTTP contract live in one package.

The package reflects the architecture notes for the Salamandra Devs Community Platform:
transport policy is written once and consumed through narrow options, while each service
keeps the branches, hooks, and routes that serve only its own concern.

## What It Provides

- A shared RFC 9457 error boundary (`errorsPlugin`) that maps `ErrorName` values to problem
  responses, and the `problemDetailsSchema` / `problemResponses` schemas it serializes.
- A record cursor codec (`recordCursorCodecPlugin`) that decodes request cursors and appends
  the next cursor to collection responses.
- A bearer access authentication boundary (`authenticationPlugin`) and the common
  authorization hooks (`authorizationPlugin`: `requireAdminRole`,
  `requireDefaultTenantSession`).
- An execution-context plugin (`executionContextPlugin`) that binds Core's request-scoped
  context to the Fastify lifecycle.
- A security plugin (`securityPlugin`) that registers security headers, CORS, and the shared
  rate-limit tiers. The limiter store and the startup tier guard are options: an edge
  service passes a shared Redis store so replicas count together, and a service behind the
  edge omits the store to keep counters in process memory and sets `tierGuard` so every
  route must declare exactly one deliberate tier.
- The `PreHandlerHooks` / `OnRequestHooks` hook-array types, the pagination schemas
  (`paginationQuerySchema`, `createPageSchema`), the shared `recordParamsSchema`, and the
  `rateLimitPolicySchema`.
- The OpenAPI document schemas (`openApiDocumentSchema`, `createServiceDocumentSchema`, and
  the path-item, operation, method, and security-requirement schemas behind them) that state
  the rules a service document must meet to be republished at the platform origin: OpenAPI
  3.1 only, no `servers` on a path item or an operation, no `apiKey` scheme (the gateway owns
  that name), and no path outside the service's prefix. The gateway validates every document
  it fetches with them, and each service checks its own document at startup.
- The outbound HTTP client (`makeApiRequest`). A transport failure throws, but an HTTP
  failure status returns a problem, so callers branch on `ok` rather than catching. An
  optional `responseSchema` validates and types the success body, and an optional
  `executionCtx` sends the bound request id as `x-request-id`; it is omitted by default, so
  third-party calls never carry the platform's id, and is passed only for platform peers.

## Built on Core

The request-scoped execution context (`ExecutionContext`, `IExecutionCtxProvider`,
`ExecutionCtxProvider`), the `SessionGrant`, the `IAccessTokenVerifier`, and the record
cursor (`recordFindCursorSchema`, `RecordFindCursor`) live in `@salamandradevs/core`. The
plugins here only bind those primitives to the Fastify lifecycle: `executionContextPlugin`
runs each request inside the provider the service passes in its options,
`authenticationPlugin` fills `request.sessionGrant` from the verifier, and the outbound
client reads the bound request id from the `executionCtx` the caller passes.

### Peer Dependencies

A consumer brings its own `@salamandradevs/core`, `fastify`, `fastify-plugin`, and `zod` in
the ranges this package's manifest declares. Each must be the service's single copy:

- **Core** holds the execution context in one module-level `AsyncLocalStorage`. With a
  second copy, the context the `http` plugins bind would be invisible to the service's
  records handlers, which would throw `Execution context is not available`.
- **Fastify and `fastify-plugin`**: the plugins decorate the service's own instance, the
  `declare module 'fastify'` augmentation reaches only one copy's types, and
  `fastify-plugin` checks the Fastify version at registration.
- **Zod**: the shared schemas register their metadata in Zod's global registry, which the
  service's OpenAPI generation reads, and schema types from two copies do not match.

The same four packages are listed under `devDependencies` only so the package builds and
type-checks on its own; consumers never install them from here.

## Project Shape

`src/plugins` holds the shared Fastify plugins and their option and hook types. `src/schemas`
holds the transport schemas (problems, pagination, record params, rate-limit policy, OpenAPI
service documents) and the types inferred from them. `src/hooks` holds the pre-handler and on-request hook-array types
that the service composers specialize. `src/client` holds the outbound `makeApiRequest`
client and its result types. `src/types.ts` declares the Fastify decorations the package
publishes.

Services such as `@salamandradevs/auth` and `@salamandradevs/gateway` register these plugins
and consume these schemas, so a transport fix is made once here instead of in each service.

## Development

```sh
pnpm install
pnpm run check
pnpm run build
```

## Community

This repository is part of the Salamandra Devs Community Platform, a community-developed
effort led by Salamandra Devs and its contributors. Join us on Telegram at
<https://t.me/salamandradevs> to learn, build, ask questions, and have a good time
contributing.

## License

Licensed under the GNU Lesser General Public License v3.0 or later. See
[LICENSE.md](./LICENSE.md).
