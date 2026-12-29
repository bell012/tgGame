import Api from '@/api'
import type {
  ActivityGroupItem,
  ActivityLanguageTextItem,
  ActivityListItem,
  PromotionActivityCurrencyConfig,
  QueryActivityPageRecord
} from '@/api/interface/activity'
import { getCurrentLocale } from '@/utils/router'
import {
  getCurrentCurrency,
  getLanguageCode,
  stripLocalePrefix,
  withLocalePrefix
} from '@/utils/locale'
import { resolveGameImageUrl } from '@/utils/image'
import { SITE_CODE } from '@/utils/webConfig'

/** 活动分组图标转图片 URL（支持绝对地址或相对路径拼接 CDN 基址） */
export const toPromotionGroupIconUrl = (value?: string) => {
  const normalizedValue = String(value ?? '').trim()

  if (!normalizedValue) {
    return ''
  }

  return resolveGameImageUrl(normalizedValue)
}

/** 活动列表/详情封面图，与分组 tab 图标同一套 CDN 前缀规则 */
export const toPromotionImageUrl = (value?: string) => toPromotionGroupIconUrl(value)

/** 从地址栏解析优惠中心路径（兼容语言前缀；H5 tab replaceState 后以地址栏为准） */
export const parsePromotionsPath = (path = window.location.pathname) => {
  const normalizedPath = stripLocalePrefix(path)
  const match = normalizedPath.match(/^\/promotions(?:\/([^/]+))?(?:\/([^/]+))?$/)

  return {
    groupCode: match?.[1] || '',
    activityId: match?.[2] || ''
  }
}

/** H5 切换分组 tab：只改地址栏，不触发 vue-router，避免 MainLayout 滑动叠层 */
export const replacePromotionsListUrl = (groupCode: string) => {
  const normalizedGroupCode = String(groupCode || '').trim()
  if (!normalizedGroupCode) {
    return
  }

  const fullPath = withLocalePrefix(`/promotions/${normalizedGroupCode}`, getCurrentLocale())
  window.history.replaceState(window.history.state, '', fullPath)
}

/** 从 store 缓存或当前列表里取活动详情数据 */
export const resolveActivityById = (
  id: string,
  list: ActivityListItem[],
  getFromStore: (activityId: string | number) => ActivityListItem | undefined,
  saveToStore?: (item: ActivityListItem) => void
) => {
  if (!id) {
    return null
  }

  const cached = getFromStore(id)
  if (cached) {
    return cached
  }

  const fromList = list.find(item => String(item.rowId) === id)
  if (fromList) {
    saveToStore?.(fromList)
    return fromList
  }

  return null
}

/** 活动列表固定的「综合」分组，不来自分组接口。 */
export const PROMOTION_COMPREHENSIVE_GROUP_CODE = 'comprehensive'

export const isPromotionComprehensiveActive = (routeKey?: string) =>
  String(routeKey ?? '').trim() === PROMOTION_COMPREHENSIVE_GROUP_CODE

/** 活动菜单不展示加密货币分组。 */
export const getVisiblePromotionGroups = (groups: ActivityGroupItem[]) =>
  groups.filter(group => {
    const code = String(group.groupCode ?? '')
      .trim()
      .toLowerCase()
    if (code.includes('crypto')) {
      return false
    }

    return !(group.groupName ?? []).some(item => {
      const name = String(item.name ?? '')
        .trim()
        .toLowerCase()
      return name === '加密货币' || name === 'crypto' || name === 'cryptocurrency'
    })
  })

/** H5 横向分组 Tab（Figma：高 36、圆角 18、px-4 py-2；选中实心绿底，未选中 bg-2） */
export const getPromotionGroupMobileTabClass = (isActive: boolean) => {
  const base =
    'box-border flex h-9 shrink-0 items-center gap-1.5 rounded-[18px] px-4 py-2 transition-colors'

  if (isActive) {
    return `${base} bg-theme-primary`
  }

  return `${base} bg-bg-2`
}

