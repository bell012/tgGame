<template>
  <Teleport to="body">
    <Transition name="bottom-sheet">
      <div
        v-if="chipSettingsOpen"
        :class="
          variant === 'pc'
            ? 'fixed inset-0 z-[1000] grid place-items-center bg-mask-60-1 p-[12px]'
            : 'fixed inset-0 z-[1000] flex items-end justify-center bg-mask-60-1'
        "
        @click.self="chipSettingsOpen = false"
        @keydown.esc.stop.prevent="chipSettingsOpen = false"
      >
        <form
          id="hash-chip-settings"
          ref="settingsDialog"
          class="bottom-sheet-panel max-h-[90dvh] w-full overflow-y-auto overscroll-contain bg-bg-1 text-text-1"
          :class="
            variant === 'pc'
              ? 'max-w-[464px] rounded-[24px] p-[32px]'
              : 'min-w-0 rounded-t-[12px] pl-[max(12px,env(safe-area-inset-left))] pr-[max(12px,env(safe-area-inset-right))] pb-[calc(30px+env(safe-area-inset-bottom,0px))] pt-[16px]'
          "
          role="dialog"
          aria-modal="true"
          aria-labelledby="hash-chip-settings-title"
          tabindex="-1"
          @submit.prevent="saveChipSettings"
        >
          <header class="flex items-start justify-between">
            <h2
              id="hash-chip-settings-title"
              :class="
                variant === 'pc'
                  ? 'text-[20px]/[24px] font-bold'
                  : 'text-[19px] font-semibold'
              "
            >
              {{ t('hashGame.chipSettings') }}
            </h2>
            <button
              v-if="variant === 'pc'"
              type="button"
              class="grid size-[24px] place-items-center rounded-[4px] bg-opacity-10"
              :aria-label="t('hashGame.cancel')"
              @click="chipSettingsOpen = false"
            >
              <img :src="closeIcon" alt="" />
            </button>
          </header>
          <div
            :class="
              variant === 'pc'
                ? 'mt-[24px] grid grid-cols-[repeat(5,minmax(0,50px))] justify-between gap-x-[8px] gap-y-[16px]'
                : 'mt-[20px] grid grid-cols-5 gap-x-[7px] gap-y-[7px]'
            "
            role="group"
            :aria-label="t('hashGame.chipSettings')"
          >
            <button
              v-for="chip in chipSettingsItems"
              :key="chip.id"
              type="button"
              class="relative flex min-w-0 justify-center"
              :class="
                variant === 'pc' ? 'pb-[8px]' : 'px-[4px] pb-[8px] pt-[8px]'
              "
              :aria-label="String(chip.value)"
              :aria-pressed="chip.enabled"
              @click="toggleChipSetting(chip.id)"
            >
              <ChipFace
                :color="chip.color"
                :value="chip.value"
                :intrinsic-height="variant === 'h5'"
                :class="
                  variant === 'pc'
                    ? 'aspect-square w-full max-w-[50px] text-[14px]'
                    : 'w-full max-w-[45px] text-[20px]'
                "
              />
              <span
                v-if="chip.enabled"
                class="absolute bottom-0 left-1/2 grid -translate-x-1/2 place-items-center bg-theme-primary"
                :class="
                  variant === 'pc'
                    ? 'h-[16px] w-[24px] rounded-[4px]'
                    : 'h-[14px] w-[22px] rounded-[3px]'
                "
              >
                <img
                  :src="variant === 'pc' ? checkIconPc : checkIconH5"
                  :class="
                    variant === 'h5'
                      ? 'absolute max-w-none scale-[0.333333]'
                      : undefined
                  "
                  alt=""
                />
              </span>
            </button>
          </div>
          <button
            type="submit"
            class="w-full bg-theme-primary text-[14px] font-bold text-text-4"
            :class="
              variant === 'pc'
                ? 'mt-[16px] h-[48px] rounded-[8px]'
                : 'mt-[30px] h-[46px] rounded-[30px]'
            "
          >
            {{ t('hashGame.confirm') }}
          </button>
        </form>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import checkIconH5 from '@/static/svg/hash_game/chip-settings-check-h5.svg?url'
import checkIconPc from '@/static/svg/hash_game/chip-settings-check-pc.svg?url'
import closeIcon from '@/static/svg/hash_game/chip-settings-close-pc.svg?url'
import { ref, watch } from 'vue'
import type { HashGamePageState } from '../index'
import ChipFace from './ChipFace.vue'

const props = withDefaults(
  defineProps<{ page: HashGamePageState; variant?: 'h5' | 'pc' }>(),
  {
    variant: 'h5'
  }
)
const {
  t,
  chipSettingsOpen,
  chipSettingsItems,
  toggleChipSetting,
  saveChipSettings
} = props.page

const settingsDialog = ref<HTMLFormElement>()
watch(settingsDialog, (dialog, _, onCleanup) => {
  if (!dialog) return
  const opener = document.activeElement
  dialog.focus({ preventScroll: true })
  onCleanup(() => {
    if (opener instanceof HTMLElement) opener.focus({ preventScroll: true })
  })
})
</script>
