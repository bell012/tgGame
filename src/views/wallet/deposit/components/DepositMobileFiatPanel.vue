<template>
  <SkeletonTransition>
    <DepositMobileFiatSkeleton v-if="isInitialLoading" />

    <!-- 法币充值面板容器 -->
    <div v-else class="flex w-full flex-col gap-[15px] rounded-[10px] bg-bg-2 p-[14px] font-inter">
      <!-- 当前货币 -->
      <button
        type="button"
        class="flex h-9 w-full items-center justify-between rounded-[8px] bg-opacity-6 px-[10px]"
        @click="currencyPopupShow = true"
        :disabled="embedded"
      >
        <span class="text-xs leading-[15px] text-text-1">{{ t('deposit.current_currency') }}</span>
        <span class="flex items-center gap-2">
          <span class="flex items-end gap-[5px]">
            <img :src="currentCurrencyIcon" alt="" class="size-[17px] object-contain" />
            <span class="text-[13px] leading-4 text-text-1">{{ currentCurrencyCode }}</span>
          </span>
          <DropdownChevron v-if="!embedded" class="size-2 text-text-2" />
        </span>
      </button>

      <template v-if="hasPanelContent">
        <!-- 充值类型 -->
        <div class="flex flex-col gap-[10px]">
          <p class="text-sm font-medium leading-[17px] text-text-1">
            {{ t('deposit.deposit_type') }}
          </p>
          <div
            ref="categoryListRef"
            class="flex flex-nowrap gap-[5px] overflow-x-auto overflow-y-hidden scrollbar-hide touch-pan-x"
          >
            <button
              v-for="category in categoryOptions"
              :key="category.id"
              type="button"
              class="flex h-9 min-w-[calc((100%-10px)/3)] shrink-0 items-center justify-center whitespace-nowrap rounded-[8px] px-[14px] text-xs leading-[15px]"
              :data-category-id="category.id"
              :class="[
                selectedCategoryId === category.id
                  ? 'bg-theme-primary font-bold text-text-4'
                  : 'bg-opacity-6 font-medium text-text-2'
              ]"
              @click="selectCategory(category.id)"
            >
              {{ category.label }}
            </button>
          </div>
        </div>

        <!-- 充值方式 -->
        <div v-if="showMethodSection" class="flex flex-col gap-[10px]">
          <p class="text-sm font-medium leading-[17px] text-text-1">{{ t('deposit.methods') }}</p>
          <div v-if="methods.length > 0" class="flex flex-col items-center gap-[6px]">
            <div
              ref="methodsRef"
              class="grid w-full grid-cols-3 gap-[7px] pt-[5px] transition-all duration-300"
              :class="[
                { 'opacity-60': methodsLoading },
                methodsExpanded ? 'overflow-visible' : 'max-h-[193px] overflow-hidden'
              ]"
            >
              <button
                v-for="item in methods"
                :key="item.rowId"
                type="button"
                class="wallet-method-tile relative flex min-w-0 flex-col items-center gap-[3px] rounded-[8px] p-[8px]"
                :class="[
                  methods.length === 1 ? 'h-[63px] w-[120px]' : 'h-auto',
                  { 'is-selected': selectedMethod?.rowId === item.rowId }
                ]"
                @click="selectMethod(item)"
              >
                <DepositBonusBadge
                  v-if="resolveMethodBonusRatio(item) > 0"
                  :ratio="resolveMethodBonusRatio(item)"
                  class="-top-[5px] right-[6px]"
                />
                <span class="flex h-6 w-full items-center justify-center">
                  <img
                    v-if="resolveMethodIcon(item)"
                    :src="resolveMethodIcon(item)"
                    alt=""
                    class="max-h-full max-w-full object-contain"
                  />
                </span>
                <span class="w-full truncate text-center text-xs leading-[15px]">
                  {{ resolveMethodName(item) }}
                </span>
              </button>
            </div>
            <button
              v-if="canExpandMethods"
              type="button"
              class="flex h-[17px] items-center gap-[5px] text-[11px] leading-[13px] text-text-3"
              @click="methodsExpanded = !methodsExpanded"
            >
              {{ methodsExpanded ? t('gameDetail.collapse') : t('gameDetail.expand') }}
              <ExpandUpDoubleIcon v-if="methodsExpanded" class="h-2 w-[9px]" />
              <ExpandDownDoubleIcon v-else class="h-2 w-[9px]" />
            </button>
          </div>
          <p v-else-if="!methodsLoading" class="py-3 text-center text-xs text-text-3">
            {{ t('deposit.unavailable') }}
          </p>
        </div>

        <!-- 充值金额 -->
        <div class="flex flex-col gap-[14px]">
          <div class="flex flex-col gap-[10px]">
            <p class="text-sm font-medium leading-[17px] text-text-1">
              {{ t('deposit.deposit_amount') }}
            </p>
            <div
              class="deposit-amount-field flex h-[45px] w-full items-center gap-[7px] rounded-[8px] border border-input-2 bg-input-4 px-[14px] text-[16px]"
            >
              <span
                class="inline-flex size-5 shrink-0 items-center text-xl leading-5 text-theme-primary"
              >
                {{ getCurrencySymbol(currentCurrencyCode) }}
              </span>
              <input
                v-model.number="amount"
                type="number"
                :readonly="!isManualAmountAllowed"
                :inputmode="isManualAmountAllowed ? 'decimal' : 'none'"
                :placeholder="amountPlaceholder"
                class="min-w-0 flex-1 bg-transparent text-[16px] font-bold text-text-1 outline-none placeholder:text-xs placeholder:font-[400] placeholder:text-text-3 focus:outline-none focus:ring-0"
                :class="{ 'cursor-not-allowed': !isManualAmountAllowed }"
              />
            </div>
          </div>

          <div class="flex flex-col gap-[10px]">
            <!-- 流水选项：一排最多 4 等分，超出横滑且点击居中 -->
            <div
              v-if="showWageringSection"
              ref="wageringListRef"
              class="flex overflow-x-auto scrollbar-hide touch-pan-x scroll-smooth border-b border-opacity-10 pb-[8px] pt-[10px]"
            >
              <button
                v-for="item in wageringOptions"
                :key="item.rowId"
                :ref="el => setWageringItemRef(el, item.rowId)"
                type="button"
                class="relative basis-1/4 grow-0 shrink-0 px-1 text-center text-xs leading-[15px] whitespace-nowrap"
                :class="
                  selectedDiscountItem?.rowId === item.rowId
                    ? 'font-bold text-text-1'
                    : 'text-text-2'
                "
                @click="onSelectWagering(item.rowId)"
              >
                {{ item.label }}
                <DepositBonusBadge
                  v-if="item.ratio > 0"
                  :ratio="item.ratio"
                  class="right-0 -top-[9px]"
                />
                <span
                  v-if="selectedDiscountItem?.rowId === item.rowId"
                  class="absolute inset-x-0 -bottom-[9px] h-px bg-theme-primary"
                ></span>
              </button>
            </div>

            <p class="text-[11px] leading-[13px] text-secondary-7">
              {{ wageringTipText }}
            </p>

            <!-- 预设金额 -->
            <div class="flex flex-col items-center gap-[6px] rounded-[8px] bg-bg-11 p-[10px]">
              <div
                ref="presetsRef"
                class="grid w-full grid-cols-3 gap-[6px] transition-all duration-300"
                :class="expanded ? 'max-h-64 overflow-y-auto' : 'max-h-[86px] overflow-hidden'"
              >
                <button
                  v-for="preset in presetAmounts"
                  :key="preset"
                  type="button"
                  class="relative flex h-10 items-center justify-center rounded-[7px] text-base font-bold leading-[19px]"
                  :class="
                    preset === amount ? 'bg-theme-primary text-text-4' : 'bg-bg-10 text-text-1'
                  "
                  @click="selectPresetAmount(preset)"
                >
                  <span>{{ preset }}</span>
                </button>
              </div>
              <button
                v-if="canExpand"
                type="button"
                class="flex h-[17px] items-center gap-[5px] text-[11px] leading-[13px] text-text-3"
                @click="expanded = !expanded"
              >
                {{ expanded ? t('gameDetail.collapse') : t('gameDetail.expand') }}
                <ExpandUpDoubleIcon v-if="expanded" class="h-2 w-[9px]" />
                <ExpandDownDoubleIcon v-else class="h-2 w-[9px]" />
              </button>
            </div>
          </div>
        </div>
      </template>
    </div>
  </SkeletonTransition>

  <!-- 空状态 -->
  <ThemedEmptyState
    v-if="payColumnLoaded && !hasPanelContent"
    :dark-image="defaultImgDark"
    :light-image="defaultImgLight"
    :image-alt="$t('notifications.title')"
    :message="$t('notifications.transactionsEmptyMessage')"
    text-class="mt-[28px] w-[193px] text-center text-[12px] font-[500] leading-[18px] text-text-1"
  />

  <!-- 立即充值 -->
  <button
    v-if="!isInitialLoading && hasPanelContent"
    type="button"
    class="mt-5 flex h-[47px] w-full items-center justify-center rounded-[8px] bg-theme-primary text-base font-bold leading-[19px] text-text-4"
    :class="{ 'cursor-not-allowed opacity-60': isDepositDisabled }"
    :disabled="isDepositDisabled"
    @click="doDeposit"
  >
    {{ t('deposit.deposit_now') }}
  </button>

  <CurrencyPopup
    v-model:visible="currencyPopupShow"
    :selected-currency="currentCurrencyCode"
    :options="currencyOptions"
    @select="setDisplayCurrency"
  />

  <!-- 充值订单弹窗 -->
  <depositFiatOrderPop
    ref="orderPopup"
    :embedded="embedded"
    :teleport-target="teleportTarget"
    v-model:model-value="orderPopShow"
    v-model:orderInfo="orderInfo"
    @close="handleClose"
    @hidden="handleHidden"
  />
