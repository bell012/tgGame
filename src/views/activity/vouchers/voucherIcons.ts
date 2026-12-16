import cashVoucherIcon from '@/static/img/vouchers/icon1.png'
import redPacketVoucherIcon from '@/static/img/vouchers/icon2.png'
import goldenEggVoucherIcon from '@/static/img/vouchers/icon3.png'
import luckySpinVoucherIcon from '@/static/img/vouchers/icon4.png'
import mysteryBoxVoucherIcon from '@/static/img/vouchers/icon6.png'

const voucherIcons: Partial<Record<number, string>> = {
  1: cashVoucherIcon,
  2: redPacketVoucherIcon,
  3: goldenEggVoucherIcon,
  4: luckySpinVoucherIcon,
  6: mysteryBoxVoucherIcon
}

export const getVoucherIcon = (ticketType: number) => voucherIcons[ticketType] ?? cashVoucherIcon
