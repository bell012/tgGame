<template>
  <img v-if="rulesImage" :src="rulesImage" alt="" class="mt-2 w-full rounded-xl sm:mt-4" />
  <div
    v-else-if="isRichText"
    class="promotion-rules mt-2 text-sm leading-relaxed text-text-2 sm:mt-4"
    v-html="rules"
  />
  <p v-else-if="rules" class="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-text-2 sm:mt-4">
    {{ rules }}
  </p>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ActivityListItem } from '@/api/interface/activity'
import { useDisplayCurrency } from '@/composables/useDisplayCurrency'
import { getActivityChannelContent, getActivityRuleDesc, toPromotionImageUrl } from '../shared'

const props = defineProps<{
  activity: ActivityListItem
  isDesktop: boolean
}>()

const { locale } = useI18n()
const { currentCurrencyCode } = useDisplayCurrency()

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
/* 简介富文本可能带有后台设置的行内文字颜色。 */
.promotion-rules :deep(:not(a, a *)) {
  color: inherit !important;
}

.promotion-rules :deep(p + p),
.promotion-rules :deep(li + li) {
  margin-top: 0.75em;
}

.promotion-rules :deep(img) {
  max-width: 100%;
  height: auto;
}
</style>
