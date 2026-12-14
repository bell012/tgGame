import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useLocaleStore } from '@/stores/locale'
import { getCurrentCurrency } from '@/utils/locale'
import type { AgentChannelId } from '@/api/modules/agent'

export function useAgentContext() {
  const isMobile = useIsMobile()
  const localeStore = useLocaleStore()
  const { locale } = useI18n()
  const currencyCode = computed(() =>
    localeStore.currentCurrency && localeStore.currentCurrency !== 'none'
      ? localeStore.currentCurrency
      : getCurrentCurrency()
  )
  const channelId = computed<AgentChannelId>(() => (isMobile.value ? '4' : '3'))
  const contextKey = computed(() => `${channelId.value}:${currencyCode.value}:${locale.value}`)
  return { currencyCode, channelId, contextKey }
}
