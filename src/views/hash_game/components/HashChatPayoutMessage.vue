<template>
  <p
    class="m-0 flex w-fit max-w-full items-center gap-[7px] rounded-full bg-theme-3 py-0.5 pl-[7px] pr-[15px] font-inter text-[13px] font-normal leading-[normal] text-text-1"
  >
    <span aria-hidden="true" class="shrink-0">🎉</span>
    <I18nT
      v-if="amount !== null"
      keypath="hashGame.chatOwnPayout"
      tag="span"
      class="flex min-w-0 flex-wrap items-center gap-x-[5px]"
    >
      <template #subject>
        <span class="text-secondary-7">{{ t('hashGame.chatPayoutSubject') }}</span>
      </template>
      <template #amount>
        <span class="min-w-0 [overflow-wrap:anywhere]">
          <strong class="font-semibold text-secondary-7">{{ formattedAmount }}</strong>
          {{ currencyCode }}
        </span>
      </template>
    </I18nT>
    <span v-else class="min-w-0 [overflow-wrap:anywhere]">
      <span class="text-secondary-7">{{ t('hashGame.chatPayoutSubject') }}</span>
      {{ fallbackContent }}
    </span>
  </p>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { I18nT, useI18n } from 'vue-i18n'

const props = defineProps<{ content?: string; payoutAmount?: number; currency?: string }>()
const { t } = useI18n()
const parsed = computed(() => /([\d,.]+)\s*([A-Za-z]{2,8})\s*$/u.exec(props.content ?? ''))
const amount = computed(() => {
  const value = props.payoutAmount ?? Number(parsed.value?.[1]?.replace(/,/g, ''))
  return Number.isFinite(value) ? value : null
})
const formattedAmount = computed(() =>
  amount.value?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 8 })
)
const currencyCode = computed(() =>
  (props.currency || parsed.value?.[2] || '').trim().toUpperCase()
)
const fallbackContent = computed(() =>
  (props.content ?? '').replace(/^\s*(?:我|(?:Me|I)(?=\s|[:：]))\s*[:：]?\s*/iu, '')
)
</script>
