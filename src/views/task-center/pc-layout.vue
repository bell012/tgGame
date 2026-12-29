<template>
  <main class="min-h-screen bg-bg-1 p-4 lg:p-[14px]">
    <div class="mx-auto flex w-full max-w-[1336px] flex-col gap-4">
      <!-- Figma 页面标题 -->
      <TabletPageHeader :title="$t('menu.task-center')" />
      <h1 class="sm:max-lg:hidden h-6 text-xl font-[700] leading-6 text-text-1">
        {{ props.title }}
      </h1>

      <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
        <aside
          ref="menu"
          class="scrollbar-none flex min-w-0 shrink-0 gap-2 overflow-x-auto max-lg:select-none lg:w-[calc(100%*280/1336)] lg:flex-col lg:overflow-visible lg:rounded-xl lg:bg-bg-2 lg:p-4"
        >
          <button
            v-for="tab in props.tabs"
            :key="tab.key"
            type="button"
            data-scroll-center
            class="flex h-10 shrink-0 items-center gap-1 overflow-hidden rounded-lg px-4 max-lg:font-inter lg:h-12 lg:w-full lg:gap-4"
            :aria-pressed="tab.key === props.activeTabKey"
            :title="tab.label"
            :class="
              tab.key === props.activeTabKey
                ? 'bg-theme-primary text-text-4'
                : 'text-text-2 max-lg:bg-bg-2'
            "
            @click="$emit('tab-click', tab.key)"
          >
            <!-- 复用项目现有栏目图标。 -->
            <component
              :is="newSideIcons[tab.iconKey]"
              class="size-[18px] shrink-0 lg:size-6"
              :class="tab.key === props.activeTabKey ? 'brightness-0' : ''"
            />
            <span
              class="truncate text-[13px] leading-4 lg:text-base lg:leading-[19px]"
              :class="
                tab.key === props.activeTabKey ? 'font-extrabold lg:font-bold' : 'font-normal'
              "
            >
              {{ tab.label }}
            </span>
          </button>
        </aside>

        <!-- 任务内容与底部操作按钮共用同一宽度。 -->
        <div class="flex min-w-0 flex-col gap-4 lg:flex-1">
          <TaskPageContent
            mode="pc"
            :tabs="props.tabs"
            :active-tab-key="props.activeTabKey"
            :overview="props.overview"
            :activity="props.activity"
            :tasks="props.tasks"
            :tasks-loading="props.tasksLoading"
            :claiming-task-ids="props.claimingTaskIds"
            :claim-restricted="props.claimRestricted"
            :claim-actions-disabled="props.claimActionsDisabled"
            :claim-all-loading="props.claimAllLoading"
            :activity-claiming-value="props.activityClaimingValue"
            @tab-click="$emit('tab-click', $event)"
            @open-task-info="$emit('open-task-info', $event)"
            @go-task="(task, event) => $emit('go-task', task, event)"
            @claim="$emit('claim', $event)"
            @claim-all="$emit('claim-all')"
            @claim-activity-chest="$emit('claim-activity-chest', $event)"
          />

          <!-- 一键领取 -->
          <button
            v-if="props.tasks.length > 0"
            type="button"
            class="box-border flex h-10 w-full shrink-0 items-center justify-center gap-2.5 rounded-lg p-2 font-inter"
            :class="getTaskActionButtonClass('claim', props.claimRestricted)"
            :disabled="props.claimAllLoading || props.claimActionsDisabled"
            @click="$emit('claim-all')"
          >
            <span
              class="flex h-4 min-w-0 flex-1 items-center justify-center text-center text-[14px] font-[700] leading-[17px]"
            >
              <span
                v-if="props.claimAllLoading"
                class="size-4 animate-spin rounded-full border-2 border-text-4/30 border-t-text-4"
                :aria-label="t('taskCenter.loading')"
              ></span>
              <template v-else>{{ t('taskCenter.claimAll') }}</template>
            </span>
          </button>
        </div>
      </div>
    </div>
    <CommonFooter class="mt-[40px]" />
  </main>
</template>

<script setup lang="ts">
import TabletPageHeader from '@/components/common/TabletPageHeader.vue'
import { useI18n } from 'vue-i18n'
import CommonFooter from '@/components/commonFooter.vue'
import { useTabletMenuScroll } from '@/composables/useTabletMenuScroll'
import newSideIcons from '@/static/svg/side/newIcon'
import TaskPageContent from './components/TaskPageContent.vue'
import { getTaskActionButtonClass } from './shared'
import type {
  TaskActivityData,
  TaskActivityNode,
  TaskOverviewData,
  TaskTabItem,
  TaskTabKey,
  TaskViewItem
} from './shared'

interface Props {
  title: string
  tabs: TaskTabItem[]
  activeTabKey: TaskTabKey
  overview: TaskOverviewData
  activity: TaskActivityData | null | undefined
  tasks: TaskViewItem[]
  tasksLoading: boolean
  claimingTaskIds?: string[]
  claimRestricted: boolean
  claimActionsDisabled?: boolean
  claimAllLoading?: boolean
  activityClaimingValue?: string | null
}

const props = withDefaults(defineProps<Props>(), {
  claimingTaskIds: () => [],
  claimActionsDisabled: false,
  claimAllLoading: false,
  activityClaimingValue: null
})
const { t } = useI18n()
const { menu } = useTabletMenuScroll()

defineEmits<{
  'tab-click': [value: TaskTabKey]
  'open-task-info': [task: TaskViewItem]
  'go-task': [task: TaskViewItem, event: MouseEvent]
  claim: [task: TaskViewItem]
  'claim-all': []
  'claim-activity-chest': [node: TaskActivityNode]
}>()
</script>
