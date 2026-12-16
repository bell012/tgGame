<template>
  <div :class="{ 'bottom-tab-fixed-header': isMobile }">
    <div v-if="isMobile" class="min-h-[calc(100svh-var(--mobile-bottom-tab-space))] bg-bg-1">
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
            :show-back="false"
            :title="t('deposit.title')"
            showSort
            :rightIcon="DetailsIcon"
            @sort="openDepositOrder"
          />
        </template>
      </DepositPageContent>
    </div>
    <PcLayout
      v-else
      :key="depositPageRefreshKey"
      v-model="tabType"
      :initial-method-code="initialMethodCode"
    />
  </div>
</template>

<script setup lang="ts">
import H5Header from '@/components/common/H5Header.vue'
import { useDepositPageRefresh } from '@/composables/useDepositPageRefresh'
import { useIsMobile } from '@/composables/useMediaQuery'
import DetailsIcon from '@/static/svg/deposit/record.svg?component'
import { navigateToName } from '@/utils/router'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import DepositPageContent from './components/DepositPageContent.vue'
import PcLayout from './pc-layout.vue'
import { DEFAULT_DEPOSIT_TAB, type DepositTabType } from './shared'

const { t } = useI18n()

const isMobile = useIsMobile()
const { depositPageRefreshKey } = useDepositPageRefresh()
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

/** 路由携带任务中心充值意图时，使用后台已判定的页签。 */
watch(
  () => [route.name, route.query.taskCenterTab, route.query.taskCenterMethodCode] as const,
  ([name, value, methodCode]) => {
    if (String(name || '').replace(/^Locale/, '') !== 'deposit') return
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

<style scoped lang="scss"></style>
