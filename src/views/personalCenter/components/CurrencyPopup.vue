<template>
  <Teleport to="body">
    <transition name="popup-fade">
      <div v-show="visible" class="sheet-safe-mask z-[999] bg-mask-60-1" @click.self="close" />
    </transition>
    <transition name="up-down" @after-leave="emit('closed')" @leave-cancelled="emit('closed')">
      <div v-show="visible" class="fixed left-0 bottom-0 z-[999] w-full">
        <div
          class="rounded-t-xl bg-bg-1 px-3 pb-[max(32px,env(safe-area-inset-bottom,0px))] pt-2.5"
        >
          <div class="flex items-center justify-between">
            <div></div>
            <div class="text-base font-bold text-text-1">{{ t('personalCenter.currency') }}</div>
            <button
              class="flex h-7 w-7 items-center justify-center rounded-md bg-opacity-10"
              @click="close"
            >
              <CloseIcon class="h-2.5 w-2.5 text-text-1" />
            </button>
          </div>

          <CurrencySelectorList
            :visible="props.visible"
            :options="listOptions"
            :selected-value="props.selectedCurrency"
            mode="balance"
            :section-label="t('preferencesSettings.currencyPopupSectionLabel')"
            list-class="mt-5 max-h-[55vh] overflow-y-auto overscroll-contain pr-0.5"
            item-class="flex h-[42px] w-full items-center justify-between rounded-lg px-2.5 text-left"
            selected-item-class="bg-opacity-10"
            icon-class="h-5 w-5 object-contain"
            @select="handleSelect"
          />
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import CurrencySelectorList from '@/components/common/currency-selector/index.vue'
import CloseIcon from '@/static/svg/close.svg?component'
import { getCurrencyImageByCode } from '@/utils/locale'

const props = defineProps<{
  visible: boolean
  selectedCurrency: string
  options: Array<{ code: string; balanceText: string; icon?: string }>
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
  closed: []
  select: [value: string]
}>()

const { t } = useI18n()

const listOptions = computed(() => {
  return props.options.map(item => ({
    value: item.code,
    label: item.code,
    icon: item.icon || getCurrencyImageByCode(item.code),
    trailingText: item.balanceText
  }))
})

const close = () => emit('update:visible', false)

const handleSelect = (value: string) => {
  emit('select', value)
  close()
}
</script>

<style scoped lang="scss">
@use '@/styles/mixins' as *;

@include popup-transition;
</style>
