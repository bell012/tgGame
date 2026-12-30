<template>
  <!-- 单个客服会话完整页面。 -->
  <div
    class="flex h-full min-h-0 flex-col"
    :class="[
      { 'overflow-hidden': !iosInnerDrawer },
      props.displayMode === 'pc' ? 'bg-bg-5' : 'bg-bg-1'
    ]"
  >
    <!-- 会话头部信息。 -->
    <ChatHeader
      :display-mode="props.displayMode"
      :conversation="conversation"
      :typing="typing"
      @back="$emit('back')"
      @search="$emit('search')"
    />

    <!-- 消息历史列表。 -->
    <MessageList
      ref="messageListRef"
      :display-mode="props.displayMode"
      :messages="messages"
      :claimed-red-packet-ids="claimedRedPacketIds"
      :has-more-cached-messages="hasMoreCachedMessages"
      :loading-older-messages="loadingOlderMessages"
      :red-packet-claiming-message-ids="redPacketClaimingMessageIds"
      :highlight-message-id="highlightMessageId"
      :highlight-keyword="highlightKeyword"
      @claim-red-packet="$emit('claim-red-packet', $event)"
      @view-claimed-red-packet="$emit('view-claimed-red-packet', $event)"
      @load-older="$emit('load-older')"
      @reply="$emit('reply', $event)"
      @retry="$emit('retry', $event)"
      @view-image="$emit('view-image', $event)"
      @view-video="$emit('view-video', $event)"
    />

    <!-- 快捷问题入口。 -->
    <QuickIssueBar
      v-if="issues.length"
      :class="{ 'relative bg-bg-1': iosInnerDrawer }"
      :display-mode="props.displayMode"
      :issues="issues"
      @select="$emit('issue', $event)"
    />

    <!-- 文本输入与媒体操作区域。 -->
    <ChatComposer
      :class="{ relative: iosInnerDrawer }"
      :display-mode="props.displayMode"
      :model-value="draft"
      :keyboard-covered-distance="props.keyboardCoveredDistance"
      :reply-target="replyTarget"
      @update:model-value="$emit('update:draft', $event)"
      @send="$emit('send')"
      @emoji="$emit('emoji')"
      @media="handleMediaOpen"
      @keyboard-intent="$emit('composer-keyboard-intent')"
      @focus="$emit('composer-focus')"
      @interact="$emit('composer-interact')"
      @cancel-reply="$emit('cancel-reply')"
    />

    <!--
      功能面板共用一个高度容器，切换时只平滑改变容器高度，
      防止 ImagePickerPanel 卸载与 EmojiPanel 挂载之间让消息列表短暂上跳。
    -->
    <div
      class="chat-composer-panel"
      :class="{
        'relative z-10 bg-bg-1': props.displayMode === 'h5',
        'chat-composer-panel--emoji': mode === 'emoji',
        'chat-composer-panel--media': mode === 'media'
      }"
    >
      <!-- 表情面板：H5 采用底部抽屉效果，PC 使用较轻的上浮淡入。 -->
      <Transition :name="props.displayMode === 'pc' ? 'emoji-panel-pc' : 'emoji-panel-h5'">
        <EmojiPanel
          v-if="mode === 'emoji'"
          :display-mode="props.displayMode"
          :has-emoji="hasEmoji"
          @select="$emit('emoji-select', $event)"
          @delete="$emit('emoji-delete')"
          @send="$emit('send')"
          @close="$emit('emoji-close')"
        />
      </Transition>
      <!-- 图片选择面板。 -->
      <ImagePickerPanel
        v-if="props.displayMode === 'pc' || mode === 'media'"
        ref="imagePickerRef"
        :display-mode="props.displayMode"
        @photo="$emit('photo', $event)"
        @camera="$emit('camera', $event)"
      />
    </div>

    <!-- 图片或视频上传期间覆盖当前会话，并在屏幕中线展示 Loading。 -->
    <div
      v-if="props.uploadingMedia"
      class="fixed inset-0 z-[90] flex items-center justify-center bg-mask-60-1"
      role="status"
      aria-live="polite"
    >
      <span
        :aria-label="t('common.loading')"
        class="size-[36px] animate-spin rounded-full border-[3px] border-opacity-30 border-t-theme-primary"
      ></span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useIosInnerDrawer } from '@/composables/useIosInnerDrawer'
import { useI18n } from 'vue-i18n'
import type {
  ChatComposerMode,
  ChatMessage,
  ChatReplyTarget,
  ConversationItem,
  QuickIssue
} from '../types'
import ChatComposer from './chat-composer.vue'
import ChatHeader from './chat-header.vue'
import EmojiPanel from './emoji-panel.vue'
import ImagePickerPanel from './image-picker-panel.vue'
import MessageList from './message-list.vue'
import QuickIssueBar from './quick-issue-bar.vue'

