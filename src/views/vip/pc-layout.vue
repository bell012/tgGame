<template>
  <div class="w-full px-[14px] pb-[40px]">
    <div class="mx-auto mt-4 max-w-[1388px]">
      <h1 class="mx-auto max-w-[1308px] text-xl font-[700] text-text-1">
        {{ $t('userMenu.vipClub') }}
      </h1>

      <div class="mt-4">
        <div class="grid h-[256px] grid-cols-[28px_minmax(0,1fr)_28px] items-center gap-3">
          <button
            type="button"
            :disabled="!canGoPrev"
            @click="goToPrevVip"
            :class="canGoPrev ? 'cursor-pointer' : 'cursor-not-allowed'"
            class="flex h-10 items-center justify-center rounded-lg bg-opacity-5 transition-opacity"
          >
            <Arrow_left :class="canGoPrev ? 'h-6 w-6 text-text-1' : 'h-6 w-6 text-text-3'" />
          </button>

          <div class="vip-card-stage">
            <Transition :name="vipCardTransitionName">
              <section
                :key="viewedVipLevel"
                class="vip-card-panel flex items-center justify-between overflow-hidden rounded-[30px]"
                :style="{ background: viewedVipCardTheme.background }"
              >
                <div class="flex min-w-0 max-w-[847px] flex-1 flex-col pt-5">
                  <div class="vip-card-heading flex items-center gap-[25px]">
                    <div class="flex shrink-0 items-center">
                      <span
                        aria-hidden="true"
                        class="h-[59px] w-[66px]"
                        :style="
                          getVipMaskIconStyle(
                            viewedVipCardTheme.wordmarkIcon,
                            viewedVipCardTheme.vipColor
                          )
                        "
                      ></span>
                      <span
                        aria-hidden="true"
                        class="ml-[1px] h-[59px]"
                        :style="[
                          getVipMaskIconStyle(
                            viewedVipCardTheme.levelNumberIcon,
                            viewedVipCardTheme.vipColor
                          ),
                          { aspectRatio: getVipLevelNumberAspectRatio(viewedVipLevel) }
                        ]"
                      ></span>
                    </div>

                    <div
                      class="min-w-0 flex-1 space-y-3 text-[clamp(14px,2.2cqw,20px)] leading-none"
                      :style="{ color: viewedVipCardTheme.progressTextColor }"
                    >
                      <div v-for="item in progressItems" :key="item.key" class="flex flex-wrap">
                        <span>{{ item.label }}：</span>
                        <span class="font-[700]">
                          {{ item.displayText ?? `${item.current}/${item.target}` }}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div class="mt-[min(5cqw,48px)]">
                    <div
                      class="h-[18px] overflow-hidden rounded-full"
                      :style="{ background: viewedVipCardTheme.progressTrackColor }"
                    >
                      <div
                        class="h-full rounded-full transition-all"
                        :style="{
                          width: `${overallProgress}%`,
                          background: viewedVipCardTheme.progressFillColor
                        }"
                      />
                    </div>

                    <p
                      class="mt-[16px] text-base"
                      :style="{ color: viewedVipCardTheme.progressTextColor }"
                    >
                      {{ $t(viewedVipCardTheme.goalHintKey) }}
                    </p>
                  </div>
                </div>

                <img
                  :src="viewedVipCardTheme.rightDecorationIcon"
                  alt=""
                  aria-hidden="true"
                  class="pointer-events-none h-full w-1/4 max-w-[282px] shrink-0 object-contain"
                />
                <component
                  :is="viewedVipCardTheme.cornerBadgeIcon"
                  class="pointer-events-none absolute bottom-[-2px] right-[-3px] z-[2] h-[54px] w-[64px] text-common-100"
                />
              </section>
            </Transition>
          </div>

          <button
            type="button"
            :disabled="!canGoNext"
            @click="goToNextVip"
            :class="canGoNext ? 'cursor-pointer' : 'cursor-not-allowed'"
            class="flex h-10 items-center justify-center rounded-lg bg-opacity-5 transition-opacity"
          >
            <Arrow_right :class="canGoNext ? 'h-6 w-6 text-text-1' : 'h-6 w-6 text-text-3'" />
          </button>
        </div>
      </div>
    </div>

    <div class="mx-auto max-w-[1308px]">
      <div class="my-4 flex items-center">
        <span class="text-sm font-[700] text-text-1">
          {{ $t('vipPage.exclusiveBenefitsTitle', { vipId: currentVipLevel }) }}
        </span>
        <button
          type="button"
          class="flex items-center justify-center px-[12px] py-[4px]"
          @click="openBenefitExplainPopup"
        >
          <ExplainIcon class="h-4 w-4 text-text-2" />
        </button>
      </div>

      <section class="grid grid-cols-3 gap-3.5">
        <article
          v-for="card in benefitCards"
          :key="card.key"
          :style="{ background: card.background }"
          class="flex h-[365px] flex-col items-center overflow-hidden rounded-[32px] px-[52px] py-[36px]"
        >
          <img
            :src="card.image"
            alt="VIP Benefit"
            class="h-[148px] w-[148px] shrink-0 object-contain"
          />

          <p class="mt-[8px] text-center text-lg font-[700] text-text-1">
            {{ card.title }}
          </p>
          <p class="mt-[20px] text-center text-3xl font-[700] text-text-1">
            {{ card.amount }}
          </p>

          <button
            type="button"
            :disabled="
              isBenefitDisabled(card) || (card.status === 'claim' && claimingCardKey === card.key)
            "
            @click="handleBenefitAction(card)"
            :class="
              isBenefitDisabled(card)
                ? 'bg-theme-2 text-text-4'
                : card.status === 'claim'
                  ? 'bg-theme-primary text-text-4'
                  : 'text-secondary-7 border border-secondary-7'
            "
            class="relative mt-[20px] flex h-[40px] w-[300px] items-center justify-center overflow-hidden rounded-lg text-sm font-[700] cursor-pointer disabled:cursor-not-allowed"
          >
            <span
              v-if="card.status === 'claimed'"
              class="pointer-events-none absolute -inset-px z-[1] rounded-[inherit]"
            ></span>
            <span class="relative z-[2]">{{ card.buttonText }}</span>
          </button>
        </article>
      </section>

      <!-- tab栏 -->
      <section class="mt-[24px]">
        <div class="flex w-full" :class="PC_SEGMENTED_TABS_CLASS">
          <button
            type="button"
            class="h-[48px] w-full rounded-[8px] p-[14px] font-[700]"
            :class="[
              PC_SEGMENTED_TAB_CLASS,
              'text-base',
              getPcSegmentedTabStateClass(activeContentTab === 'comparison')
            ]"
            @click="activeContentTab = 'comparison'"
          >
            {{ $t('vipPage.tabs.benefitsComparison') }}
          </button>
          <button
            type="button"
            class="h-[48px] w-full rounded-[8px] p-[14px] font-[700]"
            :class="[
              PC_SEGMENTED_TAB_CLASS,
              'text-base',
              getPcSegmentedTabStateClass(activeContentTab === 'rules')
            ]"
            @click="activeContentTab = 'rules'"
          >
            {{ $t('vipPage.tabs.vipRules') }}
          </button>
        </div>

        <div class="mt-[24px]">
          <BenefitComparisonPanel
            v-if="activeContentTab === 'comparison'"
            :columns="benefitComparisonColumns"
          />
          <VipRulesContent v-else :retention-cards="retentionCards" :rules="rules" />
        </div>
      </section>

      <!-- 领取弹窗 -->
      <ClaimSuccessPopup
        v-model:visible="showClaimSuccessPopup"
        :amount="claimSuccessAmount"
        :close-on-overlay-click="false"
        @confirm="confirmClaimSuccess"
      />
      <LevelUpConfirmationPopup
        v-model="showLevelUpConfirmationPopup"
        :total-amount="levelUpClaimSummary.totalAmount"
        :reward-count="levelUpClaimSummary.rewardCount"
        :items="levelUpClaimSummary.items"
        :claiming="claimingCardKey === 'levelUp'"
        @confirm="confirmLevelUpClaim"
      />
      <BenefitExplainPopup v-if="showBenefitExplainPopup" @close="closeBenefitExplainPopup" />
    </div>
  </div>
  <CommonFooter class="mt-[40px]" />
