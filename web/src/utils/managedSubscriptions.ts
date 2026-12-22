import type { ManagedSubscription, ManagedSubscriptionDefinition } from '../types/api'
import { readSection } from './daeconf'

export function managedDefinitions(text: string, items: ManagedSubscription[]): ManagedSubscriptionDefinition[] {
  const entries = readSection(text, 'subscription').entries
  return items
    .filter((item) => entries.some((entry) => entry.tag === item.tag && entry.value === item.localUrl))
    .map(({ tag, url, userAgent }) => ({ tag, url, userAgent }))
}
