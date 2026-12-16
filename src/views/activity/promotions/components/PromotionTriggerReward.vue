<template>
  <section :class="isDesktop ? 'rounded-2xl bg-bg-2 p-6' : 'flex flex-col gap-3'">
    <PromotionSectionTitle v-if="!isDesktop" :is-desktop="false" />
    <h3 class="text-sm text-text-1 sm:mb-4 sm:text-base sm:font-bold">
      {{ heading }}
    </h3>
    <PromotionRewardTable :is-desktop="isDesktop">
      <template #head>
        <tr>
          <th scope="col" class="trigger-reward-heading">
            {{ t('activityPromotions.registration.trigger') }}
          </th>
          <th scope="col" class="trigger-reward-heading">
            {{ t('activityPromotions.detail.rewardAmount') }}
          </th>
          <th scope="col" class="trigger-reward-heading">
            {{ t('activityPromotions.detail.status') }}
          </th>
        </tr>
      </template>
      <tr class="text-xs font-bold sm:text-sm">
        <td class="trigger-reward-cell">{{ trigger }}</td>
        <td class="trigger-reward-cell">
          <template v-if="amount !== undefined">
            <span>{{ isDesktop ? desktopAmount : mobileTableAmount }}</span>
            <span v-if="!isDesktop && currency" class="ml-0.5 text-[10px] font-normal">{{
              currency
            }}</span>
          </template>
          <p v-if="ticketName" class="mt-1 text-theme-primary">{{ ticketName }}</p>
          <span v-else-if="amount === undefined">—</span>
        </td>
        <td
          class="trigger-reward-cell"
          :class="highlightStatus ? 'text-theme-primary' : 'text-text-3'"
        >
          {{ statusText }}
        </td>
      </tr>
    </PromotionRewardTable>
    <img v-if="rulesImage" :src="rulesImage" alt="" class="mt-2 w-full rounded-xl sm:mt-4" />
    <div
      v-else-if="isRichText"
      class="trigger-reward-rules mt-2 text-sm leading-relaxed text-text-2 sm:mt-4"
      v-html="rules"
    />
    <p
      v-else-if="rules"
      class="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-text-2 sm:mt-4"
    >
      {{ rules }}
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ActivityListItem } from '@/api/interface/activity'
import { useDisplayCurrency } from '@/composables/useDisplayCurrency'
import { getActivityChannelContent, getActivityRuleDesc, toPromotionImageUrl } from '../shared'
import { usePromotionRewardDisplay } from '../usePromotionRewardDisplay'
import PromotionRewardTable from './PromotionRewardTable.vue'
import PromotionSectionTitle from './PromotionSectionTitle.vue'

const props = defineProps<{
  activity: ActivityListItem
  isDesktop: boolean
  heading: string
  trigger: string
  statusText: string
  highlightStatus?: boolean
}>()

const { t, locale } = useI18n()
const { currentCurrencyCode } = useDisplayCurrency()
const { currency, amount, mobileTableAmount, desktopAmount, ticketName } =
  usePromotionRewardDisplay(() => props.activity)

const channelRules = computed(() => {
  void locale.value
  return getActivityChannelContent(props.activity, props.isDesktop ? 'pc' : 'h5')
})
const rulesImage = computed(() =>
  channelRules.value.isImage === 1 ? toPromotionImageUrl(channelRules.value.content) : ''
)
const rules = computed(
  () =>
    (channelRules.value.isImage === 2 && channelRules.value.content) ||
    getActivityRuleDesc(props.activity, currentCurrencyCode.value)
)
const isRichText = computed(() => /<\/?[a-z][^>]*>/i.test(rules.value))
</script>

<style scoped>
.trigger-reward-heading {
  @apply h-[35px] w-1/3 px-1 font-normal sm:h-11 sm:px-2;
}

.trigger-reward-cell {
  @apply h-[100px] px-1 py-2 sm:h-20 sm:px-2;
}

.trigger-reward-rules :deep(p + p),
.trigger-reward-rules :deep(li + li) {
  margin-top: 0.75em;
}

.trigger-reward-rules :deep(img) {
  max-width: 100%;
  height: auto;
}
</style>
