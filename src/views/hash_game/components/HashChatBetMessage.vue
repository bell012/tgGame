<template>
  <p
    class="m-0 flex w-fit max-w-full flex-wrap items-center gap-x-[5px] gap-y-0.5 font-inter text-[13px] leading-[18px] text-text-1"
    :class="
      own && ['rounded-full py-[3px] pl-[10px] pr-[13px]', variant === 'pc' ? 'bg-bg-3' : 'bg-bg-2']
    "
  >
    <template v-if="betDetails">
      <span class="inline-flex min-w-0 items-center">
        <span
          v-if="displayName"
          class="[overflow-wrap:anywhere]"
          :class="own ? 'text-secondary-7' : 'text-text-2'"
          >{{ displayName }}：</span
        >
        <span class="shrink-0">{{ t('hashGame.chatBet') }}</span>
      </span>
      <HashChatBetAmount
        :amount="betDetails.amount"
        :currency="betDetails.currency"
        :animate="animate"
      />
      <span>{{ t('hashGame.chatOn') }}</span>
      <span
        class="inline-grid h-4 min-w-4 shrink-0 place-items-center rounded px-0.5 leading-none text-common-100"
        :class="betOption === 'EVEN' ? betResultMarkClass('even') : undefined"
        :style="
          betOption === 'EVEN'
            ? undefined
            : { backgroundColor: chatOptionColor(betDetails.betOption) }
        "
        >{{ optionMark ? t(`hashGame.${optionMark}`) : betDetails.betOption }}</span
      >
      <slot />
    </template>
    <template v-else>
      <span v-if="own" class="text-secondary-7">{{ displayName }}：</span>
      <HashChatFormattedContent :content="betText" />
    </template>
  </p>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  betResultMarkClass,
  chatOptionCode,
  chatOptionColor,
  chatOptionMarkKey
} from '../betOptions'
import HashChatBetAmount from './HashChatBetAmount.vue'
import HashChatFormattedContent from './HashChatFormattedContent.vue'

const props = defineProps<{
  own?: boolean
  variant?: 'pc' | 'h5'
  nickname?: string
  bet?: { amount: number; currency: string; betOption: string }
  content?: string
  animate?: boolean
}>()

const { t } = useI18n()
const betText = computed(() => {
  const content = props.content ?? ''
  return props.own ? content.replace(/^\s*(?:我|Me)(?=\s|[:：])\s*[:：]?\s*/iu, '') : content
})

const parsedBet = computed(() => {
  if (props.bet) return null
  const match =
    /^\s*(?:(?<nickname>[^:：]+?)\s*[:：]\s*)?押\s*(?<option>[大小单双赢输庄闲和]|ODD|EVEN|BIG|SMALL|WIN|LOSE|BANKER|PLAYER|TIE)\s*(?<amount>(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)\s*(?<currency>[A-Z]{2,8})\s*$/iu.exec(
      betText.value
    )
  if (!match?.groups) return null
  const { nickname, option, amount, currency } = match.groups
  const parsedAmount = Number(amount.replace(/,/g, ''))
  if (!Number.isFinite(parsedAmount)) return null
  return { nickname: nickname?.trim(), betOption: option, amount: parsedAmount, currency }
})

const betDetails = computed(() => props.bet ?? parsedBet.value)
const betOption = computed(() => chatOptionCode(betDetails.value?.betOption ?? ''))
const optionMark = computed(() => chatOptionMarkKey(betDetails.value?.betOption ?? ''))
const displayName = computed(() =>
  props.own ? t('hashGame.chatMe') : props.nickname || parsedBet.value?.nickname
)
</script>