export const getPromotionGroupMobileTabTextClass = (isActive: boolean) => {
  return isActive ? 'text-xs font-[700] text-text-4' : 'text-xs font-[500] text-text-2'
}

/** PC 分组：窄屏顶部横排，大屏左侧纵排。 */
export const getPromotionGroupDesktopTabClass = (isActive: boolean) => {
  const base =
    'flex h-10 shrink-0 cursor-pointer items-center gap-1 overflow-hidden rounded-lg px-4 text-[13px] leading-4 transition-colors max-lg:font-inter lg:h-12 lg:gap-4 lg:text-base'

  if (isActive) {
    return `${base} bg-theme-primary font-extrabold text-text-4 lg:font-bold`
  }

  return `${base} font-normal text-text-2 max-lg:bg-bg-2`
}

/** 路由 / 列表请求用的分组标识：/activity/api/list 的 groupCode 传 rowId */
export const getPromotionGroupRouteKey = (group: ActivityGroupItem) =>
  group.rowId != null ? String(group.rowId) : ''

/** 活动的 groupCode 可为单个编码或 JSON 编码的数组，路由使用匹配分组的 rowId。 */
export const resolvePromotionActivityGroupRouteKey = (
  activity: ActivityListItem,
  groups: ActivityGroupItem[]
) => {
  const rawGroupCode = String(activity.groupCode ?? '').trim()
  if (!rawGroupCode) return ''

  let groupCodes: unknown[] = [rawGroupCode]
  if (rawGroupCode.startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(rawGroupCode)
      if (Array.isArray(parsed)) groupCodes = parsed
    } catch {
      return ''
    }
  }

  const group = groups.find(group => {
    const code = String(group.groupCode ?? '').trim()
    return code && groupCodes.some(value => typeof value === 'string' && value.trim() === code)
  })
  return group ? getPromotionGroupRouteKey(group) : ''
}

export const findPromotionGroupByRouteKey = (groups: ActivityGroupItem[], routeKey: string) => {
  const key = String(routeKey ?? '').trim()
  if (!key) {
    return undefined
  }

  return (
    groups.find(group => getPromotionGroupRouteKey(group) === key) ??
    groups.find(group => String(group.groupCode ?? '') === key)
  )
}

/** 旧版 /ac/queryActivityPage 的 columnCode 取分组 groupCode */
export const resolveActivityListGroupCode = (groups: ActivityGroupItem[], routeKey: string) => {
  const group = findPromotionGroupByRouteKey(groups, routeKey)
  return group?.groupCode != null ? String(group.groupCode) : ''
}

/** 新版 /activity/api/list 的 groupCode 取分组 rowId */
export const resolveActivityGroupRowId = (groups: ActivityGroupItem[], routeKey: string) => {
  const group = findPromotionGroupByRouteKey(groups, routeKey)
  return group?.rowId != null ? String(group.rowId) : ''
}

export const isPromotionGroupActive = (group: ActivityGroupItem, routeKey?: string) =>
  Boolean(routeKey && getPromotionGroupRouteKey(group) === routeKey)

/** 分组侧栏/菜单图标：选中态优先 activeIcon，否则 defaultIcon */
export const getPromotionGroupIcon = (group: ActivityGroupItem, activeRouteKey?: string) => {
  const isActive = isPromotionGroupActive(group, activeRouteKey)

  if (isActive && group.activeIcon) {
    return toPromotionGroupIconUrl(group.activeIcon)
  }

  return toPromotionGroupIconUrl(group.defaultIcon)
}

/** 统一活动文案语言码，兼容 en / en-US / eng、zh-CN、vi / vn。 */
export const normalizePromotionLanguageCode = (languageCode?: string) => {
  const normalized = String(languageCode ?? '')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')

  if (normalized === 'cn' || normalized.startsWith('zh')) {
    return 'zh'
  }

  if (normalized === 'eng' || normalized === 'en' || normalized.startsWith('en-')) {
    return 'eng'
  }

  if (normalized === 'vi' || normalized === 'vn' || normalized.startsWith('vi-')) {
    return 'vn'
  }

  return normalized
}

