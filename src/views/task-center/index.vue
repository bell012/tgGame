<template>
  <div>
    <!-- H5 任务页 -->
    <div v-if="isMobile" class="min-h-svh bg-bg-1 sm:hidden">
      <!-- Figma 顶部导航栏 -->
      <H5Header :title="t('taskCenter.pageTitle')" />

      <!-- H5 页面滚动内容 -->
      <div>
        <TaskPageContent
          mode="mobile"
          :tabs="taskTabs"
          :active-tab-key="activeTaskTabKey"
          :overview="displayTaskOverview"
          :activity="taskActivity"
          :tasks="visibleTaskItems"
          :tasks-loading="taskListLoading"
          :claiming-task-ids="claimingTaskIdList"
          :claim-restricted="userStore.isTrialAccount"
          :claim-actions-disabled="isClaimProcessing"
          :claim-all-loading="isClaimAllLoading"
          :activity-claiming-value="activityClaimingValue"
          @tab-click="handleTaskTabClick"
          @open-task-info="handleOpenTaskInfo"
          @go-task="handleGoToTask"
          @claim="handleTaskClaim"
          @claim-all="handleClaimAll"
          @claim-activity-chest="handleActivityChestClaim"
        />
      </div>
    </div>

    <!-- PC 任务页 -->
    <PcLayout
      v-else
      :title="t('taskCenter.pageTitle')"
      :tabs="taskTabs"
      :active-tab-key="activeTaskTabKey"
      :overview="displayTaskOverview"
      :activity="taskActivity"
      :tasks="visibleTaskItems"
      :tasks-loading="taskListLoading"
      :claiming-task-ids="claimingTaskIdList"
      :claim-restricted="userStore.isTrialAccount"
      :claim-actions-disabled="isClaimProcessing"
      :claim-all-loading="isClaimAllLoading"
      :activity-claiming-value="activityClaimingValue"
      @tab-click="handleTaskTabClick"
      @open-task-info="handleOpenTaskInfo"
      @go-task="handleGoToTask"
      @claim="handleTaskClaim"
      @claim-all="handleClaimAll"
      @claim-activity-chest="handleActivityChestClaim"
    />

    <!-- 当前点击任务对应的说明弹窗。 -->
    <TaskInfoPopup
      v-model:visible="showTaskInfoPopup"
      :mode="isMobile ? 'mobile' : 'pc'"
      :task="selectedTaskInfo"
      :claim-loading="selectedTaskInfo ? claimingTaskIds.has(selectedTaskInfo.id) : false"
      :claim-restricted="userStore.isTrialAccount"
      :claim-actions-disabled="isClaimProcessing"
      @go-task="handleGoToTask"
      @claim="handleTaskClaim"
    />

    <!-- 阶梯任务存在更高未完成档位时的领取二次确认。 -->
    <TaskTierClaimReminderPopup
      v-model:visible="showTierClaimReminder"
      :mode="isMobile ? 'mobile' : 'pc'"
      @confirm="handleTierClaimReminderConfirm"
    />

    <!-- 领取接口成功后展示的任务中心专用奖励提示。 -->
    <TaskClaimSuccessToast
      v-if="taskClaimSuccessToast"
      :visible="true"
      :mode="isMobile ? 'mobile' : 'pc'"
      :bonus-amount="taskClaimSuccessToast.bonusAmount"
      :activity-points="taskClaimSuccessToast.activityPoints"
      @update:visible="handleTaskClaimSuccessToastVisibilityChange"
    />

    <!-- 活动度宝箱领取成功后复用意见反馈的成功弹窗视觉。 -->

    <!-- 佣金领取确认弹窗 -->
    <ClaimSuccessPopup
      v-model:visible="showActivityClaimSuccessPopup"
      :amount="activityClaimSuccessAmount"
      @confirm="handleCloseActivityClaimSuccessPopup"
    />
  </div>
</template>

