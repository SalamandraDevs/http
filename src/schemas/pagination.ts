import { z } from 'zod';

/**
 * Cursor-based pagination query-parameter schema.
 *
 * - Cursor: Opaque cursor produced by the previous collection page.
 * - Limit: Maximum number of records returned in one page.
 */
export const paginationQuerySchema = z
  .object({
    cursor: z.string().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20)
  })
  .strict();

/**
 * Creates a documented pagination envelope schema for one item schema.
 *
 * @param itemSchema - Schema for each collection item.
 * @returns Zod schema for items and an optional next cursor.
 */
export function createPageSchema<T>(itemSchema: z.ZodType<T>): z.ZodType<{
  items: T[];
  nextCursor?: string;
}> {
  return z
    .object({
      items: z.array(itemSchema),
      nextCursor: z.string().optional()
    })
    .strict();
}
