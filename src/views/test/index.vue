<template>
  <!-- 测试路由 -->
  <div class="min-h-screen bg-bg-1">
    <H5Header title="测试" />
    <div class="mx-3.5 mt-3.5 rounded-lg bg-bg-2 p-3 text-xs text-text-1">
      <p class="break-all">套壳入口网址：{{ entryUrl || '未记录，请重新打开套壳' }}</p>
      <p class="mt-1">版本：011</p>
      <p class="mt-1">系统：{{ deviceSystem }}</p>
      <p class="mt-1">设备类型：{{ deviceType }}</p>
      <p class="mt-1">设备型号：{{ deviceModel }}</p>
      <p class="mt-1">套壳识别：{{ appShellPlatform }}</p>
      <p class="mt-1 break-all">User-Agent：{{ userAgent }}</p>
      <p v-if="appShellTopOffset" class="mt-1">
        {{ appShellTopOffset.platform === 'ios' ? 'iOS' : '安卓' }}顶部距离：{{
          appShellTopOffset.value
        }}
      </p>
    </div>

    <div class="mx-3.5 mt-3.5 rounded-lg bg-bg-2 p-3 text-xs text-text-1">
      <p class="font-bold">个人中心布局（单位：CSS px）</p>
      <template v-if="layoutDiagnostics.personalCenter">
        <p class="mt-1">
          用户信息底部到 VIP 卡片顶部：{{ layoutDiagnostics.personalCenter.userInfoToVip }}px
        </p>
        <p class="mt-1">
          固定头部底部到 VIP 卡片顶部：{{ layoutDiagnostics.personalCenter.headerToVip }}px
        </p>
        <pre class="mt-1 whitespace-pre-wrap break-all">{{
          formatDiagnostic(layoutDiagnostics.personalCenter)
        }}</pre>
      </template>
      <p v-else class="mt-1">请先在套壳中打开个人中心，再进入测试页。</p>
    </div>

    <div class="mx-3.5 mt-3.5 rounded-lg bg-bg-2 p-3 text-xs text-text-1">
      <p class="font-bold">弹窗遮罩位置和层级（单位：CSS px）</p>
      <p class="mt-1">请分别打开侧边栏语言弹窗和投注记录筛选弹窗，再返回测试页。</p>
      <p class="mt-2 font-bold">侧边栏语言弹窗</p>
      <pre class="mt-1 whitespace-pre-wrap break-all">{{
        formatDiagnostic(layoutDiagnostics.languageMask)
      }}</pre>
      <p class="mt-2 font-bold">投注记录筛选弹窗</p>
      <pre class="mt-1 whitespace-pre-wrap break-all">{{
        formatDiagnostic(layoutDiagnostics.filterMask)
      }}</pre>
    </div>

    <div class="mx-3.5 my-3.5 rounded-lg bg-bg-2 p-3 text-xs text-text-1">
      <p class="font-bold">/sy/dlicgh 本次返回的 site 数组</p>
      <p class="mt-1">请求渠道：{{ siteRequestChannel }}</p>
      <p v-if="siteResponseCode" class="mt-1">响应代码：{{ siteResponseCode }}</p>
      <p v-if="siteLoading" class="mt-1">正在请求…</p>
      <p v-else-if="siteError" class="mt-1">{{ siteError }}</p>
      <pre v-else class="mt-1 whitespace-pre-wrap break-all">{{ siteJson }}</pre>
      <p class="mt-2 font-bold">已保存的 site 数组</p>
      <pre class="mt-1 whitespace-pre-wrap break-all">{{ storedSiteJson }}</pre>
    </div>
  </div>
</template>

<script setup lang="ts">
import Api from '@/api'
import H5Header from '@/components/common/H5Header.vue'
import { useSiteConfigStore } from '@/stores/siteConfig'
import { getAppShellEntryUrl } from '@/utils/app-shell'
import { getRequestChannelId } from '@/utils/request'
import { readShellLayoutDiagnostics } from '@/utils/shell-layout-diagnostics'
import { computed, onActivated, onBeforeUnmount, onMounted, ref } from 'vue'

