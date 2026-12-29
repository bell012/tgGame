import { computed, ref, shallowRef, watch, type Ref } from 'vue'
import { useLocaleStore } from '@/stores/locale'
import { useSiteConfigStore } from '@/stores/siteConfig'
import { useUserStore } from '@/stores/user'
import { homePopVisitState } from '@/utils/homePopVisit'
import {
  fetchHomePromotionEntries,
  type HomePromotionEntry
} from '@/views/activity/promotions/shared'

const closedVisit = ref('')

export function useHomeFloatingPromotions(isMobile: Readonly<Ref<boolean>>) {
  const site = useSiteConfigStore()
  const locale = useLocaleStore()
  const user = useUserStore()
  const entries = shallowRef<HomePromotionEntry[]>([])
  const failedImages = ref(new Set<string>())
  const items = computed(() => {
    if (!homePopVisitState.isHome || closedVisit.value === homePopVisitState.id) return []
    return entries.value.filter(entry => !failedImages.value.has(entry.imageUrl))
  })

  watch(
    [
      () => homePopVisitState.isHome,
      () => homePopVisitState.id,
      () => site.isInitialized,
      () => locale.currentLanguage,
      () => user.userInfo?.traceId,
      isMobile
    ],
    async ([isHome, visit, isReady], _, onCleanup) => {
      let current = true
      onCleanup(() => {
        current = false
      })
      entries.value = []
      failedImages.value.clear()
      if (!isHome || !visit || !isReady || closedVisit.value === visit) return

      const promotions = await fetchHomePromotionEntries(
        () => current && closedVisit.value !== visit
      )
      if (current) entries.value = promotions
    },
    { immediate: true }
  )

  return {
    items,
    close: () => {
      closedVisit.value = homePopVisitState.id
    },
    markImageFailed: (url: string) => failedImages.value.add(url)
  }
}
