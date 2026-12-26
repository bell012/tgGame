<template>
  <van-popup
    v-model:show="visible"
    teleport="body"
    :position="isDesktop ? 'center' : 'bottom'"
    :safe-area-inset-bottom="!isDesktop"
    :z-index="10020"
    :tabindex="0"
    class="exchange-history-popup"
    :class="isDesktop ? 'is-desktop' : 'is-mobile'"
    aria-modal="true"
    aria-labelledby="exchange-claim-history-title"
    @keydown.esc.stop="visible = false"
  >
    <div class="exchange-history-panel flex flex-col text-text-1">
      <header
        class="relative flex shrink-0 items-center justify-center px-14"
        :class="isDesktop ? 'min-h-[70px] bg-bg-2' : 'min-h-[54px]'"
      >
        <h3
          id="exchange-claim-history-title"
          class="text-center font-bold"
          :class="isDesktop ? 'text-[22px]' : 'text-base'"
        >
          {{ t('redPacketPanel.redemptionHistory') }}
        </h3>
        <button
          type="button"
          class="absolute top-1/2 flex -translate-y-1/2 items-center justify-center rounded-md bg-bg-3 text-lg leading-none"
          :class="isDesktop ? 'right-5 size-[30px]' : 'right-3.5 size-7'"
          :aria-label="t('common.close')"
          @click="visible = false"
        >
          <span aria-hidden="true">×</span>
        </button>
      </header>

      <div
        class="flex min-h-0 flex-1 flex-col overflow-y-auto"
        :class="isDesktop ? 'p-5' : 'px-3.5 pb-6 pt-1'"
        :aria-busy="loading"
      >
        <p v-if="loading" role="status" class="m-auto py-6 text-sm text-text-2">
          {{ t('common.loading') }}
        </p>
        <div v-else-if="failed" class="m-auto flex flex-col items-center gap-3 py-6 text-sm">
          <p role="status" class="text-text-2">{{ t('activityPromotions.exchange.loadFailed') }}</p>
          <button type="button" class="text-theme-primary" @click="emit('retry')">
            {{ t('activityPromotions.exchange.retry') }}
          </button>
        </div>
        <template v-else-if="record">
          <article
            class="flex items-center justify-between gap-3 rounded-xl"
            :class="
              isDesktop
                ? 'min-h-[104px] bg-bg-2 px-[30px] py-3.5'
                : 'min-h-[70px] bg-bg-4 px-3.5 py-3'
            "
          >
            <div class="min-w-0">
              <p class="break-all font-bold" :class="isDesktop ? 'text-[26px]' : 'text-base'">
                {{ record.promoCode || queriedCode }}
              </p>
              <p class="text-text-2" :class="isDesktop ? 'mt-3 text-lg' : 'mt-1 text-xs'">
                {{ formatUsDateTime12h(record.createTime) }}
              </p>
            </div>
            <p
              class="shrink-0 font-bold text-theme-primary"
              :class="isDesktop ? 'text-[26px]' : 'text-base'"
            >
              {{ amount }}
            </p>
          </article>
          <p class="mt-auto pt-5 text-center text-sm text-text-3">
            {{ t('activityPromotions.exchange.historyEnd') }}
          </p>
        </template>
        <ThemedEmptyState
          v-else
          :dark-image="emptyDark"
          :light-image="emptyLight"
          image-alt=""
          :message="t('common.noData')"
          :container-class="isDesktop ? 'm-auto py-8' : 'm-auto py-4'"
          :image-class="
            isDesktop ? 'h-[220px] w-[240px] object-contain' : 'h-[175px] w-[205px] object-contain'
          "
          text-class="mt-2 text-center text-xs text-text-1 sm:text-sm"
        />
      </div>
    </div>
  </van-popup>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { Popup as VanPopup } from 'vant'
import type { ExchangeCodeRecord } from '@/api/interface/activity'
import ThemedEmptyState from '@/components/common/ThemedEmptyState.vue'
import emptyDark from '@/static/img/explore/default.png'
import emptyLight from '@/static/img/explore/default_white.png'
import { formatUsDateTime12h } from '@/utils/date'
import { getCurrencySymbol } from '@/utils/locale'

const props = defineProps<{
  isDesktop: boolean
  loading: boolean
  failed: boolean
  queriedCode: string
  record: ExchangeCodeRecord | null
}>()
const visible = defineModel<boolean>('visible', { required: true })
const emit = defineEmits<{ retry: [] }>()
const { t } = useI18n()

const amount = computed(() => {
  const record = props.record
  if (!record) return ''
  const currency = getCurrencySymbol(record.currency).trim()
  const value = new Intl.NumberFormat('en-US', { maximumFractionDigits: 8 }).format(record.amount)
  return props.isDesktop ? `${currency} ${value}` : `+${currency}${value}`
})
</script>

<style scoped>
.exchange-history-popup {
  --van-popup-background: var(--color-background-level-1);

  overflow: hidden;
}

.exchange-history-popup.is-desktop {
  width: min(480px, calc(100% - 32px));
  border-radius: 10px;
}

.exchange-history-popup.is-mobile {
  border-radius: 14px 14px 0 0;
}

.exchange-history-panel {
  max-height: min(88dvh, 880px);
}

.is-mobile .exchange-history-panel {
  min-height: min(425px, 78dvh);
  max-height: 78dvh;
}
</style>
