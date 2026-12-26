export type PhoneAreaCodeOption = {
  countryCode: string
  country: string
  code: string
  display: string
  searchText: string
}

export const DEFAULT_PHONE_AREA_CODE = '63'
const PHONE_AREA_CODE_MAX_LENGTH: Record<string, number> = {
  '63': 10,
  '86': 11,
  '84': 9,
  '61': 9,
  '62': 9,
  '60': 9,
  '66': 9
}

const PHONE_AREA_CODE_PATTERN: Record<string, RegExp> = {
  '63': /^9\d{9}$/,
  '86': /^1\d{10}$/,
  '84': /^[35789]\d{8}$/
}

export const PHONE_AREA_CODE_OPTIONS: PhoneAreaCodeOption[] = [
  {
    countryCode: 'PH',
    country: 'Philippines',
    code: '63',
    display: '+63',
    searchText: 'philippines 63 +63'
  },
  {
    countryCode: 'CN',
    country: 'China',
    code: '86',
    display: '+86',
    searchText: 'china 86 +86'
  },
  {
    countryCode: 'VN',
    country: 'Vietnam',
    code: '84',
    display: '+84',
    searchText: 'vietnam 84 +84'
  },
  {
    countryCode: 'AU',
    country: 'Australia',
    code: '61',
    display: '+61',
    searchText: 'australia au 61 +61'
  },
  {
    countryCode: 'ID',
    country: 'Indonesia',
    code: '62',
    display: '+62',
    searchText: 'indonesia id 62 +62'
  },
  {
    countryCode: 'MY',
    country: 'Malaysia',
    code: '60',
    display: '+60',
    searchText: 'malaysia my 60 +60'
  },
  {
    countryCode: 'TH',
    country: 'Thailand',
    code: '66',
    display: '+66',
    searchText: 'thailand th 66 +66'
  }
]

/**
 * 获取手机号区号选项。
 */
export const getPhoneAreaCodeOptions = (
  supportCountry?: string | null,
  defaultCountry?: string | null
): PhoneAreaCodeOption[] => {
  const codes = typeof supportCountry === 'string' ? supportCountry.split(',') : []
  const options = [...new Set(codes.map(code => code.trim().toUpperCase()))]
    .map(code => PHONE_AREA_CODE_OPTIONS.find(item => item.countryCode === code))
    .filter((item): item is PhoneAreaCodeOption => Boolean(item))
  if (options.length) return options
  const fallback = PHONE_AREA_CODE_OPTIONS.find(
    item =>
      item.countryCode ===
      String(defaultCountry ?? '')
        .trim()
        .toUpperCase()
  )
  return [fallback ?? PHONE_AREA_CODE_OPTIONS[0]]
}

/**
 * 根据区号获取手机号区号选项，找不到时返回默认区号。
 */
export const getPhoneAreaCodeOption = (code?: string): PhoneAreaCodeOption => {
  return (
    PHONE_AREA_CODE_OPTIONS.find(item => item.code === code) ||
    PHONE_AREA_CODE_OPTIONS.find(item => item.code === DEFAULT_PHONE_AREA_CODE) ||
    PHONE_AREA_CODE_OPTIONS[0]
  )
}

/**
 * 获取手机号区号对应的最大输入长度。
 */
export const getPhoneMaxLengthByAreaCode = (areaCode = DEFAULT_PHONE_AREA_CODE): number => {
  return PHONE_AREA_CODE_MAX_LENGTH[areaCode] || PHONE_AREA_CODE_MAX_LENGTH[DEFAULT_PHONE_AREA_CODE]
}

/**
 * 手机号和密码输入相关工具函数
 */

/**
 * 格式化菲律宾手机号：去除区号/前导 0 后，仅保留 9 开头的 10 位号码
 * @param value 输入的字符串
 * @returns 格式化后的纯数字字符串（9 开头，最多10位）
 */
export const formatPhoneNumber = (value: string): string => {
  let digitsOnly = value.replace(/\D/g, '')

  if (digitsOnly.startsWith('63')) {
    digitsOnly = digitsOnly.slice(2)
  }

  if (digitsOnly.startsWith('0')) {
    digitsOnly = digitsOnly.slice(1)
  }

  if (digitsOnly && !digitsOnly.startsWith('9')) {
    const firstMobileDigitIndex = digitsOnly.indexOf('9')
    digitsOnly = firstMobileDigitIndex >= 0 ? digitsOnly.slice(firstMobileDigitIndex) : ''
  }

  return digitsOnly.slice(0, 10)
}

