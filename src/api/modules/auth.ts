/**
 * 登录、注册、短信验证码
 */

import request from '@/utils/request'
import { startPopupLoginSession } from '@/utils/popupSession'
import { getDeviceTraceId } from '@/utils/deviceId'
import { syncHashGamePreferencesOwner } from '@/utils/hash-game-preferences'
import { isMobileViewport } from '@/composables/useMediaQuery'
import { isAppShell } from '@/utils/app-shell'
import type {
  LoginSetResponse,
  LoginForm,
  LoginResponse,
  RegisterForm,
  RegisterResponse,
  SmsForm,
  SmsResponse,
  ResetPasswordForm,
  ResetPasswordResponse,
  CheckSmsForm,
  CheckSmsResponse,
  CaptchaImageResponse
} from '@/api/interface/login_register'

// 与页面的移动端断点保持一致，套壳始终按 H5 上报。
const getAuthDeviceType = (): 'PC' | 'H5' => (isAppShell() || isMobileViewport() ? 'H5' : 'PC')

/**
 * 登陆注册设置
 * @param data 登陆注册设置数据
 * @returns Promise<LoginSetResponse>
 */
export function getLoginAndRegisterSetting(
  data: {},
  options?: { preserveAuthTokenOnBootstrap?: boolean }
): Promise<LoginSetResponse> {
  return request({
    url: '/bd/getLoginAndRegisterSetting',
    method: 'post',
    data,
    preserveAuthTokenOnBootstrap: options?.preserveAuthTokenOnBootstrap,
    showSuccessToast: false, // 不显示成功轻提示
    showErrorToast: false // 不显示失败轻提示
  })
}

/**
 * 会员登录
 * @param data 登录表单数据
 * @returns Promise<LoginResponse>
 */
export async function login(data: LoginForm): Promise<LoginResponse> {
  const response = await request<unknown, LoginResponse>({
    url: '/mc/loginMember',
    method: 'post',
    data: { ...data, deviceType: getAuthDeviceType() },
    showSuccessToast: false, // 显示成功轻提示
    showErrorToast: true // 显示失败轻提示
  })
  if (response.code === 'C2') {
    syncHashGamePreferencesOwner(
      String(response.result?.memberId || data.memberId),
      getDeviceTraceId()
    )
    startPopupLoginSession(String(response.result?.memberId ?? ''))
  }
  return response
}

/**
 * 会员注册
 * @param data 注册表单数据
 * @returns Promise<RegisterResponse>
 */
export async function register(data: RegisterForm): Promise<RegisterResponse> {
  const response = await request<unknown, RegisterResponse>({
    url: '/mc/newMember',
    method: 'post',
    data: { ...data, deviceType: getAuthDeviceType(), downloadSite: window.location.hostname },
    showSuccessToast: false,
    showErrorToast: true
  })
  if (response.code === 'C2' && response.result?.traceId) {
    syncHashGamePreferencesOwner(
      String(response.result.memberId || data.memberId),
      getDeviceTraceId()
    )
    startPopupLoginSession(String(response.result.memberId ?? ''))
  }
  return response
}

/**
 * 发送短信验证码
 * @param data 短信表单数据
 * @returns Promise<SmsResponse>
 */
export function sendSms(data: SmsForm): Promise<SmsResponse> {
  return request({
    url: '/sy/sms',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: true
  })
}
/**
 * 自研图片验证码
 * @param data 自研图片验证码  数据
 * @returns Promise<CheckSmsResponse>
 */
export function getCaptchaImage(): Promise<CaptchaImageResponse> {
  return request({
    url: '/sy/captcha/image',
    method: 'post',
    showSuccessToast: false,
    showErrorToast: true
  })
}

export function checkSms(data: CheckSmsForm): Promise<CheckSmsResponse> {
  return request({
    url: '/sy/checkSms',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: true
  })
}

/**
 * 重置密码
 * @param data 重置密码表单数据
 * @returns Promise<ResetPasswordResponse>
 */
export function resetPassword(data: ResetPasswordForm): Promise<ResetPasswordResponse> {
  return request({
    url: '/mc/resetPassword',
    method: 'post',
    data,
    showSuccessToast: true,
    showErrorToast: true
  })
}
