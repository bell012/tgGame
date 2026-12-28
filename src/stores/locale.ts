import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import i18n from '@/i18n'
import {
  getLocaleFromRouteParam,
  getLocaleOptions,
  getLanguageCode,
  getStoredLocale,
  getPersistedLocale,
  getStorageLanguageCode,
  isSupportedLocale,
  DEFAULT_LOCALE,
  type Locale
} from '@/utils/locale'
import { switchLanguage } from '@/utils/router'
import { initGlobalDicCache } from '@/utils/global-dic'
import { useGameStore } from '@/stores/game'
import { usePromotionsStore } from '@/stores/promotions'
import { useSiteConfigStore } from '@/stores/siteConfig'

export const useLocaleStore = defineStore('locale', () => {
  const router = useRouter()
  const siteConfigStore = useSiteConfigStore()
  const siteDefaultLanguage = computed(() => {
    const code = String(
      siteConfigStore.config?.baseSiteConfig?.defaultLanguageCode ?? ''
    )
      .trim()
      .toLowerCase()
    return isSupportedLocale(code) ? code : undefined
  })
  const languageOptions = computed(() =>
    getLocaleOptions(
      siteConfigStore.config?.baseSiteConfig?.supportLanguageCode,
      siteDefaultLanguage.value
    )
  )

  // 当前语言
  const currentLanguage = ref<Locale>(getStoredLocale())

  // 仅表示本次刷新已应用站点默认配置并完成语言路由切换，不从本地存储恢复。
  const isSiteDefaultsReady = ref(false)

  // 当前货币（none、USD、CNY）
  const currentCurrency = ref<string>(
    localStorage.getItem('currency') || 'none'
  )
  // 记录本次会话中用户主动选择的展示币种，余额同步仍可更新账户币种。
  const selectedDisplayCurrency = ref<string>()

  // 同步语言
  watch(
    () => router.currentRoute.value.params.locale,
    newLocale => {
      const routeLocale = getLocaleFromRouteParam(
        newLocale as string | undefined
      )
      const activeLocale = routeLocale ?? DEFAULT_LOCALE
      const languageCode = getStorageLanguageCode(activeLocale) as Locale

      if (currentLanguage.value !== languageCode) {
        currentLanguage.value = languageCode
        i18n.global.locale.value = getLanguageCode(languageCode) as Locale
      }

      // 无前缀的根路径尚未确定最终语言，不能把临时英文回退值记成用户选择。
      if (routeLocale && localStorage.getItem('language') !== languageCode) {
        localStorage.setItem('language', languageCode)
      }
    },
    { immediate: true }
  )
  // 计算实际使用的货币
  const actualCurrency = computed(() => {
    return currentCurrency.value === 'none' ? 'USD' : currentCurrency.value
  })

  // 初始化语言
  const initLanguage = () => {
    const route = router.currentRoute.value
    const routeLocale = getLocaleFromRouteParam(
      route.params.locale as string | undefined
    )

    console.log('[LocaleStore] initLanguage - routeLocale:', routeLocale)

    if (routeLocale) {
      const languageCode = getStorageLanguageCode(routeLocale) as Locale
      currentLanguage.value = languageCode
      i18n.global.locale.value = getLanguageCode(languageCode) as Locale
    } else {
      const savedLanguage = getStoredLocale()
      currentLanguage.value = savedLanguage
      i18n.global.locale.value = getLanguageCode(savedLanguage) as Locale
    }

    // 站点默认语言加载前不保存临时回退语言，以便区分首次访问和用户已保存的选择。
    if (routeLocale) {
      localStorage.setItem('language', currentLanguage.value)
    }
  }

  // 将 /sy/dlicgh 返回的默认货币统一转换成大写币种 code。
  const normalizeSiteDefaultCurrency = (value: unknown) => {
    return String(value ?? '')
      .trim()
      .toUpperCase()
  }

  // 保留站点仍支持的已选语言，否则使用可用的站点默认语言或列表第一项。
  // 登录用户的当前货币以后端 /acct/queryAcctInfo 返回的 currency 为准。
  const applySiteDefaults = async () => {
    const baseSiteConfig = siteConfigStore.config?.baseSiteConfig
    const options = languageOptions.value
    const defaultLanguage = options.find(
      option => option.code === siteDefaultLanguage.value
    )?.code
    const currentEnabled = options.some(
      option => option.code === currentLanguage.value
    )
    const defaultCurrency = normalizeSiteDefaultCurrency(
      baseSiteConfig?.defaultCurrency
    )

    if (defaultCurrency && currentCurrency.value === 'none') {
      setCurrency(defaultCurrency)
    }

    try {
      // 公告必须等这次导航结束后才能显示，避免先弹出，再被首页重新挂载移除。
      if (!currentEnabled || (defaultLanguage && !getPersistedLocale())) {
        currentLanguage.value = defaultLanguage ?? options[0].code
        await switchLanguage(currentLanguage.value)
      }
    } catch (error) {
      console.error('applySiteDefaults language navigation failed', error)
    } finally {
      // 配置缺失或导航失败时也结束等待，允许按当前语言继续处理公告。
      isSiteDefaultsReady.value = true
    }
  }

  // 更新语言及其相关缓存。
  const setLanguage = async (code: Locale) => {
    if (currentLanguage.value === code) return
    currentLanguage.value = code
    const languageNavigation = switchLanguage(code)

    // 切换语言时同步刷新全局多语言字典缓存与游戏列表缓存。
    const gameStore = useGameStore()
    const promotionsStore = usePromotionsStore()

    await Promise.all([
      languageNavigation,
      initGlobalDicCache(),
      gameStore.refreshGameData(true),
      Promise.resolve(promotionsStore.syncGroupsLanguage())
    ])
  }

  // 切换货币
  const setCurrency = (code: string) => {
    currentCurrency.value = code
    localStorage.setItem('currency', code)
  }

  const selectCurrency = (code: string) => {
    selectedDisplayCurrency.value = code
    setCurrency(code)
  }

  return {
    currentLanguage,
    languageOptions,
    isSiteDefaultsReady,
    currentCurrency,
    selectedDisplayCurrency,
    actualCurrency,
    initLanguage,
    applySiteDefaults,
    setLanguage,
    setCurrency,
    selectCurrency
  }
})
