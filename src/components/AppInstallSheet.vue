<template>
  <!-- app 下载 详情弹窗 -->
  <Teleport to="body">
    <Transition name="bottom-sheet" @after-leave="afterLeave">
      <div
        v-if="modelValue"
        class="fixed inset-0 z-[9999] flex items-end justify-center bg-mask-60-1"
        :data-ios-mask="overlayStyle ? '' : undefined"
        :style="overlayStyle"
        :class="overlayStyle && 'pb-[var(--ios-overlay-tail)]'"
        @click.self="close"
        @keydown.esc="close"
      >
        <section
          class="bottom-sheet-panel flex max-h-[85vh] min-h-[70vh] w-full flex-col overflow-hidden rounded-t-[12px] bg-bg-1 text-text-1"
          :class="
            overlayStyle && 'shadow-[0_var(--ios-overlay-tail)_0_var(--color-background-level-1)]'
          "
          role="dialog"
          aria-modal="true"
          :aria-label="t('app_install.title')"
        >
          <header class="relative flex px-[14px] py-[12px] items-center justify-center">
            <h2 class="text-[16px] font-[700] text-text-1 flex-1 text-center">
              {{ t('app_install.title') }}
            </h2>
            <button
              type="button"
              class="flex h-[28px] w-[28px] items-center justify-center rounded-[6px] bg-opacity-10"
              :aria-label="t('home_download_bar.close')"
              @click="close"
            >
              <CloseIcon class="h-2.5 w-2.5 text-icon-1" />
            </button>
          </header>

          <div
            class="overflow-y-auto px-[14px] pt-[14px] pb-[max(1.875rem,env(safe-area-inset-bottom))]"
            :class="overlayStyle && 'overscroll-contain'"
          >
            <div class="mb-[14px] flex h-[39px] rounded-[8px] bg-bg-8" role="tablist">
              <button
                v-if="supportsHomeScreen"
                type="button"
                role="tab"
                :aria-selected="activeTab === 'desktop'"
                class="flex-1 rounded-[8px] text-[12px] font-bold"
                :class="activeTab === 'desktop' ? 'bg-bg-7 text-text-1 text-[14px]' : 'text-text-2'"
                @click="activeTab = 'desktop'"
              >
                {{ t('app_install.add_to_home') }}
              </button>
              <button
                type="button"
                role="tab"
                :aria-selected="activeTab === 'download'"
                class="flex-1 rounded-[8px] text-[12px] font-bold"
                :class="
                  activeTab === 'download' ? 'bg-bg-7 text-text-1 text-[14px]' : 'text-text-2'
                "
                @click="activeTab = 'download'"
              >
                {{ t('app_install.download_app') }}
              </button>
            </div>

            <div class="flex gap-2.5">
              <div
                class="flex min-w-0 flex-1 items-center gap-[8px] rounded-[10px] bg-bg-2 p-[7px]"
              >
                <img
                  v-if="appIconUrl"
                  :src="appIconUrl"
                  :alt="siteName"
                  class="h-[30px] w-[30px] shrink-0 rounded-[12px]"
                />
                <span v-else class="h-[30px] w-[30px] shrink-0" aria-hidden="true" />
                <span class="truncate text-[15px] font-[700] text-text-1">{{ siteName }}</span>
              </div>
              <button
                type="button"
                class="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[10px] bg-theme-3"
                :aria-label="t('onlineCustomer.title')"
                @click="openCustomer"
              >
                <SupportIcon class="h-[20px] w-[20px] text-icon-1" aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              class="mt-[14px] flex h-[40px] w-full items-center justify-center gap-[10px] rounded-[8px] bg-theme-primary text-[14px] font-[700] text-text-4 disabled:opacity-50"
              :disabled="
                activeTab === 'download' &&
                (templateLoading || (!iosConfigUrl && !downloadUrl && !openShareKey))
              "
              @click="handleQuickInstall"
            >
              <DownloadIcon class="h-[20px] w-[20px] text-icon-4" aria-hidden="true" />
              {{ t('app_install.quick_install') }}
            </button>
            <p
              v-if="
                activeTab === 'download' &&
                !templateLoading &&
                !iosConfigUrl &&
                !downloadUrl &&
                !openShareKey
              "
              class="mt-2 text-[12px] text-text-2"
            >
              {{ t('app_install.download_unavailable') }}
            </p>

            <div class="mt-[14px]">
              <h3 class="mb-[8px] text-[14px] font-[700] text-text-1">
                {{
                  t(
                    platform === 'ios'
                      ? 'app_install.ios_title'
                      : platform === 'android'
                        ? 'app_install.android_title'
                        : 'app_install.title'
                  )
                }}
              </h3>
              <ol
                v-if="platform !== 'other'"
                class="list-inside list-decimal space-y-[8px] text-[12px] font-[400] text-text-1"
              >
                <li v-for="step in 4" :key="step">
                  {{ t(`app_install.${instructionKey}.step${step}`) }}
                </li>
              </ol>
            </div>

            <div
              class="mt-[20px] flex items-center gap-[7px] rounded-[10px] bg-bg-2 p-[10px] text-[12px] text-text-2"
            >
              <VerifiedIcon class="h-[16px] w-[16px] text-theme-primary" aria-hidden="true" />
              <span>{{
                t(platform === 'ios' ? 'app_install.verified_apple' : 'app_install.verified')
              }}</span>
            </div>
          </div>
        </section>
      </div>
    </Transition>
    <!-- 安装到桌面弹窗 -->
    <Transition name="bottom-sheet">
      <div
        v-if="modelValue && guideVisible"
        class="fixed inset-0 z-[10000] flex items-end justify-center bg-mask-60-1"
        :data-ios-mask="overlayStyle ? '' : undefined"
        :style="overlayStyle"
        :class="overlayStyle && 'pb-[var(--ios-overlay-tail)]'"
        @click.self="guideVisible = false"
        @keydown.esc.stop="guideVisible = false"
      >
        <section
          class="bottom-sheet-panel flex max-h-[85vh] w-full flex-col overflow-hidden rounded-t-[12px] bg-bg-1 text-text-1"
          :class="
            overlayStyle && 'shadow-[0_var(--ios-overlay-tail)_0_var(--color-background-level-1)]'
          "
          role="dialog"
          aria-modal="true"
          :aria-label="t('app_install.add_to_home')"
        >
          <header class="relative flex px-[14px] py-[12px] items-center justify-center">
            <h2 class="text-[16px] font-[700] text-text-1 flex-1 text-center">
              {{ t('app_install.add_to_home') }}
            </h2>
            <button
              type="button"
              class="flex h-[28px] w-[28px] items-center justify-center rounded-[6px] bg-opacity-10"
              :aria-label="t('home_download_bar.close')"
              @click="guideVisible = false"
            >
              <CloseIcon class="h-2.5 w-2.5 text-icon-1" />
            </button>
          </header>
          <div
            class="space-y-[20px] overflow-y-auto overscroll-contain px-[14px] pt-[10px] pb-[max(1.875rem,env(safe-area-inset-bottom))]"
          >
            <div v-for="(image, index) in guideImages" :key="image">
              <p class="mb-[8px] text-[14px] font-[700] text-theme-primary">
                {{ index + 1 }}、 {{ t(`app_install.guide_${browser}.step${index + 1}`) }}
              </p>
              <SmartImage
                :src="image"
                :alt="t(`app_install.guide_${browser}.step${index + 1}`)"
                class="block h-auto w-full rounded-[12px]"
              />
            </div>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useOnlineCustomerService } from '@/composables/useOnlineCustomerService'
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import { useIosTransitionOverlay } from '@/composables/useIosFullscreenOverlay'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useSiteConfigStore } from '@/stores/siteConfig'
import { getAppDownloadTemplatePage } from '@/api/modules/home'
import { fetchAppInfo, resolveOssUrl, updatePwaLauncherImage } from '@/utils/appLauncher'
import { getStorageLanguageCode } from '@/utils/locale'
import { getInstallAttributionUrl } from '@/utils/installAttribution'
import SmartImage from '@/components/common/SmartImage.vue'
import CloseIcon from '@/static/svg/close.svg?component'
import SupportIcon from '@/static/svg/app_download/download_icon2.svg?component'
import VerifiedIcon from '@/static/svg/app_download/download_icon3.svg?skipsvgo'
import DownloadIcon from '@/static/svg/app_download/download_icon4.svg?component'
import google1 from '@/static/img/app_download/google_1.png'
import google2 from '@/static/img/app_download/google_2.png'
import google3 from '@/static/img/app_download/google_3.png'
import google4 from '@/static/img/app_download/google_4.png'
import safari1 from '@/static/img/app_download/safari_1.png'
import safari2 from '@/static/img/app_download/safari_2.png'
import safari3 from '@/static/img/app_download/safari_3.png'
import safari4 from '@/static/img/app_download/safari_4.png'