export const isSamePromotionLanguage = (itemCode?: string, currentCode?: string) =>
  normalizePromotionLanguageCode(itemCode) ===
  normalizePromotionLanguageCode(currentCode || getLanguageCode())

/** channelId 数组里的终端：3 是 PC，4 是 H5 */
export type PromotionChannelTerminal = 'pc' | 'h5'

const PROMOTION_CHANNEL_PC = 3
const PROMOTION_CHANNEL_H5 = 4

const isPromotionChannelItem = (
  item: { channelId?: number | string } | null | undefined,
  terminal: PromotionChannelTerminal
) => Number(item?.channelId) === (terminal === 'pc' ? PROMOTION_CHANNEL_PC : PROMOTION_CHANNEL_H5)

const readPromotionChannelItems = (
  channels: ActivityListItem['channelId'],
  terminal: PromotionChannelTerminal,
  languageCode?: string
) => {
  const items = Array.isArray(channels) ? channels : []
  return items.filter(
    item =>
      item &&
      isPromotionChannelItem(item, terminal) &&
      isSamePromotionLanguage(item.languageCode || item.lang, languageCode)
  )
}

/** 当前端、当前语言的 channelId 内容。channelId 为 3 是 PC，为 4 是 H5。 */
export const getActivityChannelContent = (
  activity?: ActivityListItem | null,
  terminal: PromotionChannelTerminal = 'h5'
) => {
  const candidates = readPromotionChannelItems(activity?.channelId, terminal)
  const matched = candidates.find(item => String(item?.activityText ?? '').trim()) ?? candidates[0]
  const content = String(matched?.activityText ?? '').trim()

  if (!matched || !content || content === '[object Object]') {
    return { isImage: 0, content: '' }
  }

  return { isImage: Number(matched.isImage), content }
}

/** 当前端、当前语言的 activityText。普通活动当正文，充值活动当底部内容 */
export const getActivityChannelText = (
  activity?: ActivityListItem | null,
  terminal: PromotionChannelTerminal = 'h5'
) => getActivityChannelContent(activity, terminal).content

/** 普通活动详情图：channelId 里当前语言的 activityText */
export const getActivityChannelPreImage = getActivityChannelText

/** 从多语言数组里取当前语言文案（zh / eng / vn，与请求头 languageCode 一致） */
export const getLanguageName = (items?: ActivityLanguageTextItem[]) => {
  if (!items || items.length === 0) {
    return ''
  }

  const matched = items.find(item => isSamePromotionLanguage(item.languageCode) && item.name)
  return matched?.name || ''
}

/** /ac/queryActivityPage 分页大小，与后台示例一致 */
export const QUERY_ACTIVITY_PAGE_SIZE = 20

const PROMOTION_IMAGE_FIELD_KEYS = [
  'preImage',
  'homeLogo',
  'showImage',
  'listImage',
  'bgImage',
  'bgLogo',
  'imageUrl',
  'imgUrl',
  'cover',
  'detailImage',
  'url',
  'src'
] as const

/** 活动图可能是字符串，也可能是按语言拆开的数组/对象 */
const readPromotionImageValue = (value: unknown): string => {
  if (typeof value === 'string' || typeof value === 'number') {
    const text = String(value).trim()
    return text && text !== '[object Object]' ? text : ''
  }

  if (Array.isArray(value)) {
    const objects = value.filter(
      (item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object'
    )
    if (!objects.length) {
      return value.map(item => readPromotionImageValue(item)).find(Boolean) || ''
    }

    const matched = objects.find(item =>
      isSamePromotionLanguage(String(item.languageCode ?? item.lang ?? ''))
    )
    const ordered = matched ? [matched, ...objects.filter(item => item !== matched)] : objects

    for (const item of ordered) {
      for (const key of PROMOTION_IMAGE_FIELD_KEYS) {
        const image = readPromotionImageValue(item[key])
        if (image) {
          return image
        }
      }
    }

    return ''
  }

  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    for (const key of PROMOTION_IMAGE_FIELD_KEYS) {
      const image = readPromotionImageValue(record[key])
      if (image) {
        return image
      }
    }
  }

  return ''
}

