<template>
  <Teleport to="body">
    <div v-if="visible" class="fixed inset-0 z-[10020] bg-mask-60-1" @click.self="emit('close')">
      <div class="flex h-full items-center justify-center px-4" @click.self="emit('close')">
        <section
          role="dialog"
          aria-modal="true"
          :aria-label="t('referral.multi.register.createdPopupTitle')"
          class="relative h-[243px] w-[300px] shrink-0 rounded-[24px] bg-[linear-gradient(123deg,#18884E_0%,#062917_100%)]"
        >
          <img
            :src="claimPopupHero"
            alt=""
            class="pointer-events-none absolute left-1/2 top-[-35px] w-[232px] -translate-x-1/2"
          />
          <img
            :src="successIcon"
            alt=""
            class="absolute left-1/2 top-[41px] size-[60px] -translate-x-1/2"
          />
          <h2
            class="absolute left-5 right-5 top-[121px] text-center text-[16px] font-bold leading-5 text-white"
          >
            {{ t('referral.multi.register.createdPopupTitle') }}
          </h2>
          <button
            type="button"
            class="absolute left-[30px] right-[30px] top-[173px] h-10 rounded-[8px] bg-theme-primary text-[14px] font-bold text-text-4"
            @click="emit('close')"
          >
            {{ t('referral.multi.register.createdPopupOk') }}
          </button>
        </section>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import claimPopupHero from '@/static/img/referral/claim_popup_hero.png'
import successIcon from '@/static/img/referral/multi/register/success.svg?url'
import { useI18n } from 'vue-i18n'

defineProps<{ visible: boolean }>()
const emit = defineEmits<{ close: [] }>()
const { t } = useI18n()
</script>
