<template>
  <!-- 各游戏共用的聊天列表容器。 -->
  <section
    class="relative h-full min-h-0 overflow-hidden text-[13px] leading-[1.35] text-text-1"
    aria-label="Game chat"
  >
    <!-- 仅本次页面会话的消息可以滚动。 -->
    <div
      ref="messageList"
      class="absolute inset-x-0 top-0 bottom-[21px] overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      @scroll="updateScrollPosition"
      @wheel="stopFollowing"
      @touchstart="stopFollowing"
      @pointerdown="stopFollowing"
      @keydown="stopFollowing"
    >
      <!-- 游戏决定每种消息的具体渲染方式。 -->
      <div class="flex min-h-full flex-col items-start gap-1.5 pt-3">
        <template v-for="message in messages" :key="message.id">
          <slot :message="message" />
        </template>
      </div>
    </div>
    <!-- 游戏自行提供渐隐蒙层与返回底部的按钮。 -->
    <slot
      name="overlay"
      :scroll-to-bottom="scrollToBottom"
      :scrolled-from-top="scrolledFromTop"
      :at-bottom="atBottom"
      :unread-count="unreadCount"
    />
  </section>
</template>

<script setup lang="ts" generic="T extends GameChatItem">
import type { GameChatItem } from '@/composables/useGameChatFeed'
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps<{ messages: T[]; scrollRequest?: number }>()
defineSlots<{
  default(props: { message: T }): unknown
  overlay(props: {
    scrollToBottom: () => void
    scrolledFromTop: boolean
    atBottom: boolean
    unreadCount: number
  }): unknown
}>()

const messageList = ref<HTMLElement | null>(null)
const atBottom = ref(true)
const scrolledFromTop = ref(false)
const unreadCount = ref(0)
let followFrame = 0
let initialized = false

function stopFollowing() {
  if (followFrame) cancelAnimationFrame(followFrame)
  followFrame = 0
  updateScrollPosition()
}

/** 滚动到最新消息。 */
function scrollToBottom() {
  stopFollowing()
  if (messageList.value) messageList.value.scrollTop = messageList.value.scrollHeight
  atBottom.value = true
  unreadCount.value = 0
  updateScrollPosition()
}

/** 逐帧追随底部，新消息会更新目标位置，不排队播放动画。 */
function followBottom() {
  const list = messageList.value
  if (!list) return
  if (followFrame) cancelAnimationFrame(followFrame)
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    scrollToBottom()
    return
  }
  const start = list.scrollTop
  const startedAt = performance.now()
  const duration = 260
  const step = (now: number) => {
    const progress = Math.min((now - startedAt) / duration, 1)
    const eased = 1 - (1 - progress) ** 3
    const bottom = Math.max(0, list.scrollHeight - list.clientHeight)
    list.scrollTop = start + (bottom - start) * eased
    if (progress < 1) followFrame = requestAnimationFrame(step)
    else {
      followFrame = 0
      list.scrollTop = bottom
      updateScrollPosition()
    }
  }
  followFrame = requestAnimationFrame(step)
}

/** 记录用户是否正在查看列表底部。 */
function updateScrollPosition() {
  const list = messageList.value
  if (list) {
    if (!followFrame) {
      atBottom.value = list.scrollHeight - list.scrollTop - list.clientHeight < 12
      if (atBottom.value) unreadCount.value = 0
    }
    scrolledFromTop.value = list.scrollTop > 1
  }
}

/** 只有原本位于底部时才跟随新消息。 */
async function syncMessagesScroll() {
  const shouldFollow = atBottom.value || !!followFrame
  await nextTick()
  if (shouldFollow) followBottom()
}

/** 首次取得消息时滑到最新一条。 */
async function initializeScroll() {
  await nextTick()
  if (!initialized && props.messages.length) {
    initialized = true
    followBottom()
  }
}

watch(
  () => props.messages,
  async (messages, previousMessages) => {
    if (!messages.length) {
      stopFollowing()
      initialized = false
      unreadCount.value = 0
      atBottom.value = true
      scrolledFromTop.value = false
      if (messageList.value) messageList.value.scrollTop = 0
      return
    }
    if (!initialized && messages.length) {
      initialized = true
      await nextTick()
      followBottom()
      return
    }
    const newest = messages[messages.length - 1]
    const previousNewest = previousMessages?.[previousMessages.length - 1]
    const previousIds = new Set(previousMessages?.map(message => message.id))
    const newCount = messages.filter(
      message =>
        !previousIds.has(message.id) && message.source !== 'http' && message.kind !== 'NOTICE'
    ).length
    if (!atBottom.value && !followFrame) unreadCount.value += newCount
    // 已有消息未增加时保留阅读位置；新增消息只在原本位于底部时跟随。
    if (!previousNewest || !newest || newest.id === previousNewest.id) {
      await nextTick()
      updateScrollPosition()
      return
    }
    await syncMessagesScroll()
  }
)
onMounted(initializeScroll)
onBeforeUnmount(stopFollowing)
watch(
  () => props.scrollRequest,
  async (next, previous) => {
    if (!next || next === previous) return
    await nextTick()
    scrollToBottom()
  }
)
</script>
