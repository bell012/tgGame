<template>
  <div
    class="ticket-voucher-card flex items-center"
    :class="
      large
        ? 'mx-auto h-[108px] w-full max-w-[404px] gap-4 rounded-2xl px-4'
        : 'h-[76.67px] gap-3 rounded-[13px] px-3'
    "
    :style="{ background: resolvedBg }"
  >
    <div
      class="flex shrink-0 items-center justify-center"
      :class="large ? 'h-[86px] w-[75px]' : isMobile ? 'h-[56px] w-[50px]' : 'h-[72px] w-[64px]'"
    >
      <img :src="resolvedIcon" alt="" class="max-h-full max-w-full object-contain" />
    </div>
    <div
      class="min-w-0 flex-1 border-l border-dashed"
      :class="large ? 'flex h-[86px] flex-col justify-center pl-4' : 'border-black/10 pl-3'"
      :style="large ? { borderColor: textColors.meta + '40' } : undefined"
    >
      <p
        class="truncate font-[700]"
        :class="
          large
            ? 'text-[18px] leading-[22px] text-black'
            : 'text-[13px] text-[var(--color-ticket-voucher-title)]'
        "
      >
        {{ data.title }}
      </p>
      <p
        v-if="data.rewardText"
        :class="
          large ? 'mt-1 truncate text-[14px] leading-[17px]' : 'mt-0.5 text-[12px] font-[500]'
        "
        :style="{ color: textColors.reward }"
      >
        {{ data.rewardText }}
      </p>
      <p
        v-if="data.expiresAt"
        :class="large ? 'mt-4 text-[12px] leading-[15px]' : 'mt-0.5 text-[10px]'"
        :style="{ color: textColors.meta }"
      >
        {{ t('luckySpinPage.expiresOn') }}: {{ data.expiresAt }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useIsMobile } from '@/composables/useMediaQuery'
import type { TicketVoucherCardData } from '@/views/activity/ticket/shared/types'
import {
  getGameIcon,
  getVoucherCardBg,
  getVoucherCardTextColors
} from '@/views/activity/ticket/shared/constants'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

interface Props {
  data: TicketVoucherCardData
  large?: boolean
}

const props = defineProps<Props>()
const { t } = useI18n()
const isMobile = useIsMobile()

const resolvedBg = computed(() => props.data.bgColor ?? getVoucherCardBg(props.data.type))

const textColors = computed(() => getVoucherCardTextColors(props.data.type))

const resolvedIcon = computed(() => props.data.icon ?? getGameIcon(props.data.type))
</script>

<style scoped>
.ticket-voucher-card {
  --color-ticket-voucher-title: #1a1a1a;
}
</style>