/**
 * 验证菲律宾手机号是否符合 9 开头且共 10 位数字的规则。
 */
export const isValidPhoneNumber = (value: string): boolean =>
  PHONE_AREA_CODE_PATTERN[DEFAULT_PHONE_AREA_CODE].test(value)

/**
 * 根据区号验证手机号。
 */
export const isValidPhoneNumberByAreaCode = (
  value: string,
  areaCode = DEFAULT_PHONE_AREA_CODE
): boolean => {
  const pattern = PHONE_AREA_CODE_PATTERN[areaCode] || /^\d{7,15}$/
  return pattern.test(value)
}

/**
 * 格式化宽松手机号：仅保留数字，按区号限制最大长度。
 * 仅用于登录/注册/忘记密码场景，输入阶段不限制首位必须为 9。
 * @param value 输入的字符串
 * @returns 格式化后的纯数字字符串
 */
export const formatLoosePhoneNumber = (
  value: string,
  areaCode = DEFAULT_PHONE_AREA_CODE
): string => {
  return value.replace(/\D/g, '').slice(0, getPhoneMaxLengthByAreaCode(areaCode))
}

/**
 * 处理手机号输入事件
 * @param event 输入事件
 * @param callback 回调函数，用于更新表单数据
 */
export const handlePhoneInput = (event: Event, callback: (value: string) => void) => {
  const input = event.target as HTMLInputElement
  const formatted = formatPhoneNumber(input.value)
  callback(formatted)
  input.value = formatted
}

/**
 * 登录/注册/忘记密码输入阶段允许任意数字开头，提交时再校验手机号规则。
 * @param event 输入事件
 * @param callback 回调函数，用于更新表单数据
 */
export const handleLoosePhoneInput = (
  event: Event,
  callback: (value: string) => void,
  areaCode = DEFAULT_PHONE_AREA_CODE
) => {
  const input = event.target as HTMLInputElement
  const formatted = formatLoosePhoneNumber(input.value, areaCode)
  callback(formatted)
  input.value = formatted
}

/**
 * 格式化密码：只保留字母和数字，6-16位
 * @param value 输入的字符串
 * @returns 格式化后的字符串（只包含字母和数字，最多16位）
 */
export const formatPassword = (value: string): string => {
  const alphanumericOnly = value.replace(/[^a-zA-Z0-9]/g, '')
  return alphanumericOnly.slice(0, 16)
}

/**
 * 验证密码是否符合要求：6-16位，必须同时包含字母和数字
 * @param value 密码字符串
 * @returns 是否符合要求
 */
export const isValidPassword = (value: string): boolean => {
  if (value.length < 6 || value.length > 16) {
    return false
  }
  if (!/^[a-zA-Z0-9]+$/.test(value)) {
    return false
  }
  // 必须至少包含一个字母
  const hasLetter = /[a-zA-Z]/.test(value)
  // 必须至少包含一个数字
  const hasNumber = /[0-9]/.test(value)

  return hasLetter && hasNumber
}

/**
 * 格式化验证码：只保留数字，最多6位
 * @param value 输入的字符串
 * @returns 格式化后的字符串（只包含数字，最多6位）
 */
export const formatVerificationCode = (value: string): string => {
  const digitsOnly = value.replace(/\D/g, '')
  return digitsOnly.slice(0, 6)
}

/**
 * 处理验证码输入事件
 */
export const handleVerificationCodeInput = (event: Event, callback: (value: string) => void) => {
  const input = event.target as HTMLInputElement
  const formatted = formatVerificationCode(input.value)
  callback(formatted)
  input.value = formatted
}

/**
 * 格式化邀请码输入：只保留数字，最多 16 位。
 */
export const formatInvitationCode = (value: string): string => {
  return value.replace(/\D/g, '').slice(0, 16)
}

/**
 * 校验邀请码是否为 6 至 16 位数字。
 */
export const isValidInvitationCode = (value: string): boolean => {
  return /^\d{6,16}$/.test(value)
}

/**
 * 处理邀请码输入事件。
 */
export const handleInvitationCodeInput = (event: Event, callback: (value: string) => void) => {
  const input = event.target as HTMLInputElement
  const formatted = formatInvitationCode(input.value)
  callback(formatted)
  input.value = formatted
}

/**
 * 处理密码输入事件
 * @param event 输入事件
 * @param callback 回调函数，用于更新表单数据
 */
export const handlePasswordInput = (event: Event, callback: (value: string) => void) => {
  const input = event.target as HTMLInputElement
  const formatted = formatPassword(input.value)
  callback(formatted)
  input.value = formatted
}

