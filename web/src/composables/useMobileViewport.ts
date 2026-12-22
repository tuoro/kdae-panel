import { onBeforeUnmount, onMounted, readonly, ref, type Ref } from 'vue'

/** 与 style.css 使用同一个断点默认值；可以传自己的断点宽度。 */
export function useMobileViewport(maxWidth = 860): Readonly<Ref<boolean>> {
  const query = window.matchMedia(`(max-width: ${maxWidth}px)`)
  const mobile = ref(query.matches)
  const update = (event: MediaQueryListEvent) => { mobile.value = event.matches }

  onMounted(() => query.addEventListener('change', update))
  onBeforeUnmount(() => query.removeEventListener('change', update))
  return readonly(mobile)
}
