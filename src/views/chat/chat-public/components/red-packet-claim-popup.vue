<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-[110] flex flex-col overflow-y-auto bg-mask-60-1 font-inter"
      @click.self="emit('close')"
    >
      <div
        ref="dialog"
        role="dialog"
        tabindex="-1"
        aria-modal="true"
        :aria-label="t('chatPublic.supportRedPacket')"
        class="m-auto flex shrink-0 flex-col items-center gap-6 outline-none"
        @keydown.tab.prevent="cycleFocus"
        @keydown.esc.stop.prevent="emit('close')"
      >
        <section class="relative h-[360px] w-[260px] text-center text-secondary-9">
          <img :src="packetBackground" alt="" class="absolute inset-0 size-full" />
          <h2 class="absolute inset-x-0 top-6 text-2xl font-bold leading-[29px]">
            {{ t('redPacketPanel.congratulationsExclaim') }}
          </h2>
          <img
            :src="hiddenAmount"
            alt="***"
            class="absolute left-1/2 h-[14px] w-[58px] -translate-x-1/2"
            :class="props.displayMode === 'pc' ? 'top-[83px]' : 'top-[104px]'"
          />
          <p
            class="absolute inset-x-3 truncate"
            :class="
              props.displayMode === 'pc'
                ? 'top-[107px] text-base leading-[19px]'
                : 'top-[139px] text-[15px] leading-[18px]'
            "
          >
            {{ t('chatPublic.supportRedPacket') }}
          </p>
          <img :src="coin" alt="" class="absolute left-[88px] top-[182px] size-[84px]" />
          <button
            ref="claimButton"
            type="button"
            class="red-packet-popup-button absolute left-[26px] top-[264px] h-[41px] w-[208px] rounded-full text-base font-bold text-packet-button-text disabled:cursor-not-allowed disabled:opacity-50"
            :disabled="userStore.isTrialAccount"
            @click="emit('claim')"
          >
            {{ t('redPacketPanel.claimNow') }}
          </button>
        </section>
        <button
          ref="closeButton"
          type="button"
          :aria-label="t('chatPublic.close')"
          @click="emit('close')"
        >
          <img :src="closeIcon" alt="" class="size-[30px]" />
        </button>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useUserStore } from '@/stores/user'
import '@/views/activity/red-packet/red-packet.css'
import packetBackground from '@/static/svg/red-packet/popup-bg.svg?url'
import coin from '@/static/svg/red-packet/coin.svg?url'
import hiddenAmount from '@/static/svg/red-packet/hidden-amount.svg?url'
import closeIcon from '@/static/svg/red-packet/popup-close.svg?url'

const props = withDefaults(defineProps<{ displayMode?: 'h5' | 'pc' }>(), { displayMode: 'h5' })
const emit = defineEmits<{ close: []; claim: [] }>()
const { t } = useI18n()
const userStore = useUserStore()
const dialog = ref<HTMLElement>()
const claimButton = ref<HTMLButtonElement>()
const closeButton = ref<HTMLButtonElement>()
let previousFocus: HTMLElement | null = null

onMounted(() => {
  previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
  dialog.value?.focus({ preventScroll: true })
})

const cycleFocus = (event: KeyboardEvent) => {
  const current = document.activeElement
  const toClose =
    claimButton.value?.disabled ||
    current === claimButton.value ||
    (current === dialog.value && event.shiftKey)
  const next = toClose ? closeButton.value : claimButton.value
  next?.focus()
}

onBeforeUnmount(() => {
  if (previousFocus?.isConnected && dialog.value?.contains(document.activeElement)) {
    previousFocus.focus({ preventScroll: true })
  }
})
</script>
