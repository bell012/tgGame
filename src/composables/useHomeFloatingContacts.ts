import Api from '@/api'
import type { HomeFloatingItem } from '@/api/interface/home.interface'
import { useSiteConfigStore } from '@/stores/siteConfig'
import { getGameImageBaseUrl, resolveGameImageUrl } from '@/utils/image'
import { storeToRefs } from 'pinia'
import { computed, ref, watch, type Ref } from 'vue'

const MAX_VISIBLE = 3

export type HomeFloatingContactView = HomeFloatingItem & {
  iconUrl: string
  label: string
}

/** 加载首页浮窗联系入口（最多展示 3 个，按接口顺序）。 */
export function useHomeFloatingContacts(options: { enabled: Ref<boolean> }) {
  const siteConfigStore = useSiteConfigStore()
  const { isInitialized, config } = storeToRefs(siteConfigStore)

  const loading = ref(false)
  const sourceItems = ref<HomeFloatingItem[]>([])

  const items = computed<HomeFloatingContactView[]>(() => {
    // ossDomain 写入 localStorage 后需随站点配置响应式重算图标地址。
    void config.value?.baseSiteConfig
    void getGameImageBaseUrl()

    const resolved: HomeFloatingContactView[] = []

    for (const item of sourceItems.value) {
      if (resolved.length >= MAX_VISIBLE) break
      const iconUrl = resolveGameImageUrl(item.icon)
      if (!iconUrl) continue

      const label = String(item.name ?? '').trim() || 'contact'
      resolved.push({
        ...item,
        iconUrl,
        label
      })
    }

    return resolved
  })

  const refresh = async () => {
    if (!options.enabled.value) return

    try {
      loading.value = true
      const response = await Api.home.queryHomeFloating({})
      if (!response?.success || !Array.isArray(response.result)) {
        sourceItems.value = []
        return
      }
      sourceItems.value = response.result.filter(
        entry => entry && typeof entry.rowId === 'number' && Number.isFinite(entry.rowId)
      )
    } catch (error) {
      console.error(error)
      sourceItems.value = []
    } finally {
      loading.value = false
    }
  }

  watch(
    [() => options.enabled.value, isInitialized],
    ([enabled, ready]) => {
      if (!enabled) {
        sourceItems.value = []
        return
      }
      if (ready) {
        void refresh()
      }
    },
    { immediate: true }
  )

  return {
    loading,
    items,
    refresh
  }
}
