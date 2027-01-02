<template>
  <div
    class="flex flex-col bg-bg-5 font-inter"
    :class="[
      { 'overflow-hidden': !iosInnerDrawer },
      props.displayMode === 'pc' ? 'w-[400px]' : 'size-full'
    ]"
  >
    <RedPacketHistory
      v-if="view === 'history' && historyItem"
      :item="historyItem"
      :show-state="historyState ?? undefined"
      @back="setView('list')"
      @open-mine="setView('mine')"
    />
    <MyRedemptions
      v-else-if="view === 'mine'"
      :display-mode="props.displayMode"
      @back="setView('history')"
    />

    <div v-show="view === 'list'" class="relative flex min-h-0 flex-1 flex-col">
      <!-- PC 头部；H5 由页面使用公共头部 -->
      <header
        v-if="props.displayMode === 'pc'"
        class="flex h-[58px] shrink-0 items-center justify-between gap-3 bg-bg-2 px-4"
      >
        <h1 class="min-w-0 text-[18px] font-bold leading-tight text-text-1">
          {{ t('menu.red-packet') }}
        </h1>
        <button
          type="button"
          :aria-label="t('chatPublic.close')"
          class="size-[30px] shrink-0"
          @click="emit('close')"
        >
          <CloseIcon class="size-full" />
        </button>
      </header>

      <div
        ref="listRef"
        data-ios-native-scroll
        :data-ios-drawer-list="iosInnerDrawer ? '' : undefined"
        :class="[
          { '[--list-bottom:20px]': iosInnerDrawer },
          props.displayMode === 'pc'
            ? 'red-packet-drawer-list gap-2.5 overscroll-contain bg-bg-4 py-3 pl-4 pr-8'
            : 'gap-[20px] bg-bg-1 p-[20px_10px]'
        ]"
        class="red-packet-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto"
      >
        <div
          ref="sentinelRef"
          class="h-px shrink-0"
          :class="props.displayMode === 'pc' ? '-mb-2.5' : '-mb-5'"
        />
        <RedPacketCard
          v-for="item in displayList"
          :key="item.redEnvelopeId"
          :item="item"
          :display-mode="props.displayMode"
          @click="handleRedPacketClick"
        />

        <div v-if="showEmptyMessage" class="flex w-full gap-[5px]">
          <img
            :src="tgAvatar"
            alt=""
            class="shrink-0"
            :class="props.displayMode === 'pc' ? 'size-10' : 'size-[50px]'"
          />
          <div
            class="flex flex-col gap-[4px]"
            :class="props.displayMode === 'pc' ? 'min-w-0 flex-1' : 'w-[260px]'"
          >
            <div
              class="flex items-center justify-between pl-[6px] text-[14px] leading-[20px] text-text-3"
            >
              <span>{{ t('redPacketPanel.emptySender') }}</span>
              <span>{{ t('redPacketPanel.emptyTime') }}</span>
            </div>
            <div class="relative">
              <EmptyBubbleEar class="absolute left-0 top-[9.5px] h-[13px] w-[9px]" />
              <p
                class="ml-[8px] rounded-[6px] bg-bg-3 px-[10px] py-[6px] text-[14px] leading-[20px] text-text-1"
                :class="{ 'w-[232px]': props.displayMode === 'h5' }"
              >
                {{ t('redPacketPanel.emptyMessage') }}
              </p>
            </div>
          </div>
        </div>

        <RedPacketListStatus v-else-if="showLoadError" class="m-auto" error @retry="retry" />
      </div>

      <!-- 底部输入栏仅展示，不可交互 -->
      <footer
        class="flex shrink-0 items-center gap-[10px] bg-bg-2 p-[10px]"
        :class="{ 'relative touch-pan-x': iosInnerDrawer }"
      >
        <input
          type="text"
          readonly
          tabindex="-1"
          :placeholder="t('redPacketPanel.muted')"
          class="pointer-events-none min-w-0 flex-1 rounded-[10px] px-[12px] py-[10px] text-[14px] leading-[20px] text-text-3 outline-none placeholder:text-text-3"
          :class="props.displayMode === 'pc' ? 'bg-bg-3' : 'bg-opacity-5'"
        />
        <button
          type="button"
          disabled
          tabindex="-1"
          class="size-[44px] shrink-0 cursor-default"
          :aria-label="t('redPacketPanel.send')"
        >
          <SendIcon class="size-full" />
        </button>
      </footer>

      <RedPacketPopup
        v-if="popupState"
        :key="popupState.item.redEnvelopeId"
        :item="popupState.item"
        :schedule="popupState.schedule"
        @close="popupState = null"
        @navigate="handleNavigate"
        @claimed="handleClaimed"
        @history="openHistory"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import '../red-packet.css'