/** 普通活动顶部图。当前端 channelId 为 3 或 4 的那条，showPreImage 为 1 时用它的 preImage。 */
export const getOrdinaryActivityTopImage = (
  activity?: ActivityListItem | null,
  terminal: PromotionChannelTerminal = 'h5'
) => {
  if (!activity || Number(activity.type) !== 0) {
    return ''
  }

  const matched = readPromotionChannelItems(activity.channelId, terminal).find(
    item => Number(item?.showPreImage) === 1
  )
  if (!matched) {
    return ''
  }

  return readPromotionImageValue(matched.preImage)
}

/** 普通活动正文。当前端 channelId 为 3 或 4；isImage 为 1 是图片，为 2 是富文本。 */
export const getOrdinaryActivityBody = (
  activity?: ActivityListItem | null,
  terminal: PromotionChannelTerminal = 'h5'
) => {
  if (!activity || Number(activity.type) !== 0) {
    return { isImage: 0, content: '' }
  }

  return getActivityChannelContent(activity, terminal)
}

const toLanguageNameList = (value: QueryActivityPageRecord['activityName']) =>
  Array.isArray(value) ? value : []

/**
 * 老版活动转成活动中心列表项。
 * 标题和简介用 activityName / activityDesc；列表图保留原始 channelId 供按语言和端选择。
 * 老版没有 jumpType，统一进详情。
 */
export const normalizeQueryActivityPageRecord = (
  record: QueryActivityPageRecord
): ActivityListItem => {
  const activityName = toLanguageNameList(record.activityName)
  const activityDesc = toLanguageNameList(record.activityDesc)
  const preImage =
    readPromotionImageValue(record.homeLogo) ||
    readPromotionImageValue(record.channelId) ||
    readPromotionImageValue(record.preImage) ||
    ''
  const groupCode = String(record.groupCode ?? record.columnCode ?? '').trim()
  const ruleDesc = getLanguageName(activityDesc)
  const currencyCode = normalizePromotionCurrencyCode()
  const config =
    record.config && typeof record.config === 'object'
      ? record.config
      : ruleDesc
        ? { [currencyCode]: { ruleDesc } }
        : undefined

  return {
    ...(record as ActivityListItem),
    activitySource: 'legacy',
    legacyListChannels: Array.isArray(record.channelId) ? record.channelId : [],
    activityName,
    activityDesc,
    ...(groupCode ? { groupCode } : {}),
    ...(preImage ? { preImage } : {}),
    ...(config ? { config } : {})
  }
}

/** 老版 enable=0 不展示；新版草稿和手动关闭不展示 */
const isVisiblePromotionActivity = (item: ActivityListItem) => {
  if (item.activitySource === 'legacy') {
    return Number(item.enable ?? 1) === 1
  }

  const status = Number(item.status)
  if (!Number.isFinite(status)) {
    return true
  }

  return status !== 0 && status !== 4
}

const activityRecordId = (item: ActivityListItem) => {
  const id = String(item.rowId ?? '')
  return id && id !== 'undefined' ? id : ''
}

