import { useQuery } from '@tanstack/react-query'
import { type MemoryItem, MemoryItemSchema, type MemoryScope, type Updater } from 'src/shared/types'
import { v4 as uuidv4 } from 'uuid'
import storage, { StorageKey } from '@/storage'
import queryClient from './queryClient'
import { UpdateQueue } from './updateQueue'

const QueryKeys = {
  MemoryItems: ['memory-items'],
}

async function _listMemoryItems(): Promise<MemoryItem[]> {
  const items = await storage.getItem<MemoryItem[]>(StorageKey.MemoryItems, [])
  return items.map((item) => MemoryItemSchema.parse(item))
}

const listMemoryItemsQueryOptions = {
  queryKey: QueryKeys.MemoryItems,
  queryFn: () => _listMemoryItems(),
  staleTime: Infinity,
}

let memoryUpdateQueue: UpdateQueue<MemoryItem[]> | null = null

async function updateMemoryItems(updater: Updater<MemoryItem[]>) {
  if (!memoryUpdateQueue) {
    memoryUpdateQueue = new UpdateQueue<MemoryItem[]>(
      () => _listMemoryItems(),
      async (items) => {
        await storage.setItemNow(StorageKey.MemoryItems, items)
      }
    )
  }

  const updated = await memoryUpdateQueue.set((prev) => {
    if (!prev) {
      throw new Error('Memory items not found')
    }
    if (typeof updater === 'function') {
      return updater(prev)
    }
    return updater
  })

  queryClient.setQueryData(QueryKeys.MemoryItems, updated)
  return updated
}

export async function listMemoryItems() {
  return await queryClient.fetchQuery(listMemoryItemsQueryOptions)
}

export function useMemoryItems() {
  const { data: memoryItems, ...rest } = useQuery(listMemoryItemsQueryOptions)
  return { memoryItems: memoryItems || [], ...rest }
}

export async function getMemoryItem(id: string) {
  const items = await listMemoryItems()
  return items.find((item) => item.id === id) || null
}

export async function createMemoryItem(
  item: Omit<MemoryItem, 'id' | 'createdAt'> & Partial<Pick<MemoryItem, 'id' | 'createdAt'>>
) {
  const memoryItem: MemoryItem = MemoryItemSchema.parse({
    id: item.id || uuidv4(),
    createdAt: item.createdAt || Date.now(),
    ...item,
  })

  await updateMemoryItems((items) => [...items, memoryItem])
  return memoryItem
}

export async function updateMemoryItem(id: string, updater: Updater<MemoryItem>) {
  let existed = false

  const updatedItems = await updateMemoryItems((items) =>
    items.map((item) => {
      if (item.id !== id) {
        return item
      }
      existed = true
      const next = typeof updater === 'function' ? updater(item) : { ...item, ...updater }
      return MemoryItemSchema.parse(next)
    })
  )

  if (!existed) {
    throw new Error(`Memory item ${id} not found`)
  }

  return updatedItems.find((item) => item.id === id) || null
}

export async function deleteMemoryItem(id: string) {
  let existed = false
  await updateMemoryItems((items) => {
    const next = items.filter((item) => {
      const match = item.id === id
      existed ||= match
      return !match
    })
    return next
  })
  return existed
}

export async function clearMemoryByScope(scope?: MemoryScope) {
  await updateMemoryItems((items) => {
    if (!scope) {
      return []
    }
    return items.filter((item) => item.scope !== scope)
  })
}