</template>

<script setup lang="ts">
import {
  PC_SEGMENTED_TABS_CLASS,
  PC_SEGMENTED_TAB_CLASS,
  getPcSegmentedTabStateClass
} from '@/components/common/pcSegmentedTabs'

import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import CommonFooter from '@/components/commonFooter.vue'
import { useVipStore } from '@/stores/vip'
import ExplainIcon from '@/static/svg/vip/explain.svg?component'
import { navigateTo } from '@/utils/router'
import ClaimSuccessPopup from '@/components/common/ClaimSuccessPopup.vue'
import BenefitComparisonPanel from './BenefitComparisonPanel.vue'
import BenefitExplainPopup from './BenefitExplainPopup.vue'
import LevelUpConfirmationPopup from './LevelUpConfirmationPopup.vue'
import VipRulesContent from './VipRulesContent.vue'
import {
  claimVipBenefit,
  getVipLevelNumberAspectRatio,
  getVipMaskIconStyle,
  type VipBenefitCard,
  useVipPageData
} from './shared'
import Arrow_left from '@/static/svg/arrow_left.svg?component'
import Arrow_right from '@/static/svg/arrow_right2.svg?component'

const { t } = useI18n()
const vipStore = useVipStore()
const showBenefitExplainPopup = ref(false)
const showLevelUpConfirmationPopup = ref(false)
const showClaimSuccessPopup = ref(false)
const claimSuccessAmount = ref('0.00')
const claimingCardKey = ref<VipBenefitCard['key'] | null>(null)
const pendingLevelUpCard = ref<VipBenefitCard | null>(null)
const activeContentTab = ref<'comparison' | 'rules'>('comparison')
const selectedVipIndex = ref(0)
const hasInitializedViewedVip = ref(false)
const vipCardTransitionName = ref<'vip-card-slide-next' | 'vip-card-slide-prev'>(
  'vip-card-slide-next'
)