const mergeActivityRecords = (primary: ActivityListItem[], extra: ActivityListItem[]) => {
  const merged = primary.slice()
  const indexById = new Map<string, number>()

  merged.forEach((item, index) => {
    const id = activityRecordId(item)
    if (id) {
      indexById.set(id, index)
    }
  })

  extra.forEach(item => {
    const id = activityRecordId(item)
    const existingIndex = id ? indexById.get(id) : undefined
    if (existingIndex == null) {
      if (id) {
        indexById.set(id, merged.length)
      }
      merged.push(item)
      return
    }

    const existing = merged[existingIndex]
    // 兑换码和充值活动都使用旧版详情。同一 rowId 时保留旧版类型。
    const legacyType = Number(item.type)
    if (item.activitySource === 'legacy' && (legacyType === 3 || legacyType === 5)) {
      const preImage =
        readPromotionImageValue(item.preImage) ||
        readPromotionImageValue(existing.preImage) ||
        item.preImage ||
        existing.preImage
      merged[existingIndex] = {
        ...item,
        activitySource: 'legacy',
        type: legacyType,
        channelId: Array.isArray(item.channelId) ? item.channelId : existing.channelId,
        rechargeActivity: Array.isArray(item.rechargeActivity)
          ? item.rechargeActivity
          : existing.rechargeActivity,
        preImage
      }
      return
    }

    const channelId = Array.isArray(existing.channelId) ? existing.channelId : item.channelId
    const rechargeActivity = Array.isArray(existing.rechargeActivity)
      ? existing.rechargeActivity
      : item.rechargeActivity
    const preImage =
      readPromotionImageValue(existing.preImage) ||
      readPromotionImageValue(item.preImage) ||
      existing.preImage
    if (
      channelId === existing.channelId &&
      rechargeActivity === existing.rechargeActivity &&
      preImage === existing.preImage
    ) {
      return
    }
    merged[existingIndex] = { ...existing, channelId, rechargeActivity, preImage }
  })

  return merged
}

const queryLegacyPromotionActivityPage = (current: number, groupCode: string) =>
  Api.activity.queryActivityPage({
    site: SITE_CODE,
    ...(groupCode ? { columnCode: groupCode } : {}),
    page: { records: [], total: 0, size: QUERY_ACTIVITY_PAGE_SIZE, current }
  })

type HomePromotionPage<T> = {
  records?: T[]
  pages?: number
  total?: number
  size?: number
}

const readHomePromotionPages = async <T>(
  fetchPage: (current: number) => Promise<{ result?: HomePromotionPage<T> }>,
  pageSize: number,
  isCurrent: () => boolean
) => {
  const activities: T[] = []
  let pages = 1

  for (let current = 1; current <= pages && isCurrent(); current += 1) {
    try {
      const { result } = await fetchPage(current)
      if (!result?.records?.length || !isCurrent()) break

      activities.push(...result.records)
      const totalPages = Number(
        result.pages ?? Math.ceil(Number(result.total) / (Number(result.size) || pageSize))
      )
      pages = Number.isSafeInteger(totalPages) ? totalPages : 1
    } catch {
      break
    }
  }

  return activities
}

export type HomePromotionEntry = {
  activity: ActivityListItem
  imageUrl: string
}

const homeFloatingImages = import.meta.glob<string>('/src/static/img/home/floating-window/*.png', {
  eager: true,
  import: 'default',
  query: '?url'
})

const resolveHomePromotionImage = (activity: ActivityListItem) => {
  const logo = readPromotionImageValue(activity.homeLogo)
  if (!logo) return ''

  const isLegacy = activity.activitySource === 'legacy'
  const logoType = isLegacy
    ? ''
    : String(activity.homeLogoType ?? activity.homeLodgoType ?? '').trim()
  const usesPreset = logoType === '1' || (logoType !== '0' && logo.length === 1)
  if (!usesPreset) return toPromotionImageUrl(logo)

  const prefix = isLegacy ? 'img' : 'new-img'
  return homeFloatingImages[`/src/static/img/home/floating-window/${prefix}${logo}.png`] ?? ''
}

