<template>
  <div class="min-h-screen bg-bg-1 pt-4 font-inter text-text-1">
    <div class="px-4 lg:px-[14px]">
      <div class="mx-auto w-full max-w-[1336px]">
        <TabletPageHeader class="mb-4" :title="tabletTitle" />
        <h1 class="sm:max-lg:hidden mb-4 text-xl font-bold leading-6">
          {{ t('referral.multi.title') }}
        </h1>
        <!-- 等接口确认后一次渲染完整导航，加载时只占用原有 Tab 栏高度。 -->
        <SkeletonTransition>
          <SkeletonBlock
            v-if="tabState === 'loading'"
            role="status"
            :aria-label="t('common.loading')"
            class="h-10 rounded-lg bg-bg-8 motion-safe:animate-pulse"
          >
            <div class="flex h-full items-center justify-around gap-3 px-4" aria-hidden="true">
              <span
                v-for="item in 5"
                :key="item"
                class="h-3 w-1/2 max-w-24 rounded bg-opacity-10"
              />
            </div>
          </SkeletonBlock>
          <nav
            v-else
            ref="menu"
            :aria-label="t('referral.multi.title')"
            :class="tabState === 'visible' ? 'lg:grid-cols-6' : 'lg:grid-cols-5'"
            class="scrollbar-none h-10 max-lg:flex max-lg:select-none max-lg:gap-2 max-lg:overflow-x-auto max-lg:text-[13px] max-lg:leading-4 lg:grid lg:rounded-lg lg:bg-bg-8 lg:text-sm lg:font-bold"
          >
            <button
              v-for="tab in tabs"
              :key="tab.key"
              type="button"
              data-scroll-center
              class="min-w-0 rounded-lg text-center max-lg:shrink-0 max-lg:whitespace-nowrap max-lg:px-4 lg:px-2"
              :class="
                tab.key === currentTab
                  ? 'max-lg:bg-theme-primary max-lg:font-extrabold max-lg:text-text-4 lg:bg-bg-7 lg:text-text-1'
                  : 'text-text-2 max-lg:bg-bg-2 max-lg:font-normal'
              "
              :aria-current="tab.key === currentTab ? 'page' : undefined"
              @click="navigateTo(tab.path)"
            >
              {{ tab.label }}
            </button>
          </nav>
        </SkeletonTransition>
        <div class="pt-4 lg:pt-6"><slot /></div>
      </div>
    </div>
    <CommonFooter class="mt-10" />
  </div>
</template>

<script setup lang="ts">
import SkeletonBlock from '@/components/common/SkeletonBlock.vue'
import SkeletonTransition from '@/components/common/SkeletonTransition.vue'
import TabletPageHeader from '@/components/common/TabletPageHeader.vue'
import CommonFooter from '@/components/commonFooter.vue'
import { useTabletMenuScroll } from '@/composables/useTabletMenuScroll'
import { usePcAgentRewardTabStore } from '@/stores/pcAgentRewardTab'
import { navigateTo } from '@/utils/router'
import { storeToRefs } from 'pinia'
import { computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'

type PcAgentTab = 'home' | 'rewards' | 'register' | 'performance' | 'report' | 'introduction'

const props = defineProps<{ currentTab: PcAgentTab }>()

const { t } = useI18n()
const rewardTabStore = usePcAgentRewardTabStore()
const { contextKey, tabState } = storeToRefs(rewardTabStore)

// 回到代理首页时重新确认奖励入口，等待期间沿用已确认的 Tab。
watch(
  [contextKey, () => props.currentTab],
  ([, currentTab]) => {
    if (currentTab !== 'rewards') rewardTabStore.ensureTabState(currentTab === 'home')
  },
  { immediate: true }
)
const { menu } = useTabletMenuScroll()
const tabs = computed(
  () =>
    [
      { key: 'home', label: t('referral.multi.title'), path: '/referral' },
      ...(tabState.value === 'visible'
        ? [
            {
              key: 'rewards',
              label: t('referral.multi.rewards.title'),
              path: '/referral/multi/rewards'
            }
          ]
        : []),
      {
        key: 'register',
        label: t('referral.multi.openAccount'),
        path: '/referral/multi/register'
      },
      {
        key: 'performance',
        label: t('referral.multi.performance'),
        path: '/referral/multi/performance'
      },
      {
        key: 'report',
        label: t('referral.multi.report'),
        path: '/referral/multi/report'
      },
      {
        key: 'introduction',
        label: t('referral.multi.introduction'),
        path: '/referral/multi/introduction'
      }
    ] as const
)

const tabletTitle = computed(() => {
  if (props.currentTab === 'home') return t('menu.referral')
  // 奖励入口依赖异步权限，直接访问时也要显示正确标题。
  if (props.currentTab === 'rewards') return t('referral.multi.rewards.title')
  return tabs.value.find(tab => tab.key === props.currentTab)?.label ?? t('menu.referral')
})
</script>
