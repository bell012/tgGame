<template>
  <!-- 订单弹窗主容器 -->
  <div
    class="relative w-full max-w-[480px] flex flex-col sm:rounded-xl modal-container bg-bg-2 font-['Inter']"
    :style="panelInlineStyle"
    :class="[panelHeightClass, panelBgClass, panelContainerClass]"
  >
    <!-- 订单弹窗头部 -->
    <div class="relative shrink-0 flex items-center justify-between h-14">
      <!-- 订单标题 -->
      <h2 class="absolute left-1/2 -translate-x-1/2 text-base sm:text-lg font-semibold text-text-1">
        {{ t('deposit.deposit_order') }}
      </h2>
      <!-- 移动端头部操作区 -->
      <template v-if="isMobile">
        <!-- 关闭按钮 -->
        <button
          class="absolute left-3.5 top-1/2 -translate-y-1/2 w-8 h-8 bg-opacity-10 rounded-md flex items-center justify-center z-10"
          @click="handleClose"
        >
          <LeftArrowIcon class="w-4 h-4" />
        </button>
        <!-- 订单详情按钮 -->
        <button
          class="absolute right-3.5 top-1/2 -translate-y-1/2 w-8 h-8 bg-opacity-10 rounded-md flex items-center justify-center z-10"
          @click="handleClose"
        >
          <DetailsIcon class="w-4 h-4" />
        </button>
      </template>
      <!-- 桌面端头部操作区 -->
      <template v-else>
        <!-- 关闭按钮 -->
        <button
          class="absolute top-4 right-4 w-6 h-6 bg-opacity-10 rounded-md sm:flex items-center justify-center z-10"
          @click="handleClose"
        >
          <CloseIcon class="h-2.5 w-2.5 text-text-1" />
        </button>
      </template>
    </div>
    <!-- 数字币订单内容区 -->
    <template v-if="isCryptoOrder">
      <!-- 数字币待上传凭证状态区域 -->
      <div
        v-show="isUploadNotStarted"
        class="w-full flex-1 min-h-0 relative bg-bg-1 p-4 rounded-bl-lg rounded-br-lg overflow-y-auto sm:max-h-[628px]"
      >
        <!-- 数字币待支付卡片 -->
        <div class="w-full bg-bg-2 rounded-lg relative">
          <!-- 倒计时与提示区域 -->
          <div class="relative flex items-center p-3 border-b border-input-1">
            <!-- 倒计时图标容器 -->
            <div class="w-5 mr-4 shrink-0">
              <CryptoOrderCountdownIcon class="w-5 h-5" />
            </div>
            <!-- 跑马灯提示与倒计时 -->
            <div ref="noticeViewportRef" class="min-w-0 flex-1 overflow-hidden whitespace-nowrap">
              <div
                ref="noticeTrackRef"
                class="order-notice-track inline-flex w-max min-w-full items-center gap-1"
                :class="{ 'order-notice-track--scrolling': noticeOverflowing }"
                :style="noticeTrackStyle"
              >
                <p class="shrink-0 text-sm sm:text-base font-medium sm:font-bold text-text-1">
                  {{ noticeText.before }}
                </p>
                <CountDown :time="countdownTime" class="shrink-0">
                  <template #default="timeData">
                    <span class="led-font text-secondary-7 text-[33px] font-bold leading-none">{{
                      formatCountdownUnit(timeData.minutes)
                    }}</span>
                    <span class="led-font text-secondary-7 text-[33px] font-bold leading-none"
                      >:</span
                    >
                    <span class="led-font text-secondary-7 text-[33px] font-bold leading-none">{{
                      formatCountdownUnit(timeData.seconds)
                    }}</span>
                  </template>
                </CountDown>
                <p class="shrink-0 text-sm sm:text-base font-medium sm:font-bold text-text-1">
                  {{ noticeText.after }}
                </p>
              </div>
            </div>
          </div>
          <!-- 数字币金额头部组件 -->
          <orderAmountHeader
            :amount="cryptoDisplayAmount"
            :method="cryptoDisplayMethod"
            :rate="cryptoRate"
          />
          <!-- 二维码展示区域 -->
          <div class="w-full mt-6 flex justify-center">
            <canvas class="w-[153px]" ref="canvasRef" />
          </div>
          <!-- 网络名称区域 -->
          <div
            v-if="cryptoNetwork"
            class="w-full mt-4 px-3 text-theme-primary text-sm sm:text-2xl font-bold leading-none capitalize text-center"
          >
            {{ cryptoNetwork }}
          </div>
          <!-- 地址文本区域 -->
          <div v-if="cryptoAddress" class="w-full p-3 mt-1.5">
            <div
              class="w-full p-4 rounded-lg bg-bg-4 text-text-1 text-sm sm:text-base break-all leading-normal"
            >
              {{ cryptoAddress }}
            </div>
          </div>
          <!-- 地址操作按钮区域 -->
          <div v-if="cryptoAddress" class="p-3 grid grid-cols-2 gap-2">
            <button
              @click.stop="doCapture"
              class="py-3 bg-theme-3 rounded-lg text-theme-primary text-sm sm:text-base font-bold leading-normal flex items-center justify-center"
            >
              {{ t('deposit.order_save_qr_code') }}
            </button>
            <button
              @click.stop="copyWord(cryptoAddress)"
              class="py-3 bg-theme-3 rounded-lg text-theme-primary text-sm sm:text-base font-bold leading-normal flex items-center justify-center"
            >
              {{ t('deposit.order_copy_address') }}
            </button>
          </div>
        </div>
        <!-- 数字币订单摘要区域 -->
        <div class="mt-6 px-5 py-3 w-full bg-bg-2 rounded-lg relative grid gap-2">
          <orderDetailRows :rows="cryptoSummaryRows" @copy="copyWord" />
        </div>
        <!-- 上传凭证按钮 -->
        <button
          class="mt-6 flex h-10 w-full items-center justify-center rounded-lg bg-theme-primary text-sm font-bold text-text-4 sm:h-12"
          @click.stop="openUploadPop"
        >
          {{ t('deposit.upload_proof') }}
        </button>
        <!-- 取消订单按钮 -->
        <button
          class="mt-3 w-full h-10 sm:h-12 rounded-lg bg-opacity-10 text-text-2 text-sm font-bold flex items-center justify-center"
          @click.stop="doCancelOrder"
        >
          {{ t('deposit.cancel_order_title') }}
        </button>
        <!-- 底部提示文案 -->
        <div class="mt-3 w-full text-center text-secondary-7 text-xs sm:text-sm leading-normal">
          {{ t('deposit.deposit_order_bottom_tips') }}
        </div>
      </div>
      <!-- 数字币上传中状态区域 -->
      <div
        v-show="isUploadInProgress"
        class="w-full flex-1 min-h-0 relative bg-bg-1 p-4 rounded-bl-lg rounded-br-lg overflow-y-auto sm:max-h-[623px]"
      >
        <!-- 上传中提示卡片 -->
        <div class="w-full bg-bg-2 rounded-tl-lg rounded-tr-lg">
          <!-- 上传中提示头部 -->
          <div class="flex items-center p-3 border-b border-input-1">
            <!-- 上传中图标容器 -->
            <div class="w-5 mr-4">
              <CryptoOrderVerifyingIcon class="w-5 h-5" />
            </div>
            <!-- 上传中跑马灯文案 -->
            <div class="w-full overflow-hidden whitespace-nowrap">
              <p class="marquee">
                {{ t('deposit.upload_proof_verifying_marquee') }}
              </p>
            </div>
          </div>
        </div>
        <!-- 上传中详情卡片 -->
        <div class="bg-bg-2 p-4 rounded-bl-lg rounded-br-lg">
          <orderAmountHeader
            :amount="cryptoDisplayAmount"
            :method="cryptoDisplayMethod"
            :rate="cryptoRate"
            wrapper-class="pt-2"
          />
          <!-- 上传中订单摘要区域 -->
          <div class="mt-4 px-5 py-3 w-full bg-bg-4 rounded-lg relative grid gap-2">
            <orderDetailRows :rows="cryptoSummaryRows" @copy="copyWord" />
          </div>
        </div>
        <!-- 重新上传按钮 -->
        <button
          class="mt-6 flex h-10 w-full items-center justify-center rounded-lg bg-theme-primary text-sm font-bold text-text-4 sm:h-12"
          @click.stop="openUploadPop"
        >
          {{ t('deposit.upload_proof_again_btn_text') }}
        </button>
        <!-- 上传中提醒文案区域 -->
        <div class="bg-bg-2 mt-6 p-5 rounded-lg text-sm sm:text-base font-normal sm:leading-normal">
          <!-- 提醒标题 -->
          <p class="text-[color:#F44854]">{{ t('deposit.upload_proof_reminder_title') }}</p>
          <!-- 提醒内容第一条 -->
          <p class="text-text-3 mt-4">
            {{ t('deposit.upload_proof_reminder_line_1') }}
          </p>
          <!-- 提醒内容第二条 -->
          <p class="text-text-3 mt-4">
            {{ t('deposit.upload_proof_reminder_line_2') }}
          </p>
        </div>
      </div>
      <!-- 数字币上传完成状态区域 -->
      <div
        v-show="isUploadCompleted"
        class="w-full flex-1 min-h-0 relative bg-bg-1 p-4 rounded-bl-lg rounded-br-lg overflow-y-auto sm:max-h-[506px]"
      >
        <!-- 上传完成结果卡片 -->
        <div class="w-full bg-bg-2 rounded-lg pt-10 px-4 pb-8">
          <orderStatusResult :status="orderStatus" :title="completedStatusTitle" />
          <!-- 上传完成订单详情区域 -->
          <div class="mt-6 px-5 py-3 w-full bg-bg-4 rounded-lg relative grid gap-3">
            <orderDetailRows :rows="cryptoCompletedRows" @copy="copyWord" />
          </div>
        </div>
      </div>
    </template>
    <!-- 法币订单内容区 -->
    <template v-else-if="isFiatOrder">
      <!-- 法币订单容器 -->
      <div
        class="w-full flex-1 min-h-0 p-3 rounded-bl-xl rounded-br-xl bg-bg-1 overflow-y-auto sm:max-h-[435px]"
      >
        <!-- 法币订单卡片 -->
        <div class="w-full px-4 pt-8 pb-4 rounded-xl bg-bg-2">
          <!-- 法币金额展示区域 -->
          <div class="w-full flex items-center justify-center">
            <!-- 法币金额图标容器 -->
            <span class="mr-1 shrink-0 text-[21px] leading-[21px] text-text-1">
              {{ fiatCurrencySymbol }}
            </span>
            <p class="text-2xl font-bold leading-normal capitalize text-text-1">
              {{ fiatDisplayAmount }}
            </p>
          </div>
          <!-- 法币金额说明文案 -->
          <p class="mt-2 text-text-1 text-sm sm:text-base leading-normal text-center">
            {{ t('deposit.deposit_amount') }}
          </p>
          <!-- 法币订单详情区域 -->
          <div class="mt-8 px-5 py-3 w-full bg-bg-4 rounded-lg relative grid gap-4">
            <orderDetailRows
              :rows="fiatSummaryRows"
              row-class="h-5 flex items-center justify-between"
              value-class="text-base flex items-center text-text-1"
              icon-class="h-5 mr-1"
              @copy="copyWord"
            />
          </div>
        </div>
      </div>
    </template>
  </div>

  <!-- 取消订单弹窗 -->
  <cancelOrderPop v-if="cancelOrderPopShow" v-model="cancelOrderPopShow" />
  <!-- 上传凭证弹窗 -->
  <uploadProofPop
    v-model="uploadPopShow"
    :order-id="uploadProofOrderId"
    @close="handleUploadProofClose"
    @confirmUpload="handleConfirmUpload"
  />
