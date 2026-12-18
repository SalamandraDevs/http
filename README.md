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
- A security plugin (`securityPlugin`) that registers security headers and CORS.
- A rate-limit plugin (`rateLimitPlugin`) that publishes the shared rate-limit tiers. The
  limiter store is an option: an edge service passes a shared Redis store so replicas count
  together, and a service behind the edge omits it to keep counters in process memory.
  `@fastify/rate-limit` is registered in a private scope, so a route's `config.rateLimit`
  attaches no library limiter.
- An access plugin (`accessPlugin`) that gives every later route the tier hooks of the
  access level it declares in `config.access`. The service passes the hooks of each level
  and the level of an undeclared route, and lists its level names by augmenting
  `RouteAccessLevels`, so routes never list their tier hooks by hand.
- The `PreHandlerHooks` / `OnRequestHooks` hook-array types and the
  `rateLimitPolicySchema`.
- The outbound HTTP client (`makeApiRequest`). A transport failure throws, but an HTTP
  failure status returns a problem, so callers branch on `ok` rather than catching. An
  optional `responseSchema` validates and types the success body, and an optional
  `executionCtx` sends the bound request id as `x-request-id`; it is omitted by default, so
  third-party calls never carry the platform's id, and is passed only for platform peers.

## Built on Core

Bearer authentication (`authenticationPlugin`), the execution-context plugin
(`executionContextPlugin`), the record cursor codec (`recordCursorCodecPlugin`), and the
pagination and record-params schemas are the HTTP side of core's tokens, runtime, and
records, so they live in `@salamandradevs/core/http`, not here. Each service owns its
authorization hooks. This package uses core only for the `IExecutionCtxProvider` type: the
outbound client reads the bound request id from the `executionCtx` the caller passes.

### Peer Dependencies

A consumer brings its own `@salamandradevs/core`, `fastify`, `fastify-plugin`, and `zod` in
the ranges this package's manifest declares. Each must be the service's single copy:

- **Core**: the outbound client accepts the service's `IExecutionCtxProvider`.
- **Fastify and `fastify-plugin`**: the plugins decorate the service's own instance, the
  `declare module 'fastify'` augmentation reaches only one copy's types, and
  `fastify-plugin` checks the Fastify version at registration.
- **Zod**: the shared schemas register their metadata in Zod's global registry, which the
  service's OpenAPI generation reads, and schema types from two copies do not match.

The same four packages are listed under `devDependencies` only so the package builds and
type-checks on its own; consumers never install them from here.

## Project Shape

`src/plugins` holds the shared Fastify plugins and their option and hook types.
`src/schemas` holds the transport schemas (problems, rate-limit policy) and the types
inferred from them. `src/hooks` holds the pre-handler and on-request hook-array types that
the service composers specialize. `src/client` holds the outbound `makeApiRequest` client
and its result types. `src/types.ts` declares the Fastify decorations the package publishes.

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
