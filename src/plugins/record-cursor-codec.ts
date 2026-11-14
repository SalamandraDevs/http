import { Buffer } from 'node:buffer';
import fastifyPlugin from 'fastify-plugin';

import { recordFindCursorSchema } from '@salamandradevs/core';
import { CustomError, isObject } from '@salamandradevs/tools/shared';
import type { FastifyInstance, FastifyPluginAsync, FastifyReply } from 'fastify';
import type { RecordFindCursor, FindResult } from '@salamandradevs/core';

import type { RecordCursor, RecordCursorSource } from './types.js';

/** Map to cache a response cursor for a given reply */
const cursorMap: WeakMap<FastifyReply, RecordCursor> = new WeakMap();

/**
 * Decodes the opaque cursor text used by record collection endpoints.
 *
 * @param cursor - Base64url JSON cursor text.
 * @returns Parsed cursor payload.
 */
function decodeCursorText(cursor: string): unknown {
  try {
    return JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
  } catch {
    throw new CustomError({
      name: 'VALIDATION_ERROR',
      message: 'Invalid record cursor'
    });
  }
}

/**
 * Registers record cursor request/reply decorators and response serialization behavior.
 *
 * @param fastify - Fastify registration scope.
 * @returns - Completed plugin registration.
 */
function recordCursorCodecPluginImpl(fastify: FastifyInstance): Promise<void> {
  fastify.addHook('preSerialization', (_request, reply, payload, done): void => {
    const recordCursor: RecordCursor | undefined = cursorMap.get(reply);

    if (!recordCursor || reply.statusCode >= 400 || !isObject(payload)) {
      done(null, payload);
      return;
    }

    if ('nextCursor' in payload) {
      done(
        new CustomError({
          name: 'INTERNAL_ERROR',
          message: 'Response payload already includes nextCursor'
        })
      );
      return;
    }

    done(null, { ...payload, nextCursor: recordCursor.nextCursor });
  });

  /**
   * Decodes an optional HTTP cursor into Core pagination input.
   *
   * @param cursor - Opaque cursor query value.
   * @returns - Core cursor or null when no cursor was supplied.
   */
  function decodeCursor(cursor: string | undefined): RecordFindCursor | null {
    if (cursor === undefined) {
      return null;
    }

    const decodedCursor: ReturnType<typeof recordFindCursorSchema.safeParse> =
      recordFindCursorSchema.safeParse(decodeCursorText(cursor));

    if (!decodedCursor.success) {
      throw new CustomError({
        name: 'VALIDATION_ERROR',
        message: 'Invalid record cursor'
      });
    }

    return decodedCursor.data;
  }

  fastify.decorateRequest('decodeCursor', decodeCursor);

  /**
   * Prepares the outgoing cursor from one record page result.
   *
   * @param result - Record page result whose final item becomes the next cursor.
   */
  function encodeCursor<T extends RecordCursorSource>(
    this: FastifyReply,
    result: FindResult<T>
  ): void {
    if (!result.hasNextPage) {
      cursorMap.delete(this);

      return;
    }

    const finalRecord: T | undefined = result.records.at(-1);

    if (!finalRecord) {
      throw new CustomError({
        name: 'INTERNAL_ERROR',
        message: 'Cannot encode record cursor without a final page record'
      });
    }

    const cursor: RecordFindCursor = {
      createdAt: finalRecord.createdAt,
      recordId: finalRecord.recordId
    };

    cursorMap.set(this, {
      nextCursor: Buffer.from(JSON.stringify(cursor), 'utf8').toString('base64url')
    });
  }

  fastify.decorateReply('encodeCursor', encodeCursor);

  return Promise.resolve();
}

/** API plugin that centralizes record cursor transport encoding and decoding. */
export const recordCursorCodecPlugin: FastifyPluginAsync = fastifyPlugin(
  recordCursorCodecPluginImpl,
  { name: 'http-record-cursor-codec', dependencies: ['http-errors'] }
);