</template>
<script setup lang="ts">
import type { QueryPayOrderByOrderIdResult } from '@/api/interface/wallet'
import { useIsMobile } from '@/composables/useMediaQuery'
import { getOrderStatusColorStyle, getOrderStatusText } from '@/constants/orderStatus'
import CloseIcon from '@/static/svg/close.svg?component'
import CryptoOrderCountdownIcon from '@/static/svg/deposit/crypto-order-countdown.svg?component'
import CryptoOrderVerifyingIcon from '@/static/svg/deposit/crypto-order-verifying.svg?component'
import DetailsIcon from '@/static/svg/deposit/record.svg?component'
import LeftArrowIcon from '@/static/svg/left-icon.svg?component'
import { copyTextWithFallback } from '@/utils/clipboard'
import { formatTimestamp } from '@/utils/date'
import { getCurrencySymbol } from '@/utils/locale'
import QRCode from 'qrcode'
import { globalShowToast } from '@/utils/toast'
import { CountDown } from 'vant'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import uploadProofPop from '../uploadProof/uploadProofPop.vue'
import cancelOrderPop from './cancelOrderPop.vue'
import orderAmountHeader from './orderAmountHeader.vue'
import type { DetailRowItem } from './orderDetailRows.vue'
import orderDetailRows from './orderDetailRows.vue'
import orderStatusResult from './orderStatusResult.vue'
import type { CryptOrderType, FiatOrderType, OrderType } from './orderType'

