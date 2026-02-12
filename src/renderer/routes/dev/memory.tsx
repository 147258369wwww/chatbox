import {
  Badge,
  Button,
  Card,
  Container,
  Group,
  NumberInput,
  Select,
  Stack,
  Table,
  Text,
  Textarea,
  Title,
} from '@mantine/core'
import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import type { MemoryCategory, MemoryScope } from 'src/shared/types'
import {
  clearMemoryByScope,
  createMemoryItem,
  deleteMemoryItem,
  updateMemoryItem,
  useMemoryItems,
} from '@/stores/memoryStore'

export const Route = createFileRoute('/dev/memory')({
  component: MemoryDevPage,
})

function MemoryDevPage() {
  const { memoryItems, refetch } = useMemoryItems()
  const [content, setContent] = useState('')
  const [scope, setScope] = useState<MemoryScope>('session')
  const [category, setCategory] = useState<MemoryCategory>('fact')
  const [importance, setImportance] = useState<number>(0.5)
  const [confidence, setConfidence] = useState<number>(0.8)

  const sortedItems = useMemo(() => [...memoryItems].sort((a, b) => b.createdAt - a.createdAt), [memoryItems])

  const onCreate = async () => {
    if (!content.trim()) {
      return
    }
    await createMemoryItem({
      scope,
      category,
      content: content.trim(),
      importance,
      confidence,
      sourceSessionId: scope === 'session' ? 'dev-session' : undefined,
      lastUsedAt: Date.now(),
    })
    setContent('')
    await refetch()
  }

  return (
    <Container size="lg" py="xl">
      <Stack gap="lg">
        <Group justify="space-between">
          <Title order={2}>Memory CRUD Debug Panel</Title>
          <Badge>{memoryItems.length} items</Badge>
        </Group>

        <Card withBorder>
          <Stack>
            <Text fw={600}>Create Memory Item</Text>
            <Textarea
              value={content}
              onChange={(e) => setContent(e.currentTarget.value)}
              placeholder="memory content"
            />
            <Group grow>
              <Select
                label="Scope"
                value={scope}
                data={[
                  { value: 'global', label: 'global' },
                  { value: 'session', label: 'session' },
                ]}
                onChange={(value) => setScope((value as MemoryScope) || 'session')}
              />
              <Select
                label="Category"
                value={category}
                data={[
                  { value: 'preference', label: 'preference' },
                  { value: 'fact', label: 'fact' },
                  { value: 'constraint', label: 'constraint' },
                ]}
                onChange={(value) => setCategory((value as MemoryCategory) || 'fact')}
              />
            </Group>
            <Group grow>
              <NumberInput
                label="Importance"
                value={importance}
                min={0}
                max={1}
                step={0.1}
                onChange={(v) => setImportance(Number(v) || 0)}
              />
              <NumberInput
                label="Confidence"
                value={confidence}
                min={0}
                max={1}
                step={0.1}
                onChange={(v) => setConfidence(Number(v) || 0)}
              />
            </Group>
            <Group>
              <Button onClick={() => void onCreate()}>Create</Button>
              <Button variant="light" onClick={() => void refetch()}>
                Refresh
              </Button>
              <Button variant="outline" color="red" onClick={() => void clearMemoryByScope()}>
                Clear All
              </Button>
            </Group>
          </Stack>
        </Card>

        <Card withBorder>
          <Stack>
            <Text fw={600}>Memory Items</Text>
            <Table highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>content</Table.Th>
                  <Table.Th>scope</Table.Th>
                  <Table.Th>category</Table.Th>
                  <Table.Th>importance/confidence</Table.Th>
                  <Table.Th>actions</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {sortedItems.map((item) => (
                  <Table.Tr key={item.id}>
                    <Table.Td>{item.content}</Table.Td>
                    <Table.Td>{item.scope}</Table.Td>
                    <Table.Td>{item.category}</Table.Td>
                    <Table.Td>
                      {item.importance} / {item.confidence}
                    </Table.Td>
                    <Table.Td>
                      <Group gap="xs">
                        <Button
                          size="xs"
                          variant="light"
                          onClick={() =>
                            void updateMemoryItem(item.id, {
                              lastUsedAt: Date.now(),
                              confidence: Math.min(1, item.confidence + 0.1),
                            })
                          }
                        >
                          touch
                        </Button>
                        <Button size="xs" color="red" variant="subtle" onClick={() => void deleteMemoryItem(item.id)}>
                          delete
                        </Button>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                ))}
                {sortedItems.length === 0 && (
                  <Table.Tr>
                    <Table.Td colSpan={5}>
                      <Text c="dimmed" ta="center">
                        no memory items
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                )}
              </Table.Tbody>
            </Table>
          </Stack>
        </Card>
      </Stack>
    </Container>
  )
}
