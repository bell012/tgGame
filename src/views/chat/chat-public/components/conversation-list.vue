<template>
  <!-- 客服会话列表滚动容器。 -->
  <div
    class="flex min-h-0 flex-1 flex-col"
    :class="[
      props.documentScroll ? 'overflow-visible' : 'overflow-y-auto',
      props.displayMode === 'pc' ? 'overscroll-contain px-3.5 py-3' : 'px-[14px] py-[14px]'
    ]"
  >
    <!-- 在线客服接口请求期间的会话列表骨架。 -->
    <SkeletonTransition>
      <SkeletonBlock
        effect="pulse"
        v-if="props.loading"
        aria-busy="true"
        class="flex flex-col"
        :class="props.displayMode === 'pc' ? 'gap-3' : 'gap-[10px] pb-4'"
      >
        <!-- 与实际客服会话行保持相同的 H5/PC 尺寸结构。 -->
        <div
          v-for="index in props.displayMode === 'pc' ? 6 : 5"
          :key="`conversation-skeleton-${index}`"
          class="flex items-center"
          :class="
            props.displayMode === 'pc'
              ? 'h-[58px] gap-2.5 rounded-xl bg-bg-2 px-2.5'
              : 'h-[65px] justify-between rounded-[10px] bg-bg-2 py-[10px] pl-[10px] pr-[14px]'
          "
        >
          <span
            class="shrink-0 rounded-full bg-opacity-6"
            :class="props.displayMode === 'pc' ? 'size-9' : 'size-[45px] rounded-[6px]'"
          />
          <span class="min-w-0 flex-1">
            <i class="block h-[14px] w-[45%] rounded-[4px] bg-opacity-6" />
            <i class="mt-[10px] block h-[12px] w-[75%] rounded-[4px] bg-opacity-6" />
          </span>
          <i class="h-[12px] w-[28px] rounded-[4px] bg-opacity-6" />
        </div>
      </SkeletonBlock>

      <!-- 有数据时的会话条目列表。 -->
      <div
        v-else-if="conversations.length"
        class="flex flex-col"
        :class="props.displayMode === 'pc' ? 'gap-3' : 'gap-[10px] pb-4'"
      >
        <ConversationItem
          v-for="conversation in conversations"
          :key="conversation.id"
          :display-mode="props.displayMode"
          :conversation="conversation"
          @select="$emit('select', $event)"
        />
      </div>
      <!-- 无可用客服时显示主题空状态。 -->
      <EmptyState v-else :display-mode="props.displayMode" />
    </SkeletonTransition>
  </div>
</template>

<script setup lang="ts">
import SkeletonBlock from '@/components/common/SkeletonBlock.vue'
import SkeletonTransition from '@/components/common/SkeletonTransition.vue'
import { watch } from 'vue'
import type { ConversationItem as ConversationItemType } from '../types'
import ConversationItem from './conversation-item.vue'
import EmptyState from './empty-state.vue'

const props = withDefaults(
  defineProps<{
    conversations: ConversationItemType[]
    loading?: boolean
    displayMode?: 'h5' | 'pc'
    documentScroll?: boolean
    polling?: boolean
  }>(),
  { loading: false, displayMode: 'h5', documentScroll: false, polling: true }
)
const emit = defineEmits<{
  refresh: []
  select: [conversation: ConversationItemType]
}>()

/** 仅在列表可见时每三秒刷新，隐藏或卸载时清理定时器。 */
watch(
  () => props.polling,
  (enabled, _, onCleanup) => {
    if (!enabled) return
    const timer = setInterval(() => {
      if (!document.hidden && !props.loading) emit('refresh')
    }, 3_000)
    onCleanup(() => clearInterval(timer))
  },
  { immediate: true }
)
</script>
