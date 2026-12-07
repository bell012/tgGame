<template>
  <div
    ref="listPageRef"
    class="chat-public-h5 flex flex-col bg-bg-1 sm:hidden"
    :style="activeConversation ? { minHeight: `${listPageHeight}px` } : undefined"
  >
    <!-- 列表保持文档流，与对话固定层使用独立节点，避免 Safari 残留裁切。 -->
    <div
      v-if="!activeConversation"
      class="relative flex min-h-[calc(100svh-var(--mobile-bottom-tab-space))] flex-col"
    >
      <!-- 客服列表头部。 -->
      <header
        class="chat-public-h5-list-header fixed inset-x-0 top-0 z-10 flex h-[49px] items-center bg-bg-2 px-[10px]"
      >
        <button
          type="button"
          class="flex size-[33px] items-center justify-center rounded-[8px] bg-opacity-6"
          @click="handleListBack"
        >
          <ArrowLeftIcon class="size-[14px] text-text-1" />
        </button>
        <h1 class="min-w-0 flex-1 text-center text-[16px] font-bold leading-[19px] text-text-1">
          {{ t('chatPublic.customerServiceList') }}
        </h1>
        <span class="size-[33px] shrink-0" />
      </header>
      <div class="h5-header-spacer h-[49px] shrink-0" aria-hidden="true" />
      <ConversationList
        document-scroll
        :polling="isCurrentPage"
        :conversations="conversations"
        :loading="loadingConversations"
        @refresh="loadConversations({ silent: true })"
        @select="handleConversationSelect"
      />
    </div>

    <!-- 已选择会话时的对话内容层。 -->
    <div
      v-else
      class="chat-public-h5-conversation fixed inset-x-0 top-0 bottom-auto z-[60] flex flex-col overflow-hidden bg-bg-1"
      :style="chatViewportStyle"
    >
      <div class="absolute inset-0 z-[60] bg-bg-1">
        <!-- 当前客服的会话内容。 -->
        <ConversationView
          ref="conversationViewRef"
          :conversation="activeConversation"
          :messages="messages"
          :issues="quickIssues"
          :claimed-red-packet-ids="claimedRedPacketIds"
          :has-more-cached-messages="hasMoreCachedMessages"
          :loading-older-messages="loadingOlderMessages"
          :red-packet-claiming-message-ids="redPacketClaimingMessageIds"
          :uploading-media="uploadingImage"
          :highlight-message-id="highlightMessageId"
          :highlight-keyword="highlightKeyword"
          :mode="mode"
          :draft="draft"
          :reply-target="replyTarget"
          :keyboard-covered-distance="keyboardCoveredDistance"
          @back="handleConversationBack"
          @search="searchVisible = true"
          @reply="startReply"
          @claim-red-packet="handleRedPacketClaim"
          @view-claimed-red-packet="handleViewClaimedRedPacket"
          @load-older="handleLoadOlderMessages"
          @issue="handleIssueSelect"
          @retry="handleRetryMessage"
          @update:draft="setDraft"
          @send="handleSend"
          @emoji="toggleEmoji"
          @emoji-close="handleEmojiPanelClose"
          @media="toggleMedia"
          @composer-keyboard-intent="beginKeyboardViewportSession(true)"
          @composer-focus="handleComposerFocus"
          @composer-interact="closeQuickIssue"
          @cancel-reply="cancelReply"
          @emoji-select="handleEmojiSelect"
          @emoji-delete="handleEmojiDelete"
          @photo="sendSelectedMedia"
          @camera="sendSelectedMedia"
          @view-image="openImageViewer"
          @view-video="openVideoViewer"
        />

        <!-- 红包领取成功提示。 -->
        <RedPacketSuccessPopup
          v-if="redPacketSuccessAmount !== null"
          :amount="redPacketSuccessAmount"
          :currency="redPacketSuccessCurrency"
          @close="closeRedPacketSuccess"
        />

        <!-- 会话页内触发的快捷问题弹层。 -->
        <QuickIssueSheet
          :visible="quickIssueVisible"
          :active-issue="activeIssue"
          :items="autoReplyItems"
          :loading="loadingAutoReplies"
          @close="quickIssueVisible = false"
          @send="handleQuickIssueSend"
        />
      </div>
    </div>

    <!-- 消息搜索覆盖层。 -->
    <ChatSearchOverlay
      v-if="searchVisible"
      :conversation="activeConversation"
      :search-messages="searchCurrentConversationMessages"
      @close="searchVisible = false"
      @locate="handleSearchLocate"
    />
    <!-- 图片预览覆盖层。 -->
    <ChatImagePreview
      v-if="previewImage || pendingMediaFiles.length"
      :src="previewImage"
      :media-files="pendingMediaFiles"
      :mode="previewMode"
      @close="closeImagePreview"
      @remove="removePendingMedia"
      @send="sendPendingMedia"
    />
    <!-- H5 视频预览覆盖层。 -->
    <ChatVideoPreview v-if="previewVideo" :src="previewVideo" @close="previewVideo = ''" />
  </div>