const entryUrl = ref(getAppShellEntryUrl())
const userAgent = navigator.userAgent
const isIpad =
  /iPad/i.test(userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const isIphone = /iPhone|iPod/i.test(userAgent)
const isAndroid = /Android/i.test(userAgent)
const deviceSystem = isIphone || isIpad ? 'iOS / iPadOS' : isAndroid ? 'Android' : '其他或无法识别'
const deviceType = isIpad
  ? 'iPad'
  : isIphone
    ? 'iPhone / iPod'
    : isAndroid
      ? 'Android 设备'
      : '无法识别'
const deviceModel = ref('无法识别')
const appShellPlatform = ref('未识别到套壳')
const appShellTopOffset = ref<{ platform: 'android' | 'ios'; value: string } | null>(null)
let appShellObserver: MutationObserver | undefined
const layoutDiagnostics = ref(readShellLayoutDiagnostics())
const siteConfigStore = useSiteConfigStore()
const siteData = ref<unknown>(null)
const siteLoading = ref(false)
const siteError = ref('')
const siteResponseCode = ref('')
const siteRequestChannel = document.documentElement.classList.contains('android-app-shell')
  ? '4（套壳使用 H5 站点配置）'
  : getRequestChannelId()
const siteJson = computed(() => JSON.stringify(siteData.value, null, 2))
const storedSiteJson = computed(() => JSON.stringify(siteConfigStore.config?.site ?? [], null, 2))
const formatDiagnostic = (value: unknown) => (value ? JSON.stringify(value, null, 2) : '暂无记录')

const loadSiteData = async () => {
  siteLoading.value = true
  siteError.value = ''
  try {
    const response = await Api.home.dlicgh({})
    siteResponseCode.value = String(response.code ?? '')
    siteData.value = response.result?.site ?? null
    if (!Array.isArray(response.result?.site)) siteError.value = '接口未返回 site 数组'
  } catch {
    siteError.value = 'site 数据请求失败'
  } finally {
    siteLoading.value = false
  }
}

const readDeviceModel = async () => {
  const uaData = (
    navigator as Navigator & {
      userAgentData?: { getHighEntropyValues?: (hints: string[]) => Promise<{ model?: string }> }
    }
  ).userAgentData
  try {
    const result = await uaData?.getHighEntropyValues?.(['model'])
    if (result?.model?.trim()) {
      deviceModel.value = result.model.trim()
      return
    }
  } catch {
    // 部分浏览器或 WebView 不提供设备型号。
  }
  if (isAndroid) {
    const model = /Android[^;)]*;\s*([^;)]+)/i
      .exec(userAgent)?.[1]
      ?.replace(/\s+Build\/.*/i, '')
      .trim()
    if (model && model !== 'K' && !/^wv$/i.test(model)) deviceModel.value = model
  }
}

const syncAppShellTopOffset = () => {
  const html = document.documentElement
  const value = getComputedStyle(html).getPropertyValue('--app-shell-top-safe-offset').trim()
  appShellPlatform.value = html.classList.contains('android-app-shell')
    ? html.classList.contains('ios-app-shell')
      ? 'iOS 套壳'
      : '安卓套壳'
    : '未识别到套壳'
  appShellTopOffset.value =
    html.classList.contains('android-app-shell') && Number.parseFloat(value) > 0
      ? { platform: html.classList.contains('ios-app-shell') ? 'ios' : 'android', value }
      : null
}

onMounted(() => {
  entryUrl.value = getAppShellEntryUrl()
  syncAppShellTopOffset()
  void readDeviceModel()
  layoutDiagnostics.value = readShellLayoutDiagnostics()
  void loadSiteData()
  appShellObserver = new MutationObserver(syncAppShellTopOffset)
  appShellObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class', 'style']
  })
})

onActivated(() => {
  entryUrl.value = getAppShellEntryUrl()
  syncAppShellTopOffset()
  layoutDiagnostics.value = readShellLayoutDiagnostics()
})

onBeforeUnmount(() => appShellObserver?.disconnect())
</script>