/**
 * 格式化登录用户名：只保留字母和数字，最多16位
 * @param value 输入的字符串
 * @returns 格式化后的用户名
 */
export const formatSigninUsername = (value: string): string => {
  const alphanumericOnly = value.replace(/[^a-zA-Z0-9]/g, '')
  return alphanumericOnly.slice(0, 16)
}

/**
 * 验证登录用户名是否符合要求：6-16位，可纯数字、纯英文、英文和数字组合
 * @param value 用户名字符串
 * @returns 是否符合要求
 */
export const isValidSigninUsername = (value: string): boolean => {
  return /^[a-zA-Z0-9]{6,16}$/.test(value)
}

const composingUsernameInputs = new WeakSet<HTMLInputElement>()

const isUsernameInputComposing = (event: Event) => {
  const input = event.target as HTMLInputElement | null
  if (!input) {
    return false
  }

  return composingUsernameInputs.has(input) || Boolean((event as InputEvent).isComposing)
}

const commitSigninUsernameInput = (input: HTMLInputElement, callback: (value: string) => void) => {
  const formatted = formatSigninUsername(input.value)
  callback(formatted)
  input.value = formatted
}

/**
 * 拼音组字开始。组字期间不要改写输入框，否则 iOS 会把未确认拼音重复拼进账号。
 */
export const handleSigninUsernameCompositionStart = (event: CompositionEvent) => {
  const input = event.target as HTMLInputElement | null
  if (input) {
    composingUsernameInputs.add(input)
  }
}

/**
 * 拼音组字结束后再格式化用户名。
 */
export const handleSigninUsernameCompositionEnd = (
  event: CompositionEvent,
  callback: (value: string) => void
) => {
  const input = event.target as HTMLInputElement | null
  if (!input) {
    return
  }

  composingUsernameInputs.delete(input)
  commitSigninUsernameInput(input, callback)
}

/**
 * 处理登录用户名输入事件。组字未结束时保持输入法原文。
 * @param event 输入事件
 * @param callback 回调函数，用于更新表单数据
 */
export const handleSigninUsernameInput = (event: Event, callback: (value: string) => void) => {
  if (isUsernameInputComposing(event)) {
    return
  }

  const input = event.target as HTMLInputElement
  commitSigninUsernameInput(input, callback)
}

/**
 * 格式化昵称：只保留字母和数字，最多20位
 * @param value 输入的字符串
 * @returns 格式化后的昵称
 */
export const formatNickname = (value: string): string => {
  const alphanumericOnly = value.replace(/[^a-zA-Z0-9]/g, '')
  return alphanumericOnly.slice(0, 20)
}

/**
 * 验证昵称是否符合要求：6-20位，只能包含字母和数字，且必须同时包含字母与数字
 * @param value 昵称字符串
 * @returns 是否符合要求
 */
export const isValidNickname = (value: string): boolean => {
  return /^(?=.*[a-zA-Z])(?=.*\d)[a-zA-Z0-9]{6,20}$/.test(value)
}

const composingNicknameInputs = new WeakSet<HTMLInputElement>()

const isNicknameInputComposing = (event: Event) => {
  const input = event.target as HTMLInputElement | null
  if (!input) {
    return false
  }

  return composingNicknameInputs.has(input) || Boolean((event as InputEvent).isComposing)
}

const commitNicknameInput = (input: HTMLInputElement, callback: (value: string) => void) => {
  const formatted = formatNickname(input.value)
  callback(formatted)
  input.value = formatted
}

/**
 * 拼音组字开始。组字期间不要改写输入框，否则 iOS 会把未确认拼音重复拼进昵称。
 */
export const handleNicknameCompositionStart = (event: CompositionEvent) => {
  const input = event.target as HTMLInputElement | null
  if (input) {
    composingNicknameInputs.add(input)
  }
}

/**
 * 拼音组字结束后再格式化昵称。
 */
export const handleNicknameCompositionEnd = (
  event: CompositionEvent,
  callback: (value: string) => void
) => {
  const input = event.target as HTMLInputElement | null
  if (!input) {
    return
  }

  composingNicknameInputs.delete(input)
  commitNicknameInput(input, callback)
}

/**
 * 处理昵称输入事件。组字未结束时保持输入法原文。
 * @param event 输入事件
 * @param callback 回调函数，用于更新昵称
 */
export const handleNicknameInput = (event: Event, callback: (value: string) => void) => {
  if (isNicknameInputComposing(event)) {
    return
  }

  const input = event.target as HTMLInputElement
  commitNicknameInput(input, callback)
}
