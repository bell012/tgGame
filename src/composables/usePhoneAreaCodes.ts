import { computed } from 'vue'
import { useSiteConfigStore } from '@/stores/siteConfig'
import { getPhoneAreaCodeOptions } from '@/utils/phone-input'

export const usePhoneAreaCodes = () => {
  const siteConfigStore = useSiteConfigStore()
  const options = computed(() => {
    const config = siteConfigStore.config?.baseSiteConfig
    return getPhoneAreaCodeOptions(config?.supportCountry, config?.defaultCountry)
  })
  const ready = computed(() => siteConfigStore.isInitialized)
  const resolveAreaCode = (code?: string) =>
    options.value.find(option => option.code === code)?.code ?? options.value[0].code

  return { options, ready, resolveAreaCode }
}
