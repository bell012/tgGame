import i18n from '@/i18n'
import { useUserStore } from '@/stores/user'
import { globalShowToast } from '@/utils/toast'

/** 试玩账号进入活动时显示统一提示，不影响后续操作。 */
export function showTrialAccountActivityToast(): void {
  const userStore = useUserStore()
  userStore.syncStoredUserData()
  if (!userStore.isTrialAccount) return

  globalShowToast({
    message: i18n.global.t('common.trialAccountActivityNotSupported'),
    type: 'fail'
  })
}