</template>

<script setup lang="ts">
import ArrowLeftIcon from '@/static/svg/arrow_left.svg?component'
import type { AutoReplyItem } from '@/api/interface/chat'
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import { useUserStore } from '@/stores/user'
import { storeToRefs } from 'pinia'
import {
  computed,
  inject,
  nextTick,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  ref,
  watch
} from 'vue'
import { useI18n } from 'vue-i18n'
import { routerViewLocationKey, useRouter } from 'vue-router'
import ChatImagePreview from './components/chat-image-preview.vue'
import ChatVideoPreview from './components/chat-video-preview.vue'
import ChatSearchOverlay from './components/chat-search-overlay.vue'
import ConversationList from './components/conversation-list.vue'
import ConversationView from './components/conversation-view.vue'
import QuickIssueSheet from './components/quick-issue-sheet.vue'
import RedPacketSuccessPopup from './components/red-packet-success-popup.vue'
import { useChatComposer } from './composables/use-chat-composer'
import { useChatRuntime } from './composables/use-chat-runtime'
import type { ChatMessage, ConversationItem, QuickIssue } from './types'

const { t } = useI18n()
const router = useRouter()
// 抽屉覆盖列表时，RouterView 仍然渲染自己的路由，当前路由已指向上层页面。
const viewRoute = inject(routerViewLocationKey, router.currentRoute)
const pageActive = ref(true)
const isCurrentPage = computed(
  () => pageActive.value && viewRoute.value.fullPath === router.currentRoute.value.fullPath
)
const userStore = useUserStore()
const { userInfo } = storeToRefs(userStore)
const isLoggedIn = computed(() => Boolean(userInfo.value?.traceId))
// 仅处理“以游客身份进入当前客服页后登录”的场景；已登录用户进入后切换账号不关闭页面。
const enteredAsGuest = ref(!isLoggedIn.value)
let hasClosedAfterGuestLogin = false
const {
  conversations,
  messages,
  quickIssues,
  autoReplyItems,
  activeConversation,
  loadingConversations,
  loadingAutoReplies,
  uploadingImage,
  redPacketClaimingMessageIds,
  claimedRedPacketIds,
  redPacketSuccessAmount,
  redPacketSuccessCurrency,
  hasMoreCachedMessages,
  loadingOlderMessages,
  initialize,
  selectConversation,
  leaveConversation,
  loadOlderMessages,
  loadConversations,
  searchCurrentConversationMessages,
  locateCurrentConversationMessage,
  loadAutoReplies,
  sendTextMessage,
  retryMessage,
  claimRedPacket,
  viewClaimedRedPacket,
  closeRedPacketSuccess,
  sendAutoReplyMessage,
  sendMediaFile
} = useChatRuntime()
const {
  draft,
  mode,
  replyTarget,
  setDraft,
  toggleEmoji,
  toggleMedia,
  startReply,
  cancelReply,
  resetAfterSend
} = useChatComposer()

const quickIssueVisible = ref(false)
const activeIssue = ref<QuickIssue | null>(null)
const searchVisible = ref(false)
const highlightMessageId = ref('')
const highlightKeyword = ref('')
const previewImage = ref('')
const previewMode = ref<'compose' | 'viewer'>('viewer')
const pendingMediaFiles = ref<File[]>([])
const previewVideo = ref('')
const conversationViewRef = ref<InstanceType<typeof ConversationView> | null>(null)
const listPageRef = ref<HTMLElement | null>(null)
const listPageHeight = ref(0)
const visualViewportHeight = ref<number | null>(null)
const layoutViewportHeight = ref<number | null>(null)
const layoutViewportWidth = ref<number | null>(null)
const visualViewportOffsetTop = ref(0)
const keyboardViewportBaselineHeight = ref<number | null>(null)
const keyboardViewportBaselineBottom = ref<number | null>(null)
const keyboardLayoutBaselineHeight = ref<number | null>(null)
const hasObservedKeyboardViewportCover = ref(false)
let visualViewportFrame: number | null = null