import { useIosDrawerList } from '@/composables/useIosInnerDrawer'
import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import Api from '@/api'
import type {
  RedEnvelopeItem,
  RedEnvelopeSchedule,
  RedEnvelopeShowState
} from '@/api/interface/red-envelope'
import { useDisplayCurrency } from '@/composables/useDisplayCurrency'
import CloseIcon from '@/static/svg/red-packet/close.svg?component'
import EmptyBubbleEar from '@/static/svg/red-packet/empty-bubble-ear.svg?component'
import SendIcon from '@/static/svg/red-packet/send.svg?component'
import tgAvatar from '@/static/svg/red-packet/tg-avatar.svg?url'
import { navigateTo } from '@/utils/router'
import {
  useRedPacketList,
  type RedPacketDisplayMode,
  type RedPacketPanelView
} from '../useRedPacketList'
import MyRedemptions from './MyRedemptions.vue'
import RedPacketCard from './RedPacketCard.vue'
import RedPacketHistory from './RedPacketHistory.vue'
import RedPacketListStatus from './RedPacketListStatus.vue'
import RedPacketPopup from './RedPacketPopup.vue'

const props = withDefaults(defineProps<{ displayMode?: RedPacketDisplayMode }>(), {
  displayMode: 'pc'
})

const emit = defineEmits<{ close: []; 'update:view': [view: RedPacketPanelView] }>()

const { t } = useI18n()

const listRef = ref<HTMLElement | null>(null)
const iosInnerDrawer = useIosDrawerList(listRef, true)
const sentinelRef = ref<HTMLElement | null>(null)

const { list, displayList, loading, error, retry, updateItem, markReady } = useRedPacketList({
  displayMode: () => props.displayMode,
  sentinel: sentinelRef,
  root: listRef
})

const { currentCurrencyCode } = useDisplayCurrency()

// 列表被清空（切币种刷新）时作废还没执行的滚动修正
let layoutGeneration = 0

watch(
  () => list.value.length,
  (count, prevCount) => {
    const container = listRef.value
    if (!container) return
    if (count === 0) {
      layoutGeneration += 1
      return
    }

    const generation = layoutGeneration
    const beforeHeight = container.scrollHeight
    const beforeTop = container.scrollTop
    const isFirstPage = prevCount === 0

    nextTick(() => {
      const nextContainer = listRef.value
      if (generation !== layoutGeneration || !nextContainer) return

      if (isFirstPage) {
        nextContainer.scrollTop = nextContainer.scrollHeight
        markReady()
        return
      }

      nextContainer.scrollTop = beforeTop + (nextContainer.scrollHeight - beforeHeight)
    })
  },
  { flush: 'pre' }
)

// 第一页被渠道过滤成空列表时，仍然要打开哨兵，才能继续加载后面的页
watch(loading, (isLoading, wasLoading) => {
  if (wasLoading && !isLoading && list.value.length === 0) {
    markReady()
  }
})

const isListEmpty = computed(() => !loading.value && list.value.length === 0)
const showLoadError = computed(() => isListEmpty.value && !!error.value)
const showEmptyMessage = computed(() => isListEmpty.value && !error.value)

const popupState = shallowRef<{ item: RedEnvelopeItem; schedule: RedEnvelopeSchedule } | null>(null)
const scheduleLoadingId = ref<number | null>(null)

const handleRedPacketClick = async (item: RedEnvelopeItem) => {
  if (scheduleLoadingId.value !== null) return
  scheduleLoadingId.value = item.redEnvelopeId
  try {
    const schedule = await Api.redEnvelope.getActivitySchedule(item.redEnvelopeId)
    popupState.value = { item, schedule }
  } finally {
    scheduleLoadingId.value = null
  }
}

const handleClaimed = (schedule: RedEnvelopeSchedule) => {
  if (!popupState.value) return
  updateItem(popupState.value.item.redEnvelopeId, {
    receiveState: 1,
    amount: schedule.amount ?? popupState.value.item.amount
  })
}

const view = ref<RedPacketPanelView>('list')
const historyItem = shallowRef<RedEnvelopeItem | null>(null)
const historyState = ref<RedEnvelopeShowState | null>(null)

const setView = (nextView: RedPacketPanelView) => {
  view.value = nextView
  emit('update:view', nextView)
}

watch(currentCurrencyCode, (value, oldValue) => {
  if (!value || value === oldValue) return
  popupState.value = null
  historyItem.value = null
  historyState.value = null
  if (view.value !== 'list') setView('list')
})

const openHistory = (state: RedEnvelopeShowState) => {
  if (!popupState.value) return
  historyItem.value = popupState.value.item
  historyState.value = state
  popupState.value = null
  setView('history')
}

const handleNavigate = (path: string) => {
  popupState.value = null
  if (props.displayMode === 'pc') emit('close')
  navigateTo(path)
}
</script>

<style scoped>
.red-packet-drawer-list::-webkit-scrollbar-thumb {
  background: var(--color-opacity-15);
}
</style>
