<template>
  <PcAgentFrame current-tab="register">
    <div class="max-lg:[container:agent-register/inline-size] lg:contents">
      <WalletMobileSegmentedTabs
        class="hidden max-lg:block"
        model-value="share"
        :tabs="registerTabs"
        @update:model-value="handleRegisterTabChange"
      />
      <div
        class="inline-flex h-10 items-center gap-1.5 rounded-full bg-bg-1 p-0.5 max-lg:hidden max-lg:max-w-full max-lg:overflow-x-auto max-lg:whitespace-nowrap"
      >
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

      <div
        class="mt-4 [@container_agent-register_(width<660px)]:mt-3.5 [@container_agent-register_(width<660px)]:rounded-[10px] [@container_agent-register_(width<660px)]:bg-bg-2 [@container_agent-register_(width<660px)]:px-3.5 [@container_agent-register_(width<660px)]:pb-3.5 [@container_agent-register_(width<660px)]:pt-5"
      >
        <section
          class="flex items-center gap-6 rounded-[30px] bg-bg-2 p-6 max-lg:min-h-[248px] lg:h-[248px] [@container_agent-register_(width<660px)]:min-h-0 [@container_agent-register_(width<660px)]:flex-col [@container_agent-register_(width<660px)]:gap-5 [@container_agent-register_(width<660px)]:p-0"
        >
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
          <div
            class="min-w-0 flex-1 [@container_agent-register_(width<660px)]:grid [@container_agent-register_(width<660px)]:w-full [@container_agent-register_(width<660px)]:flex-none [@container_agent-register_(width<660px)]:grid-cols-2 [@container_agent-register_(width<660px)]:gap-x-2 [@container_agent-register_(width<660px)]:gap-y-3.5"
          >
            <div
              class="flex h-12 min-w-0 items-center gap-3 rounded-lg border border-opacity-10 bg-bg-3 pl-4 pr-2 [@container_agent-register_(width<660px)]:contents"
            >
              <span
                class="min-w-0 flex-1 truncate text-sm font-bold [@container_agent-register_(width<660px)]:col-span-full [@container_agent-register_(width<660px)]:rounded-lg [@container_agent-register_(width<660px)]:border [@container_agent-register_(width<660px)]:border-opacity-10 [@container_agent-register_(width<660px)]:bg-bg-1 [@container_agent-register_(width<660px)]:px-2 [@container_agent-register_(width<660px)]:py-3 [@container_agent-register_(width<660px)]:font-normal"
                >{{ props.promotionLink || '-' }}</span
              >
              <button
                type="button"
                class="h-8 w-20 shrink-0 rounded-lg text-xs font-bold text-theme-primary max-lg:bg-theme-3 lg:bg-theme-primary/40 [@container_agent-register_(width<660px)]:col-start-2 [@container_agent-register_(width<660px)]:row-start-2 [@container_agent-register_(width<660px)]:h-auto [@container_agent-register_(width<660px)]:min-h-9 [@container_agent-register_(width<660px)]:w-full [@container_agent-register_(width<660px)]:rounded-md [@container_agent-register_(width<660px)]:bg-theme-primary [@container_agent-register_(width<660px)]:px-1 [@container_agent-register_(width<660px)]:text-[13px]/4 [@container_agent-register_(width<660px)]:text-text-4"
                @click="emit('copy-link')"
              >
                <span class="[@container_agent-register_(width<660px)]:hidden">{{
                  t('referral.copy')
                }}</span>
                <span class="hidden [@container_agent-register_(width<660px)]:inline">{{
                  t('referral.multi.copyLink')
                }}</span>
              </button>
            </div>
            <p
              class="mt-6 text-sm [@container_agent-register_(width<660px)]:col-span-full [@container_agent-register_(width<660px)]:mt-0.5 [@container_agent-register_(width<660px)]:text-center [@container_agent-register_(width<660px)]:text-[13px]/4 [@container_agent-register_(width<660px)]:text-text-2"
            >
              {{ t('referral.multi.register.linkHint') }}
            </p>
            <button
              type="button"
              class="mt-6 h-12 w-full max-w-full rounded-lg bg-theme-primary text-sm font-bold text-text-4 lg:w-[520px] [@container_agent-register_(width<660px)]:row-start-2 [@container_agent-register_(width<660px)]:mt-0 [@container_agent-register_(width<660px)]:h-auto [@container_agent-register_(width<660px)]:min-h-9 [@container_agent-register_(width<660px)]:rounded-md [@container_agent-register_(width<660px)]:px-1 [@container_agent-register_(width<660px)]:text-[13px]/4"
              @click="emit('save-qr-code')"
            >
              {{ t('referral.multi.saveQrCode') }}
            </button>
          </div>
        </section>

        <section
          class="mt-4 grid gap-6 rounded-[30px] bg-bg-2 p-6 max-lg:min-h-[140px] max-lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] lg:h-[140px] lg:grid-cols-2 [@container_agent-register_(width<660px)]:mt-5 [@container_agent-register_(width<660px)]:min-h-0 [@container_agent-register_(width<660px)]:grid-cols-1 [@container_agent-register_(width<660px)]:gap-2.5 [@container_agent-register_(width<660px)]:rounded-none [@container_agent-register_(width<660px)]:border-t [@container_agent-register_(width<660px)]:border-opacity-6 [@container_agent-register_(width<660px)]:p-0 [@container_agent-register_(width<660px)]:pt-3.5"
        >
          <div class="min-w-0">
            <div class="flex items-center gap-6 [@container_agent-register_(width<660px)]:gap-3.5">
              <span
                class="shrink-0 text-sm font-bold [@container_agent-register_(width<660px)]:font-normal [@container_agent-register_(width<660px)]:text-text-2"
                >{{ t('referral.multi.register.myInviteCode') }}</span
              >
              <button
                type="button"
                class="flex h-12 min-w-0 flex-1 items-center justify-between rounded-lg border border-opacity-10 bg-bg-3 px-6 text-sm font-bold max-lg:gap-1 max-lg:px-3 [@container_agent-register_(width<660px)]:h-[35px] [@container_agent-register_(width<660px)]:border-0 [@container_agent-register_(width<660px)]:px-2.5 [@container_agent-register_(width<660px)]:text-base"
                @click="emit('copy-code')"
              >
                <span class="truncate">{{ props.inviteCode || '-' }}</span>
                <img
                  :src="copyIcon"
                  alt=""
                  class="size-6 max-lg:shrink-0 [@container_agent-register_(width<660px)]:size-4"
                />
              </button>
            </div>
            <p
              class="mt-6 text-sm [@container_agent-register_(width<660px)]:mt-3.5 [@container_agent-register_(width<660px)]:text-[13px]/4 [@container_agent-register_(width<660px)]:text-text-2"
            >
              {{ t('referral.multi.register.inviteHintBefore') }}
              <strong class="text-secondary-7">{{ props.inviteCode || '-' }}</strong>
              {{ t('referral.multi.register.inviteHintAfter') }}
            </p>
          </div>
          <div
            class="flex flex-col justify-between rounded-lg bg-bg-3 px-6 py-3 text-sm max-lg:gap-4 [@container_agent-register_(width<660px)]:rounded-[10px] [@container_agent-register_(width<660px)]:p-3.5"
          >
            <div class="flex justify-between max-lg:gap-2">
              <span class="max-lg:shrink-0 [@container_agent-register_(width<660px)]:text-text-2">{{
                t('referral.multi.register.myId')
              }}</span
              ><span class="max-lg:text-right max-lg:[overflow-wrap:anywhere]">{{
                props.inviteCode || '-'
              }}</span>
            </div>
            <div class="flex justify-between max-lg:gap-2">
              <span class="max-lg:shrink-0 [@container_agent-register_(width<660px)]:text-text-2">{{
                t('referral.multi.register.uplineId')
              }}</span
              ><span class="max-lg:text-right max-lg:[overflow-wrap:anywhere]">{{
                props.parentAccount || '--'
              }}</span>
            </div>
          </div>
        </section>
      </div>

      <section
        class="mt-4 flex min-h-[129px] items-center gap-5 rounded-[30px] bg-bg-2 p-6 max-lg:overflow-x-auto lg:gap-14 [@container_agent-register_(width<660px)]:mt-3.5 [@container_agent-register_(width<660px)]:min-h-0 [@container_agent-register_(width<660px)]:items-start [@container_agent-register_(width<660px)]:gap-4 [@container_agent-register_(width<660px)]:rounded-[10px] [@container_agent-register_(width<660px)]:p-3.5"
      >
        <button
          v-for="(item, index) in props.socialItems"
          :key="`${item.name}-${index}`"
          type="button"
          class="flex shrink-0 flex-col items-center gap-[19px] text-center text-sm font-bold max-lg:min-w-14 lg:w-14 [@container_agent-register_(width<660px)]:w-[60px] [@container_agent-register_(width<660px)]:gap-1.5 [@container_agent-register_(width<660px)]:text-xs [@container_agent-register_(width<660px)]:font-normal"
          @click="emit('share-channel', item.name)"
        >
          <img
            :src="item.icon"
            alt=""
            class="size-[45px] object-contain [@container_agent-register_(width<660px)]:size-10"
          />
          <span
            class="whitespace-nowrap [@container_agent-register_(width<660px)]:max-w-full [@container_agent-register_(width<660px)]:whitespace-normal [@container_agent-register_(width<660px)]:[overflow-wrap:anywhere]"
            >{{ item.name }}</span
          >
        </button>
      </section>
    </div>
  </PcAgentFrame>
</template>

<script setup lang="ts">
import copyIcon from '@/static/svg/referral/multi/pc-copy.svg?url'
import WalletMobileSegmentedTabs from '@/views/wallet/components/WalletMobileSegmentedTabs.vue'
import { computed } from 'vue'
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

const registerTabs = computed(() => [
  { value: 'share', label: t('referral.multi.register.shareLink') },
  { value: 'direct', label: t('referral.multi.register.directRegistration') }
])

const handleRegisterTabChange = (value: string) => {
  if (value === 'direct') {
    emit('open-direct')
  }
}
</script>
