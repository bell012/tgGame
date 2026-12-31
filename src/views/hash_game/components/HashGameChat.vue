<template>
  <!-- 游戏聊天室容器：只负责展示和滚动，不建立连接或请求接口。 -->
  <GameChatList
    :messages="messages"
    :scroll-request="scrollRequest"
    :class="
      variant === 'pc'
        ? 'text-[14px] [&>div:first-child]:!top-1 [&>div>div]:!gap-[10px] [&>div>div]:!pt-0'
        : '[&>div>div]:!pt-0'
    "
  >
    <template #default="{ message }">
      <!-- 房间公告。 -->
      <p
        v-if="message.kind === 'NOTICE'"
        class="m-0 text-text-2"
        :class="variant === 'pc' ? ' min-w-0' : 'w-[calc(100%-90px)]'"
      >
        <span
          class="mr-[5px] inline-block rounded-[3px] bg-theme-3 px-[3px] py-0.5 text-theme-primary"
          >{{ t('hashGame.chatNotice') }}</span
        >
        <span>{{ message.content }}</span>
      </p>

      <!-- 历史记录和 WS 共用用户消息展示。 -->
      <p
        v-else-if="message.kind === 'USER'"
        class="m-0 flex flex-wrap items-center gap-x-[5px] gap-y-0.5"
        :class="
          message.own
            ? [
                'w-fit max-w-full rounded-full px-[10px] py-0.5',
                variant === 'pc' ? 'bg-bg-3' : 'bg-bg-2'
              ]
            : undefined
        "
      >
        <span
          :class="
            message.own
              ? 'text-center font-inter text-[13px] font-normal not-italic leading-[normal] text-secondary-7'
              : 'text-text-3'
          "
        >
          {{ message.own ? t('hashGame.chatMe') : message.nickname }}：
        </span>
        <HashChatUserContent :content="message.content" />
      </p>

      <HashChatBetMessage
        v-else-if="message.kind === 'BROADCAST_BET'"
        :nickname="message.nickname"
        :content="message.content"
      />
      <p
        v-else-if="
          message.kind === 'TEXT_NOTICE' &&
          message.noticeKind === 'STREAK' &&
          message.nickname &&
          message.streak
        "
        :data-streak="Math.min(8, Math.max(3, message.streak))"
        class="hash-chat-user-streak m-0 flex max-w-full items-center gap-[5px] rounded-full border px-[5px] py-1 text-[13px] font-semibold text-common-100"
      >
        <I18nT
          tag="span"
          keypath="hashGame.chatStreakBadge"
          class="hash-chat-user-streak-badge inline-flex shrink-0 items-center justify-center gap-[3px] whitespace-nowrap rounded-full px-1.5 text-[11px] font-bold"
          :class="[
            locale === 'zh'
              ? 'text-center font-inter not-italic leading-normal text-common-100'
              : 'leading-none text-[color:var(--streak-badge-color)]',
            locale === 'zh' && message.streak === 3 ? 'min-h-[19px]' : 'min-h-5'
          ]"
        >
          <template #count>
            <span class="text-[13px] font-semibold text-[color:var(--streak-badge-color)]">
              {{ message.streak }}
            </span>
          </template>
        </I18nT>
        <span class="min-w-0 [overflow-wrap:anywhere]">
          {{ message.nickname }} {{ t('hashGame.chatStreakPrefix') }}
          <span class="hash-chat-user-streak-count">{{ message.streak }}</span>
          {{ t('hashGame.chatStreakSuffix') }}
          <span aria-hidden="true" class="ml-0.5 text-[16px] font-normal leading-none">🔥</span>
        </span>
      </p>
      <HashChatJackpotMessage
        v-else-if="message.kind === 'TEXT_NOTICE' && message.noticeKind === 'BIG_WIN'"
        :message="message"
      />
      <p v-else-if="message.kind === 'TEXT_NOTICE'" class="m-0">{{ message.content }}</p>
      <HashChatPayoutMessage
        v-else-if="message.kind === 'PRIVATE' && message.privateKind === 'PAYOUT'"
        :content="message.content"
      />
      <HashChatBetMessage
        v-else-if="message.kind === 'PRIVATE'"
        own
        :variant="variant"
        :content="message.content"
      />
      <p v-else-if="message.kind === 'JOIN' || message.kind === 'LEAVE'" class="m-0 text-text-3">
        {{ message.nickname }}
        {{ t(message.kind === 'JOIN' ? 'hashGame.chatEntered' : 'hashGame.chatLeft') }}
      </p>

      <HashChatBetMessage
        v-else-if="message.kind === 'BET'"
        :own="!message.mergeKey"
        :variant="variant"
        :nickname="message.nickname"
        :bet="message.bet"
        :animate="Boolean(message.revision && !message.history)"
      >
        <!-- 暂时隐藏合并投注次数。
        <span
          v-if="(message.count ?? 1) > 1"
          :key="`${message.id}:count:${message.revision ?? 0}`"
          class="rounded-full border border-secondary-7 px-[7px] text-[11px] text-secondary-7"
          :class="
            message.revision && !message.history ? 'animate-[hash-bet-count_400ms_ease-out]' : ''
          "
          >x{{ message.count }}</span
        >
        -->
      </HashChatBetMessage>

      <!-- 历史与实时开奖采用同一张结果卡片。 -->
      <div
        v-else-if="message.kind === 'DRAW'"
        class="flex max-w-full flex-col gap-0.5 rounded-[5px] border border-secondary-7 bg-hash-chat-draw-frame p-2"
      >
        <!-- 开奖局号与开奖结果。 -->
        <p class="m-0 flex flex-wrap items-center gap-[5px]">
          {{ t('hashGame.chatBlock') }}
          <em class="not-italic font-semibold text-secondary-7">{{
            message.draw.anchorBlockNum
          }}</em>
          {{ t('hashGame.chatResult') }}：
          <strong class="text-base text-theme-primary">{{ resultValue(message.draw) }}</strong>
          <span
            v-for="option in resultBadges(message.draw)"
            :key="option"
            class="inline-grid min-w-4 h-4 place-items-center rounded px-0.5 leading-none text-white"
            :style="{ backgroundColor: chatOptionColor(option) }"
            >{{ optionShortLabel(option) }}</span
          >
        </p>
        <!-- 后续 HTTP 若返回总中奖人数与派彩金额，则展示汇总行。 -->
        <p
          v-if="message.draw.winners !== undefined && message.draw.totalPayout !== undefined"
          class="m-0 flex flex-wrap items-center gap-[5px]"
        >
          <em class="not-italic font-semibold text-secondary-7">{{ message.draw.winners }}</em>
          {{ t('hashGame.chatWinnersPayout') }}
          <em class="not-italic font-semibold text-secondary-7">{{
            formatAmount(message.draw.totalPayout, message.draw.currency)
          }}</em>
        </p>
      </div>

      <!-- 仅 WIN 会生成的本人派彩消息。 -->
      <HashChatPayoutMessage
        v-else-if="message.kind === 'SELF_WIN'"
        :payout-amount="message.payoutAmount"
        :currency="message.currency"
      />
    </template>
    <template #overlay="{ scrollToBottom, scrolledFromTop, atBottom, unreadCount }">
      <div
        v-if="currentJoin"
        :key="currentJoin.id"
        class="pointer-events-none absolute bottom-2 left-0 z-[2] flex max-w-full items-center gap-[2px] whitespace-nowrap rounded-full border-[0.667px] border-opacity-10 bg-opacity-6 py-0.5 pl-0.5 pr-2.5 font-inter text-[13px] font-normal leading-[normal] animate-[hash-chat-join-slide_3s_both] backdrop-blur-[4px]"
        @animationend.self="finishJoin"
      >
        <img
          v-if="joinAvatarUrl && !joinAvatarFailed"
          :src="joinAvatarUrl"
          alt=""
          class="size-5 shrink-0 rounded-full object-cover"
          @error="joinAvatarFailed = true"
        />
        <span
          v-else
          aria-hidden="true"
          class="inline-grid size-5 shrink-0 place-items-center overflow-hidden rounded-full font-pingfang text-[14px] font-semibold leading-none"
          :style="joinAvatarColors"
          >{{ joinInitial }}</span
        >
        <span class="inline-flex min-w-0 items-center gap-[5px]">
          <span class="truncate text-text-2">{{ joinNickname }}</span>
          <span class="shrink-0 text-text-1">{{ t('hashGame.chatJoinArrival') }}</span>
          <span v-if="(currentJoin.joinBatchCount ?? 1) > 1" class="shrink-0 text-text-1">
            ×{{ currentJoin.joinBatchCount }}
          </span>
        </span>
      </div>
      <!-- 顶部渐隐蒙层。 -->
      <img
        v-if="variant !== 'pc' && scrolledFromTop"
        :src="themeStore.theme === 'light' ? topFadeLightIcon : topFadeIcon"
        alt=""
        aria-hidden="true"
        class="pointer-events-none absolute inset-x-0 top-0 h-[50px] w-full"
      />
      <!-- 返回最新消息的浮动按钮。 -->
      <button
        v-if="!atBottom && unreadCount > 0"
        type="button"
        class="absolute bottom-[21px] right-0 rounded-[40px] bg-theme-3 px-[7px] py-[5px] text-center font-pingfang text-[11px] leading-normal whitespace-nowrap text-theme-primary"
        :aria-label="t('hashGame.chatScrollLatest')"
        @click="scrollToBottom"
      >
        {{ t('hashGame.chatNewMessages', { count: unreadCount }) }}
      </button>
    </template>
  </GameChatList>
