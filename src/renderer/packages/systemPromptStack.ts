import { createMessage, type Message } from 'src/shared/types'

const SECTION_SEPARATOR = '\n\n'

export function combineSystemPromptStack(parts: Array<string | undefined | null>): string {
  return parts
    .map((part) => (part || '').trim())
    .filter(Boolean)
    .join(SECTION_SEPARATOR)
}

export function buildSystemPromptMessage(parts: Array<string | undefined | null>): Message | undefined {
  const text = combineSystemPromptStack(parts)
  if (!text) {
    return undefined
  }
  return createMessage('system', text)
}