const { t, locale } = useI18n()
const isMobile = useIsMobile()

type PopupOrderInfo = OrderType | Partial<QueryPayOrderByOrderIdResult>

interface Props {
  orderInfo: PopupOrderInfo
}
const props = defineProps<Props>()
const emit = defineEmits(['close', 'hidden'])

const canvasRef = ref<HTMLCanvasElement | null>(null)
const noticeViewportRef = ref<HTMLDivElement | null>(null)
const noticeTrackRef = ref<HTMLDivElement | null>(null)
const noticeOverflowing = ref(false)
const noticeOverflowDistance = ref(0)
let noticeResizeObserver: ResizeObserver | null = null
const countdownTime = ref(15 * 60 * 1000)
const cancelOrderPopShow = ref<boolean>(false)
const uploadPopShow = ref<boolean>(false)
const confirmUploadStatus = ref<'not_started' | 'in_progress' | 'completed'>('not_started')
const orderStatus = ref<'Completed' | 'Cancelled'>('Completed')

// 过滤详情行数组中的空项，保证渲染数据类型稳定
const compactRows = (rows: Array<DetailRowItem | null>) =>
  rows.filter((row): row is DetailRowItem => row !== null)

const formatCountdownUnit = (value: number | string) => String(value).padStart(2, '0')