const props = defineProps<{ modelValue: boolean; logoUrl: string; siteName: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
const { t, locale } = useI18n()
const isMobile = useIsMobile()
const siteConfigStore = useSiteConfigStore()
const { open: openOnlineCustomer } = useOnlineCustomerService()
const activeTab = ref<'desktop' | 'download'>('download')
const guideVisible = ref(false)
const iosMobileConfig = ref('')
const appIcon = ref('')
const templateLoading = ref(false)
let templateRequestId = 0

// 浏览器标识用于区分支持的安装入口，排除常见的第三方浏览器和内置 WebView。
const userAgent = typeof navigator === 'undefined' ? '' : navigator.userAgent
const platform = /iPhone|iPad|iPod/i.test(userAgent)
  ? 'ios'
  : /Android/i.test(userAgent)
    ? 'android'
    : 'other'
const isOtherBrowser =
  /Edg(?:e|A|iOS)?\/|OPR\/|OPT\/|Opera|SamsungBrowser|UCBrowser|UCWEB|FxiOS|Firefox|DuckDuckGo|Ddg|YaBrowser|Vivaldi|MiuiBrowser|HuaweiBrowser|HeyTapBrowser|OppoBrowser|Quark|QQBrowser|MicroMessenger|FBAN|FBAV|Instagram|Line\//i.test(
    userAgent
  )
