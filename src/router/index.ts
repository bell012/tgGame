import { installEarlyPopStateListener } from '@/composables/earlyPopState'
import { recordGameSelectionPath } from '@/composables/useGameSelectionReturn'
import { syncSidebarMenuForRoute } from '@/composables/useSidebarMenuState'
import i18n from '@/i18n'
import MainLayout from '@/layouts/MainLayout.vue'
import { useAuthModalStore } from '@/stores/authModal'
import { useUserStore } from '@/stores/user'
import { resolveInvitationCodeFromQuery, saveInvitationCode } from '@/utils/invitationAttribution'
import {
  DEFAULT_LOCALE,
  getLocaleFromRouteParam,
  getPersistedLocale,
  getStorageLanguageCode,
  stripLocalePrefix,
  withLocalePrefix
} from '@/utils/locale'
import { clearNotificationListState } from '@/utils/notification-cache'
import { showTrialAccountActivityToast } from '@/utils/trialAccountActivity'
import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router'

const baseRoutes: RouteRecordRaw[] = [
  {
    path: '',
    name: 'Home',
    component: () => import('@/views/home/index.vue'),
    meta: {
      title: '首页',
      description: '主页'
    }
  },
  {
    path: 'reward-details',
    name: 'reward-details',
    component: () => import('@/views/home/rewardDetails/index.vue'),
    meta: {
      title: '投注单',
      description: '投注单',
      mobileOnly: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'casino',
    name: 'casino',
    component: () => import('@/views/fun/casino/index.vue'),
    meta: {
      title: '娱乐城',
      keepAlive: true,
      mobile: { transition: 'drawer-slide', documentScroll: true, hideBottomBar: true }
    },
    props: route => ({
      tabKey: route.params.tabKey as string | undefined
    })
  },
  {
    path: 'casino/:tabKey',
    name: 'casinoTabKey',
    component: () => import('@/views/fun/casino/index.vue'),
    meta: {
      title: '娱乐城',
      keepAlive: true,
      mobile: { transition: 'drawer-slide', documentScroll: true, hideBottomBar: true }
    },
    props: route => ({
      tabKey: route.params.tabKey as string
    })
  },
  {
    path: 'gamelist/:tabKey',
    name: 'gameList',
    component: () => import('@/views/fun/casino/gameList/index.vue'),
    meta: {
      title: '游戏列表',
      requiresAuth: false, // 需要登录后才能进入路由
      mobile: {
        documentScroll: true,
        transition: 'drawer-slide',
        hideBottomBar: true, // H5路由进入后是否隐藏全局底部 TabBar
        hideTopNav: true // H5 路由进入后是否隐藏全局顶部 TopNav
      }
    },
    props: route => ({
      tabKey: route.params.tabKey as string
    })
  },
  {
    path: 'favorites-games',
    name: 'favoritesGames',
    component: () => import('@/views/fun/casino/favorites/index.vue'),
    meta: {
      title: 'Favorites Games',
      requiresAuth: true,
      slideTransition: true, // 启用滑动动画
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'recently-played-games',
    name: 'recentlyPlayedGames',
    component: () => import('@/views/fun/casino/recentlyPlayed/index.vue'),
    meta: {
      title: 'Recently Played',
      requiresAuth: true,
      slideTransition: true, // 启用滑动动画
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'brand-games/:brandCode',
    name: 'brandGameList',
    component: () => import('@/views/fun/casino/brandGameList/index.vue'),
    meta: {
      title: '厂商游戏列表',
      requiresAuth: false,
      mobile: {
        documentScroll: true,
        transition: 'drawer-slide',
        hideBottomBar: true,
        hideTopNav: true
      }
    },
    props: route => ({
      brandCode: route.params.brandCode as string,
      brandName: typeof route.query.brandName === 'string' ? route.query.brandName : undefined
    })
  },
  {
    path: 'originate',
    name: 'originate',
    component: () => import('@/views/fun/originate/index.vue'),
    meta: {
      title: 'BC原创',
      requiresAuth: true,
      mobile: { documentScroll: true, transition: 'drawer-slide' }
    }
  },
  {
    path: 'exclusive',
    name: 'exclusive',
    component: () => import('@/views/fun/exclusive/index.vue'),
    meta: {
      title: 'BC独家',
      requiresAuth: true,
      mobile: { documentScroll: true, transition: 'drawer-slide' }
    }
  },
  {
    path: 'hash-game',
    name: 'hashGame',
    component: () => import('@/views/hash_game/index.vue'),
    props: route => ({
      gameCode: typeof route.query.gameCode === 'string' ? route.query.gameCode : undefined
    }),
    meta: {
      title: 'Hash Games',
      requiresAuth: true, // 需要登录后才能进入路由
      slideTransition: true, // 启用滑动动画
      mobile: {
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'hash-game/rules',
    name: 'hashGameRules',
    component: () => import('@/views/hash_game/rules.vue'),
    props: route => ({
      initialGameCode: typeof route.query.gameCode === 'string' ? route.query.gameCode : undefined,
      currencyCode: typeof route.query.currency === 'string' ? route.query.currency : undefined
    }),
    meta: {
      title: 'Game Rules',
      requiresAuth: true, // 需要登录后才能进入路由
      slideTransition: true, // 启用滑动动画
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'hash-game/bet-history',
    name: 'hashGameBetHistory',
    component: () => import('@/views/hash_game/bet-history.vue'),
    props: route => ({
      initialGameCode: typeof route.query.gameCode === 'string' ? route.query.gameCode : undefined
    }),
    meta: {
      title: 'Bet History',
      requiresAuth: true, // 需要登录后才能进入路由
      slideTransition: true, // 启用滑动动画
      mobile: {
        documentScroll: true,
        iosFixedHeaderScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'hash-game/bet-details/:id',
    name: 'hashGameBetDetails',
    component: () => import('@/views/hash_game/bet-detail.vue'),
    meta: {
      title: 'Bet Details',
      requiresAuth: true, // 需要登录后才能进入路由
      slideTransition: true, // 启用滑动动画
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'sports/:sportSlug?',
    name: 'sports',
    component: () => import('@/views/sports/index.vue'),
    meta: {
      title: '体育',
      mobile: { documentScroll: true, hideBottomBar: true }
    }
  },
  {
    path: 'sports/bet-history',
    name: 'sportsBetHistory',
    component: () => import('@/views/sports/bet-history/index.vue'),
    meta: {
      title: '体育投注历史',
      requiresAuth: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        iosFixedHeaderScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'sports/bet-details/:id',
    name: 'sportsBetDetails',
    component: () => import('@/views/sports/bet-details/index.vue'),
    meta: {
      title: '体育投注详情',
      requiresAuth: true,
      mobileOnly: true, //pc中路由不可见 H5中路由可见
      slideTransition: true, // 启用滑动动画
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'sports/event-details',
    name: 'sportsEventDetails',
    component: () => import('@/views/sports/event-details/index.vue'),
    meta: {
      title: '赛事详情',
      requiresAuth: true,
      slideTransition: true, // H5 仍使用滑动进入，PC 在主内容区打开
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'menu',
    name: 'menu',
    component: () => import('@/components/Menu.vue'),
    meta: {
      title: '选单',
      slideTransition: true,
      mobile: {
        hideBottomBar: true,
        transition: 'drawer-slide-left',
        documentScroll: true
      }
    }
  },
  {
    path: 'red-packet',
    name: 'redPacket',
    component: () => import('@/views/activity/red-packet/index.vue'),
    meta: {
      title: '红包活动',
      mobileOnly: true,
      slideTransition: true,
      mobile: {
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'about',
    name: 'about',
    component: () => import('@/views/about/index.vue'),
    meta: {
      title: 'About Us',
      slideTransition: true, // 启用滑动动画
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  // {
  //   path: 'test',
  //   name: 'test',
  //   component: () => import('@/views/test/index.vue'),
  //   meta: {
  //     title: '测试',
  //     mobileOnly: true, //pc中路由不可见 H5中路由可见
  //     slideTransition: true, // 启用滑动动画
  //     mobile: {
  //       documentScroll: true,
  //       hideBottomBar: true,
  //       hideTopNav: true
  //     }
  //   }
  // },
  // {
  //   path: 'test2',
  //   name: 'test2',
  //   component: () => import('@/views/test2/index.vue'),
  //   meta: {
  //     title: '响应式测试'
  //   }
  // },
  {
    path: 'legal',
    name: 'legal',
    component: () => import('@/views/legal/index.vue'),
    meta: {
      title: 'Legal Terms',
      slideTransition: true, // 启用滑动动画
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'tasks',
    name: 'tasks',
    component: () => import('@/views/task-center/index.vue'),
    meta: {
      title: '任务中心',
      requiresAuth: false,
      slideTransition: true, // 启用滑动动画
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'credit-loan',
    name: 'creditLoan',
    component: () => import('@/views/credit-loan/index.vue'),
    meta: {
      title: 'Credit Loan',
      requiresAuth: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'referral',
    name: 'referral',
    component: () => import('@/views/referral/index.vue'),
    meta: {
      title: '代理',
      requiresAuth: true,
      mobile: {
        documentScroll: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'referral/multi/rewards',
    name: 'multiReferralRewards',
    component: () => import('@/views/referral/multi/rewards/index.vue'),
    meta: {
      title: 'Referral Rewards',
      requiresAuth: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'referral/multi/register',
    name: 'multiReferralRegister',
    component: () => import('@/views/referral/multi/register/index.vue'),
    meta: {
      title: 'Register',
      requiresAuth: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'referral/multi/team',
    name: 'referralMultiTeam',
    component: () => import('@/views/referral/multi/team/index.vue'),
    meta: {
      title: '我的团队',
      requiresAuth: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'referral/multi/performance',
    name: 'multiReferralPerformance',
    component: () => import('@/views/referral/multi/performance/index.vue'),
    meta: {
      title: 'Performance',
      requiresAuth: true,
      slideTransition: true,
      mobile: { documentScroll: true, hideBottomBar: true, hideTopNav: true }
    }
  },
  {
    path: 'referral/multi/performance/rank',
    name: 'multiReferralPerformanceRank',
    component: () => import('@/views/referral/multi/performance/rank.vue'),
    meta: {
      title: 'Performance',
      requiresAuth: true,
      slideTransition: true,
      mobile: { documentScroll: true, hideBottomBar: true, hideTopNav: true }
    }
  },
  {
    path: 'referral/multi/introduction',
    name: 'referralMultiIntroduction',
    component: () => import('@/views/referral/multi/introduction/index.vue'),
    meta: {
      title: '代理介绍',
      requiresAuth: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'referral/multi/report',
    name: 'referralMultiReport',
    component: () => import('@/views/referral/multi/report/index.vue'),
    meta: {
      title: '代理报表',
      requiresAuth: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'referral/tasks',
    name: 'referralTasks',
    component: () => import('@/views/referral/single/tasks/index.vue'),
    meta: {
      title: '任务',
      requiresAuth: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'referral/details',
    name: 'referralDetails',
    component: () => import('@/views/referral/single/details/index.vue'),
    meta: {
      title: 'Friends',
      requiresAuth: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'referral/details/friend',
    name: 'referralFriendDetail',
    component: () => import('@/views/referral/single/details/friend/index.vue'),
    meta: {
      title: 'Details',
      requiresAuth: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  // {
  //   path: 'referral/commission-records',
  //   name: 'referralCommissionRecords',
  //   component: () => import('@/views/referral/commission-records/index.vue'),
  //   meta: {
  //     title: '佣金记录列表',
  //     requiresAuth: true,
  //     mobile: {
  //       hideBottomBar: true,
  //       hideTopNav: true
  //     }
  //   }
  // },
  {
    path: 'referral/rules',
    name: 'referralCommissionRules',
    component: () => import('@/views/referral/single/rules/index.vue'),
    meta: {
      title: 'Commission Rules',
      requiresAuth: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'referral/guide',
    name: 'referralGuide',
    component: () => import('@/views/referral/single/guide/index.vue'),
    meta: {
      title: 'Guide',
      requiresAuth: true,
      slideTransition: true,
      mobile: {
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'check-in',
    name: 'checkIn',
    component: () => import('@/views/activity/check-in/index.vue'),
    meta: {
      title: '签到',
      description: '签到',
      requiresAuth: false,
      slideTransition: true,
      mobile: {
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  // {
  //   path: 'referral/referral-records',
  //   name: 'referralReferralRecords',
  //   component: () => import('@/views/referral/referral-records/index.vue'),
  //   meta: {
  //     title: '我的代理-推荐记录列表',
  //     requiresAuth: true,
  //     mobile: {
  //       hideBottomBar: true,
  //       hideTopNav: true
  //     }
  //   }
  // },
  {
    path: 'menu/notifications',
    name: 'menuNotifications',
    component: () => import('@/views/menu/notifications/index.vue'),
    meta: {
      title: '通知',
      requiresAuth: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        transition: 'drawer-slide-offset',
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'menu/notifications/detail',
    name: 'menuNotificationDetail',
    component: () => import('@/views/menu/notifications/detail/index.vue'),
    meta: {
      title: '通知详情',
      requiresAuth: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'explore',
    name: 'explore',
    component: () => import('@/views/explore/index.vue'),
    meta: {
      title: '搜索',
      mobile: { documentScroll: true, transition: 'drawer-slide', hideBottomBar: true }
    }
  },
  {
    path: 'game/:rowId',
    name: 'gameDetail',
    component: () => import('@/views/game/detail/index.vue'),
    props: route => ({ rowId: route.params.rowId }),
    meta: {
      title: '游戏详情',
      description: '游戏详情',
      // requiresAuth: true,
      mobile: {
        transition: 'page-scale',
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'game/detail/recommended',
    name: 'gameDetailRecommended',
    component: () => import('@/views/game/detail/recommended/index.vue'),
    meta: {
      title: '推荐游戏',
      description: '推荐游戏',
      requiresAuth: false,
      mobile: {
        documentScroll: true,
        transition: 'drawer-slide',
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'game-iframe',
    name: 'gameIframe',
    component: () => import('@/views/game/iframe/index.vue'),
    meta: {
      title: '游戏',
      description: '游戏',
      requiresAuth: true,
      fullScreen: true,
      mobile: {
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'chat-public',
    name: 'chat-public',
    component: () => import('@/views/chat/chat-public/index.vue'),
    meta: {
      title: '聊天',
      // PC 端作为右侧聊天抽屉展示，保留进入聊天前的页面作为背景。
      desktopOverlay: true,
      mobile: {
        documentScroll: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'chat-public/conversation/:id',
    name: 'chat-conversation',
    component: () => import('@/views/chat/chat-public/h5-conversation.vue'),
    meta: {
      title: '客服对话',
      mobileOnly: true,
      slideTransition: true,
      mobile: {
        hideTopNav: true,
        hideBottomBar: true
      }
    }
  },
  {
    path: 'bet-history',
    name: 'bet-history',
    component: () => import('@/views/wallet/betHistory/index.vue'),
    meta: {
      title: '投注历史',
      description: '投注历史',
      requiresAuth: true,
      slideTransition: true, // 启用滑动动画
      mobile: {
        documentScroll: true,
        iosFixedHeaderScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'bet-details/:id',
    name: 'bet-details',
    component: () => import('@/views/wallet/betDetails/index.vue'),
    meta: {
      title: '投注详情',
      description: '投注详情',
      requiresAuth: true,
      mobileOnly: true, //pc中路由不可见 H5中路由可见
      slideTransition: true, // 启用滑动动画
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'personal-center',
    name: 'personal-center',
    component: () => import('@/views/personalCenter/components/mobile.vue'),
    meta: {
      title: '个人中心',
      description: '个人中心',
      requiresAuth: true,
      mobileOnly: true, //pc中路由不可见 H5中路由可见
      mobile: {
        documentScroll: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'vip',
    name: 'vip',
    component: () => import('@/views/vip/index.vue'),
    meta: {
      title: 'VIP俱乐部',
      description: 'VIP俱乐部',
      requiresAuth: true,
      trialAccountNotice: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'personal-center/my-profile',
    name: 'personal-center-my-profile',
    component: () => import('@/views/personalCenter/myProfile/index.vue'),
    meta: {
      title: '我的资料',
      description: '我的资料',
      requiresAuth: true,
      mobileOnly: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'personal-center/edit-profile',
    name: 'personal-center-edit-profile',
    component: () => import('@/views/personalCenter/editProfile/index.vue'),
    meta: {
      title: '编辑资料',
      description: '编辑资料',
      requiresAuth: true,
      mobileOnly: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'personal-center/rebate',
    name: 'personal-center-rebate',
    component: () => import('@/views/personalCenter/rebate/index.vue'),
    meta: {
      title: 'Rebate',
      description: 'Rebate',
      requiresAuth: true,
      slideTransition: true, // 启用滑动动画
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'personal-center/rebate-records',
    name: 'personal-center-rebate-records',
    component: () => import('@/views/personalCenter/rebate/records/index.vue'),
    meta: {
      title: 'Rebate Records',
      description: 'Rebate Records',
      requiresAuth: true,
      mobileOnly: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'personal-center/feedback',
    name: 'personal-center-feedback',
    component: () => import('@/views/personalCenter/feedback/index.vue'),
    meta: {
      title: '意见反馈',
      description: '意见反馈',
      mobileOnly: true,
      slideTransition: true,
      keepAlive: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'personal-center/feedback/detail/:recordId',
    name: 'personal-center-feedback-detail',
    component: () => import('@/views/personalCenter/feedback/detail/index.vue'),
    meta: {
      title: '记录详情',
      description: '记录详情',
      mobileOnly: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'transaction-details/:id',
    name: 'transaction-details',
    component: () => import('@/views/wallet/transactionDetails/index.vue'),
    meta: {
      title: '资金详情',
      description: '资金详情',
      requiresAuth: true,
      mobileOnly: true, //pc中路由不可见 H5中路由可见
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'transaction',
    name: 'transaction',
    component: () => import('@/views/wallet/transaction/index.vue'),
    meta: {
      title: '资金明细',
      description: '资金明细',
      requiresAuth: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'rollover-details/:id',
    name: 'rollover-details/:id',
    component: () => import('@/views/wallet/rolloverDetails/index.vue'),
    meta: {
      title: '流水稽查详情',
      description: '流水稽查详情',
      requiresAuth: true,
      mobileOnly: true, //pc中路由不可见 H5中路由可见
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'rollover',
    name: 'rollover',
    component: () => import('@/views/wallet/rollover/index.vue'),
    meta: {
      title: '流水稽查',
      description: '流水稽查',
      requiresAuth: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'deposit',
    name: 'deposit',
    component: () => import('@/views/wallet/deposit/index.vue'),
    meta: {
      title: '充值',
      description: '充值',
      requiresAuth: true,
      mobile: {
        documentScroll: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'deposit2',
    name: 'deposit2',
    component: () => import('@/views/wallet/deposit/deposit2.vue'),
    meta: {
      title: '充值',
      description: '充值',
      requiresAuth: true,
      mobileOnly: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'my-orders',
    name: 'my-orders',
    component: () => import('@/views/wallet/myOrders/index.vue'),
    meta: {
      title: '我的订单',
      description: '我的订单',
      requiresAuth: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'withdraw',
    name: 'withdraw',
    component: () => import('@/views/wallet/withdraw/index.vue'),
    meta: {
      title: '提现',
      description: '提现',
      requiresAuth: true,
      slideTransition: true, // 启用滑动动画
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'settings',
    name: 'settings',
    component: () => import('@/views/settings/index.vue'),
    meta: {
      title: '全局设定',
      description: '全局设定',
      requiresAuth: true,
      slideTransition: true, // 启用滑动动画
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'security',
    name: 'security',
    component: () => import('@/views/settings/security/index.vue'),
    meta: {
      title: '安全性',
      description: '安全性',
      requiresAuth: true,
      slideTransition: true, // 启用滑动动画
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'preferences',
    name: 'preferences',
    component: () => import('@/views/settings/preferences/index.vue'),
    meta: {
      title: '偏好设置',
      description: '偏好设置',
      requiresAuth: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'changeLoginPassword',
    name: 'changeLoginPassword',
    component: () => import('@/views/settings/changeLoginPassword/index.vue'),
    meta: {
      title: '修改登录密码',
      description: '修改登录密码',
      requiresAuth: true,
      mobileOnly: true, //pc中路由不可见 H5中路由可见
      slideTransition: true, // 启用滑动动画
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'changeMobileNumber',
    name: 'changeMobileNumber',
    component: () => import('@/views/settings/changeMobileNumber/index.vue'),
    meta: {
      title: '修改手机号码',
      description: '修改手机号码',
      requiresAuth: true,
      mobileOnly: true, //pc中路由不可见 H5中路由可见
      slideTransition: true, // 启用滑动动画
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'transactionPassword',
    name: 'transactionPassword',
    component: () => import('@/views/settings/transactionPassword/index.vue'),
    meta: {
      title: '交易密码',
      description: '交易密码',
      requiresAuth: true,
      mobileOnly: true, //pc中路由不可见 H5中路由可见
      slideTransition: true, // 启用滑动动画
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'payment-methods',
    name: 'payment-methods',
    component: () => import('@/views/settings/paymentMethods/index.vue'),
    meta: {
      title: '收款管理',
      description: '收款管理',
      requiresAuth: true,
      slideTransition: true, // 启用滑动动画
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'myVouchers',
    name: 'myVouchers',
    component: () => import('@/views/activity/vouchers/myVouchers/index.vue'),
    meta: {
      title: '我的票卷',
      description: '我的票卷',
      requiresAuth: true,
      slideTransition: true, // 启用滑动动画
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'voucherHistory',
    name: 'voucherHistory',
    component: () => import('@/views/activity/vouchers/voucherHistory/index.vue'),
    meta: {
      title: '票卷记录',
      description: '票卷记录',
      requiresAuth: true,
      slideTransition: true, // 启用滑动动画
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'reward-center',
    name: 'rewardCenter',
    component: () => import('@/views/reward-center/index.vue'),
    meta: {
      title: '奖励中心',
      description: '奖励中心',
      requiresAuth: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'promotions/:groupCode/:activityId',
    name: 'promotionsDetail',
    component: () => import('@/views/activity/promotions/detail/index.vue'),
    meta: {
      title: '活动详情',
      description: '活动详情',
      requiresAuth: true,
      authLoginPage: true,
      slideTransition: true,
      mobile: {
        documentScroll: true,
        hideBottomBar: true,
        hideTopNav: true
      }
    }
  },
  {
    path: 'promotions/:groupCode?',
    name: 'promotionsList',
    component: () => import('@/views/activity/promotions/list/index.vue'),
    meta: {
      title: '活动中心',
      description: '活动中心',
      requiresAuth: false,
      mobile: {
        documentScroll: true,
        hideTopNav: true
      }
    }
  }
]

// 生成带语言前缀的路由
const createLocaleRoute = (route: RouteRecordRaw, locale?: string): RouteRecordRaw => {
  const newRoute = {
    ...route,
    meta: { ...route.meta }
  }

  if (locale) {
    newRoute.name = `Locale${String(route.name)}`
  }

  return newRoute
}

const defaultChildren = baseRoutes.map(route => createLocaleRoute(route))
const localeChildren = baseRoutes.map(route => createLocaleRoute(route, 'locale'))

const routes: RouteRecordRaw[] = [
  {
    path: '/app-download',
    name: 'AppDownload',
    component: () => import('@/views/app-download/index.vue'),
    meta: {
      title: '应用程式下载',
      description: '下载应用程式'
    }
  },
  {
    path: '/:locale/app-download',
    name: 'LocaleAppDownload',
    component: () => import('@/views/app-download/index.vue'),
    meta: {
      title: '应用程式下载',
      description: '下载应用程式'
    }
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/index.vue'),
    meta: {
      title: '登录',
      description: '登录注册'
    }
  },
  {
    path: '/:locale/login',
    name: 'LocaleLogin',
    component: () => import('@/views/login/index.vue'),
    meta: {
      title: '登录',
      description: '登录注册'
    }
  },
  {
    path: '/',
    component: MainLayout,
    children: defaultChildren
  },
  {
    path: '/:locale',
    component: MainLayout,
    children: localeChildren
  }
]

installEarlyPopStateListener()

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, _from, next) => {
  const routeLocaleParam = to.params.locale as string | undefined
  const routeLocale = getLocaleFromRouteParam(routeLocaleParam)
  const persistedLocale = getPersistedLocale()
  const invitationCode = resolveInvitationCodeFromQuery(to.query as Record<string, unknown>)

  if (routeLocaleParam && !routeLocale) {
    next(withLocalePrefix('/', persistedLocale ?? DEFAULT_LOCALE))
    return
  }

  if (invitationCode) {
    saveInvitationCode(invitationCode)
  }

  // URL 中明确指定的语言优先，确保刷新时保留当前语言。
  const targetLocale = routeLocale ?? persistedLocale ?? DEFAULT_LOCALE
  const canonicalPath = withLocalePrefix(to.path, targetLocale)

  if (canonicalPath !== to.path) {
    next({
      path: canonicalPath,
      query: to.query,
      hash: to.hash,
      replace: true
    })
    return
  }

  const languageCode = getStorageLanguageCode(targetLocale)

  if (i18n.global.locale.value !== targetLocale) {
    i18n.global.locale.value = targetLocale
  }

  // 仅在 URL 明确指定语言或已有保存选项时写入，避免首次访问时保存临时默认语言。
  if ((persistedLocale || routeLocale) && localStorage.getItem('language') !== languageCode) {
    localStorage.setItem('language', languageCode)
  }

  const requiresAuth = to.matched.some(record => record.meta?.requiresAuth === true)

  if (requiresAuth) {
    const userStore = useUserStore()
    const { userInfo } = userStore.syncStoredUserData()
    const isLoggedIn = Boolean(userInfo?.traceId)

    if (!isLoggedIn) {
      if (to.meta.authLoginPage) {
        next({
          path: withLocalePrefix('/login', targetLocale),
          query: { redirect: to.fullPath }
        })
        return
      }

      const authModalStore = useAuthModalStore()
      if (_from.matched.length > 0) {
        authModalStore.openLoginModal()
        next(false)
        return
      }

      next({
        path: withLocalePrefix('/', targetLocale),
        replace: true
      })

      setTimeout(() => {
        authModalStore.openLoginModal()
      }, 0)
      return
    }
  }

  if (to.matched.some(record => record.meta?.trialAccountNotice === true)) {
    showTrialAccountActivityToast()
  }

  next()
})

router.afterEach((to, _from, failure) => {
  if (failure) return

  // 回到首页就结束上一次通知列表访问，从首页再次进入时加载最新通知。
  if (to.name === 'Home' || to.name === 'LocaleHome') clearNotificationListState()

  const fullPath = stripLocalePrefix(to.fullPath)
  syncSidebarMenuForRoute(fullPath)
  recordGameSelectionPath(fullPath)
})

export default router