const selectedVipId = computed(() => {
  return vipLevels.value[selectedVipIndex.value]?.vipId ?? currentVipLevel.value
})

const {
  vipLevels,
  currentVipLevel,
  viewedVipLevel,
  viewedVipCardTheme,
  progressItems,
  overallProgress,
  benefitCards,
  isBenefitDisabled,
  levelUpClaimSummary,
  benefitComparisonColumns,
  retentionCards,
  rules,
  initializeVipPage
} = useVipPageData(t, { viewedVipId: selectedVipId })

const canGoPrev = computed(() => selectedVipIndex.value > 0)
const canGoNext = computed(() => selectedVipIndex.value < vipLevels.value.length - 1)

const updateSelectedVipIndex = (nextIndex: number, direction: 'prev' | 'next') => {
  if (
    nextIndex === selectedVipIndex.value ||
    nextIndex < 0 ||
    nextIndex >= vipLevels.value.length
  ) {
    return
  }

  vipCardTransitionName.value = direction === 'next' ? 'vip-card-slide-next' : 'vip-card-slide-prev'
  selectedVipIndex.value = nextIndex
}

const goToPrevVip = () => {
  if (!canGoPrev.value) {
    return
  }

  updateSelectedVipIndex(selectedVipIndex.value - 1, 'prev')
}