/** 从两个活动列表读取首页浮标，详情类型沿用活动中心的合并规则。 */
export const fetchHomePromotionEntries = async (isCurrent: () => boolean) => {
  const currentPageSize = 100
  const [currentRecords, legacyRecords] = await Promise.all([
    readHomePromotionPages(
      current => Api.activity.queryActivityList({ current, size: currentPageSize }),
      currentPageSize,
      isCurrent
    ),
    readHomePromotionPages(
      current => queryLegacyPromotionActivityPage(current, ''),
      QUERY_ACTIVITY_PAGE_SIZE,
      isCurrent
    )
  ])
  if (!isCurrent()) return []

  const currentActivities = currentRecords.map(item => ({
    ...item,
    activitySource: 'current' as const
  }))
  const legacyActivities = legacyRecords.map(normalizeQueryActivityPageRecord)
  const images = new Map<string, string>()

  for (const activity of [...legacyActivities, ...currentActivities]) {
    if (
      activity.rowId == null ||
      Number(activity.homeDisplay) !== 1 ||
      !isVisiblePromotionActivity(activity)
    )
      continue
    const imageUrl = resolveHomePromotionImage(activity)
    if (imageUrl) images.set(String(activity.rowId), imageUrl)
  }

  const activities = sortActivityList(mergeActivityRecords(currentActivities, legacyActivities))
  const entries = new Map<string, HomePromotionEntry>()
  for (const activity of activities) {
    const id = String(activity.rowId)
    const imageUrl = images.get(id)
    if (imageUrl && !entries.has(id) && isVisiblePromotionActivity(activity)) {
      entries.set(id, { activity, imageUrl })
    }
  }
  return [...entries.values()]
}

/** 综合列表中的活动缺少可靠的分组信息时，按活动 ID 核对分组归属。 */
export const findPromotionActivityGroupRouteKey = async (
  activity: ActivityListItem,
  groups: ActivityGroupItem[]
) => {
  if (activity.rowId == null) return ''

  const id = String(activity.rowId)
  const isLegacy = activity.activitySource === 'legacy'
  const results = await Promise.allSettled(
    groups.map(async group => {
      const routeKey = getPromotionGroupRouteKey(group)
      const groupCode = String(group.groupCode ?? '').trim()
      if (!routeKey || (isLegacy && !groupCode)) return ''

      let current = 1
      let pages = 1
      while (current <= pages) {
        const { result } = isLegacy
          ? await queryLegacyPromotionActivityPage(current, groupCode)
          : await Api.activity.queryActivityList({ current, size: 15, groupCode: routeKey })
        if (result?.records?.some(item => String(item.rowId) === id)) return routeKey
        pages = Number(result?.pages ?? 1)
        current += 1
      }
      return ''
    })
  )

  for (const result of results) {
    if (result.status === 'fulfilled' && result.value) return result.value
  }
  return ''
}

/**
 * 活动中心同一页同时请求新版列表和旧版活动分页。
 * 新版按分组 rowId 请求，请求体 groupCode 传 rowId。
 * 旧版按分组 groupCode 请求，请求体 columnCode 传 groupCode。
 * 分组已由请求参数限定，返回结果不再按分组本地筛选。
 * 综合分组两个都不传，表示查全部。
 */
export const fetchPromotionActivityRecords = async (options: {
  current: number
  size: number
  groupCode?: string
  groupRowId?: string
}) => {
  const groupCode = String(options.groupCode ?? '').trim()
  const groupRowId = String(options.groupRowId ?? '').trim()
  const listForm = {
    current: options.current,
    size: options.size,
    ...(groupRowId ? { groupCode: groupRowId } : {})
  }
  const [listResult, pageResult] = await Promise.allSettled([
    Api.activity.queryActivityList(listForm),
    queryLegacyPromotionActivityPage(options.current, groupCode)
  ])

  const listResponse = listResult.status === 'fulfilled' ? listResult.value : undefined
  const pageResponse = pageResult.status === 'fulfilled' ? pageResult.value : undefined

  if (!listResponse && !pageResponse) {
    if (listResult.status === 'rejected') {
      throw listResult.reason as unknown
    }
    if (pageResult.status === 'rejected') {
      throw pageResult.reason as unknown
    }
    throw undefined
  }

  const listRecords = (listResponse?.result?.records ?? []).map(item => ({
    ...item,
    activitySource: 'current' as const
  }))
  const pageRecords = (pageResponse?.result?.records ?? []).map(normalizeQueryActivityPageRecord)

  return {
    records: sortActivityList(
      mergeActivityRecords(listRecords, pageRecords).filter(isVisiblePromotionActivity)
    ),
    pages: Math.max(
      Number(listResponse?.result?.pages ?? 0),
      Number(pageResponse?.result?.pages ?? 0),
      1
    )
  }
}