const noticeText = computed(() => {
  const marker = '__COUNTDOWN__'
  const [before = '', after = ''] = t('deposit.order_pay_and_upload_tips_with_countdown', {
    time: marker
  }).split(marker)
  return { before, after }
})

const noticeTrackStyle = computed<Record<string, string>>(() => ({
  '--marquee-distance': `-${noticeOverflowDistance.value}px`
}))

const updateNoticeOverflow = () => {
  const viewport = noticeViewportRef.value
  const track = noticeTrackRef.value
  if (!viewport || !track) return

  const distance = Math.max(0, track.scrollWidth - viewport.clientWidth)
  noticeOverflowDistance.value = distance
  noticeOverflowing.value = distance > 1
}

// 解析网络名称
const parseNetworkName = (subColumnName?: unknown) => {
  if (typeof subColumnName !== 'string' || !subColumnName) return ''

  try {
    return JSON.parse(subColumnName)?.zh || subColumnName
  } catch {
    return subColumnName
  }
}

const rawOrderInfo = computed(() => props.orderInfo as Partial<QueryPayOrderByOrderIdResult>)
const legacyCryptoOrderInfo = computed(() => props.orderInfo as Partial<CryptOrderType>)
const legacyFiatOrderInfo = computed(() => props.orderInfo as Partial<FiatOrderType>)
const orderType = computed(() => (props.orderInfo as Partial<OrderType>).type)
const hasCryptoFields = computed(
  () =>
    !!(
      rawOrderInfo.value.accountAmount !== undefined ||
      rawOrderInfo.value.accountCurrency ||
      rawOrderInfo.value.accountNo ||
      rawOrderInfo.value.accountName
    )
)
const isCryptoOrder = computed(
  () => orderType.value === 'Crypto' || (orderType.value !== 'Fiat' && hasCryptoFields.value)
)
const isFiatOrder = computed(() => !isCryptoOrder.value)
const isUploadNotStarted = computed(() => confirmUploadStatus.value === 'not_started')
const isUploadInProgress = computed(() => confirmUploadStatus.value === 'in_progress')
const isUploadCompleted = computed(() => confirmUploadStatus.value === 'completed')
const isOrderCompleted = computed(() => orderStatus.value === 'Completed')