const props = withDefaults(
  defineProps<{
    conversation: ConversationItem
    messages: ChatMessage[]
    mode: ChatComposerMode
    draft: string
    replyTarget: ChatReplyTarget | null
    issues: QuickIssue[]
    redPacketClaimingMessageIds?: string[]
    claimedRedPacketIds?: string[]
    hasMoreCachedMessages?: boolean
    loadingOlderMessages?: boolean
    uploadingMedia?: boolean
    typing?: boolean
    keyboardCoveredDistance?: number
    highlightMessageId?: string
    highlightKeyword?: string
    displayMode?: 'h5' | 'pc'
  }>(),
  {
    displayMode: 'h5',
    redPacketClaimingMessageIds: () => [],
    claimedRedPacketIds: () => [],
    hasMoreCachedMessages: false,
    loadingOlderMessages: false,
    uploadingMedia: false,
    keyboardCoveredDistance: 0,
    highlightMessageId: '',
    highlightKeyword: ''
  }
)
const { t } = useI18n()
const iosInnerDrawer = useIosInnerDrawer()

/** 表情面板操作区只随当前草稿中是否有 Emoji 显示，普通文字不触发。 */
const hasEmoji = computed(() =>
  /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(props.draft)
)

const emit = defineEmits<{
  back: []
  search: []
  reply: [target: ChatReplyTarget]
  'claim-red-packet': [message: ChatMessage]
  'view-claimed-red-packet': [message: ChatMessage]
  'load-older': []
  retry: [message: ChatMessage]
  issue: [issue: QuickIssue]
  'update:draft': [value: string]
  send: []
  emoji: []
  'emoji-close': []
  media: []
  'composer-focus': []
  'composer-keyboard-intent': []
  'composer-interact': []
  'cancel-reply': []
  'emoji-select': [emoji: string]
  'emoji-delete': []
  photo: [files: File[]]
  camera: [files: File[]]
  'view-image': [message: ChatMessage]
  'view-video': [message: ChatMessage]
}>()

const messageListRef = ref<InstanceType<typeof MessageList> | null>(null)
const imagePickerRef = ref<InstanceType<typeof ImagePickerPanel> | null>(null)

const handleMediaOpen = () => {
  emit('media')
  if (props.displayMode === 'pc') imagePickerRef.value?.openPhotoPicker()
}

defineExpose({
  /** 向父级暴露消息区滚动能力，避免父级直接依赖内部 DOM。 */
  scrollToBottom: () => messageListRef.value?.scrollToBottom(),
  /** 向父级暴露指定消息滚动能力，供搜索定位结果使用。 */
  scrollToMessage: (messageId: string) => messageListRef.value?.scrollToMessage(messageId)
})
</script>

<style scoped>
.chat-composer-panel {
  height: 0;
  flex: 0 0 auto;
  overflow: hidden;
  transition: height 220ms cubic-bezier(0.22, 1, 0.36, 1);
  will-change: height;
}

.chat-composer-panel--emoji {
  height: 284px;
}

.chat-composer-panel--media {
  height: 239px;
}

.emoji-panel-h5-enter-active,
.emoji-panel-h5-leave-active,
.emoji-panel-pc-enter-active,
.emoji-panel-pc-leave-active {
  will-change: opacity, transform;
}

.emoji-panel-h5-enter-active,
.emoji-panel-h5-leave-active {
  transition:
    opacity 160ms ease,
    transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.emoji-panel-h5-enter-from,
.emoji-panel-h5-leave-to {
  opacity: 0;
  transform: translateY(28px);
}

.emoji-panel-h5-enter-to,
.emoji-panel-h5-leave-from,
.emoji-panel-pc-enter-to,
.emoji-panel-pc-leave-from {
  opacity: 1;
  transform: translateY(0);
}

.emoji-panel-pc-enter-active,
.emoji-panel-pc-leave-active {
  transition:
    opacity 150ms ease-out,
    transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.emoji-panel-pc-enter-from,
.emoji-panel-pc-leave-to {
  opacity: 0;
  transform: translateY(12px);
}

@media (prefers-reduced-motion: reduce) {
  .emoji-panel-h5-enter-active,
  .emoji-panel-h5-leave-active,
  .emoji-panel-pc-enter-active,
  .emoji-panel-pc-leave-active {
    transition-duration: 1ms;
  }

  .chat-composer-panel {
    transition-duration: 1ms;
  }
}
</style>
