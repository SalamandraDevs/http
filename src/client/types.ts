import type { IExecutionCtxProvider } from '@salamandradevs/core';
import type { z } from 'zod';

import type { ProblemDetails } from '../schemas/types.js';

/**
 * Result of {@link makeApiRequest}: the success body, or a problem on failure.
 *
 * - Ok: Mirrors `response.ok` and selects the variant.
 * - Response: Native `fetch` response, kept for status and headers.
 * - Data: Success body, validated when a response schema was given.
 * - Problem: RFC 9457 problem sent by the peer, or built from any other failure body.
 */
export type ApiResponse<T> =
  | Readonly<{ ok: true; response: Response; data: T }>
  | Readonly<{ ok: false; response: Response; problem: ProblemDetails }>;

/**
 * Per-call options of {@link makeApiRequest}.
 *
 * - ExecutionCtx: Provider whose bound request id is sent as `x-request-id`; omitted by
 *   default, so third parties never receive the platform's id.
 * - ResponseSchema: Schema that validates the success body and types `data`.
 */
export type ApiRequestOptions<T> = Readonly<{
  executionCtx?: IExecutionCtxProvider;
  responseSchema?: z.ZodType<T>;
}>;
