<template>
  <!-- 测试路由 -->
  <div class="min-h-screen bg-bg-1">
    <H5Header title="测试" />
    <div class="mx-3.5 mt-3.5 rounded-lg bg-bg-2 p-3 text-xs text-text-1">
      <p class="break-all">套壳入口网址：{{ entryUrl || '未记录，请重新打开套壳' }}</p>
      <p class="mt-1">版本：005</p>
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
  </div>
</template>

<script setup lang="ts">
import H5Header from '@/components/common/H5Header.vue'
import { getAppShellEntryUrl } from '@/utils/app-shell'
import { onActivated, onBeforeUnmount, onMounted, ref } from 'vue'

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
  appShellObserver = new MutationObserver(syncAppShellTopOffset)
  appShellObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class', 'style']
  })
})

onActivated(() => {
  entryUrl.value = getAppShellEntryUrl()
  syncAppShellTopOffset()
})

onBeforeUnmount(() => appShellObserver?.disconnect())
</script>
