<template>
  <div class="w-full px-4 pb-10 max-lg:[container:vip/inline-size] lg:px-3.5">
    <div class="mx-auto mt-4 max-w-[1388px]">
      <h1
        class="mx-auto max-w-[1308px] text-xl font-bold text-text-1 max-lg:font-inter max-lg:leading-6 [@container_vip_(width<40rem)]:text-base"
      >
        {{ $t('userMenu.vipClub') }}
      </h1>

      <div class="mt-4">
        <div
          class="max-lg:h-[220px] max-lg:font-inter [@container_vip_(width<40rem)]:h-40 lg:grid lg:h-[256px] lg:grid-cols-[28px_minmax(0,1fr)_28px] lg:items-center lg:gap-3"
        >
          <button
            type="button"
            :disabled="!canGoPrev"
            @click="goToPrevVip"
            :class="canGoPrev ? 'cursor-pointer' : 'cursor-not-allowed'"
            class="hidden h-10 items-center justify-center rounded-lg bg-opacity-5 transition-opacity lg:flex"
          >
            <Arrow_left :class="canGoPrev ? 'h-6 w-6 text-text-1' : 'h-6 w-6 text-text-3'" />
          </button>

          <div
            class="vip-card-stage max-lg:cursor-grab max-lg:touch-pan-y max-lg:touch-pinch-zoom max-lg:select-none max-lg:active:cursor-grabbing"
            :tabindex="isDesktop ? undefined : 0"
            @pointerdown="startVipSwipe"
            @pointerup="finishVipSwipe"
            @lostpointercapture="swipeStart = null"
            @keydown.left="!isDesktop && goToPrevVip()"
            @keydown.right="!isDesktop && goToNextVip()"
          >
            <Transition :name="vipCardTransitionName">
              <section
                :key="viewedVipLevel"
                class="vip-card-panel flex items-center justify-between overflow-hidden rounded-[30px] max-lg:pl-16 max-lg:pr-[47px] [@container_vip_(width<40rem)]:rounded-[15px] [@container_vip_(width<40rem)]:px-5"
                :style="{ background: viewedVipCardTheme.background }"
              >
                <div
                  class="min-w-0 max-w-[847px] flex-1 max-lg:grid max-lg:h-full max-lg:grid-cols-1 max-lg:grid-rows-[auto_minmax(0,40px)_auto_16px_auto] max-lg:content-end max-lg:py-5 [@container_vip_(width<40rem)]:grid-rows-[auto_minmax(0,15px)_auto_minmax(0,15px)_auto] [@container_vip_(width<40rem)]:content-center [@container_vip_(width<40rem)]:py-1.5 lg:flex lg:flex-col lg:pt-5"
                >
                  <div
                    class="vip-card-heading flex items-center gap-6 [@container_vip_(width<40rem)]:gap-3 lg:gap-[25px]"
                  >
                    <div class="flex shrink-0 items-center">
                      <span
                        aria-hidden="true"
                        class="h-12 w-[54px] [@container_vip_(width<40rem)]:h-[30px] [@container_vip_(width<40rem)]:w-[33px] lg:h-[59px] lg:w-[66px]"
                        :style="
                          getVipMaskIconStyle(
                            viewedVipCardTheme.wordmarkIcon,
                            viewedVipCardTheme.vipColor
                          )
                        "
                      ></span>
                      <span
                        aria-hidden="true"
                        class="h-[45px] [@container_vip_(width<40rem)]:ml-[3px] [@container_vip_(width<40rem)]:h-[30px] lg:ml-px lg:h-[59px]"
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
                      class="min-w-0 flex-1 space-y-3 text-xl leading-6 [@container_vip_(width<40rem)]:space-y-1.5 [@container_vip_(width<40rem)]:text-xs lg:text-[clamp(14px,2.2cqw,20px)] lg:leading-none"
                      :style="{ color: viewedVipCardTheme.progressTextColor }"
                    >
                      <div
                        v-for="item in progressItems"
                        :key="item.key"
                        class="flex flex-wrap max-lg:gap-x-2 max-lg:[overflow-wrap:anywhere] [@container_vip_(width<40rem)]:gap-x-1"
                      >
                        <span class="max-lg:break-keep">{{ item.label }}：</span>
                        <span class="font-[700]">
                          {{ item.displayText ?? `${item.current}/${item.target}` }}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div class="max-lg:contents lg:mt-[min(5cqw,48px)]">
                    <div
                      class="h-3 overflow-hidden rounded-full max-lg:row-start-3 [@container_vip_(width<40rem)]:h-2 max-lg:w-[calc(100cqw*365/736)] max-lg:max-w-full lg:h-[18px]"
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
                      class="text-base max-lg:row-start-5 max-lg:leading-5 [@container_vip_(width<40rem)]:text-xs lg:mt-4"
                      :style="{ color: viewedVipCardTheme.progressTextColor }"
                    >
                      {{ $t(viewedVipCardTheme.goalHintKey) }}
                    </p>
                  </div>
                </div>

                <div
                  class="pointer-events-none relative mt-[13px] h-[168px] w-[179px] shrink-0 self-start [@container_vip_(width<40rem)]:mt-0 [@container_vip_(width<40rem)]:h-40 [@container_vip_(width<40rem)]:w-[120px] [@container_vip_(width<40rem)]:self-center lg:contents"
                >
                  <img
                    :src="viewedVipCardTheme.rightDecorationIcon"
                    alt=""
                    aria-hidden="true"
                    class="pointer-events-none shrink-0 object-contain max-lg:absolute max-lg:left-1/2 max-lg:size-[212px] max-lg:max-w-none max-lg:-translate-x-1/2 [@container_vip_(width<40rem)]:top-1/2 [@container_vip_(width<40rem)]:size-40 [@container_vip_(width<40rem)]:-translate-y-1/2 lg:h-full lg:w-1/4 lg:max-w-[282px]"
                  />
                </div>
                <component
                  :is="viewedVipCardTheme.cornerBadgeIcon"
                  class="pointer-events-none absolute bottom-0 right-0 z-[2] h-[54px] w-16 text-common-100 [@container_vip_(width<40rem)]:h-[21px] [@container_vip_(width<40rem)]:w-[25px] lg:-bottom-0.5 lg:-right-[3px]"
                />
              </section>
            </Transition>
          </div>

          <button
            type="button"
            :disabled="!canGoNext"
            @click="goToNextVip"
            :class="canGoNext ? 'cursor-pointer' : 'cursor-not-allowed'"
            class="hidden h-10 items-center justify-center rounded-lg bg-opacity-5 transition-opacity lg:flex"
          >
            <Arrow_right :class="canGoNext ? 'h-6 w-6 text-text-1' : 'h-6 w-6 text-text-3'" />
          </button>
        </div>
      </div>
    </div>

    <div class="mx-auto max-w-[1308px]">
      <div
        class="my-4 flex items-center max-lg:font-inter [@container_vip_(width<40rem)]:mt-3.5 [@container_vip_(width<40rem)]:mb-[7px]"
      >
        <span class="text-sm font-bold text-text-1 max-lg:leading-[17px]">
          {{ $t('vipPage.exclusiveBenefitsTitle', { vipId: currentVipLevel }) }}
        </span>
        <button
          type="button"
          class="flex items-center justify-center px-3 [@container_vip_(width<40rem)]:px-[7px] [@container_vip_(width<40rem)]:py-1 lg:py-1"
          :aria-label="$t('vipPage.benefitExplainPopup.title')"
          @click="openBenefitExplainPopup"
        >
          <ExplainIcon class="size-4 text-text-2 [@container_vip_(width<40rem)]:size-3.5" />
        </button>
      </div>

      <section
        class="grid grid-cols-3 max-lg:font-inter max-lg:[--card-gap:11px] [@container_vip_(width<40rem)]:[--card-gap:7px] max-lg:gap-[var(--card-gap)] max-lg:[--card-unit:calc((100cqw-2*var(--card-gap))/3/238)] lg:gap-3.5"
      >
        <article
          v-for="card in benefitCards"
          :key="card.key"
          :style="{ background: card.background }"
          class="flex min-w-0 flex-col items-center overflow-hidden rounded-[32px] max-lg:min-h-[calc(312*var(--card-unit))] max-lg:px-[calc(25*var(--card-unit))] max-lg:pt-[calc(36*var(--card-unit))] max-lg:pb-[calc(25*var(--card-unit))] max-lg:[overflow-wrap:anywhere] [@container_vip_(width<40rem)]:rounded-2xl lg:h-[365px] lg:px-[52px] lg:py-9"
        >
          <img
            :src="card.image"
            alt="VIP Benefit"
            class="shrink-0 object-contain max-lg:size-[calc(106*var(--card-unit))] lg:size-[148px]"
          />

          <p
            class="text-center font-bold text-text-1 max-lg:mt-[calc(8*var(--card-unit))] max-lg:max-w-full max-lg:grow max-lg:text-[length:max(12px,18*var(--card-unit))] max-lg:leading-[max(16px,22*var(--card-unit))] lg:mt-2 lg:text-lg"
          >
            {{ card.title }}
          </p>
          <p
            class="text-center font-bold text-text-1 max-lg:mt-[calc(8*var(--card-unit))] max-lg:max-w-full max-lg:text-[length:max(16px,29.23*var(--card-unit))] max-lg:leading-[max(20px,35*var(--card-unit))] lg:mt-5 lg:text-3xl"
          >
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
            class="relative flex w-full items-center justify-center overflow-hidden font-bold cursor-pointer disabled:cursor-not-allowed max-lg:mt-[calc(20*var(--card-unit))] max-lg:min-h-[max(34px,40*var(--card-unit))] max-lg:rounded-[calc(8*var(--card-unit))] max-lg:text-[length:max(12px,14*var(--card-unit))] max-lg:leading-[max(16px,16*var(--card-unit))] lg:mt-5 lg:h-10 lg:w-[300px] lg:rounded-lg lg:text-sm"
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
      <section class="mt-4 [@container_vip_(width<40rem)]:mt-3.5 lg:mt-6">
        <div
          class="flex w-full max-lg:rounded-lg max-lg:font-inter"
          :class="PC_SEGMENTED_TABS_CLASS"
        >
          <button
            type="button"
            class="h-12 w-full rounded-[8px] p-3.5 font-bold max-lg:rounded-lg max-lg:leading-5 [@container_vip_(width<40rem)]:h-[39px] [@container_vip_(width<40rem)]:px-2 [@container_vip_(width<40rem)]:py-0"
            :class="[
              PC_SEGMENTED_TAB_CLASS,
              activeContentTab === 'comparison'
                ? 'text-base [@container_vip_(width<40rem)]:text-sm'
                : 'text-base [@container_vip_(width<40rem)]:text-xs',
              getPcSegmentedTabStateClass(activeContentTab === 'comparison')
            ]"
            @click="activeContentTab = 'comparison'"
          >
            {{ $t('vipPage.tabs.benefitsComparison') }}
          </button>
          <button
            type="button"
            class="h-12 w-full rounded-[8px] p-3.5 font-bold max-lg:rounded-lg max-lg:leading-5 [@container_vip_(width<40rem)]:h-[39px] [@container_vip_(width<40rem)]:px-2 [@container_vip_(width<40rem)]:py-0"
            :class="[
              PC_SEGMENTED_TAB_CLASS,
              activeContentTab === 'rules'
                ? 'text-base [@container_vip_(width<40rem)]:text-sm'
                : 'text-base [@container_vip_(width<40rem)]:text-xs',
              getPcSegmentedTabStateClass(activeContentTab === 'rules')
            ]"
            @click="activeContentTab = 'rules'"
          >
            {{ $t('vipPage.tabs.vipRules') }}
          </button>
        </div>

        <div class="mt-3 [@container_vip_(width<40rem)]:mt-2.5 lg:mt-6">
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
import { useMediaQuery } from '@/composables/useMediaQuery'
import { useLayoutStore } from '@/stores/layout'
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
const isDesktop = useMediaQuery(`(min-width: ${useLayoutStore().PC_BREAKPOINT}px)`)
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

let swipeStart: { id: number; x: number; y: number } | null = null

const startVipSwipe = (event: PointerEvent) => {
  if (isDesktop.value || !event.isPrimary || event.button !== 0) return
  if (!(event.currentTarget instanceof HTMLElement)) return
  event.currentTarget.setPointerCapture(event.pointerId)
  swipeStart = { id: event.pointerId, x: event.clientX, y: event.clientY }
}

const finishVipSwipe = (event: PointerEvent) => {
  if (isDesktop.value || swipeStart?.id !== event.pointerId) return
  const dx = event.clientX - swipeStart.x
  const dy = event.clientY - swipeStart.y
  swipeStart = null
  if (Math.abs(dx) < 50 || Math.abs(dx) <= Math.abs(dy)) return
  if (dx < 0) goToNextVip()
  else goToPrevVip()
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
}

@screen lg {
  .vip-card-panel {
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
