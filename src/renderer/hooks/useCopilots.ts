import { useQuery } from '@tanstack/react-query'
import { useAtom } from 'jotai'
import { atomWithStorage } from 'jotai/utils'
import type { CopilotDetail } from 'src/shared/types'
import * as remote from '@/packages/remote'
import storage, { StorageKey } from '@/storage'
import { useLanguage } from '@/stores/settingsStore'

const myCopilotsAtom = atomWithStorage<CopilotDetail[]>(StorageKey.MyCopilots, [], storage)

function hashCopilot(
  copilot: Pick<CopilotDetail, 'id' | 'name' | 'prompt' | 'picUrl' | 'demoQuestion' | 'demoAnswer'>
) {
  const source = [
    copilot.id,
    copilot.name,
    copilot.prompt,
    copilot.picUrl || '',
    copilot.demoQuestion || '',
    copilot.demoAnswer || '',
  ].join('|')
  let hash = 0
  for (let i = 0; i < source.length; i++) {
    hash = (hash << 5) - hash + source.charCodeAt(i)
    hash |= 0
  }
  return String(hash)
}

function normalizeCopilot(copilot: CopilotDetail): CopilotDetail {
  const hash = copilot.hash || hashCopilot(copilot)
  const version = copilot.version || hash
  return {
    ...copilot,
    hash,
    version,
  }
}

export function useMyCopilots() {
  const [copilots, setCopilots] = useAtom(myCopilotsAtom)

  const addOrUpdate = (target: CopilotDetail) => {
    const normalized = normalizeCopilot(target)
    setCopilots((copilots) => {
      let found = false
      const newCopilots = copilots.map((c) => {
        if (c.id === normalized.id) {
          found = true
          return normalized
        }
        return normalizeCopilot(c)
      })
      if (!found) {
        newCopilots.push(normalized)
      }
      return newCopilots
    })
  }

  const remove = (id: string) => {
    setCopilots((copilots) => copilots.filter((c) => c.id !== id))
  }

  return {
    copilots: copilots.map(normalizeCopilot),
    addOrUpdate,
    remove,
  }
}

export function useRemoteCopilots() {
  const language = useLanguage()
  const { data: copilots, ...others } = useQuery({
    queryKey: ['remote-copilots', language],
    queryFn: () => remote.listCopilots(language).then((items) => items.map(normalizeCopilot)),
    initialData: [],
    initialDataUpdatedAt: 0,
    staleTime: 3600 * 1000,
  })
  return { copilots, ...others }
}