</template>

<script setup lang="ts">
import GameChatList from '@/components/game-chat/GameChatList.vue'
import topFadeLightIcon from '@/static/svg/hash_game/chat/top-fade-light.svg?url'
import topFadeIcon from '@/static/svg/hash_game/chat/top-fade.svg?url'
import { useThemeStore } from '@/stores/theme'
import { resolveGameImageUrl } from '@/utils/image'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { I18nT, useI18n } from 'vue-i18n'
import { chatOptionColor, chatOptionMarkKey } from '../betOptions'
import { getJoinAvatarColors } from '../chat/joinAvatarColors'
import type { HashChatMessage, HashHttpDraw } from '../chat/types'
import HashChatBetMessage from './HashChatBetMessage.vue'
import HashChatJackpotMessage from './HashChatJackpotMessage.vue'
import HashChatPayoutMessage from './HashChatPayoutMessage.vue'
import HashChatUserContent from './HashChatUserContent.vue'

const props = defineProps<{
  messages: HashChatMessage[]
  parityOnly?: boolean
  sizeOnly?: boolean
  sumParityOnly?: boolean
  luckyOnly?: boolean
  variant?: 'pc' | 'h5'
  scrollRequest?: number
  playedJoinBatches?: ReadonlySet<string>
}>()
const emit = defineEmits<{
  joinStart: [batchId: string]
}>()
const { locale, t } = useI18n()
const themeStore = useThemeStore()
type JoinMessage = Extract<HashChatMessage, { kind: 'JOIN' | 'LEAVE' }>
const currentJoin = ref<JoinMessage | null>(null)
const joinAvatarFailed = ref(false)
const joinNickname = computed(
  () => currentJoin.value?.joinBatchNickname?.trim() || currentJoin.value?.nickname.trim() || ''
)
const joinInitial = computed(() => Array.from(joinNickname.value)[0] ?? '')
const joinAvatarColors = computed(() => getJoinAvatarColors(joinNickname.value))
const joinAvatarUrl = computed(
  () =>
    resolveGameImageUrl(currentJoin.value?.joinBatchAvatarUrl) ||
    resolveGameImageUrl(currentJoin.value?.avatarUrl)
)
const joinQueue: JoinMessage[] = []
const seenJoins = new Set<string>()
const seenJoinBatches = new Set<string>()
function finishJoin() {
  const message = joinQueue.shift() ?? null
  joinAvatarFailed.value = false
  currentJoin.value = message
  if (message) emit('joinStart', message.joinBatchId || message.id)
}
watch(
  () => props.messages,
  messages => {
    if (!messages.length) {
      joinQueue.length = 0
      currentJoin.value = null
      seenJoins.clear()
      seenJoinBatches.clear()
    }
    for (const message of messages) {
      if (message.kind !== 'JOIN' || message.source !== 'ws' || seenJoins.has(message.id)) continue
      seenJoins.add(message.id)
      const batchId = message.joinBatchId || message.id
      if (seenJoinBatches.has(batchId) || props.playedJoinBatches?.has(batchId)) continue
      seenJoinBatches.add(batchId)
      joinQueue.push(message)
    }
    if (!currentJoin.value) finishJoin()
  },
  { immediate: true }
)
onBeforeUnmount(() => {
  joinQueue.length = 0
})
function resultValue(draw: HashHttpDraw) {
  if (props.luckyOnly) return draw.result.lastTwo ?? (draw.blockHash?.slice(-2) || '—')
  if (props.sumParityOnly)
    return (
      draw.result.sum ??
      (draw.blockHash
        ? [...draw.blockHash].reduce(
            (sum, digit) => sum + (/\d/.test(digit) ? Number(digit) : 0),
            0
          )
        : '—')
    )
  return draw.result.digit ?? '—'
}
function resultBadges(draw: HashHttpDraw) {
  if (props.luckyOnly) return draw.result.winner ? [draw.result.winner] : []
  return [
    !props.sizeOnly ? draw.result.oddEven : undefined,
    !props.parityOnly && !props.sumParityOnly ? draw.result.bigSmall : undefined
  ].filter((value): value is string => !!value)
}

