<template>
  <div class="flex flex-1 min-h-0 flex-col">
    <div
      v-if="useDocumentScroll"
      class="shrink-0"
      aria-hidden="true"
      data-pull-bounce-anchor="primary"
    >
      <div class="h5-header-spacer h-[49px]" />
    </div>
    <div :class="useDocumentScroll ? 'fixed inset-x-0 top-0 z-[99] bg-bg-1' : 'contents'">
      <slot v-if="useDocumentScroll" name="header" />
    </div>
    <div :class="tabHeaderWrapperClass">
      <WalletMobileSegmentedTabs
        v-if="props.mode === 'mobile'"
        :model-value="props.modelValue"
        :tabs="depositMobileTabs"
        @update:model-value="setActiveTab($event as DepositTabType)"
      />
      <div v-else :class="tabHeaderClass">
        <button
          v-for="tab in depositTabs"
          :key="tab"
          class="relative flex-1 transition-all duration-200 tab-button-new"
          :class="getTabClass(tab)"
          @click.stop="setActiveTab(tab)"
        >
          <span>{{ getTabLabel(tab) }}</span>
        </button>
      </div>
    </div>

    <div
      class="w-full flex-1 min-h-0 relative"
      :class="[
        contentClass,
        { 'bottom-tab-content': useDocumentScroll },
        useDocumentScroll ? 'overflow-visible' : 'overflow-y-auto overscroll-contain'
      ]"
    >
      <template v-if="props.mode === 'pc'">
        <DepositPcCryptoPanel
          v-if="props.modelValue === 'Crypto'"
          ref="activePanel"
          :embedded="embedded"
          :teleport-target="teleportTarget"
          :initial-method-code="props.initialMethodCode"
          @hidden="handleHidden"
        />
        <DepositPcFiatPanel
          v-else-if="props.modelValue === 'Fiat'"
          ref="activePanel"
          :embedded="embedded"
          :teleport-target="teleportTarget"
          :initial-method-code="props.initialMethodCode"
          @hidden="handleHidden"
        />
      </template>

      <template v-else>
        <DepositMobileCryptoPanel
          v-if="props.modelValue === 'Crypto'"
          ref="activePanel"
          :embedded="embedded"
          :document-scroll="useDocumentScroll"
          :teleport-target="teleportTarget"
          :initial-method-code="props.initialMethodCode"
          @hidden="handleHidden"
        />
        <DepositMobileFiatPanel
          v-else-if="props.modelValue === 'Fiat'"
          ref="activePanel"
          :embedded="embedded"
          :document-scroll="useDocumentScroll"
          :teleport-target="teleportTarget"
          :initial-method-code="props.initialMethodCode"
          @hidden="handleHidden"
        />
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { scrollPageTo } from '@/utils/pageScroll'

import { getPcSegmentedTabStateClass } from '@/components/common/pcSegmentedTabs'
import WalletMobileSegmentedTabs from '../../components/WalletMobileSegmentedTabs.vue'
import { WALLET_TABS_CLASS } from '../../shared'

import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  DEPOSIT_TABS,
  getDepositTabI18nKey,
  type DepositPageMode,
  type DepositTabType
} from '../shared'
import DepositMobileCryptoPanel from './DepositMobileCryptoPanel.vue'
import DepositMobileFiatPanel from './DepositMobileFiatPanel.vue'
import DepositPcCryptoPanel from './DepositPcCryptoPanel.vue'
import DepositPcFiatPanel from './DepositPcFiatPanel.vue'

interface Props {
  mode: DepositPageMode
  modelValue: DepositTabType
  initialMethodCode?: string
  embedded?: boolean
  teleportTarget?: HTMLElement | null
  documentScroll?: boolean
}

const props = defineProps<Props>()

const emit = defineEmits<{
  'update:modelValue': [val: DepositTabType]
  hidden: [val: boolean]
}>()

const { t } = useI18n()
const depositTabs = DEPOSIT_TABS
const useDocumentScroll = computed(
  () => props.documentScroll && props.mode === 'mobile' && !props.embedded
)

const panelMaxHeightClass = computed(() =>
  props.modelValue === 'Crypto' ? 'sm:max-h-[598px]' : 'sm:max-h-[499px]'
)

const tabHeaderWrapperClass = computed(() =>
  props.mode === 'pc' ? 'w-full shrink-0' : 'w-full shrink-0 flex flex-col bg-bg-1 px-4 pt-4'
)

const tabHeaderClass = computed(() => [
  'flex w-full bg-bg-8 rounded-[8px]',
  !props.embedded && WALLET_TABS_CLASS
])

const contentClass = computed(() =>
  props.mode === 'pc'
    ? 'mt-4 bg-bg-1 rounded-lg'
    : [
        !useDocumentScroll.value && panelMaxHeightClass.value,
        'p-4 bg-bg-1 rounded-bl-lg rounded-br-lg'
      ]
)

const getTabClass = (tab: DepositTabType) => {
  const isActive = props.modelValue === tab

  return [
    'text-sm py-3 font-bold',
    'rounded-[8px]',
    !props.embedded && 'max-lg:rounded-lg max-lg:leading-[17px]',
    getPcSegmentedTabStateClass(isActive)
  ]
}

const getTabLabel = (tab: DepositTabType) => t(getDepositTabI18nKey(tab))

const depositMobileTabs = computed(() =>
  depositTabs.map(tab => ({ value: tab, label: getTabLabel(tab) }))
)

const setActiveTab = (tab: DepositTabType) => {
  const resetDocumentScroll = useDocumentScroll.value && tab !== props.modelValue
  emit('update:modelValue', tab)
  if (resetDocumentScroll) {
    scrollPageTo({ top: 0, behavior: 'instant' })
  }
}

const handleHidden = (val: boolean) => {
  emit('hidden', val)
}

const activePanel = ref<
  | InstanceType<typeof DepositPcFiatPanel>
  | InstanceType<typeof DepositPcCryptoPanel>
  | InstanceType<typeof DepositMobileFiatPanel>
  | InstanceType<typeof DepositMobileCryptoPanel>
>()
defineExpose({ back: () => activePanel.value?.back() ?? false })
</script>

<style scoped lang="scss">
.tab-button-new {
  position: relative;

  &:active {
    transform: scale(0.98);
  }
}
</style>
