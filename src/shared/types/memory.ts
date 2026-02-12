import { z } from 'zod'

export const MemoryScopeSchema = z.enum(['global', 'session'])
export const MemoryCategorySchema = z.enum(['preference', 'fact', 'constraint'])

export const MemoryItemSchema = z.object({
  id: z.string(),
  scope: MemoryScopeSchema,
  content: z.string(),
  category: MemoryCategorySchema,
  importance: z.number(),
  confidence: z.number(),
  lastUsedAt: z.number().optional().catch(undefined),
  createdAt: z.number(),
  sourceSessionId: z.string().optional().catch(undefined),
})

export type MemoryScope = z.infer<typeof MemoryScopeSchema>
export type MemoryCategory = z.infer<typeof MemoryCategorySchema>
export type MemoryItem = z.infer<typeof MemoryItemSchema>
