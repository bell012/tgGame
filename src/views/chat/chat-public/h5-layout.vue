<template>
  <div class="chat-public-h5 bottom-tab-fixed-header flex flex-col bg-bg-1 sm:hidden">
    <!-- 客服列表使用文档滚动，对话详情由独立 H5 路由承载。 -->
    <div class="relative flex min-h-[calc(100svh-var(--mobile-bottom-tab-space))] flex-col">
      <!-- 客服列表头部。 -->
      <header
        class="chat-public-h5-list-header fixed inset-x-0 top-0 z-10 flex h-[49px] items-center bg-bg-2 px-[10px]"
      >
        <H5BackButton class="shrink-0" @click="router.back()" />
        <h1 class="min-w-0 flex-1 text-center text-[16px] font-bold leading-[19px] text-text-1">
          {{ t('chatPublic.customerServiceList') }}
        </h1>
        <span class="size-[33px] shrink-0" />
      </header>
      <div
        class="h5-header-spacer h-[49px] shrink-0"
        aria-hidden="true"
        data-pull-bounce-anchor="primary"
      />
      <ConversationList
        class="bottom-tab-content"
        document-scroll
        :polling="isCurrentPage"
        :conversations="conversations"
        :loading="loadingConversations"
        @refresh="loadConversations({ silent: true })"
        @select="handleConversationSelect"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, onActivated, onDeactivated, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { routerViewLocationKey, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import H5BackButton from '@/components/common/H5BackButton.vue'
import { useUserStore } from '@/stores/user'
import { navigateToName } from '@/utils/router'
import ConversationList from './components/conversation-list.vue'
import { useChatRuntime } from './composables/use-chat-runtime'
import type { ConversationItem } from './types'

const { t } = useI18n()
const router = useRouter()
const viewRoute = inject(routerViewLocationKey, router.currentRoute)
const pageActive = ref(true)
const isCurrentPage = computed(
  () => pageActive.value && viewRoute.value.fullPath === router.currentRoute.value.fullPath
)
const { conversations, loadingConversations, loadConversations } = useChatRuntime()
const { userInfo } = storeToRefs(useUserStore())
const isLoggedIn = computed(() => Boolean(userInfo.value?.traceId))
const enteredAsGuest = !isLoggedIn.value
let hasClosedAfterGuestLogin = false

// 保留游客在客服页登录后的退出规则；上层对话自行处理，避免背景列表重复返回。
watch(isLoggedIn, loggedIn => {
  if (!enteredAsGuest || !loggedIn || hasClosedAfterGuestLogin || !isCurrentPage.value) return
  hasClosedAfterGuestLogin = true
  router.back()
})

const handleConversationSelect = (conversation: ConversationItem) =>
  navigateToName('chat-conversation', { params: { id: conversation.id } })

onMounted(() => {
  void loadConversations()
})
onActivated(() => {
  pageActive.value = true
})
onDeactivated(() => {
  pageActive.value = false
})

// 抽屉返回不一定触发 activated；以列表重新成为当前页面为准静默刷新。
watch(isCurrentPage, (current, previous) => {
  if (current && !previous) void loadConversations({ silent: true })
})
</script>
