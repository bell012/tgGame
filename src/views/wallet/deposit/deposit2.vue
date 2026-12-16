<template>
  <div class="bottom-tab-fixed-header min-h-svh bg-bg-1">
    <DepositPageContent
      :key="depositIntentKey"
      v-model="tabType"
      mode="mobile"
      document-scroll
      :initial-method-code="initialMethodCode"
    >
      <template #header>
        <H5Header
          :fixed-top="false"
          :title="t('deposit.title')"
          showSort
          :rightIcon="DetailsIcon"
          @sort="openDepositOrder"
        />
      </template>
    </DepositPageContent>
  </div>
</template>

<script setup lang="ts">
import H5Header from '@/components/common/H5Header.vue'
import DetailsIcon from '@/static/svg/deposit/record.svg?component'
import { navigateToName } from '@/utils/router'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import DepositPageContent from './components/DepositPageContent.vue'
import { DEFAULT_DEPOSIT_TAB, type DepositTabType } from './shared'

const { t } = useI18n()
const route = useRoute()
const tabType = ref<DepositTabType>(DEFAULT_DEPOSIT_TAB)
const depositIntentKey = ref(0)

/** 读取任务中心充值跳转指定的法币或数字币页签。 */
const resolveTaskCenterDepositTab = (value: unknown): DepositTabType =>
  String(Array.isArray(value) ? value[0] : (value ?? '')).trim() === 'Crypto' ? 'Crypto' : 'Fiat'

/** 读取任务中心指定的支付方式编码，交由充值 Flow 精确预选。 */
const initialMethodCode = computed(() =>
  String(
    Array.isArray(route.query.taskCenterMethodCode)
      ? route.query.taskCenterMethodCode[0]
      : (route.query.taskCenterMethodCode ?? '')
  ).trim()
)

/** 保留充值链接携带的页签和支付方式意图。 */
watch(
  () => [route.query.taskCenterTab, route.query.taskCenterMethodCode] as const,
  ([value, methodCode]) => {
    if (value == null && methodCode == null) return
    tabType.value = resolveTaskCenterDepositTab(value)
    depositIntentKey.value++
  },
  { immediate: true }
)

const openDepositOrder = () => {
  void navigateToName('my-orders')
}
</script>
