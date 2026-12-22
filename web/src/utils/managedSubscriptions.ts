import type { ManagedSubscription, ManagedSubscriptionDefinition } from '../types/api'
import { readSection } from './daeconf'

export function managedDefinitions(items: ManagedSubscriptionDefinition[]): ManagedSubscriptionDefinition[] {
  return items
    .map(({ tag, url, userAgent }) => ({ tag, url, userAgent }))
    .sort((left, right) => left.tag.localeCompare(right.tag))
}

export function managedSnapshot(items: ManagedSubscriptionDefinition[]): string {
  return JSON.stringify(managedDefinitions(items))
}

export function managedForContent(text: string, items: ManagedSubscription[]): ManagedSubscription[] {
  const entries = readSection(text, 'subscription').entries
  return items.filter((item) => entries.some((entry) => entry.tag === item.tag && entry.value === item.localUrl))
}