const fiatOrderInfo = computed<Partial<FiatOrderType> | null>(() =>
  isFiatOrder.value ? legacyFiatOrderInfo.value : null
)
const cryptoDisplayAmount = computed(() => {
  const amount = Number(
    rawOrderInfo.value.accountAmount !== undefined
      ? rawOrderInfo.value.accountAmount
      : (legacyCryptoOrderInfo.value.amount ?? 0)
  )
  return Number.isFinite(amount) ? amount : 0
})
const fiatDisplayAmount = computed(() => Number(fiatOrderInfo.value?.amount ?? 0))
const fiatCurrencySymbol = computed(() => getCurrencySymbol(fiatOrderInfo.value?.currency))
const uploadProofOrderId = computed(() => {
  const rawOrderId = rawOrderInfo.value.orderId
  if (rawOrderId !== undefined && rawOrderId !== null && String(rawOrderId).trim()) {
    return String(rawOrderId)
  }

  const fiatOrderNo = fiatOrderInfo.value?.order_no
  if (fiatOrderNo !== undefined && fiatOrderNo !== null && String(fiatOrderNo).trim()) {
    return String(fiatOrderNo)
  }

  return String(legacyCryptoOrderInfo.value.order_no ?? '').trim()
})
const cryptoDisplayMethod = computed(
  () => rawOrderInfo.value.accountCurrency ?? legacyCryptoOrderInfo.value.method ?? ''
)
const cryptoAddress = computed(
  () => rawOrderInfo.value.accountNo ?? legacyCryptoOrderInfo.value.address_token ?? ''
)
const cryptoOrderNo = computed(() =>
  String(rawOrderInfo.value.orderId ?? legacyCryptoOrderInfo.value.order_no ?? '')
)
const cryptoCreatedAt = computed(() => {
  if (rawOrderInfo.value.createTime) {
    return formatTimestamp(rawOrderInfo.value.createTime)
  }

  return legacyCryptoOrderInfo.value.created_at ?? ''
})
const cryptoNetwork = computed(
  () =>
    rawOrderInfo.value.accountName ||
    parseNetworkName(rawOrderInfo.value.subColumnName) ||
    legacyCryptoOrderInfo.value.network ||
    ''
)
const cryptoMethodIcon = computed(() => legacyCryptoOrderInfo.value.method_icon ?? '')
const cryptoRate = computed(() => {
  const legacyRate = legacyCryptoOrderInfo.value.rate
  if (legacyRate) return legacyRate

  const accountAmount = Number(rawOrderInfo.value.accountAmount)
  const busiAmount = Number(rawOrderInfo.value.busiAmount)
  if (!Number.isFinite(accountAmount) || !Number.isFinite(busiAmount) || accountAmount === 0) {
    return ''
  }

  // 处理汇率值
  const rateValue = (busiAmount / accountAmount).toFixed(2)
  const accountCurrency = rawOrderInfo.value.accountCurrency ?? ''
  const currency = rawOrderInfo.value.currency ?? ''

  if (!accountCurrency || !currency) return rateValue
  return `1${accountCurrency}≈${rateValue}${currency}`
})
// 根据法币订单状态返回对应的文字样式
const getFiatStatusStyle = (status: number | string | undefined) =>
  getOrderStatusColorStyle('deposit', status)

