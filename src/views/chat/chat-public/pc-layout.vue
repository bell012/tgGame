<template>
  <!-- PC 客服右侧独立面板。 -->
  <aside class="chat-public-pc relative flex h-full w-full overflow-hidden bg-bg-4 font-inter">
    <!-- 未选择客服时的会话列表。 -->
    <section v-if="!activeConversation" class="flex min-h-0 w-full flex-col bg-bg-12">
      <!-- PC 会话列表头部。 -->
      <header class="flex h-[58px] shrink-0 items-center gap-3 bg-bg-2 px-4">
        <h1 class="min-w-0 flex-1 text-left text-[14px] font-bold leading-[17px] text-text-1">
          {{ t('chatPublic.customerServiceList') }}
        </h1>
        <button
          type="button"
          class="flex size-[30px] shrink-0 items-center justify-center rounded-[6px] bg-opacity-10"
          :aria-label="t('chatPublic.close')"
          @click="handleClose"
        >
          <CloseIcon class="size-[15px] text-text-1" />
        </button>
      </header>
      <ConversationList
        class="conversation-list-bg bg-top"
        display-mode="pc"
        :conversations="conversations"
        :loading="loadingConversations"
        @refresh="loadConversations({ silent: true })"
        @select="handleConversationSelect"
      />
    </section>
    <!-- 已选择客服时的会话内容。 -->

    <ConversationView
      v-if="activeConversation"
      ref="conversationViewRef"
      class="w-full"
      display-mode="pc"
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

    <!-- PC 当前会话历史搜索覆盖层。 -->
    <ChatSearchOverlay
      v-if="searchVisible"
      display-mode="pc"
      :conversation="activeConversation"
      :search-messages="searchCurrentConversationMessages"
      @close="searchVisible = false"
      @locate="handleSearchLocate"
    />

    <!-- PC 端批量媒体发送预览。 -->
    <ChatImagePreview
      v-if="pcPreviewImage || pendingMediaFiles.length"
      :src="pcPreviewImage"
      :preview-urls="pcPreviewUrls"
      :media-files="pendingMediaFiles"
      :mode="pcPreviewImage ? 'viewer' : 'compose'"
      display-mode="pc"
      @close="closeMediaPreview"
      @remove="removePendingMedia"
      @send="sendPendingMedia"
    />

    <!-- PC 视频预览弹窗。 -->
    <ChatVideoPreview
      v-if="previewVideo"
      :src="previewVideo"
      display-mode="pc"
      @close="previewVideo = ''"
    />

    <RedPacketClaimPopup
      v-if="pendingRedPacket"
      display-mode="pc"
      @close="pendingRedPacketMessageId = undefined"
      @claim="confirmRedPacketClaim"
    />

    <!-- PC 端红包领取成功提示。 -->
    <RedPacketSuccessPopup
      v-if="redPacketSuccessAmount !== null"
      display-mode="pc"
      :amount="redPacketSuccessAmount"
      :currency="redPacketSuccessCurrency"
      @close="closeRedPacketSuccess"
    />

    <!-- PC 快捷问题弹层。 -->
    <QuickIssueSheet
      display-mode="pc"
      :visible="quickIssueVisible"
      :active-issue="activeIssue"
      :items="autoReplyItems"
      :loading="loadingAutoReplies"
      @close="quickIssueVisible = false"
      @send="handleQuickIssueSend"
    />
  </aside>
</template>

