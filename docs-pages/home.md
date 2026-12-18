---
title: Overview
group: Guides
---

# @salamandradevs/http

Fastify plugins: RFC 9457 problem responses, security headers, rate limiting, route access
levels, and an outbound HTTP client.

Bearer authentication, the execution context, and cursor pagination are the HTTP side of
core's tokens, runtime, and records, so they live in `@salamandradevs/core/http`. Each
service owns its authorization hooks.

This is the starting point for the package's developer guides, alongside the generated API
reference. Add Markdown files under `docs-pages/` and they appear in this section
automatically. Use `{@link Symbol}` to link prose to the API pages.

## Fastify decorations

The plugins add these fields to Fastify's own types through
`declare module 'fastify'`. The types belong to Fastify, so TypeDoc gives them no page;
this list is where they are documented.

Instance (`fastify.*`):

- `rateLimitHook`, `publicRateLimit`, `exemptRateLimit`: a factory for a rate-limit hook
  and the public and exempt tier hooks; published by {@link rateLimitPlugin}.

Route options:

- `config.access`: the access level a route declares, read by {@link accessPlugin}; a
  service lists its levels in {@link RouteAccessLevels}.
