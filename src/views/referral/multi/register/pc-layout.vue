<template>
  <PcAgentFrame current-tab="register">
    <div class="inline-flex h-10 items-center gap-[6px] rounded-full bg-bg-1 p-[2px]">
      <button type="button" class="h-9 rounded-full bg-bg-3 px-5 text-base font-bold">
        {{ t('referral.multi.register.shareLink') }}
      </button>
      <button
        type="button"
        class="h-9 rounded-full px-5 text-base text-text-2"
        @click="emit('open-direct')"
      >
        {{ t('referral.multi.register.directRegistration') }}
      </button>
    </div>

    <div class="mt-4 space-y-4">
      <section class="flex h-[248px] items-center gap-6 rounded-[30px] bg-bg-2 p-6">
        <div
          class="flex size-[200px] shrink-0 items-center justify-center rounded-[16px] bg-opacity-6"
        >
          <img
            v-if="props.qrCodeUrl"
            :src="props.qrCodeUrl"
            :alt="t('referral.multi.qrCode')"
            class="size-[162px]"
          />
        </div>
        <div class="min-w-0 flex-1">
          <div
            class="flex h-12 min-w-0 items-center gap-3 rounded-[8px] border border-opacity-10 bg-bg-3 pl-4 pr-2"
          >
            <span class="min-w-0 flex-1 truncate text-sm font-bold">{{
              props.promotionLink || '-'
            }}</span>
            <button
              type="button"
              class="h-8 w-20 shrink-0 rounded-[8px] bg-theme-primary/40 text-xs font-bold text-theme-primary"
              @click="emit('copy-link')"
            >
              {{ t('referral.copy') }}
            </button>
          </div>
          <p class="mt-6 text-sm">{{ t('referral.multi.register.linkHint') }}</p>
          <button
            type="button"
            class="mt-6 h-12 w-[520px] max-w-full rounded-[8px] bg-theme-primary text-sm font-bold text-text-4"
            @click="emit('save-qr-code')"
          >
            {{ t('referral.multi.saveQrCode') }}
          </button>
        </div>
      </section>

      <section class="grid h-[140px] grid-cols-2 gap-6 rounded-[30px] bg-bg-2 p-6">
        <div class="min-w-0">
          <div class="flex items-center gap-6">
            <span class="shrink-0 text-sm font-bold">{{
              t('referral.multi.register.myInviteCode')
            }}</span>
            <button
              type="button"
              class="flex h-12 min-w-0 flex-1 items-center justify-between rounded-[8px] border border-opacity-10 bg-bg-3 px-6 text-sm font-bold"
              @click="emit('copy-code')"
            >
              <span class="truncate">{{ props.inviteCode || '-' }}</span>
              <img :src="copyIcon" alt="" class="size-6" />
            </button>
          </div>
          <p class="mt-6 text-sm">
            {{ t('referral.multi.register.inviteHintBefore') }}
            <strong class="text-[#ff9822]">{{ props.inviteCode || '-' }}</strong>
            {{ t('referral.multi.register.inviteHintAfter') }}
          </p>
        </div>
        <div class="flex flex-col justify-between rounded-[8px] bg-bg-3 px-6 py-3 text-sm">
          <div class="flex justify-between">
            <span>{{ t('referral.multi.register.myId') }}</span><span>{{
              props.inviteCode || '-'
            }}</span>
          </div>
          <div class="flex justify-between">
            <span>{{ t('referral.multi.register.uplineId') }}</span><span>{{
              props.parentAccount || '--'
            }}</span>
          </div>
        </div>
      </section>

      <section class="flex min-h-[129px] items-center gap-14 rounded-[30px] bg-bg-2 p-6">
        <button
          v-for="(item, index) in props.socialItems"
          :key="`${item.name}-${index}`"
          type="button"
          class="flex w-14 shrink-0 flex-col items-center gap-[19px] text-center text-sm font-bold"
          @click="emit('share-channel', item.name)"
        >
          <img :src="item.icon" alt="" class="size-[45px] object-contain" />
          <span class="whitespace-nowrap">{{ item.name }}</span>
        </button>
      </section>
    </div>
  </PcAgentFrame>
</template>

<script setup lang="ts">
import copyIcon from '@/static/svg/referral/multi/pc-copy.svg?url'
import { useI18n } from 'vue-i18n'
import PcAgentFrame from '../PcAgentFrame.vue'

const props = defineProps<{
  qrCodeUrl: string
  promotionLink: string
  inviteCode: string
  parentAccount: string
  socialItems: { name: string; icon: string }[]
}>()
const emit = defineEmits<{
  'open-direct': []
  'copy-link': []
  'copy-code': []
  'save-qr-code': []
  'share-channel': [name: string]
}>()
const { t } = useI18n()
</script>
