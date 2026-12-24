<template>
  <div class="min-h-screen bg-bg-1 pt-4 font-inter text-text-1">
    <div class="px-4 lg:px-[14px]">
      <div class="mx-auto w-full max-w-[1336px]">
        <h1 class="mb-4 text-xl font-bold leading-6 max-lg:sr-only">
          {{ t('referral.multi.title') }}
        </h1>
        <!-- 等接口确认后一次渲染完整导航，加载时只占用原有 Tab 栏高度。 -->
        <div
          v-if="tabState === 'loading'"
          role="status"
          :aria-label="t('common.loading')"
          class="h-10 rounded-lg bg-bg-8 motion-safe:animate-pulse"
        >
          <div class="flex h-full items-center justify-around gap-3 px-4" aria-hidden="true">
            <span v-for="item in 5" :key="item" class="h-3 w-1/2 max-w-24 rounded bg-opacity-10" />
          </div>
        </div>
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
        <div class="pt-4 lg:pt-6"><slot /></div>
      </div>
    </div>
    <CommonFooter class="mt-10" />
  </div>
</template>

<script setup lang="ts">
import Api from '@/api'
import CommonFooter from '@/components/commonFooter.vue'
import { useTabletMenuScroll } from '@/composables/useTabletMenuScroll'
import { useUserStore } from '@/stores/user'
import { navigateTo } from '@/utils/router'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

type PcAgentTab = 'home' | 'rewards' | 'register' | 'performance' | 'report' | 'introduction'
type RewardTabState = 'loading' | 'visible' | 'hidden'

const props = defineProps<{ currentTab: PcAgentTab; rewardTabState?: RewardTabState }>()

const { t, locale } = useI18n()
const userStore = useUserStore()
const queriedTabState = ref<RewardTabState>('loading')
const tabState = computed(() => props.rewardTabState ?? queriedTabState.value)

// 奖励页用自己的查询结果控制 Tab，其余代理页仅查询当前账号是否有奖励档位。
watch(
  [
    () => props.currentTab,
    () => userStore.userInfo?.rowId ?? userStore.acctInfo?.memberRowId,
    () => userStore.acctInfo?.currency,
    locale
  ],
  async ([currentTab], _, onCleanup) => {
    if (currentTab === 'rewards') return
    let current = true
    onCleanup(() => {
      current = false
    })
    queriedTabState.value = 'loading'
    try {
      const { code, result } = await Api.agentMulti.queryRewardBoxes({ channelId: '3' })
      if (current) {
        queriedTabState.value =
          code === 'C2' && Array.isArray(result?.boxInfos) && result.boxInfos.length > 0
            ? 'visible'
            : 'hidden'
      }
    } catch {
      if (current) queriedTabState.value = 'hidden'
    }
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
</script>