const getVisualViewportBottom = (viewport: VisualViewport) =>
  Math.max(0, viewport.offsetTop) + viewport.height

/**
 * iOS/Android 软键盘不一定会缩小 layout viewport。让固定容器覆盖可视视口，
 * 保持 Header 在可见区域顶部，输入框在键盘上沿。
 */
const syncVisualViewport = () => {
  const viewport = window.visualViewport
  // 用布局视口宽度识别横竖屏切换；可视视口宽度也会随 Safari 缩放而变化。
  const width = document.documentElement.clientWidth
  const orientationChanged =
    layoutViewportWidth.value !== null && Math.abs(width - layoutViewportWidth.value) > 1

  if (orientationChanged) {
    keyboardViewportBaselineHeight.value = null
    keyboardViewportBaselineBottom.value = null
    keyboardLayoutBaselineHeight.value = null
    hasObservedKeyboardViewportCover.value = false
  }

  layoutViewportWidth.value = width
  layoutViewportHeight.value = window.innerHeight
  visualViewportHeight.value = viewport?.height ?? null
  visualViewportOffsetTop.value = viewport?.offsetTop ?? 0

  if (keyboardCoveredDistance.value > 1) {
    hasObservedKeyboardViewportCover.value = true
  } else if (hasObservedKeyboardViewportCover.value) {
    // 视觉视口和布局视口均恢复后才结束跟踪，避免 offsetTop 上移误判为收键盘。
    keyboardViewportBaselineHeight.value = null
    keyboardViewportBaselineBottom.value = null
    keyboardLayoutBaselineHeight.value = null
    hasObservedKeyboardViewportCover.value = false
  }
}

/** 将同一帧内的 resize / scroll 合并，避免视口和安全区分两次重排。 */
const scheduleVisualViewportSync = () => {
  if (visualViewportFrame !== null) return

  visualViewportFrame = window.requestAnimationFrame(() => {
    visualViewportFrame = null
    syncVisualViewport()
  })
}

/** 聚焦时锁定本轮键盘弹出前的视口尺寸。 */
const beginKeyboardViewportSession = (resetBaseline = false) => {
  const viewport = window.visualViewport

  // 已经处于展开状态时不可改写基线，否则会让安全区重新出现。
  if (hasObservedKeyboardViewportCover.value) return
  // pointerdown 已先记录基线时，后续 focus 只能作为兜底，不能覆盖首帧位置。
  if (!resetBaseline && keyboardLayoutBaselineHeight.value !== null) return

  // focus 可能晚于首个 viewport 事件；保留上一次同步到的键盘前尺寸。
  keyboardViewportBaselineHeight.value = viewport
    ? Math.max(viewport.height, visualViewportHeight.value ?? 0)
    : null
  keyboardViewportBaselineBottom.value = viewport
    ? Math.max(
        getVisualViewportBottom(viewport),
        visualViewportOffsetTop.value + (visualViewportHeight.value ?? 0)
      )
    : null
  keyboardLayoutBaselineHeight.value = Math.max(window.innerHeight, layoutViewportHeight.value ?? 0)
  hasObservedKeyboardViewportCover.value = false
}

const keyboardCoveredDistance = computed(() => {
  const visualHeightDrop =
    keyboardViewportBaselineHeight.value !== null && visualViewportHeight.value !== null
      ? keyboardViewportBaselineHeight.value - visualViewportHeight.value
      : 0
  const visualBottomDrop =
    keyboardViewportBaselineBottom.value !== null && visualViewportHeight.value !== null
      ? keyboardViewportBaselineBottom.value -
        (Math.max(0, visualViewportOffsetTop.value) + visualViewportHeight.value)
      : 0
  const layoutHeightDrop =
    keyboardLayoutBaselineHeight.value !== null && layoutViewportHeight.value !== null
      ? keyboardLayoutBaselineHeight.value - layoutViewportHeight.value
      : 0

  return Math.max(0, visualHeightDrop, visualBottomDrop, layoutHeightDrop)
})

