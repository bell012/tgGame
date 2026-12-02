import type {
  ActivityGroupItem,
  ActivityListItem,
  QueryActivityListForm,
  QueryActivityListResponse,
  QueryActivityPageForm,
  QueryActivityPageRecord,
  QueryActivityPageResponse,
  QueryRechargeActivityForm,
  QueryRechargeActivityResponse
} from '@/api/interface/activity'

/** 测完活动中心后改为 false，列表和详情恢复真实接口 */
export const PROMOTION_ACTIVITY_MOCK: boolean = true

const RECHARGE_GROUP = 'GROUP_MOCK_RECHARGE'
const WELFARE_GROUP = 'GROUP_MOCK_WELFARE'
const CURRENCIES = ['PHP', 'CNY', 'USD', 'VND', 'USDT']

const names = (zh: string, eng: string, vn: string) => [
  { languageCode: 'zh', name: zh },
  { languageCode: 'eng', name: eng },
  { languageCode: 'vn', name: vn }
]

const cover = (label: string, color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1032" height="250"><rect width="100%" height="100%" fill="${color}"/><text x="48" y="145" fill="#ffffff" font-size="56" font-family="sans-serif">${label}</text></svg>`
  )}`

const icon = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><circle cx="20" cy="20" r="16" fill="${color}"/></svg>`
  )}`

const channelText = (text: string) => [
  { languageCode: 'zh', activityText: text },
  { languageCode: 'eng', activityText: text },
  { languageCode: 'vn', activityText: text }
]

const currencyConfig = (body: Record<string, unknown>) =>
  Object.fromEntries(CURRENCIES.map(code => [code, { ...body, currency: code }]))

const signRows = [1, 2, 3, 4, 5, 6, 7].map(day => ({
  day,
  rewardAmount: day * 8
}))

const fixedTiers = [
  { limit: 100, amount: 10, get: false },
  { limit: 500, amount: 58, get: true },
  { limit: 1000, amount: 128, get: false }
]

const randomTiers = [
  { limit: 200, amount: 5, maxAmount: 20, get: false },
  { limit: 800, amountRange: [10, 50], get: true }
]

const rateTiers = [
  { limit: 100, rate: { rate: 5, get: false }, amount: 50 },
  { limit: 300, rate: { rate: 8, get: true }, amount: 200 },
  { limit: 1000, rate: 12, get: false, amount: 500 }
]

const fallbackTiers = [
  { limit: 50, amount: 6, get: true, activityType: 1 },
  { limit: 150, amount: 18, get: false, activityType: 1 }
]

const rechargeGroups = (activityType: number, amountList: unknown[]) =>
  ['zh', 'eng', 'vn'].map(languageCode => ({
    languageCode,
    activityType,
    amountList
  }))

const currentActivities: ActivityListItem[] = [
  {
    rowId: 9006,
    type: 1,
    groupCode: RECHARGE_GROUP,
    activityName: names('重叠记录', 'Overlap', 'Trùng'),
    preImage: cover('重叠', '#64748b'),
    status: 2,
    sortNo: 20,
    jumpType: 1
  },
  {
    rowId: 9003,
    type: 2,
    groupCode: RECHARGE_GROUP,
    activityName: names('新版单笔充值', 'New single deposit', 'Nạp một lần mới'),
    preImage: cover('新版单笔', '#0f766e'),
    channelId: channelText('<p>新版 type 2，表格来自 /ac/rechargeActivity。</p>'),
    status: 2,
    sortNo: 2,
    endDate: Date.now() + 7 * 86400000,
    jumpType: 1
  },
  {
    rowId: 9004,
    type: 14,
    groupCode: RECHARGE_GROUP,
    activityName: names('首充优惠', 'First deposit offer', 'Ưu đãi nạp đầu'),
    preImage: cover('首充优惠', '#b45309'),
    channelId: channelText('<p>新版 type 14，名称匹配首充。</p>'),
    status: 2,
    sortNo: 3,
    endDate: Date.now() + 5 * 86400000,
    jumpType: 1
  },
  {
    rowId: 9001,
    type: 0,
    groupCode: WELFARE_GROUP,
    activityName: names('普通活动', 'Ordinary', 'Thường'),
    preImage: cover('普通活动', '#334155'),
    channelId: channelText(cover('普通详情图', '#1e293b')),
    status: 2,
    sortNo: 10,
    jumpType: 1
  },
  {
    rowId: 9002,
    type: 5,
    groupCode: WELFARE_GROUP,
    activityName: names('每日签到', 'Daily check-in', 'Điểm danh'),
    preImage: cover('每日签到', '#1d4ed8'),
    vipLevel: [1, 8, 20],
    currencyList: CURRENCIES,
    config: currencyConfig({ sign: signRows, ruleDesc: '<p>连续签到可领取对应 VIP 奖励。</p>' }),
    status: 2,
    sortNo: 11,
    jumpType: 1
  },
  {
    rowId: 9005,
    type: 1,
    groupCode: WELFARE_GROUP,
    activityName: names('电子闯关', 'Slots', 'Điện tử'),
    preImage: cover('电子闯关', '#6d28d9'),
    activityDesc: names('完成电子闯关领取奖励', 'Clear slots stages', 'Vượt ải điện tử'),
    config: currencyConfig({ ruleDesc: '闯关奖励见上方表格。' }),
    status: 2,
    sortNo: 12,
    jumpType: 1
  },
  {
    rowId: 9090,
    type: 1,
    groupCode: WELFARE_GROUP,
    activityName: names('草稿活动', 'Draft', 'Nháp'),
    status: 0,
    sortNo: 90,
    jumpType: 1
  },
  {
    rowId: 9091,
    type: 1,
    groupCode: WELFARE_GROUP,
    activityName: names('已关闭活动', 'Closed', 'Đã đóng'),
    status: 4,
    sortNo: 91,
    jumpType: 1
  },
  ...Array.from({ length: 8 }, (_, index) => ({
    rowId: 9200 + index,
    type: 1,
    groupCode: WELFARE_GROUP,
    activityName: names(`补充活动 ${index + 1}`, `Extra ${index + 1}`, `Thêm ${index + 1}`),
    preImage: cover(`补充 ${index + 1}`, '#475569'),
    activityDesc: names('用于翻页和加载更多', 'For paging', 'Để phân trang'),
    status: 2,
    sortNo: 30 + index,
    jumpType: 1
  }))
]

const legacyActivities: QueryActivityPageRecord[] = [
  {
    rowId: 9100,
    type: 5,
    columnCode: RECHARGE_GROUP,
    activityName: names('首充活动', 'First deposit', 'Nạp đầu'),
    homeLogo: cover('首充活动', '#c2410c'),
    channelId: channelText('<p>老接口充值。固定金额，可领取。</p>'),
    amount: 88,
    getType: 0,
    joinTimes: 3,
    enable: 1,
    isTop: 1,
    sortNo: 1,
    endDate: Date.now() + 10 * 86400000,
    config: currencyConfig({}),
    jumpType: 1
  },
  {
    rowId: 9101,
    type: 5,
    columnCode: RECHARGE_GROUP,
    activityName: names('单笔充值', 'Single deposit', 'Nạp một lần'),
    homeLogo: cover('单笔充值', '#0e7490'),
    channelId: channelText('<p>随机金额，并显示目前场次。</p>'),
    amount: 12.5,
    getType: 0,
    joinTimes: 4,
    enable: 1,
    sortNo: 4,
    endDate: Date.now() + 9 * 86400000,
    config: currencyConfig({ currentRound: 2, signCycle: 4 }),
    jumpType: 1
  },
  {
    rowId: 9102,
    type: 5,
    columnCode: RECHARGE_GROUP,
    activityName: names('累计充值', 'Cumulative deposit', 'Tích lũy'),
    homeLogo: cover('累计充值', '#9f1239'),
    channelId: channelText('<p>比例加封顶。派发类型，领取按钮不可点。</p>'),
    amount: 66,
    getType: 1,
    enable: 1,
    sortNo: 5,
    endDate: Date.now() + 8 * 86400000,
    config: currencyConfig({ unclaimedCount: 2, depositedAmount: 860 }),
    jumpType: 1
  },
  {
    rowId: 9106,
    type: 5,
    columnCode: RECHARGE_GROUP,
    activityName: names('单笔充值兜底', 'Single deposit fallback', 'Nạp một lần dự phòng'),
    homeLogo: cover('单笔兜底', '#155e75'),
    channelId: channelText('<p>充值详情没有档位时，用活动自己的 rechargeActivity。</p>'),
    rechargeActivity: fallbackTiers,
    amount: 30,
    getType: 0,
    joinTimes: 2,
    enable: 1,
    sortNo: 6,
    endDate: Date.now() + 6 * 86400000,
    config: currencyConfig({}),
    jumpType: 1
  },
  {
    rowId: 9103,
    type: 0,
    columnCode: WELFARE_GROUP,
    activityName: names('老版普通图', 'Legacy ordinary', 'Ảnh thường'),
    homeLogo: cover('老版普通', '#3f3f46'),
    channelId: channelText(cover('老版普通详情', '#27272a')),
    enable: 1,
    sortNo: 13,
    jumpType: 1
  },
  {
    rowId: 9104,
    type: 6,
    columnCode: WELFARE_GROUP,
    activityName: names('老版签到', 'Legacy check-in', 'Điểm danh cũ'),
    homeLogo: cover('老版签到', '#1e40af'),
    vipLevel: [16, 31],
    currencyList: CURRENCIES,
    config: currencyConfig({ sign: signRows, ruleDesc: '老接口 type 6 签到。' }),
    enable: 1,
    sortNo: 14,
    jumpType: 1
  },
  {
    rowId: 9105,
    type: 5,
    columnCode: RECHARGE_GROUP,
    activityName: names('已下架充值', 'Disabled recharge', 'Đã tắt'),
    enable: 0,
    sortNo: 92,
    jumpType: 1
  }
]

const rechargeById: Record<number, { activityType: number; amountList: unknown[] } | null> = {
  9100: { activityType: 1, amountList: fixedTiers },
  9101: { activityType: 2, amountList: randomTiers },
  9102: { activityType: 0, amountList: rateTiers },
  9003: { activityType: 1, amountList: fixedTiers },
  9004: { activityType: 1, amountList: fixedTiers },
  9106: null
}

const ok = <T>(result: T) => ({
  code: 'C2',
  message: 'ok',
  result
})

const paginate = <T>(records: T[], current: number, size: number) => ({
  current,
  size,
  total: records.length,
  pages: Math.max(1, Math.ceil(records.length / size)),
  records: records.slice(Math.max(0, current - 1) * size, Math.max(0, current - 1) * size + size)
})

export const getMockPromotionGroups = (): ActivityGroupItem[] => [
  {
    rowId: 1,
    groupCode: RECHARGE_GROUP,
    groupName: names('充值', 'Deposit', 'Nạp'),
    sortNo: 1,
    enable: 1,
    defaultIcon: icon('#0f766e'),
    activeIcon: icon('#14b8a6')
  },
  {
    rowId: 2,
    groupCode: WELFARE_GROUP,
    groupName: names('福利', 'Welfare', 'Phúc lợi'),
    sortNo: 2,
    enable: 1,
    defaultIcon: icon('#1d4ed8'),
    activeIcon: icon('#60a5fa')
  }
]

export const getMockActivityList = (form: QueryActivityListForm): QueryActivityListResponse => {
  const groupCode = String(form.groupCode ?? '').trim()
  const records = currentActivities.filter(item => !groupCode || item.groupCode === groupCode)
  return ok(paginate(records, form.current, form.size))
}

export const getMockActivityPage = (form: QueryActivityPageForm): QueryActivityPageResponse => {
  const columnCode = String(form.columnCode ?? '').trim()
  const records = legacyActivities.filter(
    item => !columnCode || String(item.columnCode ?? '') === columnCode
  )
  return ok(paginate(records, form.page.current, form.page.size))
}

export const getMockRechargeActivity = (
  form: QueryRechargeActivityForm
): QueryRechargeActivityResponse => {
  const detail = rechargeById[form.rowId]
  return ok(
    detail
      ? { rechargeActivity: rechargeGroups(detail.activityType, detail.amountList) }
      : { rechargeActivity: [] }
  )
}
