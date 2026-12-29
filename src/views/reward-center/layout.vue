<template>
  <div class="mx-auto max-w-[1336px] p-4 lg:p-3.5">
    <TabletPageHeader class="mb-4" :title="$t('menu.rewards')" />
    <h2 class="sm:max-lg:hidden mb-4 text-xl font-bold text-text-1 max-lg:leading-6">
      {{ $t('rewardCenter.title') }}
    </h2>
    <div class="flex flex-col gap-4 lg:flex-row lg:justify-center lg:gap-6">
      <aside class="min-w-0 shrink-0 lg:w-[calc(100%*280/1308)]">
        <nav
          ref="menu"
          class="scrollbar-none flex gap-2 overflow-x-auto max-lg:select-none lg:block lg:space-y-2 lg:overflow-visible lg:rounded-xl lg:bg-bg-2 lg:p-4"
        >
          <button
            v-for="tab in tabs"
            :key="tab"
            data-scroll-center
            :aria-pressed="activeTab === tab"
            type="button"
            :title="tabLabel(tab)"
            :class="getRewardCenterDesktopTabClass(activeTab === tab)"
            @click="emit('change-tab', tab)"
          >
            <span class="truncate">{{ tabLabel(tab) }}</span>
          </button>
        </nav>
      </aside>

      <main class="min-w-0 lg:flex-1">
        <slot />
      </main>
    </div>
  </div>

  <CommonFooter class="mt-[40px]" />
</template>

<script setup lang="ts">
import TabletPageHeader from '@/components/common/TabletPageHeader.vue'
import CommonFooter from '@/components/commonFooter.vue'
import { useTabletMenuScroll } from '@/composables/useTabletMenuScroll'
import { getRewardCenterDesktopTabClass, REWARD_CENTER_TABS, type RewardCenterTab } from './shared'
import { useI18n } from 'vue-i18n'

defineProps<{
  activeTab: RewardCenterTab
}>()

const emit = defineEmits<{
  'change-tab': [tab: RewardCenterTab]
}>()

const { t } = useI18n()
const { menu } = useTabletMenuScroll()
const tabs = REWARD_CENTER_TABS

const tabLabel = (tab: RewardCenterTab) =>
  tab === 'pending' ? t('rewardCenter.tabs.pending') : t('rewardCenter.tabs.claimed')
</script>