const goToNextVip = () => {
  if (!canGoNext.value) {
    return
  }

  updateSelectedVipIndex(selectedVipIndex.value + 1, 'next')
}

const openBenefitExplainPopup = () => {
  showBenefitExplainPopup.value = true
}

const closeBenefitExplainPopup = () => {
  showBenefitExplainPopup.value = false
}

// 打开晋级奖励确认弹窗。
const openLevelUpConfirmationPopup = (card: VipBenefitCard) => {
  pendingLevelUpCard.value = card
  showLevelUpConfirmationPopup.value = true
}

// 按卡片类型执行领取接口，并在成功后刷新数据与弹出成功提示。
const executeBenefitClaim = async (card: VipBenefitCard, successAmount = card.amount) => {
  if (isBenefitDisabled(card) || claimingCardKey.value === card.key) {
    return
  }

  claimingCardKey.value = card.key

  try {
    const response = await claimVipBenefit(card.key)

    if (!response?.success) {
      return
    }

    await vipStore.refreshVipInfo()
    claimSuccessAmount.value = successAmount
    showClaimSuccessPopup.value = true
  } catch (error) {
    console.error(error)
  } finally {
    claimingCardKey.value = null
  }
}

watch(
  [vipLevels, currentVipLevel],
  ([levels, activeVipLevel]) => {
    if (!levels.length) {
      selectedVipIndex.value = 0
      hasInitializedViewedVip.value = false
      return
    }

    const matchedIndex = levels.findIndex(item => item.vipId === activeVipLevel)
    const fallbackIndex = matchedIndex >= 0 ? matchedIndex : 0

    if (!hasInitializedViewedVip.value || !levels[selectedVipIndex.value]) {
      selectedVipIndex.value = fallbackIndex
      hasInitializedViewedVip.value = true
    }
  },
  { immediate: true }
)

watch(showLevelUpConfirmationPopup, visible => {
  if (!visible) {
    pendingLevelUpCard.value = null
  }
})

const handleBenefitAction = async (card: VipBenefitCard) => {
  if (isBenefitDisabled(card)) {
    return
  }

  if (card.status === 'upgrade') {
    void navigateTo('/casino')
    return
  }

  if (card.key === 'levelUp') {
    openLevelUpConfirmationPopup(card)
    return
  }

  await executeBenefitClaim(card)
}

// 确认领取晋级奖励，先关闭确认弹窗，再发起领取请求。
const confirmLevelUpClaim = async () => {
  const targetCard = pendingLevelUpCard.value

  if (!targetCard) {
    return
  }

  showLevelUpConfirmationPopup.value = false
  await nextTick()
  pendingLevelUpCard.value = null
  await executeBenefitClaim(targetCard, levelUpClaimSummary.value.totalAmount)
}

const confirmClaimSuccess = () => {
  showClaimSuccessPopup.value = false
}

// 初始化 VIP 页面所需的用户与等级数据。
onMounted(() => {
  void initializeVipPage()
})
</script>

<style scoped>
.vip-card-stage {
  position: relative;
  container-type: inline-size;
  height: 100%;
  overflow: hidden;
}

.vip-card-panel {
  position: absolute;
  inset: 0;
  gap: min(2cqw, 24px);
  padding-inline: min(5cqw, 64px) min(2.5cqw, 32px);
}

@container (max-width: 720px) {
  .vip-card-heading {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
}

.vip-card-slide-next-enter-active,
.vip-card-slide-next-leave-active,
.vip-card-slide-prev-enter-active,
.vip-card-slide-prev-leave-active {
  transition: all 0.6s ease-in-out;
}

.vip-card-slide-next-enter-from,
.vip-card-slide-prev-leave-to {
  transform: translateX(14%);
  opacity: 0;
}

.vip-card-slide-next-leave-to,
.vip-card-slide-prev-enter-from {
  transform: translateX(-14%);
  opacity: 0;
}
</style>
