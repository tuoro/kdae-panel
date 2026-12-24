import { describe, expect, it, vi } from 'vitest'
import { computed, effectScope, nextTick, ref } from 'vue'
import { useRuleHitFocus } from './useRuleHitFocus'

const flush = async () => { await nextTick(); await nextTick() }

describe('useRuleHitFocus', () => {
  it('只有来了新结果才清筛选，输入搜索词不会清', async () => {
    const result = ref<unknown>(null)
    const shown = ref([{ index: 0 }])
    const clear = vi.fn()
    const scope = effectScope()
    scope.run(() => useRuleHitFocus(result, computed(() => 0), computed(() => shown.value), clear))
    result.value = { trace: {}, target: {} }
    await flush()
    expect(clear).not.toHaveBeenCalled()
    shown.value = []
    await flush()
    expect(clear).not.toHaveBeenCalled()
    result.value = { trace: {}, target: {} }
    await flush()
    expect(clear).toHaveBeenCalledTimes(1)
    scope.stop()
  })
})