const chatViewportStyle = computed(() => {
  const visualHeight = visualViewportHeight.value
  const layoutHeight = layoutViewportHeight.value

  // 某些 WebView 只更新 innerHeight；此时用布局视口定位输入框和安全区。
  if (layoutHeight !== null && (visualHeight === null || layoutHeight + 1 < visualHeight)) {
    return { top: '0px', height: `${layoutHeight}px` }
  }

  return visualHeight !== null
    ? { top: `${Math.max(0, visualViewportOffsetTop.value)}px`, height: `${visualHeight}px` }
    : { height: '100%' }
})

// 游客会话的 Socket 使用 TEMP_* 身份。登录后关闭当前客服页，避免同一会话中混用游客与会员身份。
watch(isLoggedIn, loggedIn => {
  if (!enteredAsGuest.value || !loggedIn || hasClosedAfterGuestLogin) return

  hasClosedAfterGuestLogin = true
  leaveConversation()
  router.back()
})

// 会话层是固定覆盖页。锁住底层文档，避免 iOS 为聚焦输入框滚动首页/路由背景；
// 未启用 preventTouchMove，MessageList 仍保留自己的原生纵向滚动。
usePageScrollLock(() => Boolean(activeConversation.value))

/** 关闭快捷问题层并清空当前分类。 */
const closeQuickIssue = () => {
  quickIssueVisible.value = false
  activeIssue.value = null
}

/** 在消息新增或切换会话后，将消息区域滚动到最底部。 */
const scrollToBottom = () => {
  nextTick(() => conversationViewRef.value?.scrollToBottom())
}

/** 从客服列表返回上一个页面。 */
const handleListBack = () => {
  router.back()
}

/** 选择客服会话，读取本地消息缓存并建立当前客服的 Socket 连接。 */
const handleConversationSelect = async (conversation: ConversationItem) => {
  // 会话仍为固定层；保留列表的文档高度，让公共锁能原位恢复列表滚动。
  listPageHeight.value = listPageRef.value?.offsetHeight ?? 0
  highlightMessageId.value = ''
  highlightKeyword.value = ''
  await selectConversation(conversation)
  scrollToBottom()
}

/** 退出当前会话，清理仅属于会话页的临时交互状态。 */
const handleConversationBack = async () => {
  await leaveConversation()
  // 保留已有列表并在后台刷新，返回列表时不重新显示骨架屏。
  await loadConversations({ silent: true })
  highlightMessageId.value = ''
  highlightKeyword.value = ''
  quickIssueVisible.value = false
  activeIssue.value = null
  resetAfterSend()
}

/** 用户上滑至消息列表顶部时，读取当前会话更早的一页本地缓存记录。 */
const handleLoadOlderMessages = () => {
  void loadOlderMessages()
}

/** 领取当前点击的客服红包，并在接口成功后显示领取结果。 */
const handleRedPacketClaim = (message: ChatMessage) => {
  void claimRedPacket(message)
}

/** 点击会员右侧已领取红包时，仅回看领取结果，不重复调用领取接口。 */
const handleViewClaimedRedPacket = (message: ChatMessage) => {
  viewClaimedRedPacket(message)
}

/** 重新发送当前会话中连接失败的消息。 */
const handleRetryMessage = (message: ChatMessage) => {
  retryMessage(message)
}

/** 查看会话中的图片消息。 */
const openImageViewer = (message: ChatMessage) => {
  if (!message.image) return
  pendingMediaFiles.value = []
  previewMode.value = 'viewer'
  previewImage.value = message.image
}

/** 打开 H5 会话中的视频消息预览页。 */
const openVideoViewer = (message: ChatMessage) => {
  if (!message.video) return
  previewVideo.value = message.video
}

/** 关闭图片预览并恢复当前会话。 */
const closeImagePreview = () => {
  previewImage.value = ''
  pendingMediaFiles.value = []
  mode.value = 'idle'
}

/** 暂时跳过发送前预览：相册或相机选中媒体后立即依次上传发送。 */
const sendSelectedMedia = async (files: File[]) => {
  mode.value = 'idle'
  for (const file of files.slice(0, 9)) {
    await sendMediaFile(file)
  }
  scrollToBottom()
}

/** 从待发送媒体列表中移除用户取消的文件。 */
const removePendingMedia = (index: number) => {
  pendingMediaFiles.value = pendingMediaFiles.value.filter((_, itemIndex) => itemIndex !== index)
  if (!pendingMediaFiles.value.length) closeImagePreview()
}

