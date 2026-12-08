/**
 * 登录注册相关接口类型定义
 */

// 登陆注册设置响应 /bd/getLoginAndRegisterSetting
export interface LoginSetFormField {
  captcha: boolean
  enable: boolean // ture 开启邀请码
  required: boolean // true 必填  false 非必填
}

export interface LoginSetAccountField {
  enable: number // 是否开启 0关闭  1启用
  verifyMethod: number //校验方式 0验证码 1密码 2验证码和密码
}

export interface LoginSetResult {
  deviceChangeVerifyEnabled: number
  deviceChangeVerifyMethod: number
  emailAccount: LoginSetAccountField // 显示邮箱  tab
  imageCaptchaEnabled: number // 是否开启自研图片验证码   0关闭 1开启
  invitationCode: LoginSetFormField // 邀请码
  loginAuthType: number[] // 登录验证方式 0不验证 1:蓝盾验证码,2:网易验证码 3:短信
  loginIpLimit: number
  loginMethod: number[] // 登陆方式1账号密码 2手机号码
  loginWrongLimit: number
  memberName: LoginSetFormField // 会员真实姓名
  mobileAccount: LoginSetAccountField // 显示手机 tab
  normalAccount: LoginSetAccountField // 显示用户名 tab
  phone: LoginSetFormField // 手机号码
  registerAccountType: number[]
  registerAuthType: number[] // 注册验证方式 0不验证 1:蓝盾验证码,2:网易验证码 3:短信
  registerDeviceDayLimit: number
  registerEnable: number // 是否容许注册  0:关闭 1:开启
  registerFingerprintDayLimit: number
  registerIpDayLimit: number
  registerIpLimit: number
  registerMethod: number[] // 注册方式1账号密码 2手机号码
  simpleNewNumber: number
  simpleNewNumberChannelId: string
  sysAuthType: number // 系统验证方式 0不验证 1:蓝盾验证码,2:网易验证码 3:短信
  thirdPartyAuthType: number
}

// 登陆注册设置响应
export interface LoginSetResponse {
  code: string
  message: string
  result: LoginSetResult
  success: boolean
}

// 自研图片验证码 /sy/captcha/image
export interface CaptchaImageResult {
  captchaKey: string
  expireSeconds: number
  imageBase64: string
}

export interface CaptchaImageResponse {
  code: string
  message: string
  success?: boolean
  result: CaptchaImageResult
}

// 会员登录 /mc/loginMember
export interface LoginForm {
  memberId: string // 用户名登录传用户账号，手机号登录传手机号码
  telephone?: string // 手机号码
  areaCode: string // 区号
  memberPwd: string // 会员密码
  smsCode?: string // 手机号登录验证码
  channelId: string // 注册终端  1:竖版  2:横版  3:PC 4:H5  5:其他
  requestMethod: string // 0:账号密码(手机号+密码也走 0) 1:手机号码+短信验证码(必传 smsCode) 2:纸飞机 3:脸书 4:X公司 5:Line 6:谷歌 7:微信
  captchaCode?: string // 开启自研图片验证码时传，用户输入的图形码
  captchaKey?: string // 开启自研图片验证码时传，CaptchaImageResult 返回的 captchaKey
  deviceType?: string // 设备类型 pc传PC  H5传H5  套壳默认H5
}

// 登录响应
export interface LoginResponse {
  code: string
  message: string
  success: boolean
  result: {
    agent: number // 代理
    areaCode: string // 区号
    betAmount: number // 投注金额
    channelId: string // 渠道ID
    createTime: number // 创建时间
    currency: string // 币种
    currentScore: number // 当前积分
    depositAmount: number // 存款金额
    depositFirstAmount: number // 首次存款金额
    depositNumber: number // 存款次数
    downloadSite: string // 下载站点
    frozen: number // 冻结状态
    levelId: number // 等级ID
    linkCode: string // 链接码
    loginDate: number // 登录日期
    loginTimes: number // 登录次数
    maxDeposit: number // 最大存款
    memberId: string // 会员ID
    memberPwd: string // 会员密码
    nickName: string // 昵称
    rechargeAmount: number // 充值金额
    registerAddress: string // 注册地址
    registerIp: string // 注册IP
    rowId: number // 行ID
    score: number // 积分
    site: string // 站点
    telephone: string // 电话
    traceId: string // 追踪ID
    tradeToken: string // 交易令牌
    updateTime: number // 更新时间
    vipId: number // VIP ID
    withdrawAmount: number // 提现金额
    withdrawNumber: number // 提现次数
  }
}

// 会员注册 /mc/newMember
export interface RegisterForm {
  memberId: string // 会员账号(账号还是手机都要传)
  channelId: string // 注册终端  1:竖版  2:横版  3:PC 4:H5  5:其他
  languageCode: string // 语言编码  zh中文  en英文
  requestMethod: number // 1:用户注册 2:手机号码注册
  currency: string // 币种
  smsCode?: string // 短信验证码
  memberPwd?: string // 会员密码
  areaCode?: string // 区号（手机号注册时需要）
  telephone?: string // 手机号码 手机注册时要传值
  nickName: string // 会员姓名
  invitationCode?: string // 邀请码
  captchaCode?: string // 开启自研图片验证码时传，用户输入的图形码
  captchaKey?: string // 开启自研图片验证码时传，CaptchaImageResult 返回的 captchaKey
  deviceType?: string // 设备类型 pc传PC  H5传H5  套壳默认H5
}

// 注册响应
export interface RegisterResponse {
  code: string
  message: string
  success: boolean
  result: {
    agent: number // 代理
    areaCode: string // 区号
    betAmount: number // 投注金额
    channelId: string // 渠道ID
    createTime: number // 创建时间
    currency: string // 币种
    currentScore: number // 当前积分
    depositAmount: number // 存款金额
    depositFirstAmount: number // 首次存款金额
    depositNumber: number // 存款次数
    downloadSite: string // 下载站点
    frozen: number // 冻结状态
    levelId: number // 等级ID
    linkCode: string // 链接码
    loginDate: number // 登录日期
    loginTimes: number // 登录次数
    maxDeposit: number // 最大存款
    memberId: string // 会员ID
    memberPwd: string // 会员密码
    nickName: string // 昵称
    rechargeAmount: number // 充值金额
    registerAddress: string // 注册地址
    registerIp: string // 注册IP
    rowId: number // 行ID
    score: number // 积分
    site: string // 站点
    telephone: string // 电话
    traceId: string // 追踪ID
    tradeToken: string // 交易令牌
    updateTime: number // 更新时间
    vipId: number // VIP ID
    withdrawAmount: number // 提现金额
    withdrawNumber: number // 提现次数
  }
}

// 发送短信验证码 /sy/sms
export interface SmsForm {
  telephone: string // 手机号码
  areaCode: string // 区号
}

// 发送短信响应
export interface SmsResponse {
  code: string
  message: string
  success: boolean
}

// 重置密码 请求参数
export interface ResetPasswordForm {
  memberPwd: string //新密码
  smsCode: string //短信验证码
  telephone: string //手机号
  areaCode: string //区号
  memberId: string // 会员账号(账号还是手机都要传)
}

// 重置密码 响应
export interface ResetPasswordResponse {
  code: string
  message: string
  success: boolean
}

//  短信验证码 验证 请求参数
export interface CheckSmsForm {
  telephone: string // 手机号码
  areaCode: string // 区号
  smsCode: string // 短信验证码
}

//  短信验证码 验证 响应
export interface CheckSmsResponse {
  code: string
  message: string
  success: boolean
}