</template>
<script setup lang="ts">
import SkeletonTransition from '@/components/common/SkeletonTransition.vue'
import ThemedEmptyState from '@/components/common/ThemedEmptyState.vue'
import { useDisplayCurrency } from '@/composables/useDisplayCurrency'
import { useIsMobile } from '@/composables/useMediaQuery'
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import defaultImgDark from '@/static/img/explore/default.png'
import defaultImgLight from '@/static/img/explore/default_white.png'
import DropdownChevron from '@/static/svg/casino/dropdown_chevron.svg?component'
import ExpandDownDoubleIcon from '@/static/svg/deposit/expand-down-double.svg?component'
import ExpandUpDoubleIcon from '@/static/svg/deposit/expand-up-double.svg?component'
import { getCurrencySymbol } from '@/utils/locale'
import CurrencyPopup from '@/views/personalCenter/components/CurrencyPopup.vue'
import { nextTick, ref, watch, type ComponentPublicInstance } from 'vue'
import { useI18n } from 'vue-i18n'
import { useDepositFiatFlow } from '../shared'
import DepositMobileFiatSkeleton from './DepositMobileFiatSkeleton.vue'
import depositFiatOrderPop from './order/fiat/depositFiatOrderPop.vue'
import DepositBonusBadge from './shared/DepositBonusBadge.vue'
import { usePresetGrid } from './shared/usePresetGrid'

