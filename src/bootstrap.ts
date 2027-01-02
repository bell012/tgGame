import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import { initHomePopupVisits } from './utils/homePopVisit'
import i18n from './i18n'
import App from './App.vue'
import SmartImage from '@/components/common/SmartImage.vue'
import { useThemeStore } from './stores/theme'
import { useGameStore } from './stores/game'
import { useLocaleStore } from './stores/locale'
import { useSiteConfigStore } from './stores/siteConfig'
import { useTradeMessageSyncStore } from './stores/tradeMessageSync'
import { initGlobalDicCache } from './utils/global-dic'
import { initAppShellSafeArea } from './utils/app-shell'
import { initIosAppShellForegroundRecovery } from './utils/app-shell-ios-resume'
import { startMobileMaskStatusBar } from './utils/sheetStatusBar'
import { installIOSPullToRefreshGuard } from './utils/iosPullToRefresh'
import { installIosNativeDocumentOverscroll } from './utils/iosNativeDocumentOverscroll'
import { installEdgeTouchScroll } from './utils/edgeTouchScroll'
import { installPullBounce } from './utils/pullBounce'
import { installBottomBounce } from './utils/bottomBounce'
import { installTrackpadBounceBackground } from './utils/trackpadBounceBackground'
import { fetchAppInfo, updatePwaLauncherImage } from './utils/appLauncher'
import './styles/fonts.css'
import './styles/colors.css'
import './styles/liquid-glass-tokens.css'
import './styles/main.scss'
import './style.css'
import 'vant/lib/index.css'

initAppShellSafeArea()
initIosAppShellForegroundRecovery()
const removeIosNativeDocumentOverscroll = installIosNativeDocumentOverscroll(router)
const removeIOSPullToRefreshGuard = installIOSPullToRefreshGuard()

if (import.meta.hot) {
  import.meta.hot.dispose(removeIosNativeDocumentOverscroll)
  import.meta.hot.dispose(removeIOSPullToRefreshGuard)
}

const app = createApp(App)
const pinia = createPinia()

app.component('SmartImage', SmartImage)
app.use(pinia)
const removeEdgeTouchScroll = installEdgeTouchScroll(router)
if (import.meta.hot) import.meta.hot.dispose(removeEdgeTouchScroll)
const removePullBounce = installPullBounce(router)
if (import.meta.hot) import.meta.hot.dispose(removePullBounce)
const removeBottomBounce = installBottomBounce(router)
if (import.meta.hot) import.meta.hot.dispose(removeBottomBounce)
const removeTrackpadBounceBackground = installTrackpadBounceBackground()
if (import.meta.hot) import.meta.hot.dispose(removeTrackpadBounceBackground)
initHomePopupVisits(router)
app.use(router)
app.use(i18n)

const themeStore = useThemeStore()
themeStore.initTheme()

app.mount('#app')
startMobileMaskStatusBar()

const hidePwaSplash = () => {
  const splash = document.getElementById('pwa-splash-screen')
  if (!splash) {
    return
  }

  splash.classList.add('is-hidden')
  window.setTimeout(() => splash.remove(), 220)
}

router.isReady().then(() => {
  requestAnimationFrame(hidePwaSplash)
})

// 初始化语言
router.isReady().then(async () => {
  const localeStore = useLocaleStore()
  localeStore.initLanguage()

  const siteConfigStore = useSiteConfigStore()
  const appInfoPromise = fetchAppInfo().catch(error => {
    console.error('[app/info] 请求失败:', error)
    return null
  })
  await siteConfigStore.initSiteConfig()
  void appInfoPromise.then(response => {
    if (response?.success === false || (response?.code && response.code !== 'C2')) return
    updatePwaLauncherImage(
      response?.result?.h5LauncherImg,
      siteConfigStore.config?.baseSiteConfig?.ossDomain ?? siteConfigStore.config?.ossDomain
    )
  })
  await localeStore.applySiteDefaults()

  const gameStore = useGameStore()

  // 初始化全局游戏列表缓存。
  void gameStore.ensureGameData()

  // 初始化全局多语言字典缓存。
  void initGlobalDicCache()

  const tradeMessageSyncStore = useTradeMessageSyncStore()
  tradeMessageSyncStore.init()
})
