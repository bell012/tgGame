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
    <PromotionActivityRules :activity="activity" :is-desktop="isDesktop" />
  </section>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { ActivityListItem } from '@/api/interface/activity'
import { usePromotionRewardDisplay } from '../usePromotionRewardDisplay'
import PromotionActivityRules from './PromotionActivityRules.vue'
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

const { t } = useI18n()
const { currency, amount, mobileTableAmount, desktopAmount, ticketName } =
  usePromotionRewardDisplay(() => props.activity)
</script>

<style scoped>
.trigger-reward-heading {
  @apply h-[35px] w-1/3 px-1 font-normal sm:h-11 sm:px-2;
}

.trigger-reward-cell {
  @apply h-[100px] px-1 py-2 sm:h-20 sm:px-2;
}
</style>
