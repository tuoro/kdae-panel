import { inject, provide, shallowRef, type InjectionKey, type Ref } from 'vue'
import type { UiFact } from '../components/ui/UiFacts.vue'

export interface DNSHeader {
  facts: Ref<UiFact[]>
  cacheBusy: Ref<boolean>
  cacheDone: Ref<string>
  openResolve?: () => void
  flushCache?: () => void
  resetEditing?: () => void
}

const dnsHeaderKey: InjectionKey<DNSHeader> = Symbol('dnsHeader')

export function provideDNSHeader(): DNSHeader {
  const header: DNSHeader = { facts: shallowRef<UiFact[]>([]), cacheBusy: shallowRef(false), cacheDone: shallowRef('') }
  provide(dnsHeaderKey, header)
  return header
}

export function injectDNSHeader(): DNSHeader {
  const header = inject(dnsHeaderKey)
  if (!header) throw new Error('DNS 页头只能在 DNS 页里用')
  return header
}
