<template>
  <p
    v-if="message.content"
    class="m-0 flex w-fit max-w-full flex-wrap items-center gap-[5px] rounded-[13px] bg-[linear-gradient(270deg,#780000_-1.8362%,#d25100_100%)] py-[3px] pl-[5px] pr-[15px] text-[13px] leading-[normal] text-common-100"
    :class="locale === 'zh' ? 'font-pingfang' : 'font-inter'"
  >
    <span
      class="shrink-0 rounded-full bg-gradient-to-l from-[#ffc300] to-[#ffd650] px-1 py-[3px] font-semibold text-black"
      >{{ t('hashGame.chatJackpot') }}</span
    >
    <template v-if="parts">
      <span class="min-w-0 [overflow-wrap:anywhere]">{{ message.nickname }}</span>
      <span class="inline-flex max-w-full flex-wrap items-center gap-[5px]">
        <span>{{ t('hashGame.chatHasBet') }}</span>
        <span
          v-for="option in parts.options"
          :key="option"
          class="inline-grid size-4 shrink-0 place-items-center rounded font-semibold leading-none"
          :class="chatOptionCode(option) === 'ODD' ? betResultMarkClass('odd') : undefined"
          :style="
            chatOptionCode(option) === 'ODD'
              ? undefined
              : { backgroundColor: chatOptionColor(option) }
          "
          >{{ optionLabel(option) }}</span
        >
      </span>
      <span class="min-w-0 [overflow-wrap:anywhere]">
        {{ t('hashGame.chatWinVerb') }}
        <strong class="font-semibold text-[#ffe435]">{{ parts.amount }}</strong>
        {{ parts.currency }}
      </span>
    </template>
    <span v-else class="min-w-0 [overflow-wrap:anywhere]">
      <HashChatFormattedContent :content="message.content" />
    </span>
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
import type { HashChatMessage } from '../chat/types'
import HashChatFormattedContent from './HashChatFormattedContent.vue'

const props = defineProps<{ message: Extract<HashChatMessage, { kind: 'TEXT_NOTICE' }> }>()
const { t, locale } = useI18n()

const parts = computed(() => {
  const { nickname, content, betOptions, currency } = props.message
  if (!nickname) return null

  const payout = /(?:盈利|赢得)\s*([\d,.]+)\s*([A-Za-z]{2,8})/iu.exec(content)
  if (!payout) return null

  const amount = Number(payout[1].replace(/,/g, ''))
  const fallbackOptions =
    /押\s*([大小单双赢输庄闲和]|ODD|EVEN|BIG|SMALL|WIN|LOSE|BANKER|PLAYER|TIE)/iu
      .exec(content)
      ?.slice(1) ?? []
  const options = betOptions?.length ? betOptions : fallbackOptions
  if (!Number.isFinite(amount) || !options.length) return null

  const currencyCode = (currency || payout[2]).trim().toUpperCase()
  return {
    options,
    amount: amount.toLocaleString('en-US', { maximumFractionDigits: 8 }),
    currency: currencyCode === 'USDT' ? 'usdt' : currencyCode
  }
})

function optionLabel(option: string) {
  const key = chatOptionMarkKey(option)
  return key ? t(`hashGame.${key}`) : option
}
</script>
