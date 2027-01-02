<template>
  <!-- 任务页内容区域 -->
  <section class="relative overflow-hidden" style="font-family: Inter, avertastd, sans-serif">
    <!-- 页面主体容器 -->
    <div
      class="relative mx-auto flex flex-col"
      :class="props.mode === 'pc' ? '  max-full gap-6 pb-10 pt-4' : 'gap-3.5 px-3.5 pb-6 pt-3.5'"
    >
      <!-- PC 顶部区域顺序：可领取奖励卡片在上，任务重置提示在下 -->
      <template v-if="props.mode === 'pc'">
        <!-- 可领取奖励卡片 -->
        <section class="h-[96px] w-full rounded-[16px] bg-bg-2 p-[24px]">
          <!-- 可领取奖励卡片内容 -->
          <div class="flex h-[48px] w-full items-start gap-[36px] self-stretch">
            <!-- 左侧可领取奖励信息区域 -->
            <div class="flex h-[48px] w-[668px] flex-1 items-center gap-[16px]">
              <!-- 标题区域 -->
              <div class="flex h-[20px] items-center gap-[8px]">
                <!-- 可领取奖励图标 -->
                <CommissionOverviewPcIcon
                  class="h-[20px] w-[20px] shrink-0 text-text-1"
                  :aria-label="props.rewardsToClaimLabel"
                />

                <!-- 可领取奖励标题 -->
                <p
                  class="flex h-[19px] items-center text-[16px] font-[700] leading-[19px] text-text-1"
                >
                  {{ `${props.rewardsToClaimLabel}：` }}
                </p>
              </div>

              <!-- 可领取奖励金额 -->
              <span
                class="flex h-[48px] min-w-0 items-center text-[40px] font-[700] leading-[48px] text-theme-primary"
              >
                {{ props.rewardsToClaimAmount }}
              </span>
            </div>

            <!-- 可领取奖励按钮 -->
            <button
              type="button"
              class="flex h-[48px] w-[280px] shrink-0 items-center justify-center gap-[10px] rounded-[8px] p-[8px] text-[14px] font-[700] leading-[17px] text-text-4"
              :class="isClaimDisabled ? 'cursor-not-allowed bg-theme-2' : 'bg-theme-primary'"
              :disabled="isClaimDisabled"
              :aria-busy="props.claimLoading"
              @click="$emit('claim')"
            >
              {{ props.claimText }}
            </button>
          </div>
        </section>

        <!-- 任务重置提示 -->
        <p class="text-sm font-[400] leading-[22px] text-text-3">
          <span>{{ props.resetHintPrefix }}</span>
          <span class="align-middle text-sm font-[400] leading-[14px] text-text-1">
            {{ props.resetHintCountdown }}
          </span>
          <span>{{ props.resetHintSuffix }}</span>
        </p>
      </template>

      <!-- H5 顶部区域顺序：任务重置提示在上，可领取奖励卡片在下 -->
      <template v-else>
        <!-- 任务重置提示 -->
        <p class="text-[11px] font-[400] leading-[14px] text-text-3">
          <span>{{ props.resetHintPrefix }}</span>
          <span class="align-middle text-[11px] font-[400] leading-[11px] text-text-1">
            {{ props.resetHintCountdown }}
          </span>
          <span>{{ props.resetHintSuffix }}</span>
        </p>

        <!-- 可领取奖励卡片 -->
        <section class="rounded-[10px] bg-bg-2 px-3.5 py-3.5">
          <!-- 可领取奖励移动端布局 -->
          <div class="flex items-center justify-between">
            <!-- 可领取奖励左侧 -->
            <div class="flex min-w-0 items-center gap-2.5">
              <!-- 可领取奖励图标 -->
              <img
                :src="props.coinImage"
                :alt="props.rewardsToClaimLabel"
                class="h-10 w-10 rounded-full object-cover"
              />

              <!-- 可领取奖励文案区域 -->
              <div class="flex min-w-0 flex-col gap-1.5">
                <!-- 可领取奖励标题 -->
                <p class="text-xs font-[400] leading-[15px] text-text-1">
                  {{ props.rewardsToClaimLabel }}
                </p>

                <!-- 可领取奖励金额 -->
                <span class="text-lg font-[700] leading-[22px] text-text-1">
                  {{ props.rewardsToClaimAmount }}
                </span>
              </div>
            </div>

            <!-- 可领取奖励按钮 -->
            <button
              type="button"
              class="flex h-[35px] w-[94px] shrink-0 items-center justify-center rounded-[10px] text-sm font-[700] text-text-4"
              :class="isClaimDisabled ? 'cursor-not-allowed bg-theme-2' : 'bg-theme-primary'"
              :disabled="isClaimDisabled"
              :aria-busy="props.claimLoading"
              @click="$emit('claim')"
            >
              {{ props.claimText }}
            </button>
          </div>
        </section>
      </template>

      <!-- 任务标签区域 -->
      <section class="overflow-x-auto">
        <template v-if="props.mode === 'pc'">
          <!-- PC 任务标签列表 -->
          <div class="flex h-[40px] w-full items-center p-0" :class="PC_SEGMENTED_TABS_CLASS">
            <!-- PC 任务标签项 -->
            <button
              v-for="item in props.tabs"
              :key="item.key"
              type="button"
              class="relative h-[40px] w-[258px] flex-1 rounded-[8px]"
              :class="[
                PC_SEGMENTED_TAB_CLASS,
                getPcSegmentedTabStateClass(props.activeTab === item.key)
              ]"
              @click="$emit('tab-click', item.key)"
            >
              <!-- PC 任务标签文字 -->
              <span
                class="absolute left-1/2 top-1/2 flex h-[17px] -translate-x-1/2 -translate-y-1/2 items-center justify-center text-center text-[14px] font-[700] leading-[17px]"
                :class="props.activeTab === item.key ? 'text-text-1' : 'text-text-2'"
              >
                {{ item.label }}
              </span>
            </button>
          </div>
        </template>

        <template v-else>
          <!-- H5 任务标签列表 -->
          <div class="flex w-max items-center gap-2">
            <!-- H5 任务标签项 -->
            <button
              v-for="item in props.tabs"
              :key="item.key"
              type="button"
              class="box-border flex h-[30.67px] shrink-0 flex-col items-start justify-center gap-[3.33px] rounded-[18px] px-5 py-2 transition-colors"
              :class="
                props.activeTab === item.key
                  ? 'border-[3px] border-theme-primary bg-theme-primary text-text-4'
                  : 'border-transparent text-text-2 lg:hover:bg-theme-3 bg-bg-2'
              "
              @click="$emit('tab-click', item.key)"
            >
              <!-- H5 任务标签文字 -->
              <span
                class="flex items-center text-xs"
                :class="
                  props.activeTab === item.key
                    ? 'font-[700] leading-[14.67px]  '
                    : 'font-[500] leading-[18px]  '
                "
              >
                {{ item.label }}
              </span>
            </button>
          </div>
        </template>
      </section>

      <!-- 进度概览区域 -->
      <section
        class="grid overflow-hidden rounded-[10px] bg-bg-2"
        :class="props.mode === 'pc' ? 'grid-cols-2 rounded-[16px]' : 'grid-cols-2'"
      >
        <!-- 当前进度卡片 -->
        <div
          class="flex flex-col items-center justify-center border-r border-opacity-5"
          :class="
            props.mode === 'pc'
              ? 'min-h-[132px] gap-3 px-5 py-5'
              : 'min-h-[67px] gap-1.5 px-3 py-3.5'
          "
        >
          <!-- 当前进度数值行 -->
          <div class="flex items-center justify-center gap-1.5">
            <span
              class="font-[700] text-text-1"
              :class="props.mode === 'pc' ? 'text-[24px] leading-[29px]' : 'text-lg leading-[22px]'"
            >
              {{ props.currentProgressValue }}
            </span>
            <span
              class="font-[400] text-text-1"
              :class="props.mode === 'pc' ? 'text-base leading-[20px]' : 'text-xs leading-[15px]'"
            >
              {{ props.currentProgressUnit }}
            </span>
          </div>

          <!-- 当前进度说明行 -->
          <button
            type="button"
            class="flex items-center justify-center gap-1.5"
            @click="$emit('open-progress-reminder')"
          >
            <span
              class="font-[400] text-text-2"
              :class="props.mode === 'pc' ? 'text-sm leading-[20px]' : 'text-[11px] leading-[14px]'"
            >
              {{ props.currentProgressLabel }}
            </span>

            <img
              :src="taskCurrentProgressImage"
              alt="current progress"
              class="shrink-0 object-contain"
              :class="props.mode === 'pc' ? 'h-4 w-4' : 'h-3.5 w-3.5'"
            />
          </button>
        </div>

        <!-- 本周最大奖励卡片 -->
        <div
          class="flex flex-col items-center justify-center"
          :class="
            props.mode === 'pc'
              ? 'min-h-[132px] gap-3 px-5 py-5'
              : 'min-h-[67px] gap-1.5 px-3 py-3.5'
          "
        >
          <!-- 本周最大奖励数值 -->
          <span
            class="font-[700] text-text-1"
            :class="props.mode === 'pc' ? 'text-[24px] leading-[29px]' : 'text-lg leading-[22px]'"
          >
            {{ props.maxRewardValue }}
          </span>

          <!-- 本周最大奖励说明 -->
          <span
            class="text-center font-[400] text-text-2"
            :class="props.mode === 'pc' ? 'text-sm leading-[20px]' : 'text-[11px] leading-[14px]'"
          >
            {{ props.maxRewardLabel }}
          </span>
        </div>
      </section>

      <!-- 奖励表格区域 -->
      <section
        class="overflow-hidden rounded-[10px] bg-bg-2"
        :class="props.mode === 'pc' ? 'rounded-[16px]' : ''"
      >
        <!-- 奖励表格头部 -->
        <div class="grid grid-cols-3 bg-bg-2">
          <!-- 奖励表格头部单元格 -->
          <div
            v-for="column in props.rewardTableColumns"
            :key="column"
            class="flex items-center justify-center text-center font-[400] text-text-2"
            :class="
              props.mode === 'pc' ? 'min-h-[64px] px-3 text-sm' : 'min-h-[34px] px-2 text-[11px]'
            "
          >
            {{ column }}
          </div>
        </div>

        <!-- 奖励表格列表 -->
        <div>
          <!-- 奖励表格骨架屏 -->
          <SkeletonTransition>
            <SkeletonBlock v-if="props.rewardTableLoading">
              <!-- 奖励表格骨架行 -->
              <div
                v-for="index in 4"
                :key="`reward-table-skeleton-${index}`"
                class="grid grid-cols-3"
                :class="index % 2 === 1 ? 'bg-bg-3' : 'bg-bg-2'"
              >
                <!-- 奖励表格骨架单元格 -->
                <div
                  v-for="columnIndex in 3"
                  :key="`reward-table-skeleton-${index}-${columnIndex}`"
                  class="flex items-center justify-center"
                  :class="
                    props.mode === 'pc'
                      ? 'min-h-[68px] px-3 text-base'
                      : 'min-h-[37px] px-2 text-sm'
                  "
                >
                  <SkeletonBlock
                    as="span"
                    effect="pulse"
                    class="h-3 rounded-full bg-opacity-10"
                    :class="props.mode === 'pc' ? 'w-20' : 'w-14'"
                  ></SkeletonBlock>
                </div>
              </div>
            </SkeletonBlock>

            <div v-else>
              <!-- 奖励表格行 -->
              <div
                v-for="(item, index) in props.rewardRows"
                :key="`${item.condition}-${item.reward}-${index}`"
                class="grid grid-cols-3"
                :class="index % 2 === 0 ? 'bg-bg-3' : 'bg-bg-2'"
              >
                <!-- 奖励表格行第一列 -->
                <div
                  class="flex items-center justify-center text-center text-text-1"
                  :class="
                    props.mode === 'pc'
                      ? 'min-h-[68px] px-3 text-base'
                      : 'min-h-[37px] px-2 text-sm'
                  "
                >
                  <span>{{ item.condition }}</span>
                  <span
                    v-if="item.conditionUnit"
                    class="ml-1 font-[400] text-text-2"
                    :class="props.mode === 'pc' ? 'text-sm' : 'text-[11px]'"
                  >
                    {{ item.conditionUnit }}
                  </span>
                </div>

                <!-- 奖励表格行第二列 -->
                <div
                  class="flex items-center justify-center text-center text-text-1"
                  :class="
                    props.mode === 'pc'
                      ? 'min-h-[68px] px-3 text-base'
                      : 'min-h-[37px] px-2 text-sm'
                  "
                >
                  {{ item.reward }}
                </div>

                <!-- 奖励表格行第三列 -->
                <div
                  class="flex items-center justify-center text-center"
                  :class="[
                    props.mode === 'pc'
                      ? 'min-h-[68px] px-3 text-base'
                      : 'min-h-[37px] px-2 text-sm',
                    item.achieved ? 'text-theme-primary' : 'text-text-3'
                  ]"
                >
                  {{ item.status }}
                </div>
              </div>
            </div>
          </SkeletonTransition>
        </div>
      </section>

      <!-- 有效邀请说明区域 -->
      <section class="flex flex-col" :class="props.mode === 'pc' ? 'gap-4' : 'gap-2.5'">
        <!-- 有效邀请标题 -->
        <h2
          class="font-[400] text-text-1"
          :class="props.mode === 'pc' ? 'text-[20px] leading-[26px]' : 'text-sm leading-[17px]'"
        >
          {{ props.validInviteTitle }}
        </h2>

        <!-- 有效邀请内容卡片 -->
        <div
          class="rounded-[10px] bg-bg-2"
          :class="props.mode === 'pc' ? 'rounded-[16px] p-5' : 'p-3.5'"
        >
          <!-- 有效邀请说明文案 -->
          <p
            class="font-[400] text-text-2"
            :class="props.mode === 'pc' ? 'text-base leading-[26px]' : 'text-xs leading-[17px]'"
          >
            <template
              v-for="(segment, index) in props.validInviteDescriptionSegments"
              :key="`valid-invite-description-${index}`"
            >
              <span
                :class="
                  segment.highlighted
                    ? 'font-[400] text-[14px] leading-[14px] text-secondary-7'
                    : ''
                "
              >
                {{ segment.text }}
              </span>
            </template>
          </p>
        </div>
      </section>

      <!-- 任务规则区域 -->
      <section class="flex flex-col" :class="props.mode === 'pc' ? 'gap-4' : 'gap-2.5'">
        <!-- 任务规则标题 -->
        <h2
          class="font-[400] text-text-1"
          :class="props.mode === 'pc' ? 'text-[20px] leading-[26px]' : 'text-sm leading-[17px]'"
        >
          {{ props.taskRulesTitle }}
        </h2>

        <!-- 任务规则富文本卡片 -->
        <div
          class="overflow-hidden rounded-[10px] bg-bg-2"
          :class="props.mode === 'pc' ? 'rounded-[16px] p-5' : 'p-3.5'"
        >
          <!-- 任务规则富文本 -->
          <div
            class="break-words font-[400] text-text-2"
            :class="props.mode === 'pc' ? 'text-base leading-[26px]' : 'text-xs leading-[21px]'"
            v-html="normalizedTaskRulesHtml"
          ></div>
        </div>
      </section>

      <!-- 页面底部按钮区域 -->
      <section>
        <!-- 页面底部领取按钮 -->
        <button
          type="button"
          class="flex w-full items-center justify-center rounded-[10px] bg-theme-primary font-[700] text-text-4"
          :class="props.mode === 'pc' ? 'h-[56px] text-base' : 'h-10 text-sm'"
          @click="$emit('open-rules')"
        >
          {{ props.bottomActionText }}
        </button>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
