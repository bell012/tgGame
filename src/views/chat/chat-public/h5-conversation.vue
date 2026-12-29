<template>
  <div class="chat-public-h5 bg-bg-1 sm:hidden">
    <!-- 已选择会话时的对话内容层。 -->
    <div
      class="chat-public-h5-conversation inset-x-0 top-0 bottom-auto z-[60] flex flex-col bg-bg-1"
      :class="iosInnerDrawer ? 'absolute' : 'fixed overflow-hidden'"
      :style="chatViewportStyle"
    >
      <div v-if="activeConversation" class="absolute inset-0 z-[60] bg-bg-1">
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
          @claim-red-packet="pendingRedPacketMessageId = $event.id"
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

        <RedPacketClaimPopup
          v-if="pendingRedPacket"
          @close="pendingRedPacketMessageId = undefined"
          @claim="confirmRedPacketClaim"
        />

        <!-- 红包领取成功提示。 -->
        <RedPacketSuccessPopup
          v-if="isCurrentPage && redPacketSuccessAmount !== null"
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
      <div v-else class="absolute inset-0 bg-bg-1">
        <H5Header
          :fixed-top="false"
          :title="t('chatPublic.customerService')"
          disable-default-back
          @back="handleConversationBack"
        />
        <div
          class="flex flex-col items-center gap-4 p-6 text-text-2"
          :aria-busy="loadingConversation"
        >
          <span>{{
            loadingConversation ? t('common.loading') : t('chatPublic.customerServiceUnavailable')
          }}</span>
          <button
            v-if="!loadingConversation"
            type="button"
            class="rounded-lg bg-bg-2 px-4 py-2 text-text-1"
            @click="loadConversation"
          >
            {{ t('common.retry') }}
          </button>
        </div>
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
import H5Header from '@/components/common/H5Header.vue'
import { navigateTo } from '@/utils/router'
import { globalShowToast } from '@/utils/toast'
import type { AutoReplyItem } from '@/api/interface/chat'
import { useIsMobile } from '@/composables/useMediaQuery'
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import { useIosInnerDrawer } from '@/composables/useIosInnerDrawer'
import { useUserStore } from '@/stores/user'
import { storeToRefs } from 'pinia'
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { routerViewLocationKey, useRouter } from 'vue-router'
import ChatImagePreview from './components/chat-image-preview.vue'
import ChatVideoPreview from './components/chat-video-preview.vue'
import ChatSearchOverlay from './components/chat-search-overlay.vue'
import ConversationView from './components/conversation-view.vue'
import QuickIssueSheet from './components/quick-issue-sheet.vue'
import RedPacketClaimPopup from './components/red-packet-claim-popup.vue'
import RedPacketSuccessPopup from './components/red-packet-success-popup.vue'
import { useChatViewport } from './composables/use-chat-viewport'
import { useChatComposer } from './composables/use-chat-composer'
import { useChatRuntime } from './composables/use-chat-runtime'
import type { ChatMessage, QuickIssue } from './types'

const { t } = useI18n()
const router = useRouter()
const isMobile = useIsMobile()
// 抽屉覆盖列表时，RouterView 仍然渲染自己的路由，当前路由已指向上层页面。
const viewRoute = inject(routerViewLocationKey, router.currentRoute)
const isCurrentPage = computed(
  () => viewRoute.value.fullPath === router.currentRoute.value.fullPath
)
const userStore = useUserStore()
const { userInfo } = storeToRefs(userStore)
const isLoggedIn = computed(() => Boolean(userInfo.value?.traceId))
// 仅处理“以游客身份进入当前客服页后登录”的场景；已登录用户进入后切换账号不关闭页面。
const enteredAsGuest = ref(!isLoggedIn.value)
let hasClosedAfterGuestLogin = false
let disposed = false
onBeforeUnmount(() => {
  disposed = true
  leaveConversation()
})
const {
  conversations,
  messages,
  quickIssues,
  autoReplyItems,
  activeConversation,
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
  searchCurrentConversationMessages,
  locateCurrentConversationMessage,
  loadAutoReplies,
  sendTextMessage,
  retryMessage,
  pendingRedPacketMessageId,
  pendingRedPacket,
  confirmRedPacketClaim,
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
const loadingConversation = ref(false)
const { chatViewportStyle, keyboardCoveredDistance, beginKeyboardViewportSession } =
  useChatViewport()

// 游客会话的 Socket 使用 TEMP_* 身份。登录后关闭当前客服页，避免同一会话中混用游客与会员身份。
watch(isLoggedIn, loggedIn => {
  if (!enteredAsGuest.value || !loggedIn || hasClosedAfterGuestLogin) return

  hasClosedAfterGuestLogin = true
  leaveConversation()
  handleConversationBack()
})

const iosInnerDrawer = useIosInnerDrawer()
usePageScrollLock(() => isMobile.value && !iosInnerDrawer)

/** 关闭快捷问题层并清空当前分类。 */
const closeQuickIssue = () => {
  quickIssueVisible.value = false
  activeIssue.value = null
}

/** 在消息新增或切换会话后，将消息区域滚动到最底部。 */
const scrollToBottom = () => {
  nextTick(() => conversationViewRef.value?.scrollToBottom())
}

/** 只根据路由中的客服 ID 建立当前详情的会话，支持刷新和直接打开。 */
const loadConversation = async () => {
  if (loadingConversation.value || disposed || !isMobile.value || !isCurrentPage.value) return
  loadingConversation.value = true
  try {
    await initialize()
    if (disposed || !isMobile.value || !isCurrentPage.value) return
    const conversation = conversations.value.find(
      item => item.id === String(viewRoute.value.params.id)
    )
    if (!conversation) return
    await selectConversation(conversation)
    if (!disposed && isCurrentPage.value) scrollToBottom()
  } catch {
    if (!disposed && isCurrentPage.value) {
      leaveConversation()
      globalShowToast({ message: t('common.loadFailed'), type: 'fail' })
    }
  } finally {
    loadingConversation.value = false
  }
}

/** 普通进入使用历史返回；直接打开或外部进入时回到当前语言的客服列表。 */
const handleConversationBack = () => {
  if (!isCurrentPage.value) return
  const back = router.options.history.state.back
  const backRoute = typeof back === 'string' ? router.resolve(back) : null
  if (String(backRoute?.name || '').replace(/^Locale/, '') === 'chat-public') {
    router.back()
  } else {
    void navigateTo('/chat-public', { replace: true })
  }
}

/** 用户上滑至消息列表顶部时，读取当前会话更早的一页本地缓存记录。 */
const handleLoadOlderMessages = () => {
  void loadOlderMessages()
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

onMounted(() => {
  void loadConversation()
})

// 快速返回后再次前进时，抽屉实例可能尚未卸载，补齐此前取消的初始化。
watch(isCurrentPage, current => {
  if (!current) pendingRedPacketMessageId.value = undefined
  if (current && !activeConversation.value) void loadConversation()
})

/** 在缓存加载、发送或服务端推送新增消息后保持最新消息可见。 */
watch(
  () => messages.value[messages.value.length - 1]?.id,
  () => scrollToBottom()
)
</script>
