import type { AgentApiResponse } from '@/api/interface/agent'
import { onScopeDispose, ref, shallowRef, watch } from 'vue'

export function useAgentData<T>(
  key: () => string | null,
  fetcher: () => Promise<AgentApiResponse<T>>
) {
  const data = shallowRef<T | null>(null)
  const loading = ref(false)
  const error = ref('')
  let requestId = 0
  let disposed = false
  const reload = async () => {
    const currentId = ++requestId
    data.value = null
    error.value = ''
    loading.value = key() !== null && !disposed
    if (!loading.value) return

    try {
      const response = await fetcher()
      if (currentId !== requestId || disposed) return
      if (response.code !== 'C2') throw new Error(response.message)
      data.value = response.result ?? null
    } catch (cause) {
      if (currentId === requestId && !disposed) {
        error.value = cause instanceof Error && cause.message ? cause.message : 'common.loadFailed'
      }
    } finally {
      if (currentId === requestId && !disposed) loading.value = false
    }
  }
  watch(key, reload, { immediate: true })
  onScopeDispose(() => {
    disposed = true
    requestId++
  })
  return { data, loading, error, reload }
}
