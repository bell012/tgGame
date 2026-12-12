/**
 * API 统一入口
 * 使用方式：import Api from '@/api'
 * 调用示例：
 *   - Api.auth.login(data)
 *   - Api.user.queryAcctInfo(data)
 */

import * as activity from './modules/activity'
import * as agent from './modules/agent'
import * as agentMulti from './modules/agent-multi'
import * as auth from './modules/auth'
import * as chat from './modules/chat'
import * as creditLoan from './modules/credit-loan'
import * as game from './modules/game'
import * as hashGame from './modules/hash_game'
import * as home from './modules/home'
import * as notifications from './modules/notifications'
import * as onlineCustomer from './modules/online-customer'
import * as picture from './modules/picture'
import * as record from './modules/record'
import * as redEnvelope from './modules/red-envelope'
import * as rewardCenter from './modules/reward-center'
import * as sport from './modules/sport'
import * as task from './modules/task'
import * as taskCenter from './modules/task-center'
import * as user from './modules/user'
import * as vip from './modules/vip'
import * as wallet from './modules/wallet'
import * as withdraw from './modules/withdraw'

const Api = {
  onlineCustomer,
  agent, // 一级代理
  agentMulti, // 无限代理
  notifications, // 模块
  auth, // 登录、注册、短信验证码
  game, // 游戏数据
  picture, // 图片上传
  user, // 用户信息查询
  vip, // VIP 信息查询
  home, // 首页数据
  withdraw, // 提现
  wallet, // 钱包
  record, // 记录页数据 如：投注记录 资金明显 流水稽查
  activity, // 活动：签到、票券列表、票券活动弹窗（Lucky Spin 等）
  chat, // 在线客服：客服列表、自动回复等
  rewardCenter, // 奖励中心
  task, // 奖励中心任务领取
  taskCenter, // 任务中心：新人福利、普通任务、游戏任务等
  sport, // 体育数据
  redEnvelope, // 红包活动：红包列表、活动进度、领取
  creditLoan, // 借呗：余额、额度信息、借款、转出、配置、账变记录
  hashGame // Hash 彩票
}

export default Api
