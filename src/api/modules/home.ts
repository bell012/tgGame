import request, { type ApiResponseToastOptions } from '@/utils/request'
import type {
  DlicghRequest,
  DlicghResponse,
  GetRecentBigWinsParams,
  QueryNoticeMsgRequest,
  QueryNoticeMsgResponse,
  QueryHomeFloatingRequest,
  QueryHomeFloatingResponse,
  QuerySlideshowRequest,
  QuerySlideshowResponse,
  RecentBigWinsResponse
} from '@/api/interface/home.interface'

// 查询活动栏目
export function getActivityType(): Promise<any> {
  return request({
    url: '/ac/queryGameListForApp',
    method: 'post',
    showSuccessToast: false,
    showErrorToast: true
  })
}
// 近期大奖
export function getRecentBigWins(
  data: GetRecentBigWinsParams,
  options?: ApiResponseToastOptions
): Promise<RecentBigWinsResponse> {
  return request({
    url: '/special/getRecentBigWins',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: true,
    ...options
  })
}

// 近期大奖
export function getQuerySlideshow(data: QuerySlideshowRequest): Promise<QuerySlideshowResponse> {
  return request({
    url: '/ac/querySlideshow',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: false
  })
}

// 供应商 /gc/gameBrandList
export function getGameBrandList(options?: ApiResponseToastOptions): Promise<any> {
  return request({
    url: '/gc/gameBrandList',
    method: 'post',
    showSuccessToast: false,
    showErrorToast: options?.showErrorToast ?? true
  })
}

// 站点配置
export function dlicgh(data: DlicghRequest): Promise<DlicghResponse> {
  const isAppShell =
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('android-app-shell')
  const channelId = String(data.channelId ?? '4')
  return request({
    url: '/sy/dlicgh',
    method: 'post',
    // 套壳展示移动 H5 的站点配置，避免全屏 WebView 被识别为 PWA 渠道。
    data: isAppShell ? { ...data, channelId } : data,
    headers: isAppShell ? { channelId } : undefined,
    showSuccessToast: false,
    showErrorToast: true
  })
}

export function queryNoticeMsg(data: QueryNoticeMsgRequest): Promise<QueryNoticeMsgResponse> {
  return request({
    url: '/ac/queryNoticeMsg',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: false
  })
}

/** 首页浮窗联系入口 */
export function queryHomeFloating(
  data: QueryHomeFloatingRequest = {}
): Promise<QueryHomeFloatingResponse> {
  return request({
    url: '/hf/queryHomeFloating',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: false
  })
}