/** 活动列表按 sortNo 升序，置顶优先 */
export const sortActivityList = (list: ActivityListItem[]) => {
  const copied = list.slice()

  copied.sort((a, b) => {
    const topA = Number(a.isTop ?? 0)
    const topB = Number(b.isTop ?? 0)
    if (topA !== topB) {
      return topB - topA
    }
    return Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0)
  })

  return copied
}

export const getActivityTitle = (item: ActivityListItem) => {
  const fromList = getLanguageName(item.activityName)
  if (fromList) {
    return fromList
  }
  return item.activiName || ''
}

export const getActivityDescription = (item: ActivityListItem) => {
  return getLanguageName(item.activityDesc)
}

const normalizePromotionCurrencyCode = (value?: string) =>
  String(value ?? getCurrentCurrency())
    .trim()
    .toUpperCase()

/** 活动详情 config：优先当前币种，其次 currencyList，再兜底首个 config key */
export const resolvePromotionActivityConfig = (
  activity?: ActivityListItem,
  currencyCode?: string
): PromotionActivityCurrencyConfig | undefined => {
  const configMap = activity?.config
  if (!configMap) {
    return undefined
  }

  const normalizedCurrencyCode = normalizePromotionCurrencyCode(currencyCode)

  if (normalizedCurrencyCode && configMap[normalizedCurrencyCode]) {
    return configMap[normalizedCurrencyCode]
  }

  const firstConfigCurrency = activity?.currencyList?.[0]
  if (firstConfigCurrency && configMap[firstConfigCurrency]) {
    return configMap[firstConfigCurrency]
  }

  const firstConfigEntry = Object.entries(configMap).find(([, config]) => Boolean(config))
  return firstConfigEntry?.[1]
}

/** 旧版列表封面按端和语言读 channelId，新版列表按端优先读顶层预览图。 */
export const resolvePromotionCoverSource = (
  item: ActivityListItem | null | undefined,
  terminal: PromotionChannelTerminal,
  languageCode?: string
) => {
  if (!item) {
    return ''
  }

  if (item.activitySource === 'legacy') {
    return (
      readPromotionChannelItems(item.legacyListChannels ?? item.channelId, terminal, languageCode)
        .map(({ preImage }) => (typeof preImage === 'string' ? preImage.trim() : ''))
        .find(Boolean) ?? ''
    )
  }

  const pcCover = terminal === 'pc' ? readPromotionImageValue(item.pcImage) : ''
  const direct =
    pcCover || readPromotionImageValue(item.preImage) || readPromotionImageValue(item.homeLogo)
  if (direct) {
    return direct
  }

  const config = resolvePromotionActivityConfig(item)
  return (
    readPromotionImageValue(config?.bgLogo) || readPromotionImageValue(config?.bgDetailLogo) || ''
  )
}

/** 活动详情文案：优先当前币种 config.ruleDesc，没有时用活动简介 */
export const getActivityRuleDesc = (item: ActivityListItem, currencyCode?: string) => {
  const ruleDesc = String(resolvePromotionActivityConfig(item, currencyCode)?.ruleDesc ?? '').trim()
  return ruleDesc || getActivityDescription(item)
}

/** jumpType: 2-外链直接打开，其余统一进详情页 */
export const shouldOpenDetailPage = (item: ActivityListItem) => {
  return item.jumpType !== 2
}

export const getExternalJumpUrl = (item: ActivityListItem) => {
  const url = item.jumpConfig?.url
  if (!url) {
    return ''
  }
  return url
}

/** 外链或弹窗式打开 */
export const openActivityExternalJump = (item: ActivityListItem) => {
  const url = getExternalJumpUrl(item)
  if (!url) {
    return
  }
  window.open(url, '_blank', 'noopener,noreferrer')
}
