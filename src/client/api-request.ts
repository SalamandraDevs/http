import { getExecutionCtx } from '@salamandradevs/core';
import { CustomError } from '@salamandradevs/tools/shared';
import type { z } from 'zod';

import { problemDetailsSchema } from '../schemas/problems.js';
import type { ProblemDetails } from '../schemas/types.js';
import type { ApiRequestOptions, ApiResponse } from './types.js';

const unknownError: string = 'An unknown error occurred, check api server connection';

/**
 * Sends an HTTP request with `fetch` and returns its body or an RFC 9457 problem.
 *
 * @remarks
 * A transport failure (DNS, connection, timeout) throws, but an HTTP failure status does
 * not: it returns `ok: false` with a problem, so callers branch on `ok` instead of
 * catching. An `application/problem+json` body that matches {@link problemDetailsSchema} is
 * returned as sent; any other failure body becomes a problem with the `about:blank` type.
 * With `forwardRequestId`, the current execution context's request id is sent as
 * `x-request-id`; set it only for platform peers. With `responseSchema`, the success body
 * is validated and typed by the schema.
 * @example
 *
 * ```ts
 * const result: ApiResponse<UserView> = await makeApiRequest(
 *   authUrl,
 *   `/auth/v1/users/${recordId}`,
 *   { method: 'GET' },
 *   { forwardRequestId: true, responseSchema: userViewSchema }
 * );
 *
 * if (!result.ok) {
 *   throw new CustomError({ name: 'EXTERNAL_API_ERROR', message: result.problem.title });
 * }
 * ```
 *
 * @template T - Expected success body type, inferred from `responseSchema` when given.
 * @param baseUrl - Base URL the path is appended to.
 * @param path - Path appended to the base URL.
 * @param init - Standard `fetch` request options.
 * @param options - Correlation and validation options.
 * @returns The native response with the success body or a problem.
 * @throws {CustomError} API_CALL_ERROR when the request cannot reach the server.
 * @throws {CustomError} PARSE_RESPONSE_ERROR when the body cannot be read, or a success
 *   body fails `responseSchema`.
 * @throws {CustomError} RESOURCE_NOT_FOUND when `forwardRequestId` is set outside a bound
 *   execution context.
 */
export async function makeApiRequest<T>(
  baseUrl: string,
  path: string,
  init: RequestInit,
  options: ApiRequestOptions<T> = {}
): Promise<ApiResponse<T>> {
  const headers: Headers = new Headers(init.headers);

  if (options.forwardRequestId) {
    headers.set('x-request-id', getExecutionCtx().request.requestId);
  }

  let response: Response;

  try {
    response = await fetch(baseUrl + path, { ...init, headers });
  } catch (error: unknown) {
    throw new CustomError({
      name: 'API_CALL_ERROR',
      message: error instanceof Error ? error.message : unknownError,
      cause: error
    });
  }

  const body: unknown = await readBody(response);

  if (!response.ok) {
    return { ok: false, response, problem: toProblem(response, body) };
  }

  if (!options.responseSchema) {
    return { ok: true, response, data: body as T };
  }

  const parsed: z.ZodSafeParseResult<T> = options.responseSchema.safeParse(body);

  if (!parsed.success) {
    throw new CustomError({
      name: 'PARSE_RESPONSE_ERROR',
      message: 'Response body does not match the expected schema',
      cause: parsed.error
    });
  }

  return { ok: true, response, data: parsed.data };
}

/**
 * Reads a response body, parsing it when the peer declares JSON.
 *
 * @param response - Response whose body is read once.
 * @returns The parsed JSON value, or the raw text for other or malformed bodies.
 * @throws {CustomError} PARSE_RESPONSE_ERROR when the body cannot be read.
 */
async function readBody(response: Response): Promise<unknown> {
  let text: string;

  try {
    text = await response.text();
  } catch (error: unknown) {
    throw new CustomError({
      name: 'PARSE_RESPONSE_ERROR',
      message: error instanceof Error ? error.message : unknownError,
      cause: error
    });
  }

  const contentType: string = response.headers.get('content-type') ?? '';

  // Covers application/json and application/problem+json; other bodies stay text.
  if (!contentType.includes('json') || text === '') {
    return text;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    // Malformed JSON is still useful as raw response text.
    return text;
  }
}

/**
 * Builds the problem of a failed response.
 *
 * @param response - Failed response, for its status, status text, and content type.
 * @param body - Body read by {@link readBody}.
 * @returns The peer's problem when it sent a valid one; otherwise an `about:blank` problem
 *   carrying the body as `detail`.
 */
function toProblem(response: Response, body: unknown): ProblemDetails {
  const contentType: string = response.headers.get('content-type') ?? '';

  if (contentType.includes('application/problem+json')) {
    const parsed: z.ZodSafeParseResult<ProblemDetails> =
      problemDetailsSchema.safeParse(body);

    if (parsed.success) {
      return parsed.data;
    }
  }

  const detail: string = typeof body === 'string' ? body : JSON.stringify(body);

  // RFC 9457 names `about:blank` as the type of a problem with no further semantics.
  return {
    type: 'about:blank',
    title: response.statusText || `HTTP ${String(response.status)}`,
    status: response.status,
    ...(detail ? { detail } : {})
  };
}