const { t } = useI18n()
const isMobile = useIsMobile()

const props = defineProps<{
  initialMethodCode?: string
  embedded?: boolean
  documentScroll?: boolean
  teleportTarget?: HTMLElement | null
}>()

const emit = defineEmits<{
  hidden: [value: boolean]
}>()

const { currentCurrencyCode, currentCurrencyIcon, currencyOptions, setDisplayCurrency } =
  useDisplayCurrency()

const {
  isInitialLoading,
  payColumnLoaded,
  methodsLoading,
  hasPanelContent,
  categoryOptions,
  selectedCategoryId,
  methods,
  selectedMethod,
  selectedDiscountItem,
  presetAmounts,
  amount,
  orderInfo,
  orderPopShow,
  isDepositDisabled,
  isManualAmountAllowed,
  wageringOptions,
  showMethodSection,
  showWageringSection,
  wageringTipText,
  amountPlaceholder,
  selectPresetAmount,
  resolveMethodIcon,
  resolveMethodBonusRatio,
  resolveMethodName,
  selectWagering,
  selectCategory,
  selectMethod,
  doDeposit,
  handleClose,
  handleHidden
} = useDepositFiatFlow({
  isMobile,
  documentScroll: props.documentScroll,
  initialMethodCode: props.initialMethodCode,
  emitHidden: value => emit('hidden', value)
})