import SkeletonBlock from '@/components/common/SkeletonBlock.vue'
import SkeletonTransition from '@/components/common/SkeletonTransition.vue'
import {
  PC_SEGMENTED_TABS_CLASS,
  PC_SEGMENTED_TAB_CLASS,
  getPcSegmentedTabStateClass
} from '@/components/common/pcSegmentedTabs'

import taskCurrentProgressImage from '@/static/img/referral/task-current-progress.png'
import CommissionOverviewPcIcon from '@/static/svg/referral/yongjin 1.svg?component'
import { computed } from 'vue'
import type {
  ReferralTaskRewardRow,
  ReferralTaskTab,
  ReferralTaskTabKey,
  ReferralTaskValidInviteDescriptionSegment
} from '../shared'

interface Props {
  mode: 'mobile' | 'pc'
  resetHintPrefix: string
  resetHintCountdown: string
  resetHintSuffix: string
  rewardsToClaimLabel: string
  rewardsToClaimAmount: string
  claimDisabled: boolean
  claimLoading: boolean
  coinImage: string
  claimText: string
  tabs: ReferralTaskTab[]
  activeTab: ReferralTaskTabKey
  currentProgressValue: string
  currentProgressUnit: string
  currentProgressLabel: string
  maxRewardValue: string
  maxRewardLabel: string
  rewardTableColumns: string[]
  rewardRows: ReferralTaskRewardRow[]
  rewardTableLoading: boolean
  validInviteTitle: string
  validInviteDescriptionSegments: ReferralTaskValidInviteDescriptionSegment[]
  taskRulesTitle: string
  taskRulesHtml: string
  bottomActionText: string
}

const props = defineProps<Props>()

const isClaimDisabled = computed(
  () => props.claimDisabled || Number(props.rewardsToClaimAmount) <= 0 || props.claimLoading
)

const sanitizeTaskRulesHtml = (value: string) => {
  return value
    .replace(/\\n/g, '\n')
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '')
    .trim()
}

const normalizedTaskRulesHtml = computed(() => sanitizeTaskRulesHtml(props.taskRulesHtml))

defineEmits<{
  claim: []
  'open-progress-reminder': []
  'open-rules': []
  'tab-click': [value: ReferralTaskTabKey]
}>()
</script>
