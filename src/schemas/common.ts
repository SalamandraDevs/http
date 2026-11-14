import { baseRecordSchema } from '@salamandradevs/core';

/**
 * Shared item-route params schema addressing a single record by identifier.
 *
 * - RecordId: Record identifier addressed by item routes.
 */
export const recordParamsSchema = baseRecordSchema
  .pick({ recordId: true })
  .strict()
  .meta({ example: { recordId: '6a1c3d8e-2b4f-4a9c-8e7d-1f2a3b4c5d6e' } });