const panelHeightClass = computed(() => {
  if (isFiatOrder.value) return 'sm:max-h-[491px]'
  if (confirmUploadStatus.value === 'in_progress') return 'sm:max-h-[679px]'
  if (confirmUploadStatus.value === 'completed') return 'sm:max-h-[562px]'
  return 'sm:max-h-[684px]'
})

const panelBgClass = computed(() => (isFiatOrder.value ? 'bg-bg-1' : 'bg-bg-2'))

const panelContainerClass = computed(() => (isFiatOrder.value ? 'h-full sm:h-auto' : ''))

const panelInlineStyle = computed(() => ({
  height: isMobile.value || (isCryptoOrder.value && !isUploadCompleted.value) ? '100%' : 'auto'
}))

const cryptoSummaryRows = computed<DetailRowItem[]>(() => {
  if (!isCryptoOrder.value) return []

  return compactRows([
    cryptoNetwork.value ? { label: t('deposit.order_network'), value: cryptoNetwork.value } : null,
    {
      label: t('deposit.order_no'),
      value: cryptoOrderNo.value,
      copyValue: cryptoOrderNo.value
    },
    {
      label: t('deposit.order_created_at'),
      value: cryptoCreatedAt.value
    },
    {
      label: t('deposit.order_deposit_method'),
      value: cryptoDisplayMethod.value,
      icon: cryptoMethodIcon.value
    }
  ])
})

const cryptoCompletedRows = computed<DetailRowItem[]>(() => {
  if (!isCryptoOrder.value) return []

  const busiAmount = Number(rawOrderInfo.value.busiAmount)
  const finalAmount = Number.isFinite(busiAmount)
    ? `${busiAmount}${rawOrderInfo.value.currency ?? ''}`
    : `${cryptoDisplayAmount.value * 7.15}PHP`

  return compactRows([
    {
      label: t('deposit.order_total_payment'),
      value: `${cryptoDisplayAmount.value}${cryptoDisplayMethod.value}`
    },
    {
      label: t('deposit.order_final_amount'),
      value: finalAmount
    },
    {
      label: t('deposit.order_exchange_rate'),
      value: cryptoRate.value || '1USDT≈7.15PHP'
    },
    cryptoNetwork.value ? { label: t('deposit.order_network'), value: cryptoNetwork.value } : null,
    {
      label: t('deposit.order_no'),
      value: cryptoOrderNo.value,
      copyValue: cryptoOrderNo.value
    },
    {
      label: t('deposit.order_created_at'),
      value: cryptoCreatedAt.value
    },
    {
      label: t('deposit.order_deposit_method'),
      value: cryptoDisplayMethod.value,
      icon: cryptoMethodIcon.value
    }
  ])
})

const fiatSummaryRows = computed<DetailRowItem[]>(() => {
  if (!fiatOrderInfo.value) return []

  const fiatStatus = getOrderStatusText('deposit', fiatOrderInfo.value.status, t)

  return compactRows([
    fiatOrderInfo.value.currency
      ? { label: t('deposit.order_currency'), value: fiatOrderInfo.value.currency }
      : null,
    {
      label: t('deposit.order_payment_amount'),
      value: fiatOrderInfo.value.amount ?? 0
    },
    fiatOrderInfo.value.bonus
      ? { label: t('deposit.order_deposit_bonus'), value: fiatOrderInfo.value.bonus }
      : null,
    {
      label: t('deposit.order_status'),
      value: fiatStatus,
      valueStyle: getFiatStatusStyle(fiatOrderInfo.value.status)
    },
    {
      label: t('deposit.order_no'),
      value: fiatOrderInfo.value.order_no ?? '',
      copyValue: fiatOrderInfo.value.order_no ?? ''
    },
    {
      label: t('deposit.order_created_at'),
      value: fiatOrderInfo.value.created_at ?? ''
    },
    {
      label: t('deposit.order_deposit_method'),
      value: fiatOrderInfo.value.method ?? '',
      icon: fiatOrderInfo.value.method_icon
    }
  ])
})