/** 将金额与币种组合为可读的聊天文案。 */
function formatAmount(amount: number, currency?: string) {
  const number = amount.toLocaleString('en-US', { maximumFractionDigits: 8 })
  return currency ? `${number} ${currency}` : number
}

/** 将哈希游戏投注选项缩写为聊天里的标记。 */
function optionShortLabel(option: string) {
  const key = chatOptionMarkKey(option)
  return key ? t(`hashGame.${key}`) : option
}
</script>

<style>
.hash-chat-user-streak {
  --streak-border: #ab6e59;
  --streak-background: linear-gradient(to left, #231009, #843b1c);
  --streak-badge-background: linear-gradient(to left, #fa4a32, #fa8845);
  --streak-badge-color: var(--color-common-100);
  --streak-count-color: var(--color-secondary-level-10);
  border-color: var(--streak-border);
  background: var(--streak-background);
}
.hash-chat-user-streak[data-streak='4'] {
  --streak-border: #a22927;
  --streak-background: linear-gradient(to left, #230909, #84281c);
  --streak-badge-background: linear-gradient(to left, #fa3232, #fa6645);
}
.hash-chat-user-streak[data-streak='5'] {
  --streak-border: #8962ae;
  --streak-background: linear-gradient(to left, #241333, #5a3391);
  --streak-badge-background: linear-gradient(to left, #7a3ffc, #b462ff);
  --streak-count-color: #d9b8ff;
}
.hash-chat-user-streak[data-streak='6'] {
  --streak-border: #4756d9;
  --streak-background: linear-gradient(to left, #151163, #2e43b9);
  --streak-badge-background: linear-gradient(to left, #265cff, #3f72ff);
  --streak-count-color: #789cff;
}
.hash-chat-user-streak[data-streak='7'] {
  --streak-border: #339a80;
  --streak-background: linear-gradient(to left, #0a2c22, #176d59);
  --streak-badge-background: linear-gradient(-78.24deg, #009672 2.8462%, #04b287 97.581%);
  --streak-count-color: var(--color-secondary-level-11);
}
.hash-chat-user-streak[data-streak='8'] {
  --streak-border: #c7b65b;
  --streak-background: linear-gradient(to left, #2f270c, #9a7528);
  --streak-badge-background: linear-gradient(-77.98deg, #e8ad21 2.8462%, #ffdf79 97.581%);
  --streak-badge-color: #391800;
}
.hash-chat-user-streak-badge {
  background: var(--streak-badge-background);
}
.hash-chat-user-streak-count {
  color: var(--streak-count-color);
}
@keyframes hash-chat-join-slide {
  0% {
    transform: translateX(-110%);
    opacity: 0;
  }
  15%,
  85% {
    transform: translateX(0);
    opacity: 1;
  }
  100% {
    transform: translateX(0);
    opacity: 0;
  }
}
@keyframes hash-bet-amount {
  0% {
    transform: translateY(4px);
    opacity: 0.5;
    color: var(--color-theme-primary);
  }
  100% {
    transform: translateY(0);
    opacity: 1;
  }
}
@keyframes hash-bet-count {
  50% {
    transform: scale(1.2);
  }
}
</style>
