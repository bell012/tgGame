<template>
  <div class="flex flex-col items-center text-center">
    <div class="flex flex-col items-center gap-1">
      <h1 class="font-inter text-[48px] font-[700] leading-[1.2] text-text-1">
        {{ t('common.stay_untamed') }}
      </h1>
      <p class="font-inter text-[20px] font-[500] leading-[1.2] text-text-2">
        {{ t('common.sign_up_get_welcome_bonus') }}
      </p>
    </div>
    <ul class="mt-6 flex items-center justify-center gap-4">
      <template v-for="(reward, index) in rewards" :key="reward.label">
        <li v-if="index > 0" class="h-[34px] w-px bg-opacity-6" aria-hidden="true"></li>
        <li class="flex items-center gap-1.5 text-left">
          <img :src="reward.icon" alt="" class="size-6 shrink-0" />
          <div class="flex flex-col">
            <span class="text-[18px] font-[700] leading-[1.2] text-text-1">{{ reward.value }}</span>
            <span class="max-w-[107px] text-[12px] font-[500] leading-[1.2] text-text-2">{{
              reward.label
            }}</span>
          </div>
        </li>
      </template>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import rewardGiftIcon from '@/static/svg/login-page/reward-gift.svg?url'
import rewardPerksIcon from '@/static/svg/login-page/reward-perks.svg?url'
import rewardSpinIcon from '@/static/svg/login-page/reward-spin.svg?url'

const { t } = useI18n()

const rewards = computed(() => [
  { icon: rewardGiftIcon, value: '470%', label: t('common.welcome_deposit_bonus') },
  { icon: rewardSpinIcon, value: '5 BTC', label: t('common.free_daily_lucky_spin') },
  {
    icon: rewardPerksIcon,
    value: t('common.free_perks'),
    label: t('common.daily_free_rewards_bonuses')
  }
])
</script>