const completedStatusTitle = computed(() =>
  isOrderCompleted.value ? t('deposit.order_completed') : t('deposit.order_cancelled')
)

// 关闭订单弹窗
const handleClose = () => {
  emit('close')
}

// 桌面端关闭上传凭证弹窗时恢复外层订单弹窗
const handleUploadProofClose = () => {
  if (!isMobile.value) {
    emit('hidden')
  }
}

// 上传凭证确认后切换到“上传中”状态
const handleConfirmUpload = () => {
  confirmUploadStatus.value = 'in_progress'
}

// H5 直接叠加子弹窗，桌面端先隐藏当前订单弹窗
const openUploadPop = () => {
  if (!isMobile.value) {
    emit('hidden')
  }
  uploadPopShow.value = true
}

// 渲染充值地址二维码到画布
const renderQrCode = async () => {
  if (!canvasRef.value || !cryptoAddress.value) return

  await nextTick()
  if (!canvasRef.value) return

  QRCode.toCanvas(canvasRef.value, cryptoAddress.value, {
    width: 153,
    margin: 2
  })
}

// 临时改为仅提示用户手动截图保存二维码
const doCapture = () => {
  globalShowToast({
    message: t('deposit.order_save_qr_code_manual_tip'),
    type: 'success'
  })
}

// 打开取消订单确认弹窗
const doCancelOrder = () => {
  cancelOrderPopShow.value = true
}

// 复制文本内容到剪贴板并给出提示
const copyWord = async (word: string) => {
  const copied = await copyTextWithFallback(word)
  globalShowToast({
    message: copied ? t('deposit.copy_success') : t('deposit.copy_failed'),
    type: copied ? 'success' : 'fail'
  })
}

onMounted(() => {
  updateNoticeOverflow()
  noticeResizeObserver = new ResizeObserver(updateNoticeOverflow)
  if (noticeViewportRef.value) noticeResizeObserver.observe(noticeViewportRef.value)
  if (noticeTrackRef.value) noticeResizeObserver.observe(noticeTrackRef.value)
})

onBeforeUnmount(() => {
  noticeResizeObserver?.disconnect()
  noticeResizeObserver = null
})

watch(locale, () => {
  nextTick(updateNoticeOverflow)
})

// 监听二维码画布与地址变化，自动重绘二维码
watch(
  [canvasRef, cryptoAddress],
  () => {
    renderQrCode()
  },
  { immediate: true, flush: 'post' }
)
</script>
<style scoped lang="scss">
@font-face {
  font-family: 'FX-LED';
  src: url('@/static/fonts/FX-LED.ttf') format('truetype');
  font-weight: normal;
  font-style: normal;
}

.led-font {
  font-family: 'FX-LED', monospace;
}

.marquee {
  animation: marquee 10s linear infinite;
}

.order-notice-track {
  width: max-content;
  min-width: 100%;
  flex-wrap: nowrap;
  white-space: nowrap;
}

.order-notice-track--scrolling {
  animation: order-notice-marquee 10s linear infinite alternate;
}

@keyframes marquee {
  0% {
    transform: translateX(100%);
  }
  100% {
    transform: translateX(-100%);
  }
}

@keyframes order-notice-marquee {
  0% {
    transform: translateX(0);
  }
  100% {
    transform: translateX(var(--marquee-distance));
  }
}
</style>