// iOS 的 Chrome 和 Android 的 Chrome 共用 Google 图片，iOS Safari 使用另一组图片。
const browser = (() => {
  if (isOtherBrowser) return null
  if (platform === 'ios' && /CriOS\//i.test(userAgent)) return 'google'
  if (platform === 'ios' && /Safari\//i.test(userAgent) && /Version\//i.test(userAgent))
    return 'safari'
  if (
    platform === 'android' &&
    /Chrome\//i.test(userAgent) &&
    !/;\s*wv\)|\bwv\b|Version\/[\d.]+.*Chrome\//i.test(userAgent)
  )
    return 'google'
  return null
})()
const supportsHomeScreen = browser !== null
const guideImages =
  browser === 'safari' ? [safari1, safari2, safari3, safari4] : [google1, google2, google3, google4]

// 每次打开时默认展示可用的第一个标签，不支持安装到桌面的浏览器直接展示下载应用。
watch(
  () => props.modelValue,
  visible => {
    if (visible) activeTab.value = supportsHomeScreen ? 'desktop' : 'download'
    else guideVisible.value = false
  },
  { immediate: true }
)

// 每次打开安装弹窗时并行获取当前语言的模板和 App 信息。
watch(
  [() => props.modelValue, locale],
  ([visible, currentLocale]) => {
    const requestId = ++templateRequestId
    iosMobileConfig.value = ''
    appIcon.value = ''
    templateLoading.value = false
    if (!visible) return

    if (isMobile.value) {
      templateLoading.value = platform === 'ios'
      const templateRequest = getAppDownloadTemplatePage(
        getStorageLanguageCode(String(currentLocale))
      )
        .then(response => {
          if (
            requestId !== templateRequestId ||
            response.success === false ||
            (response.code && response.code !== 'C2')
          )
            return
          iosMobileConfig.value = response.result?.records?.[0]?.iosMobileConfig?.trim() || ''
        })
        .catch(error => console.error('[appDownloadTemplate/page] 请求失败:', error))
      if (platform === 'ios') {
        // 描述文件需要 OSS 域名；等站点配置和模板都完成后再决定是否走回退。
        void Promise.allSettled([templateRequest, siteConfigStore.initSiteConfig()]).then(() => {
          if (requestId === templateRequestId) templateLoading.value = false
        })
      }
    }
    void fetchAppInfo()
      .then(response => {
        if (
          requestId !== templateRequestId ||
          response.success === false ||
          (response.code && response.code !== 'C2')
        )
          return
        appIcon.value = response.result?.appIcon?.trim() || ''
        updatePwaLauncherImage(response.result?.h5LauncherImg, ossDomain.value)
      })
      .catch(error => console.error('[app/info] 请求失败:', error))
  },
  { immediate: true }
)
const { overlayStyle, afterLeave } = useIosTransitionOverlay(() => props.modelValue)
usePageScrollLock(() => props.modelValue && !overlayStyle.value, { preventTouchMove: true })

const instructionKey = computed(() => `${platform}_${activeTab.value}`)
const openShareKey = computed(
  () => siteConfigStore.config?.baseSiteConfig?.openSharekey?.trim() || ''
)
const ossDomain = computed(
  () => siteConfigStore.config?.baseSiteConfig?.ossDomain ?? siteConfigStore.config?.ossDomain ?? ''
)
const appIconUrl = computed(() => resolveOssUrl(appIcon.value, ossDomain.value))
const iosConfigUrl = computed(() =>
  isMobile.value && platform === 'ios' ? resolveOssUrl(iosMobileConfig.value, ossDomain.value) : ''
)
const downloadUrl = computed(() => {
  const site = siteConfigStore.config?.site?.find(item => String(item.siteLayoutId).trim() === '4')
  const path =
    (platform === 'android'
      ? site?.android_upgraded_url
      : platform === 'ios'
        ? site?.upgraded_url
        : ''
    )?.trim() || ''
  if (!path) return ''
  if (/^https?:\/\//i.test(path)) return path
  const base = String(
    siteConfigStore.config?.baseSiteConfig?.ossDomain ?? siteConfigStore.config?.ossDomain ?? ''
  ).trim()
  if (!/^https?:\/\//i.test(base)) return ''
  // 地址两端只保留一个斜杠，兼容接口返回带或不带斜杠的文件名。
  return `${base.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`
})

const close = () => emit('update:modelValue', false)
const openCustomer = () => {
  close()
  openOnlineCustomer()
}
const handleQuickInstall = () => {
  // 添加到桌面的入口始终显示当前浏览器的图文引导。
  if (activeTab.value === 'desktop') {
    if (supportsHomeScreen) guideVisible.value = true
    return
  }

  if (iosConfigUrl.value) {
    const url = iosConfigUrl.value
    close()
    window.location.assign(url)
    return
  }

  if (openShareKey.value) {
    const OpenShare = (
      window as Window & {
        OpenShare?: new (options: { appKey: string }) => { readonly wakeupOrInstall: void }
      }
    ).OpenShare

    if (OpenShare) {
      try {
        const currentUrl = window.location.href
        const preparedUrl = getInstallAttributionUrl()
        // ops.js 同步读取 location.href，读取后恢复地址栏及路由状态。
        if (preparedUrl !== currentUrl) {
          window.history.replaceState(window.history.state, '', preparedUrl)
        }
        try {
          void new OpenShare({ appKey: openShareKey.value }).wakeupOrInstall
        } finally {
          if (preparedUrl !== currentUrl) {
            window.history.replaceState(window.history.state, '', currentUrl)
          }
        }
        return
      } catch (error) {
        console.error(error)
      }
    } else {
      console.error('[OpenShare] ops.js 未加载')
    }
  }

  // 应用下载最后回退到当前设备对应的地址。
  if (!downloadUrl.value) return
  const url = downloadUrl.value
  close()
  window.location.assign(url)
}
</script>