/** 依次上传并发送用户确认的图片或视频，保证消息显示顺序与选择顺序一致。 */
const sendPendingMedia = async () => {
  const files = [...pendingMediaFiles.value]
  closeImagePreview()
  for (const file of files) {
    await sendMediaFile(file)
  }
  scrollToBottom()
}

/** 从搜索结果返回会话并定位到当前消息区域。 */
const handleSearchLocate = async (messageId: string, keyword: string) => {
  const located = await locateCurrentConversationMessage(messageId)
  searchVisible.value = false
  if (located) {
    highlightMessageId.value = messageId
    highlightKeyword.value = keyword
    await nextTick()
    conversationViewRef.value?.scrollToMessage(messageId)
  }
}

/** 打开所选自动回复分类，并请求其对应的后台问题列表。 */
const handleIssueSelect = async (issue: QuickIssue) => {
  mode.value = 'idle'
  activeIssue.value = issue
  quickIssueVisible.value = true
  await loadAutoReplies(issue)
}

/** 发送自动回复请求，并等待服务端推送 autoReplyResp 内容。 */
const handleQuickIssueSend = (item: AutoReplyItem) => {
  if (sendAutoReplyMessage(item)) {
    quickIssueVisible.value = false
    activeIssue.value = null
  }
  scrollToBottom()
}

/** 发送输入框草稿，并在发送后重置编辑器状态。 */
const handleSend = () => {
  if (!draft.value.trim()) return
  sendTextMessage(draft.value, replyTarget.value)
  resetAfterSend()
  scrollToBottom()
}

/** 将选中的表情追加到当前输入草稿中。 */
const handleEmojiSelect = (emoji: string) => {
  setDraft(`${draft.value}${emoji}`)
  mode.value = 'emoji'
}

/** 按 Unicode 字符删除草稿末尾的一个表情或文字。 */
const handleEmojiDelete = () => {
  setDraft(Array.from(draft.value).slice(0, -1).join(''))
  mode.value = 'emoji'
}

/** 点击表情面板以外的区域时收起面板，保留当前草稿内容。 */
const handleEmojiPanelClose = () => {
  if (mode.value === 'emoji') {
    mode.value = draft.value.trim() ? 'typing' : 'idle'
  }
}

/** 用户点回输入框时，收起与软键盘互斥的功能面板。 */
const handleComposerFocus = () => {
  beginKeyboardViewportSession()
  closeQuickIssue()
  if (mode.value === 'emoji' || mode.value === 'media') {
    mode.value = draft.value.trim() ? 'typing' : 'idle'
  }
}

/** 首次进入客服页时并行请求在线客服和自动回复分类。 */
onMounted(() => {
  syncVisualViewport()
  window.visualViewport?.addEventListener('resize', scheduleVisualViewportSync)
  window.visualViewport?.addEventListener('scroll', scheduleVisualViewportSync)
  window.addEventListener('resize', scheduleVisualViewportSync)
  void initialize()
})

onBeforeUnmount(() => {
  if (visualViewportFrame !== null) {
    window.cancelAnimationFrame(visualViewportFrame)
  }
  window.visualViewport?.removeEventListener('resize', scheduleVisualViewportSync)
  window.visualViewport?.removeEventListener('scroll', scheduleVisualViewportSync)
  window.removeEventListener('resize', scheduleVisualViewportSync)
})

// 再次进入时先展示已缓存的客服列表，后台静默更新，避免整页重新显示加载占位。
let hasActivated = false
onActivated(() => {
  pageActive.value = true
  if (hasActivated && isCurrentPage.value) {
    void loadConversations({ silent: true })
  }
  hasActivated = true
})

onDeactivated(() => {
  pageActive.value = false
  // 页面进入缓存也要结束当前会话，提交已读并断开 Socket、心跳，避免后台持续运行。
  leaveConversation()
  closeRedPacketSuccess()
  closeQuickIssue()
  searchVisible.value = false
  closeImagePreview()
  previewVideo.value = ''
  resetAfterSend()
})

/** 在缓存加载、发送或服务端推送新增消息后保持最新消息可见。 */
watch(
  () => messages.value[messages.value.length - 1]?.id,
  () => scrollToBottom()
)
</script>

<style scoped>
/* 列表底栏由布局层承载；固定会话展开时不显示底栏，返回列表后恢复。 */
:global(body:has(.chat-public-h5-conversation) .bottom-tab-bar) {
  visibility: hidden;
}
</style>