const currencyPopupShow = ref(false)
const categoryListRef = ref<HTMLDivElement | null>(null)
watch(selectedCategoryId, async categoryId => {
  if (categoryId === null) return

  await nextTick()
  const container = categoryListRef.value
  const target = container?.querySelector<HTMLElement>(`[data-category-id="${categoryId}"]`)
  if (!target) return

  target.scrollIntoView({
    behavior: 'smooth',
    block: 'nearest',
    inline: 'center'
  })
})
usePageScrollLock(() =>
  Boolean(props.documentScroll && (currencyPopupShow.value || orderPopShow.value))
)

const methodsRef = ref<HTMLDivElement | null>(null)
const { expanded: methodsExpanded, canExpand: canExpandMethods } = usePresetGrid(
  methodsRef,
  methods,
  3,
  3
)

const presetsRef = ref<HTMLDivElement | null>(null)
const { expanded, canExpand } = usePresetGrid(presetsRef, presetAmounts, 3)

const wageringListRef = ref<HTMLDivElement | null>(null)
const wageringItemRefs = ref<Record<string, HTMLElement | null>>({})

const resolveHTMLElement = (el: Element | ComponentPublicInstance | null) => {
  if (el instanceof HTMLElement) return el
  if (el && '$el' in el && el.$el instanceof HTMLElement) return el.$el
  return null
}

const setWageringItemRef = (el: Element | ComponentPublicInstance | null, rowId: number) => {
  wageringItemRefs.value[String(rowId)] = resolveHTMLElement(el)
}

const onSelectWagering = async (rowId: number) => {
  selectWagering(rowId)
  await nextTick()
  const target = wageringItemRefs.value[String(rowId)]
  if (!wageringListRef.value || !target) return
  target.scrollIntoView({
    behavior: 'smooth',
    block: 'nearest',
    inline: 'center'
  })
}

const orderPopup = ref<InstanceType<typeof depositFiatOrderPop>>()
defineExpose({ back: () => orderPopup.value?.back() ?? false })
</script>
<style scoped lang="scss">
button.wallet-method-tile {
  border-style: solid;
  border-width: 1px;
  border-color: var(--color-opacity-10);
  background: none;
  color: var(--color-text-level-1);

  &.is-selected {
    border-color: var(--color-theme-level-1);
    background-color: var(--color-theme-level-1);
    color: var(--color-text-level-4);
    font-weight: 700;
  }
}

.deposit-amount-field {
  background-color: var(--color-input-level-4);
  border-color: var(--color-input-level-2);
}

.deposit-amount-field:focus-within {
  border-color: var(--color-theme-level-1);
}

.deposit-amount-field input::placeholder {
  color: var(--color-text-level-3);
  font-weight: 400;
  opacity: 1;
  -webkit-text-fill-color: var(--color-text-level-3);
}

input::-webkit-outer-spin-button,
input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
input[type='number'] {
  appearance: textfield; /* 禁用默认浏览器样式 */
  -webkit-appearance: textfield; /* 针对 Safari 和 Webkit 浏览器 */
  -moz-appearance: textfield; /* 针对 Firefox */
}
</style>
