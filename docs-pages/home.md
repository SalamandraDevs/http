---
title: Overview
group: Guides
---

# @salamandradevs/http

Fastify plugins: RFC 9457 problem responses, rate limiting, auth, execution context, and
cursor pagination.

This is the starting point for the package's developer guides, alongside the generated API
reference. Add Markdown files under `docs-pages/` and they appear in this section
automatically. Use `{@link Symbol}` to link prose to the API pages.

## Fastify decorations

The shared plugins add these fields to Fastify's own types through
`declare module 'fastify'`. The types belong to Fastify, so TypeDoc gives them no page;
this list is where they are documented.

Instance (`fastify.*`):

- `authenticateRequest`: verifies the bearer access token and sets `request.sessionGrant`;
  published by {@link authenticationPlugin}.
- `requireAdminRole`, `requireDefaultTenantSession`: authorization hooks for protected
  routes; published by {@link authorizationPlugin}.
- `rateLimitHook`, `publicRateLimit`, `exemptRateLimit`: a factory for a rate-limit hook
  and the public and exempt tier hooks; published by {@link rateLimitPlugin}.
- `bindExecutionContext`: binds the session grant's tenant and actor to the execution
  context; published by {@link executionContextPlugin}.

Request:

- `sessionGrant`: the verified session, set by `authenticateRequest`; undefined on routes
  that do not run it.
- `decodeCursor`: decodes the pagination cursor of a list query; published by
  {@link recordCursorCodecPlugin}.

Reply:

- `encodeCursor`: encodes the cursor of the next page; published by
  {@link recordCursorCodecPlugin}.

Route options:

- `config.access`: the access level a route declares, read by {@link accessPlugin}; a
  service lists its levels in {@link RouteAccessLevels}.