<script setup lang="ts">
import type { AutoReplyItem } from '@/api/interface/chat'
import CloseIcon from '@/static/svg/close.svg?component'
import { nextTick, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import ChatImagePreview from './components/chat-image-preview.vue'
import ChatSearchOverlay from './components/chat-search-overlay.vue'
import ChatVideoPreview from './components/chat-video-preview.vue'
import ConversationList from './components/conversation-list.vue'
import ConversationView from './components/conversation-view.vue'
import QuickIssueSheet from './components/quick-issue-sheet.vue'
import RedPacketClaimPopup from './components/red-packet-claim-popup.vue'
import RedPacketSuccessPopup from './components/red-packet-success-popup.vue'
import { useChatComposer } from './composables/use-chat-composer'
import { useChatRuntime } from './composables/use-chat-runtime'
import { resolveChatMediaUrl } from './shared'
import type { ChatMessage, ConversationItem, QuickIssue } from './types'

const { t } = useI18n()
const router = useRouter()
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
const pendingMediaFiles = ref<File[]>([])
const pcPreviewImage = ref('')
const pcPreviewUrls = ref<string[]>([])
const previewVideo = ref('')
const conversationViewRef = ref<InstanceType<typeof ConversationView> | null>(null)

/** 关闭快捷问题层并清空当前分类。 */
const closeQuickIssue = () => {
  quickIssueVisible.value = false
  activeIssue.value = null
}

/** 选择 PC 客服后读取缓存并建立当前客服的 Socket 连接。 */
const handleConversationSelect = async (conversation: ConversationItem) => {
  highlightMessageId.value = ''
  highlightKeyword.value = ''
  await selectConversation(conversation)
  nextTick(() => scrollToBottom())
}

/** 从对话返回客服会话列表，并清理会话内的临时状态。 */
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

/** 关闭搜索层后补齐历史消息，并滚动到命中的消息位置。 */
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

/** 关闭 PC 聊天侧边抽屉并返回进入聊天前的页面。 */
const handleClose = () => {
  if (router.options.history.state.back) {
    router.back()
    return
  }

  void router.replace('/')
}

/** 在消息变更后将 PC 消息区域滚动至底部。 */
const scrollToBottom = () => {
  nextTick(() => {
    document
      .querySelector<HTMLElement>('.chat-public-pc [data-chat-message-list]')
      ?.scrollTo({ top: 999999 })
  })
}

/** 打开 PC 端所选自动回复分类并请求其问题列表。 */
const handleIssueSelect = async (issue: QuickIssue) => {
  // 快捷问题弹层固定在输入框上方，打开前先收起表情面板。
  mode.value = 'idle'
  activeIssue.value = issue
  quickIssueVisible.value = true
  await loadAutoReplies(issue)
}

/** 发送 PC 自动回复请求，并等待服务端推送对应回答。 */
const handleQuickIssueSend = (item: AutoReplyItem) => {
  if (sendAutoReplyMessage(item)) {
    quickIssueVisible.value = false
    activeIssue.value = null
  }
  scrollToBottom()
}

/** 发送当前输入草稿，并恢复编辑器初始状态。 */
const handleSend = () => {
  if (!draft.value.trim()) return
  sendTextMessage(draft.value, replyTarget.value)
  resetAfterSend()
  scrollToBottom()
}

/** 将选中的表情追加至 PC 端草稿内容。 */
const handleEmojiSelect = (emoji: string) => {
  setDraft(`${draft.value}${emoji}`)
  mode.value = 'emoji'
}

/** 删除 PC 端草稿末尾的一个 Unicode 字符。 */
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

/** 用户点回输入框时，收起与键盘互斥的表情或媒体面板。 */
const handleComposerFocus = () => {
  closeQuickIssue()
  if (mode.value === 'emoji' || mode.value === 'media') {
    mode.value = draft.value.trim() ? 'typing' : 'idle'
  }
}

/** 暂时跳过发送前预览：相册或相机选中媒体后立即依次上传发送。 */
const sendSelectedMedia = async (files: File[]) => {
  mode.value = 'idle'
  for (const file of files.slice(0, 9)) {
    await sendMediaFile(file)
  }
  scrollToBottom()
}

/** 关闭 PC 媒体发送预览，并清空尚未发送的文件。 */
const closeMediaPreview = () => {
  pendingMediaFiles.value = []
  pcPreviewImage.value = ''
  pcPreviewUrls.value = []
  mode.value = 'idle'
}

/** 打开 PC 会话历史中图片消息的预览弹窗，并传入该消息包含的所有图片。 */
const openImageViewer = (message: ChatMessage) => {
  if (!message.image) return
  pendingMediaFiles.value = []
  pcPreviewImage.value = message.image
  pcPreviewUrls.value = Array.from(
    new Set(
      [
        message.image,
        ...(message.imageList ?? []).map(image => resolveChatMediaUrl(image.imgUrl))
      ].filter((url): url is string => Boolean(url))
    )
  )
}

/** 打开 PC 会话中的视频消息预览弹窗。 */
const openVideoViewer = (message: ChatMessage) => {
  if (!message.video) return
  previewVideo.value = message.video
}

/** 从 PC 待发送媒体列表中移除用户取消的文件。 */
const removePendingMedia = (index: number) => {
  pendingMediaFiles.value = pendingMediaFiles.value.filter((_, itemIndex) => itemIndex !== index)
  if (!pendingMediaFiles.value.length) closeMediaPreview()
}

/** 依次上传并发送 PC 端用户确认的媒体文件。 */
const sendPendingMedia = async () => {
  const files = [...pendingMediaFiles.value]
  closeMediaPreview()
  for (const file of files) {
    await sendMediaFile(file)
  }
  scrollToBottom()
}

/** PC 客服路由首次进入时加载在线客服与自动回复分类。 */
onMounted(() => {
  void initialize()
})

/** 在缓存加载、发送或服务端推送新增消息后保持最新消息可见。 */
watch(
  () => messages.value[messages.value.length - 1]?.id,
  () => scrollToBottom()
)
</script>

<style scoped>
.conversation-list-bg {
  background-image: url('@/static/svg/chat/public/conversation-pattern.svg');
}
</style>