<script setup lang="ts">
import Api from '@/api'
import type {
  EntrantTaskItem,
  EntrantTaskScheduleItem,
  GameTaskConfigItem,
  MemberActiveValueResult,
  MemberTaskItem,
  TaskScheduleItem
} from '@/api/interface/task-center'
import ClaimSuccessPopup from '@/components/common/ClaimSuccessPopup.vue'
import H5Header from '@/components/common/H5Header.vue'
import { useDisplayCurrency } from '@/composables/useDisplayCurrency'
import { useIsMobile } from '@/composables/useMediaQuery'
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import { useLocaleStore } from '@/stores/locale'
import { useUserStore } from '@/stores/user'
import { getLanguageCode } from '@/utils/locale'
import { globalShowToast } from '@/utils/toast'
import { computed, onActivated, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import TaskClaimSuccessToast from './components/TaskClaimSuccessToast.vue'
import TaskInfoPopup from './components/TaskInfoPopup.vue'
import TaskPageContent from './components/TaskPageContent.vue'
import TaskTierClaimReminderPopup from './components/TaskTierClaimReminderPopup.vue'
import PcLayout from './pc-layout.vue'

import {
  createEntrantTaskViewItems,
  createGeneralTaskViewItems,
  createMemberTaskViewItems,
  createTaskActivityData,
  createTaskActivityReset,
  createTaskTabs,
  createTaskTodayTimeRange,
  type TaskActivityData,
  type TaskActivityNode,
  type TaskInfoPopupData,
  type TaskOverviewData,
  type TaskTabKey,
  type TaskViewItem
} from './shared'
import { executeTaskCenterGoToTask } from './taskCenterNavigation'
import { captureGameCardAnchor } from '@/utils/gameCardTransition'

const isMobile = useIsMobile()
const localeStore = useLocaleStore()
const userStore = useUserStore()
const { currentCurrencyCode } = useDisplayCurrency()
const { t } = useI18n()
const route = useRoute()

/** 保存后台任务栏目原始配置，语言变化时可重新计算名称。 */
const taskConfigs = ref<GameTaskConfigItem[]>([])

/** 任务页当日统计。 */
const taskOverview = ref<TaskOverviewData>({
  deposit: '0.00',
  validBets: '0.00'
})
/** 账号信息晚于概览更新时，试玩账号也不显示之前的投注金额。 */
const displayTaskOverview = computed(() =>
  userStore.isTrialAccount ? { ...taskOverview.value, validBets: '0.00' } : taskOverview.value
)

/** undefined 展示加载骨架，null 表示接口未返回活动度奖励节点。 */
const taskActivity = ref<TaskActivityData | null | undefined>(undefined)

/** 保存新人固定任务原始数据，供 General 与新人福利栏目共用。 */
const entrantTasks = ref<EntrantTaskItem[]>([])

/** 保存会员任务原始数据，供 General 与动态栏目共用。 */
const memberTasks = ref<MemberTaskItem[]>([])

/** 保存新人固定任务完成状态，独立用于新人福利进度计算。 */
const entrantTaskSchedules = ref<EntrantTaskScheduleItem[]>([])

/** 保存普通任务条件进度，独立用于普通任务进度计算。 */
const memberTaskSchedules = ref<TaskScheduleItem[]>([])

/** 任务列表首次请求期间展示骨架屏，避免使用 Figma 示例卡片。 */
const taskListLoading = ref(true)

/** 当前选中栏目默认固定为 General。 */
const activeTaskTabKey = ref<TaskTabKey>('general')

/** 控制当前任务的说明弹窗显示状态。 */
const showTaskInfoPopup = ref(false)

/** 控制阶梯任务领取前的二次确认弹窗。 */
const showTierClaimReminder = ref(false)

/** 任务中心领取成功提示所需的真实奖励数据。 */
const taskClaimSuccessToast = ref<{
  bonusAmount: string
  activityPoints?: string
} | null>(null)

/** 保存用户点击的任务说明数据，供 H5 与 PC 弹窗共用。 */
const selectedTaskInfo = ref<TaskInfoPopupData | null>(null)

/** 暂存需要二次确认的阶梯任务，用户确认后才调用领取接口。 */
const pendingTierClaimTask = ref<TaskViewItem | TaskInfoPopupData | null>(null)

/** 保存正在单独领取的任务 ID，供卡片与说明弹窗展示 loading。 */
const claimingTaskIds = ref<Set<string>>(new Set())

/** 控制一键领取接口 loading，避免和单个领取并发提交。 */
const isClaimAllLoading = ref(false)

/** 保存当前正在领取的活动度档位，用于节点 action 区域 loading。 */
const activityClaimingValue = ref<string | null>(null)

/** 控制活动度宝箱领取成功弹窗。 */
const showActivityClaimSuccessPopup = ref(false)
usePageScrollLock(
  () =>
    isMobile.value &&
    ((showTaskInfoPopup.value && selectedTaskInfo.value !== null) ||
      showTierClaimReminder.value ||
      showActivityClaimSuccessPopup.value),
  { preventTouchMove: true }
)

/** 传入成功弹窗的宝箱奖励金额，包含当前账户币种符号。 */
const activityClaimSuccessAmount = ref('')

/** 保存活动度接口原始结果，供倒计时每秒刷新时复用。 */
const memberActiveValue = ref<MemberActiveValueResult | null>(null)

/** 保存活动度倒计时定时器，离开页面时必须清理。 */
let taskActivityResetTimer: ReturnType<typeof setInterval> | undefined

/** 跳过 KeepAlive 首次激活，避免与 onMounted 的首次请求重复。 */
let isInitialTaskPageActivation = true

/** 获取当前页面语言对应的后台任务语言代码。 */
const currentTaskLanguageCode = computed(() => getLanguageCode(localeStore.currentLanguage))

/** 将 Set 转为数组后传给子组件，使任务卡可响应领取 loading 的变化。 */
const claimingTaskIdList = computed(() => [...claimingTaskIds.value])

/** 任一领取请求进行中时，禁用其他领取入口以避免重复提交。 */
const isClaimProcessing = computed(() => isClaimAllLoading.value || claimingTaskIds.value.size > 0)

/** 为共享栏目数据提供当前语言下的固定栏目文案。 */
const taskCenterTabLabels = computed(() => ({
  general: t('taskCenter.general'),
  entrant: t('taskCenter.entrant')
}))

/** H5 与 PC 共用同一份已排序、已本地化的栏目数据。 */
const taskTabs = computed(() =>
  createTaskTabs(
    taskConfigs.value,
    currentTaskLanguageCode.value,
    entrantTasks.value.length > 0,
    taskCenterTabLabels.value
  )
)

/** 将新人固定任务转换为卡片数据。 */
const entrantTaskItems = computed(() =>
  createEntrantTaskViewItems(
    entrantTasks.value,
    currentTaskLanguageCode.value,
    entrantTaskSchedules.value
  )
)

/** 将会员任务转换为卡片数据。 */
const memberTaskItems = computed(() =>
  createMemberTaskViewItems(
    memberTasks.value,
    currentTaskLanguageCode.value,
    memberTaskSchedules.value
  )
)

/** 根据当前栏目筛选任务：General 合并、新人福利仅 entrant、其他栏目仅 member。 */
const visibleTaskItems = computed(() => {
  if (activeTaskTabKey.value === 'general') {
    return createGeneralTaskViewItems(entrantTaskItems.value, memberTaskItems.value)
  }

  const activeTab = taskTabs.value.find(tab => tab.key === activeTaskTabKey.value)

  if (activeTab?.isEntrant) {
    return entrantTaskItems.value
  }

  if (!activeTab?.columnCode) {
    return []
  }

  return memberTaskItems.value.filter(task => task.columnCodes.includes(activeTab.columnCode!))
})

/** 配置刷新后若当前栏目不再存在，安全地回退到 General。 */
watch(
  taskTabs,
  tabs => {
    if (!tabs.some(tab => tab.key === activeTaskTabKey.value)) {
      activeTaskTabKey.value = 'general'
    }
  },
  { immediate: true }
)

/** 进入任务页时获取游戏任务栏目配置。 */
const fetchTaskConfigs = async () => {
  try {
    taskConfigs.value = await Api.taskCenter.getGameTaskConfig({ showErrorToast: false })
  } catch {
    // 请求失败时保留固定 General，避免导航区域为空。
    taskConfigs.value = []
  }
}

/** 查询任务列表及各自进度，任一接口失败不影响其他数据展示。 */
const fetchTaskLists = async () => {
  taskListLoading.value = true

  const queryForm = {
    page: {
      current: 1,
      size: 1000
    },
    currency: currentCurrencyCode.value
  }
  const [entrantResult, memberResult, entrantScheduleResult, memberScheduleResult] =
    await Promise.allSettled([
      Api.taskCenter.queryEntrantTasks(queryForm, { showErrorToast: false }),
      Api.taskCenter.queryMemberTasks(queryForm, { showErrorToast: false }),
      Api.taskCenter.queryEntrantTaskSchedule({ showErrorToast: false }),
      Api.taskCenter.queryTaskSchedule({ showErrorToast: false })
    ])

  entrantTasks.value = entrantResult.status === 'fulfilled' ? entrantResult.value : []
  memberTasks.value = memberResult.status === 'fulfilled' ? memberResult.value : []
  entrantTaskSchedules.value =
    entrantScheduleResult.status === 'fulfilled' ? entrantScheduleResult.value : []
  memberTaskSchedules.value =
    memberScheduleResult.status === 'fulfilled' ? memberScheduleResult.value : []
  taskListLoading.value = false
}

/** 领取新人任务成功后仅刷新新人任务状态，最终展示以后端结果为准。 */
const refreshEntrantTaskSchedules = async () => {
  try {
    entrantTaskSchedules.value = await Api.taskCenter.queryEntrantTaskSchedule({
      showErrorToast: false
    })
  } catch {
    // 刷新失败时保留当前展示状态，避免错误覆盖原有任务数据。
  }
}

/** 领取普通任务成功后仅刷新普通任务进度，最终展示以后端结果为准。 */
const refreshMemberTaskSchedules = async () => {
  try {
    memberTaskSchedules.value = await Api.taskCenter.queryTaskSchedule({ showErrorToast: false })
  } catch {
    // 刷新失败时保留当前展示状态，避免错误覆盖原有任务数据。
  }
}

/** 切换当前任务栏目。 */
const handleTaskTabClick = (tabKey: TaskTabKey) => {
  activeTaskTabKey.value = tabKey
}

/** 打开用户当前点击任务的说明弹窗。 */
const handleOpenTaskInfo = (task: TaskViewItem) => {
  selectedTaskInfo.value = task.popup
  showTaskInfoPopup.value = true
}

/** 试玩账号点击可操作的任务入口时展示统一提示。 */
const showTrialAccountTaskToast = () => {
  globalShowToast({
    message: t('common.trialAccountActivityNotSupported'),
    type: 'fail'
  })
}

/** 根据当前设备形态执行任务中心“去完成”的专用跳转。 */
const handleGoToTask = (task: TaskViewItem | TaskInfoPopupData, event: MouseEvent) => {
  if (userStore.isTrialAccount) {
    showTrialAccountTaskToast()
    return
  }

  // 任务说明弹窗与注册弹窗共用遮罩层时，必须先关闭前者避免覆盖目标页面。
  const gameCardAnchor = captureGameCardAnchor(event)
  showTaskInfoPopup.value = false
  void executeTaskCenterGoToTask(task, { isMobile: isMobile.value, gameCardAnchor })
}

/** 更新指定单领按钮的 loading 集合，确保 Vue 能追踪 Set 的替换。 */
const setTaskClaimLoading = (taskId: string, loading: boolean) => {
  const nextClaimingTaskIds = new Set(claimingTaskIds.value)

  if (loading) {
    nextClaimingTaskIds.add(taskId)
  } else {
    nextClaimingTaskIds.delete(taskId)
  }

  claimingTaskIds.value = nextClaimingTaskIds
}

/** 规范领取金额文本，保留后台金额的原始精度。 */
const formatTaskClaimAmount = (amount: unknown) => String(amount ?? '').trim() || '0'

/** 规范可选活动度文本；接口未提供有效值时不展示活动度奖励行。 */
const formatOptionalActivityPoints = (activityPoints: unknown) => {
  const pointsText = String(activityPoints ?? '').trim()

  return pointsText || undefined
}

/** 展示任务中心专用领取成功提示，而不复用全局单行 Toast。 */
const showTaskClaimSuccessToast = (bonusAmount: unknown, activityPoints?: unknown) => {
  taskClaimSuccessToast.value = {
    bonusAmount: formatTaskClaimAmount(bonusAmount),
    activityPoints: formatOptionalActivityPoints(activityPoints)
  }
}

/** 展示领取接口的后端失败原因，缺省时使用统一的本地化文案。 */
const showTaskClaimError = (message: unknown) => {
  const errorMessage = String(message ?? '').trim() || t('taskCenter.claimFailed')

  globalShowToast({
    message: errorMessage,
    type: 'fail'
  })
}

/** 从请求异常中提取可展示错误信息。 */
const getTaskClaimRequestErrorMessage = (error: unknown) =>
  error instanceof Error && error.message ? error.message : t('taskCenter.claimFailed')

/** 判断当前任务是否具备有效的领取记录 ID。 */
const hasTaskClaimRowId = (task: TaskViewItem | TaskInfoPopupData) => {
  const rowId = task.claimRowId

  return rowId !== undefined && rowId !== null && String(rowId).trim() !== ''
}

/** 执行单个任务的领取请求，并在成功后刷新任务进度与当前活动度。 */
const claimSingleTask = async (task: TaskViewItem | TaskInfoPopupData) => {
  if (userStore.isTrialAccount) return

  if (isClaimProcessing.value || !hasTaskClaimRowId(task)) {
    if (!hasTaskClaimRowId(task)) {
      showTaskClaimError(t('taskCenter.claimRecordMissing'))
    }
    return
  }

  setTaskClaimLoading(task.id, true)

  try {
    if (task.source === 'entrant') {
      const response = await Api.taskCenter.obtainEntrantTaskAmount(
        { rowId: task.claimRowId! },
        { showErrorToast: false }
      )

      if (response.code !== 'C2') {
        showTaskClaimError(response.message)
        return
      }

      showTaskInfoPopup.value = false
      // 当前新人领取接口只返回奖金金额，未返回活动度时不展示活动度奖励行。
      showTaskClaimSuccessToast(response.result)
      // 奖励入账后异步同步全局账户余额，TopNav 会基于 acctInfo 自动更新。
      void userStore.refreshBalance({ force: true })
      await Promise.all([refreshEntrantTaskSchedules(), fetchMemberActiveValue()])
      return
    }

    const response = await Api.taskCenter.obtainTaskAmount(
      {
        rowId: task.claimRowId!,
        taskType: task.taskType
      },
      { showErrorToast: false }
    )

    if (response.code !== 'C2') {
      showTaskClaimError(response.message)
      return
    }

    showTaskInfoPopup.value = false
    // 普通任务领取接口只返回实际奖金金额，不能使用任务配置 activeNumber 伪造活动度奖励。
    showTaskClaimSuccessToast(response.result)
    // 奖励入账后异步同步全局账户余额，TopNav 会基于 acctInfo 自动更新。
    void userStore.refreshBalance({ force: true })
    await Promise.all([refreshMemberTaskSchedules(), fetchMemberActiveValue()])
  } catch (error) {
    showTaskClaimError(getTaskClaimRequestErrorMessage(error))
  } finally {
    setTaskClaimLoading(task.id, false)
  }
}

/** 阶梯任务仍有更高未完成档位时先显示奖励提升提醒，其余任务直接领取。 */
const handleTaskClaim = (task: TaskViewItem | TaskInfoPopupData) => {
  if (userStore.isTrialAccount) {
    showTrialAccountTaskToast()
    return
  }

  if (isClaimProcessing.value) {
    return
  }

  if (task.requiresTierClaimReminder) {
    // 从说明弹窗触发时先关闭该弹窗，避免两个 Dialog 同时展示。
    selectedTaskInfo.value = null
    showTaskInfoPopup.value = false
    pendingTierClaimTask.value = task
    showTierClaimReminder.value = true
    return
  }

  void claimSingleTask(task)
}

/** 用户确认阶梯任务领取后，使用此前暂存的外层任务数据发送单领请求。 */
const handleTierClaimReminderConfirm = () => {
  const task = pendingTierClaimTask.value
  pendingTierClaimTask.value = null

  if (task) {
    void claimSingleTask(task)
  }
}

/** 一键领取全部奖励，成功后刷新任务状态与当前活动度。 */
const handleClaimAll = async () => {
  if (userStore.isTrialAccount) {
    showTrialAccountTaskToast()
    return
  }

  if (isClaimProcessing.value) {
    return
  }

  isClaimAllLoading.value = true

  try {
    const response = await Api.taskCenter.obtainAllBonus({ showErrorToast: false })

    if (response.code !== 'C2') {
      showTaskClaimError(response.message)
      return
    }

    showTaskClaimSuccessToast(response.result)
    // 一键领取成功后异步同步全局账户余额，避免任务状态更新后顶部余额滞后。
    void userStore.refreshBalance({ force: true })
    await Promise.all([
      refreshEntrantTaskSchedules(),
      refreshMemberTaskSchedules(),
      fetchMemberActiveValue()
    ])
  } catch (error) {
    showTaskClaimError(getTaskClaimRequestErrorMessage(error))
  } finally {
    isClaimAllLoading.value = false
  }
}

/** 领取当前可领取的活动度宝箱，并在成功后重新查询后端领取状态。 */
const handleActivityChestClaim = async (node: TaskActivityNode) => {
  if (userStore.isTrialAccount) {
    showTrialAccountTaskToast()
    return
  }

  if (node.state !== 'claimable' || activityClaimingValue.value) {
    return
  }

  activityClaimingValue.value = String(node.activityValue)

  try {
    const response = await Api.taskCenter.receiveGiftBox(
      { activityValue: node.activityValue },
      { showErrorToast: false }
    )

    if (response.code !== 'C2') {
      showTaskClaimError(response.message)
      return
    }

    activityClaimSuccessAmount.value = String(node.bonusAmount ?? '0').trim()
    showActivityClaimSuccessPopup.value = true
    void userStore.refreshBalance({ force: true })
    await fetchMemberActiveValue()
  } catch (error) {
    showTaskClaimError(getTaskClaimRequestErrorMessage(error))
  } finally {
    activityClaimingValue.value = null
  }
}

/** 关闭活动度宝箱领取成功弹窗。 */
const handleCloseActivityClaimSuccessPopup = () => {
  showActivityClaimSuccessPopup.value = false
}

/** Toast 自动消失后清空任务中心领取成功提示数据。 */
const handleTaskClaimSuccessToastVisibilityChange = (visible: boolean) => {
  if (!visible) {
    taskClaimSuccessToast.value = null
  }
}

/** 保留后台金额原始精度，避免截断或四舍五入。 */
const formatTaskOverviewAmount = (value: unknown) => {
  if (value === null || value === undefined) {
    return '0'
  }

  const amountText = String(value).trim()

  return amountText && Number.isFinite(Number(amountText)) ? amountText : '0'
}

/** 查询当前账户当天的存款总额与有效投注总额。 */
const fetchTaskOverview = async () => {
  try {
    const overview = await Api.taskCenter.queryMemberDataOverview({
      ...createTaskTodayTimeRange(),
      currency: currentCurrencyCode.value
    })

    taskOverview.value = {
      deposit: formatTaskOverviewAmount(overview.depositAmount),
      validBets: userStore.isTrialAccount ? '0.00' : formatTaskOverviewAmount(overview.betAmount)
    }
  } catch {
    // 概览请求失败时保留 0.00，避免展示不准确的示例金额。
    taskOverview.value = {
      deposit: '0.00',
      validBets: '0.00'
    }
  }
}

/** 根据已缓存的活动度重置类型更新当前倒计时。 */
const refreshTaskActivityReset = () => {
  if (!taskActivity.value || !memberActiveValue.value) {
    return
  }

  taskActivity.value = {
    ...taskActivity.value,
    reset: createTaskActivityReset(memberActiveValue.value.resetType)
  }
}

/** 启动活动度倒计时的每秒刷新，避免重复创建定时器。 */
const startTaskActivityResetTimer = () => {
  if (taskActivityResetTimer) {
    clearInterval(taskActivityResetTimer)
  }

  taskActivityResetTimer = setInterval(refreshTaskActivityReset, 1_000)
}

/** 清理活动度倒计时定时器，避免离开页面后持续执行。 */
const clearTaskActivityResetTimer = () => {
  if (!taskActivityResetTimer) {
    return
  }

  clearInterval(taskActivityResetTimer)
  taskActivityResetTimer = undefined
}

/** 查询当前会员的活动度及可领取宝箱档位。 */
const fetchMemberActiveValue = async () => {
  try {
    memberActiveValue.value = await Api.taskCenter.queryMemberActiveValue({ showErrorToast: false })
    const activityData = memberActiveValue.value
      ? createTaskActivityData(memberActiveValue.value)
      : null
    taskActivity.value = activityData?.nodes.length ? activityData : null
    if (taskActivity.value) {
      startTaskActivityResetTimer()
    } else {
      clearTaskActivityResetTimer()
    }
  } catch {
    // 请求失败不回退到示例数据，继续显示骨架屏。
    taskActivity.value = undefined
    memberActiveValue.value = null
    clearTaskActivityResetTimer()
  }
}

/** 刷新任务中心全部页面数据，确保从任务跳转返回后展示最新状态。 */
const refreshTaskCenterPageData = async () => {
  await Promise.all([
    fetchTaskConfigs(),
    fetchTaskLists(),
    fetchTaskOverview(),
    fetchMemberActiveValue()
  ])
}

onMounted(() => {
  void refreshTaskCenterPageData()
})

/** 页面从 KeepAlive 恢复时重新请求数据，不能继续展示离开前的任务状态。 */
onActivated(() => {
  if (isInitialTaskPageActivation) {
    isInitialTaskPageActivation = false
    return
  }

  void refreshTaskCenterPageData()
})

/** H5 滑动路由会保留任务页实例；从任意目标页返回 tasks 时仍需刷新全部数据。 */
watch(
  () => String(route.name ?? ''),
  (routeName, previousRouteName) => {
    const isTaskCenterRoute = routeName === 'tasks' || routeName === 'Localetasks'
    const returnedFromAnotherRoute =
      previousRouteName !== 'tasks' && previousRouteName !== 'Localetasks'

    if (isTaskCenterRoute && returnedFromAnotherRoute) {
      void refreshTaskCenterPageData()
    }
  }
)

onBeforeUnmount(() => {
  clearTaskActivityResetTimer()
})
</script>
