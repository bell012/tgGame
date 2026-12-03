import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import i18n from '@/i18n'
import {
  getLocaleFromRouteParam,
  getLanguageCode,
  getStoredLocale,
  getPersistedLocale,
  getStorageLanguageCode,
  DEFAULT_LOCALE,
  type Locale
} from '@/utils/locale'
import { switchLanguage } from '@/utils/router'
import { initGlobalDicCache } from '@/utils/global-dic'
import { useGameStore } from '@/stores/game'
import { usePromotionsStore } from '@/stores/promotions'
import type { SiteConfig } from '@/stores/siteConfig'
import { useUserStore } from '@/stores/user'
import Api from '@/api'
import { ensureApiBusinessSuccess } from '@/utils/apiBusiness'

export const useLocaleStore = defineStore('locale', () => {
  const router = useRouter()

  // 当前语言（eng、zh 或 vn）
  const currentLanguage = ref<Locale>(getStoredLocale())

  // 仅表示本次刷新已应用站点默认配置并完成语言路由切换，不从本地存储恢复。
  const isSiteDefaultsReady = ref(false)

  // 当前货币（none、USD、CNY）
  const currentCurrency = ref<string>(localStorage.getItem('currency') || 'none')

  // 同步语言
  watch(
    () => router.currentRoute.value.params.locale,
    newLocale => {
      const routeLocale = getLocaleFromRouteParam(newLocale as string | undefined)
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
    const routeLocale = getLocaleFromRouteParam(route.params.locale as string | undefined)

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

  // 将 /sy/dlicgh 返回的默认语言转换成项目内部使用的语言 code。
  const normalizeSiteDefaultLanguage = (value: unknown): Locale | null => {
    const normalizedValue = String(value ?? '').trim()
    if (!normalizedValue) {
      return null
    }

    const languageCode = getStorageLanguageCode(normalizedValue)
    return languageCode ? (languageCode as Locale) : null
  }

  // 将 /sy/dlicgh 返回的默认货币统一转换成大写币种 code。
  const normalizeSiteDefaultCurrency = (value: unknown) => {
    return String(value ?? '')
      .trim()
      .toUpperCase()
  }

  // 页面刷新初始化时，以 /sy/dlicgh 的默认语言为准；默认货币只在本地没有选择时兜底。
  // 登录用户的当前货币以后端 /acct/queryAcctInfo 返回的 currency 为准。
  const applySiteDefaults = async (siteConfig?: SiteConfig | null) => {
    const baseSiteConfig = siteConfig?.baseSiteConfig
    const defaultLanguage = normalizeSiteDefaultLanguage(baseSiteConfig?.defaultLanguageCode)
    const defaultCurrency = normalizeSiteDefaultCurrency(baseSiteConfig?.defaultCurrency)

    // 仅在用户没有保存语言时应用站点默认值；已保存的选择在刷新后继续生效。
    const hasSavedLanguage = Boolean(getPersistedLocale())
    if (defaultLanguage && !hasSavedLanguage) {
      currentLanguage.value = defaultLanguage
      i18n.global.locale.value = getLanguageCode(defaultLanguage) as Locale
      localStorage.setItem('language', defaultLanguage)
    }

    if (defaultCurrency && currentCurrency.value === 'none') {
      setCurrency(defaultCurrency)
    }

    try {
      // 公告必须等这次导航结束后才能显示，避免先弹出，再被首页重新挂载移除。
      if (defaultLanguage && !hasSavedLanguage) {
        await switchLanguage(defaultLanguage)
      }
    } catch (error) {
      console.error('applySiteDefaults language navigation failed', error)
    } finally {
      // 配置缺失或导航失败时也结束等待，允许按当前语言继续处理公告。
      isSiteDefaultsReady.value = true
    }
  }

  // 更新语言及其相关缓存；币种联动只在用户主动选择时触发。
  const applyLanguage = async (code: Locale) => {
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

  // 中文和 CNY、越南语和 VND、英语和 PHP 联动。
  const setLanguage = async (code: Locale) => {
    const currency =
      code === 'zh' ? 'CNY' : code === 'vn' ? 'VND' : code === 'eng' ? 'PHP' : undefined
    if (currency) {
      const userStore = useUserStore()
      const accountCurrency = String(
        userStore.acctInfo?.currency || userStore.userInfo?.currency || ''
      )
        .trim()
        .toUpperCase()
      if (userStore.userInfo?.traceId && accountCurrency !== currency) {
        try {
          ensureApiBusinessSuccess(await Api.user.changeWallet({ currency }))
          await userStore.refreshBalance({ force: true })
        } catch (error) {
          console.error('changeWallet failed', error)
          return
        }
      }
      setCurrency(currency)
    }
    await applyLanguage(code)
  }

  const selectCurrency = (code: string) => {
    setCurrency(code)
    const normalized = code.trim().toUpperCase()
    const language =
      normalized === 'CNY'
        ? 'zh'
        : normalized === 'VND'
          ? 'vn'
          : normalized === 'PHP'
            ? 'eng'
            : undefined
    if (language) void applyLanguage(language)
  }

  return {
    currentLanguage,
    isSiteDefaultsReady,
    currentCurrency,
    actualCurrency,
    initLanguage,
    applySiteDefaults,
    setLanguage,
    setCurrency,
    selectCurrency
  }
})
