<template>
  <!-- 任务主体：由入口页提供栏目、概览与活动度数据。 -->
  <section
    v-skeleton-group
    class="w-full"
    :class="[
      props.mode === 'pc' ? 'flex flex-col gap-4 lg:gap-5' : 'px-3.5 pt-3.5',
      props.mode === 'mobile' && props.tasks.length > 0 ? 'pb-[110px]' : ''
    ]"
  >
    <!-- H5 横向栏目栏：由图标、间距、内边距和真实文本宽度自然撑开。 -->
    <section v-if="props.mode === 'mobile'" class="-mx-3.5 overflow-x-auto px-3.5">
      <div class="flex items-center gap-2">
        <button
          v-for="tab in props.tabs"
          :key="tab.key"
          type="button"
          class="flex h-9 shrink-0 items-center gap-[5px] rounded-[18px] px-4"
          :class="
            tab.key === props.activeTabKey ? 'bg-theme-primary text-text-4' : 'bg-bg-2 text-text-2'
          "
          @click="$emit('tab-click', tab.key)"
        >
          <!-- Figma 栏目图标。 -->
          <component
            :is="newSideIcons[tab.iconKey]"
            class="h-5 w-5 shrink-0"
            :class="tab.key === props.activeTabKey ? 'brightness-0' : ''"
          />
          <span
            class="whitespace-nowrap"
            :class="
              tab.key === props.activeTabKey
                ? 'text-xs font-[700] leading-[15px]'
                : 'text-xs font-[500] leading-[15px]'
            "
          >
            {{ tab.label }}
          </span>
        </button>
      </div>
    </section>

    <!-- H5 标签到统计卡的 14px 间距。 -->
    <div v-if="props.mode === 'mobile'" class="h-3.5"></div>

    <!-- 今日充值和有效投注统计卡。 -->
    <section
      class="flex rounded-[10px] bg-bg-2"
      :class="props.mode === 'pc' ? 'h-[95px] py-5 max-lg:rounded-2xl' : 'h-[84px] py-5'"
    >
      <div
        class="flex flex-1 flex-col items-center justify-center border-r-[0.333px] border-opacity-10"
        :class="props.mode === 'pc' ? 'gap-3' : 'gap-2'"
      >
        <strong
          :class="props.mode === 'pc' ? 'text-xl leading-6' : 'text-base leading-5'"
          class="font-[700] text-text-1"
        >
          {{ props.overview.deposit }}
        </strong>
        <span
          :class="props.mode === 'pc' ? 'text-base leading-[19px]' : 'text-xs leading-[15px]'"
          class="font-[400] text-text-2"
        >
          {{ t('taskCenter.todayDeposit') }}
        </span>
      </div>
      <div
        class="flex flex-1 flex-col items-center justify-center"
        :class="props.mode === 'pc' ? 'gap-3' : 'gap-2'"
      >
        <strong
          :class="props.mode === 'pc' ? 'text-xl leading-6' : 'text-base leading-5'"
          class="font-[700] text-text-1"
        >
          {{ props.overview.validBets }}
        </strong>
        <span
          :class="props.mode === 'pc' ? 'text-base leading-[19px]' : 'text-xs leading-[15px]'"
          class="font-[400] text-text-2"
        >
          {{ t('taskCenter.todayValidBets') }}
        </span>
      </div>
    </section>

    <!-- H5 统计卡与活动度卡的 10px 间距。 -->
    <div v-if="props.mode === 'mobile' && props.activity !== null" class="h-2.5"></div>

    <!-- 活动度奖励节点卡。 -->
    <SkeletonTransition>
      <section
        :key="props.activity ? 'activity' : 'activity-loading'"
        :data-skeleton="props.activity ? undefined : ''"
        v-if="props.activity !== null"
        class="overflow-hidden rounded-[10px] bg-bg-2"
        :class="
          props.mode === 'pc'
            ? 'rounded-[16px] lg:h-[252px]'
            : 'flex h-[196px] flex-col items-center'
        "
      >
        <template v-if="props.activity">
          <!-- 活动度标题栏。 -->
          <header
            class="flex items-center"
            :class="
              props.mode === 'pc'
                ? 'h-[54px] gap-3 border-b  border-opacity-6 px-7'
                : 'box-border h-[35px] w-[calc(100%-28px)] shrink-0 border-b-[0.333px] border-opacity-6 py-[10px]'
            "
          >
            <template v-if="props.mode === 'mobile'">
              <!-- H5 标题使用 Figma 的 12px 图标与活动度组合。 -->
              <span class="text-[12px] font-[400] leading-[15px] text-text-1">
                {{ t('taskCenter.activity') }}
              </span>
              <span class="flex h-[15px] items-center gap-0.5">
                <img
                  :src="taskActivityActiveImage"
                  alt=""
                  class="h-3 w-3 shrink-0 object-contain"
                />
                <span class="text-[12px] font-[400] leading-[15px] text-theme-primary">
                  {{ props.activity.currentActivity }}
                </span>
              </span>
            </template>

            <template v-else>
              <span class="text-[18px] font-[400] leading-[22px] text-text-1">
                {{ t('taskCenter.currentActivity') }}
              </span>
              <!-- PC 活动度图标槽位。 -->
              <img
                :src="taskActivityActiveImage"
                alt=""
                class="object-contain"
                :class="props.mode === 'pc' ? 'h-5 w-5' : 'h-3 w-3'"
              />
              <span class="text-[18px] font-[400] leading-[22px] text-theme-primary">
                {{ props.activity.currentActivity }}
              </span>
            </template>
          </header>

          <!-- 活动度奖励节点：PC 超过七档、H5 超过五档时可横向滑动查看。 -->
          <div :class="props.mode === 'pc' ? 'h-[146px]' : 'relative h-[126px] w-full shrink-0'">
            <div
              ref="activityNodesViewport"
              class="scrollbar-hide touch-pan-x overflow-x-auto"
              :class="[
                props.mode === 'pc' ? 'h-full' : 'absolute left-3.5 right-[3px] top-3.5 h-[73px]',
                isActivityNodeScrollable ? 'cursor-grab select-none active:cursor-grabbing' : ''
              ]"
              @pointerdown="handleActivityNodesPointerDown"
              @pointermove="handleActivityNodesPointerMove"
              @pointerup="handleActivityNodesPointerUp"
              @pointercancel="handleActivityNodesPointerUp"
              @click.capture="handleActivityNodesClick"
            >
              <div
                class="flex items-center"
                :class="
                  props.mode === 'pc'
                    ? [
                        'h-full',
                        isPcActivityNodeScrollable
                          ? 'justify-between px-7'
                          : 'min-w-full justify-between px-7'
                      ]
                    : 'h-[73px] min-w-max gap-5'
                "
                :style="
                  isPcActivityNodeScrollable ? { minWidth: activityNodesMinWidth } : undefined
                "
              >
                <div
                  v-for="node in props.activity.nodes"
                  :key="node.activity"
                  class="flex shrink-0 flex-col items-center"
                  :class="props.mode === 'pc' ? 'w-[76px] gap-3' : 'h-[73px] w-[50px] gap-[7px]'"
                >
                  <!-- 宝箱图标：可领取/已领取使用开启图，待开启使用关闭图。 -->
                  <button
                    type="button"
                    class="flex shrink-0 items-center justify-center"
                    :class="props.mode === 'pc' ? 'h-10 w-10' : 'h-[26px] w-[26px]'"
                    :aria-label="t('taskCenter.activityChestDetails', { activity: node.activity })"
                    @click="handleOpenActivityChestTip(node)"
                  >
                    <img
                      :src="node.state === 'claimed' ? taskChestOpenImage : taskChestCloseImage"
                      alt=""
                      class="h-full w-full object-contain"
                    />
                  </button>
                  <!-- 可领取节点的 action 区域作为领取按钮，其余状态保持静态展示。 -->
                  <button
                    v-if="node.state === 'claimable'"
                    type="button"
                    class="flex items-center justify-center rounded-full font-[400]"
                    :class="[
                      props.mode === 'pc'
                        ? 'h-7 w-[76px] text-base leading-[19px]'
                        : 'h-[18px] w-[50px] text-[10px] leading-3',
                      props.claimRestricted
                        ? 'cursor-not-allowed bg-opacity-6 text-text-2'
                        : 'bg-theme-primary text-text-4'
                    ]"
                    :disabled="isActivityChestClaimDisabled"
                    @click="$emit('claim-activity-chest', node)"
                  >
                    <span
                      v-if="isActivityChestClaimLoading(node)"
                      class="size-3 animate-spin rounded-full border border-text-4/30 border-t-text-4"
                      :aria-label="t('taskCenter.loading')"
                    ></span>
                    <template v-else>{{ activityChestActionText[node.action] }}</template>
                  </button>
                  <span
                    v-else
                    class="flex items-center justify-center rounded-full font-[400]"
                    :class="[
                      props.mode === 'pc'
                        ? 'h-7 w-[76px] text-base leading-[19px]'
                        : 'h-[18px] w-[50px] text-[10px] leading-3',
                      node.state === 'claimed'
                        ? 'border border-opacity-15 text-text-3'
                        : 'bg-opacity-6 text-text-2'
                    ]"
                  >
                    {{ activityChestActionText[node.action] }}
                  </span>
                  <span
                    class="flex items-center gap-1 font-[400]"
                    :class="[
                      props.mode === 'pc'
                        ? 'text-[18px] leading-[22px]'
                        : 'text-[12px] leading-[15px]',
                      node.state === 'locked' ? 'text-text-2' : 'text-theme-primary'
                    ]"
                  >
                    <!-- 活跃度图标：待开启节点使用灰色图标。 -->
                    <img
                      :src="
                        node.state === 'locked' ? taskActivityLockedImage : taskActivityActiveImage
                      "
                      alt=""
                      class="object-contain"
                      :class="props.mode === 'pc' ? 'h-5 w-5' : 'h-3 w-3'"
                    />
                    {{ node.activity }}
                  </span>
                </div>
              </div>
            </div>
            <span>
              <!-- H5 说明固定在节点列下方，避免覆盖活动度数值。 -->
              <p
                v-if="props.mode === 'mobile'"
                class="absolute left-3.5 top-[101px] m-0 h-3 w-[289px] whitespace-nowrap text-[10px] font-[400] leading-3 text-text-3"
              >
                {{ t('taskCenter.activityHint') }}
              </p>
            </span>
          </div>

          <!-- 平板端将领取说明放到倒计时上方，长文案可自然换行。 -->
          <footer
            class="flex items-center"
            :class="
              props.mode === 'pc'
                ? 'flex-col-reverse lg:h-[52px] lg:flex-row lg:justify-between lg:gap-2 lg:border-t lg:border-opacity-6 lg:px-7'
                : 'box-border h-[35px] w-[calc(100%-28px)] shrink-0 gap-[5px] border-t-[0.333px] border-opacity-6 py-[10px]'
            "
          >
            <template v-if="props.mode === 'mobile'">
              <span class="shrink-0 text-[10px] font-[400] leading-3 text-text-2">
                {{ t('taskCenter.reset') }}
              </span>
              <span class="flex shrink-0 items-center gap-[3px]">
                <strong class="text-[12px] font-[500] leading-[15px] text-text-1">
                  {{ props.activity.reset.days }}
                </strong>
                <span class="text-[10px] font-[400] leading-3 text-text-2">
                  {{ t('taskCenter.days') }}
                </span>
              </span>
              <span class="flex shrink-0 items-center gap-[3px]">
                <strong class="text-[12px] font-[500] leading-[15px] text-text-1">
                  {{ props.activity.reset.hours }}
                </strong>
                <span class="text-[10px] font-[400] leading-3 text-text-2">
                  {{ t('taskCenter.hours') }}
                </span>
              </span>
              <span class="flex shrink-0 items-center gap-[3px]">
                <strong class="text-[12px] font-[500] leading-[15px] text-text-1">
                  {{ props.activity.reset.minutes }}
                </strong>
                <span class="text-[10px] font-[400] leading-3 text-text-2">
                  {{ t('taskCenter.minutes') }}
                </span>
              </span>
              <span class="flex shrink-0 items-center gap-[3px]">
                <strong class="text-[12px] font-[500] leading-[15px] text-text-1">
                  {{ props.activity.reset.seconds }}
                </strong>
                <span class="text-[10px] font-[400] leading-3 text-text-2">
                  {{ t('taskCenter.seconds') }}
                </span>
              </span>
            </template>

            <template v-else>
              <p
                class="flex min-w-0 items-center gap-1.5 max-lg:min-h-[52px] max-lg:w-full max-lg:border-t max-lg:border-opacity-6 max-lg:px-7 lg:whitespace-nowrap"
              >
                <span class="text-sm font-[400] leading-5 text-text-2 max-lg:shrink-0">
                  {{ t('taskCenter.reset') }}
                </span>
                <span class="text-base font-[400] leading-[19px] text-text-1">
                  {{
                    t('taskCenter.resetCountdown', {
                      days: props.activity.reset.days,
                      hours: props.activity.reset.hours,
                      minutes: props.activity.reset.minutes,
                      seconds: props.activity.reset.seconds
                    })
                  }}
                </span>
              </p>
              <p
                class="text-sm font-[400] leading-5 text-text-3 max-lg:w-full max-lg:px-7 max-lg:py-4 lg:line-clamp-1 lg:text-right"
              >
                {{ t('taskCenter.activityHint') }}
              </p>
            </template>
          </footer>
        </template>

        <!-- 活动度数据未返回或请求失败时，仅展示与正式卡片同尺寸的骨架屏。 -->
        <template v-else>
          <SkeletonBlock
            effect="pulse"
            class="flex h-full w-full flex-col"
            :class="props.mode === 'mobile' ? 'items-center' : ''"
          >
            <div
              :class="
                props.mode === 'pc'
                  ? 'flex h-[54px] w-full items-center border-b border-opacity-6 px-7'
                  : 'box-border flex h-[35px] w-[calc(100%-28px)] shrink-0 items-center border-b-[0.5px] border-opacity-6 py-[10px]'
              "
            >
              <span
                class="h-3 rounded-full bg-opacity-10"
                :class="props.mode === 'pc' ? 'w-32' : 'w-20'"
              ></span>
            </div>

            <div
              :class="
                props.mode === 'pc'
                  ? 'flex h-[146px] items-center justify-between px-7'
                  : 'relative h-[126px] w-full shrink-0'
              "
            >
              <div
                :class="
                  props.mode === 'pc'
                    ? 'flex h-full w-full items-center justify-between'
                    : 'absolute left-3.5 right-[3px] top-3.5 flex h-[73px] items-center gap-5'
                "
              >
                <div
                  v-for="index in props.mode === 'pc' ? 7 : 5"
                  :key="index"
                  class="flex shrink-0 flex-col items-center"
                  :class="props.mode === 'pc' ? 'w-[76px] gap-3' : 'h-[73px] w-[50px] gap-[7px]'"
                >
                  <span
                    class="rounded-full bg-opacity-10"
                    :class="props.mode === 'pc' ? 'h-10 w-10' : 'h-[26px] w-[26px]'"
                  ></span>
                  <span
                    class="rounded-full bg-opacity-10"
                    :class="props.mode === 'pc' ? 'h-7 w-[76px]' : 'h-[18px] w-[50px]'"
                  ></span>
                  <span class="h-3 w-9 rounded-full bg-opacity-10"></span>
                </div>
              </div>
              <span
                v-if="props.mode === 'mobile'"
                class="absolute left-3.5 top-[101px] h-3 w-[200px] rounded-full bg-opacity-10"
              ></span>
            </div>

            <div v-if="props.mode === 'pc'" class="flex h-[52px] items-center px-7 lg:hidden">
              <span class="h-3 w-64 rounded-full bg-opacity-10"></span>
            </div>
            <div
              :class="
                props.mode === 'pc'
                  ? 'flex h-[52px] w-full items-center justify-between border-t border-opacity-6 px-7'
                  : 'box-border flex h-[35px] w-[calc(100%-28px)] shrink-0 items-center gap-[5px] border-t-[0.5px] border-opacity-6 py-[10px]'
              "
            >
              <span class="h-3 w-28 rounded-full bg-opacity-10"></span>
              <span
                v-if="props.mode === 'pc'"
                class="hidden h-3 w-64 rounded-full bg-opacity-10 lg:block"
              ></span>
            </div>
          </SkeletonBlock>
        </template>
      </section>
      <div v-else class="h-2.5" :class="{ 'max-lg:hidden': props.mode === 'pc' }"></div>
    </SkeletonTransition>

    <!-- H5 活动卡和任务区的 10px 间距。 -->
    <div v-if="props.mode === 'mobile' && props.activity !== null" class="h-2.5"></div>

    <!-- 任务卡片与骨架屏在平板和 H5 上均为单列。 -->
    <SkeletonTransition>
      <section
        :key="props.tasksLoading ? 'tasks-loading' : 'tasks'"
        :data-skeleton="props.tasksLoading ? '' : undefined"
        class="grid"
        :class="props.mode === 'pc' ? 'grid-cols-1 gap-4 lg:grid-cols-2' : 'grid-cols-1 gap-3.5'"
      >
        <!-- 任务数据请求期间只显示骨架，不使用 Figma 示例任务。 -->
        <template v-if="props.tasksLoading">
          <SkeletonBlock
            as="article"
            effect="pulse"
            v-for="index in props.mode === 'pc' ? 4 : 3"
            :key="index"
            class="flex items-center justify-between rounded-[10px] bg-bg-2"
            :class="
              props.mode === 'pc'
                ? 'h-[116px] gap-[76px] rounded-[16px] px-7 py-4'
                : 'h-[83px] gap-3 px-3.5 py-3'
            "
          >
            <div class="flex flex-1 flex-col" :class="props.mode === 'pc' ? 'gap-3' : 'gap-2'">
              <span class="h-4 w-2/3 rounded-full bg-opacity-10"></span>
              <span class="h-3 w-1/2 rounded-full bg-opacity-10"></span>
            </div>
            <span class="h-8 w-20 shrink-0 rounded-[8px] bg-opacity-10"></span>
          </SkeletonBlock>
        </template>

        <!-- 接口成功但当前栏目没有任务时展示空状态。 -->
        <ThemedEmptyState
          v-else-if="props.tasks.length === 0"
          :dark-image="defaultImgDark"
          :light-image="defaultImgLight"
          :image-alt="t('taskCenter.title')"
          :message="t('taskCenter.empty')"
          container-class="col-span-full mt-8 justify-center"
          image-class="h-[160px] w-auto object-contain"
          text-class="mt-[28px] w-[193px] text-center text-[12px] font-[500] leading-[18px] text-text-1"
        />

        <!-- 任务接口已返回的字段才会参与展示。 -->
        <template v-else>
          <article
            v-for="task in props.tasks"
            :key="task.id"
            class="flex items-center justify-between rounded-[10px] bg-bg-2"
            :class="
              props.mode === 'pc'
                ? 'h-[116px] gap-[76px] rounded-[16px] px-7 py-4'
                : 'h-[83px] gap-3 px-3.5 py-3'
            "
          >
            <!-- 任务名称、活动度奖励和实际进度。 -->
            <div
              class="flex min-w-0 flex-1 flex-col"
              :class="props.mode === 'pc' ? 'gap-3' : 'gap-1.5'"
            >
              <div class="flex items-center gap-2">
                <span
                  :class="
                    props.mode === 'pc' ? 'text-base leading-[19px]' : 'text-xs leading-[15px]'
                  "
                  class="line-clamp-1 font-[400] text-text-1"
                >
                  {{ task.title }}
                </span>
                <!-- 任务说明图标。 -->
                <button
                  type="button"
                  :aria-label="t('taskCenter.taskInformation')"
                  class="shrink-0"
                  :class="props.mode === 'pc' ? 'h-5 w-5' : 'h-3.5 w-3.5'"
                  @click="$emit('open-task-info', task)"
                >
                  <img :src="taskInfoImage" alt="" class="h-full w-full object-contain" />
                </button>
              </div>
              <div
                v-if="task.activity || task.reward"
                :class="props.mode === 'pc' ? 'text-base leading-[19px]' : 'text-[10px] leading-3'"
                class="flex items-center gap-4 font-[400] text-text-1"
              >
                <span v-if="task.activity" class="flex items-center gap-1">
                  <img
                    :src="taskActivityLockedImage"
                    alt=""
                    class="inline-block rounded-full"
                    :class="props.mode === 'pc' ? 'h-5 w-[17px]' : 'h-3.5 w-3'"
                  />
                  {{ task.activity }}</span
                >
                <span v-if="task.reward" class="flex items-center gap-1">
                  <img
                    :src="taskActivityrewardImage"
                    alt=""
                    class="inline-block rounded-full"
                    :class="props.mode === 'pc' ? 'h-5 w-[17px]' : 'h-3.5 w-3'"
                  />
                  {{
                    `${task.rewardUsesCurrency ? currentCurrencySymbol : ''}${task.reward}`
                  }}</span
                >
              </div>
              <div
                v-if="task.progress !== undefined"
                class="flex items-center"
                :class="props.mode === 'pc' ? 'gap-4' : 'gap-2'"
              >
                <span
                  class="relative overflow-hidden rounded-full bg-theme-3"
                  :class="
                    props.mode === 'pc'
                      ? 'h-2 w-full lg:max-w-[212px]'
                      : 'h-[5px] w-[150px] shrink-0'
                  "
                >
                  <i
                    class="absolute inset-y-0 left-0 rounded-full bg-theme-primary"
                    :style="{ width: `${task.progress}%` }"
                  ></i>
                </span>
                <span
                  :class="
                    props.mode === 'pc'
                      ? 'text-sm leading-5 max-lg:min-w-9 max-lg:shrink-0'
                      : 'text-[10px] leading-3'
                  "
                  class="font-[400] text-text-2"
                  >{{ `${task.progress}%` }}</span
                >
              </div>
            </div>

            <!-- 根据任务状态展示前往任务、领取、已完成、待结算或已过期按钮；领取与跳转逻辑后续接入。 -->
            <button
              type="button"
              class="relative flex shrink-0 items-center justify-center overflow-visible font-[500]"
              :class="[
                props.mode === 'pc'
                  ? 'h-[43px] w-28 rounded-[12px] text-base leading-[19px]'
                  : 'h-[30px] w-20 rounded-lg text-xs leading-[15px]',
                getTaskActionButtonClass(task.action, props.claimRestricted)
              ]"
              :disabled="isTaskActionDisabled(task)"
              @click="handleTaskAction(task, $event)"
            >
              <span
                v-if="isTaskClaimLoading(task)"
                class="size-4 animate-spin rounded-full border-2 border-text-4/30 border-t-text-4"
                :aria-label="t('taskCenter.loading')"
              ></span>
              <span v-else class="whitespace-nowrap">{{ taskActionText[task.action] }}</span>

              <!-- 前往任务状态在按钮右上角显示待完成提示。 -->
              <span
                v-if="task.action === 'go-to-task'"
                aria-hidden="true"
                class="absolute rounded-full bg-secondary-2"
                :class="
                  props.mode === 'pc'
                    ? '-right-0.5 -top-[2.5px] z-[1] size-3'
                    : '-right-0.5 -top-0.5 z-[2] size-2'
                "
              ></span>
            </button>
          </article>
        </template>
      </section>
    </SkeletonTransition>
  </section>

  <!-- H5 固定底部操作区域，内容区预留 110px 防止任务列表被遮挡。 -->
  <H5BottomAnchor v-if="props.mode === 'mobile' && props.tasks.length > 0" elevated>
    <footer
      class="box-border flex h-[90px] w-full flex-col items-center gap-[13px] bg-bg-1 px-3.5 pb-[30px] pt-5 font-inter"
    >
      <button
        type="button"
        class="flex h-10 w-full shrink-0 items-center justify-center rounded-lg"
        :class="getTaskActionButtonClass('claim', props.claimRestricted)"
        :disabled="props.claimAllLoading || props.claimActionsDisabled"
        @click="$emit('claim-all')"
      >
        <span
          class="flex h-[17px] min-w-[61px] items-center justify-center text-center text-[14px] font-[700] leading-[17px]"
        >
          <span
            v-if="props.claimAllLoading"
            class="size-4 animate-spin rounded-full border-2 border-text-4/30 border-t-text-4"
            :aria-label="t('taskCenter.loading')"
          ></span>
          <template v-else>{{ t('taskCenter.claimAll') }}</template>
        </span>
      </button>
    </footer>
  </H5BottomAnchor>
</template>

<script setup lang="ts">
import SkeletonBlock from '@/components/common/SkeletonBlock.vue'
import SkeletonTransition, { vSkeletonGroup } from '@/components/common/SkeletonTransition.vue'
import H5BottomAnchor from '@/components/common/H5BottomAnchor.vue'
import ThemedEmptyState from '@/components/common/ThemedEmptyState.vue'
import { useDisplayCurrency } from '@/composables/useDisplayCurrency'
import defaultImgDark from '@/static/img/explore/default.png'
import defaultImgLight from '@/static/img/explore/default_white.png'
import taskChestCloseImage from '@/static/img/task/activity-chest-locked.png'
import taskChestOpenImage from '@/static/img/task/activity-chest-open.png'
import taskActivityActiveImage from '@/static/img/task/activity-icon-active.png'
import taskActivityLockedImage from '@/static/img/task/activity-icon-locked.png'
import taskActivityrewardImage from '@/static/img/task/activity-icon-reward.png'
import taskInfoImage from '@/static/img/task/task-info.png'
import newSideIcons from '@/static/svg/side/newIcon'
import { getCurrencySymbol } from '@/utils/locale'
import { globalShowToast } from '@/utils/toast'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { getTaskActionButtonClass } from '../shared'
import type {
  TaskActionState,
  TaskActivityData,
  TaskActivityNode,
  TaskOverviewData,
  TaskTabItem,
  TaskTabKey,
  TaskViewItem
} from '../shared'

interface Props {
  mode: 'mobile' | 'pc'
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
const { currentCurrencyCode } = useDisplayCurrency()

/** 保存活动度节点横向滚动容器，用于支持桌面鼠标拖拽。 */
const activityNodesViewport = ref<HTMLElement | null>(null)

/** 保存当前鼠标拖拽起点，避免影响 H5 原生触摸横滑。 */
let activityNodesPointerId: number | null = null
let activityNodesStartX = 0
let activityNodesStartScrollLeft = 0
let shouldSuppressActivityNodeClick = false

/** 根据当前账户币种获取项目统一的货币符号。 */
const currentCurrencySymbol = computed(() => getCurrencySymbol(currentCurrencyCode.value))

/** 根据内部状态取得当前语言对应的任务按钮文案。 */
const taskActionText = computed<Record<TaskActionState, string>>(() => ({
  'go-to-task': t('taskCenter.goToTask'),
  claim: t('taskCenter.claimNow'),
  completed: t('taskCenter.completed'),
  'wait-settle': t('taskCenter.waitSettle'),
  expired: t('taskCenter.expired')
}))

/** 根据宝箱操作语义键取得当前语言的展示文案。 */
const activityChestActionText = computed<Record<TaskActivityNode['action'], string>>(() => ({
  claimed: t('taskCenter.activityChestActions.claimed'),
  claim: t('taskCenter.activityChestActions.claim'),
  open: t('taskCenter.activityChestActions.open')
}))

const emit = defineEmits<{
  'tab-click': [value: TaskTabKey]
  'open-task-info': [task: TaskViewItem]
  'go-task': [task: TaskViewItem, event: MouseEvent]
  claim: [task: TaskViewItem]
  'claim-all': []
  'claim-activity-chest': [node: TaskActivityNode]
}>()

/** 判断指定任务是否正在请求领取接口。 */
const isTaskClaimLoading = (task: TaskViewItem) => props.claimingTaskIds.includes(task.id)

/** 已结束任务始终禁用；领取请求期间禁用所有可领取任务，防止重复提交。 */
const isTaskActionDisabled = (task: TaskViewItem) =>
  ['completed', 'wait-settle', 'expired'].includes(task.action) ||
  (task.action === 'claim' && props.claimActionsDisabled)

/** 判断指定活动度宝箱是否正在调用领取接口。 */
const isActivityChestClaimLoading = (node: TaskActivityNode) =>
  props.activityClaimingValue === String(node.activityValue)

/** 活动度宝箱领取期间禁用全部可领取节点，避免并发重复领取。 */
const isActivityChestClaimDisabled = computed(() => Boolean(props.activityClaimingValue))

/** 按当前任务操作状态分别上抛跳转或领取事件。 */
const handleTaskAction = (task: TaskViewItem, event: MouseEvent) => {
  if (task.action === 'go-to-task') {
    emit('go-task', task, event)
    return
  }

  if (task.action === 'claim') {
    emit('claim', task)
  }
}

/** 展示当前宝箱对应的奖金金额与提款流水要求。 */
const handleOpenActivityChestTip = (node: TaskActivityNode) => {
  if (props.claimRestricted) {
    globalShowToast({ message: t('common.trialAccountActivityNotSupported'), type: 'fail' })
    return
  }

  globalShowToast({
    message: t('taskCenter.activityChestTip', {
      bonus: node.bonusAmount ?? '0',
      multiple: node.betMultiple ?? '0'
    })
  })
}

/** 根据端类型和节点数量判断是否需要横向滚动。 */
const isActivityNodeScrollable = computed(() => {
  const nodeCount = props.activity?.nodes.length ?? 0
  return props.mode === 'pc' ? nodeCount > 7 : nodeCount > 5
})

/** 任务节点中的按钮必须优先响应点击，不参与横向拖拽手势。 */
const isActivityNodeInteractiveTarget = (target: EventTarget | null) => {
  return target instanceof Element && Boolean(target.closest('button, a, input, select, textarea'))
}

/** 鼠标按下时记录横向滚动起点；触摸设备继续交给浏览器原生手势处理。 */
const handleActivityNodesPointerDown = (event: PointerEvent) => {
  if (event.pointerType !== 'mouse' || !isActivityNodeScrollable.value) {
    return
  }

  // 先清除上一次拖拽留下的拦截状态；宝箱和领取按钮不应被拖拽逻辑抢走点击。
  shouldSuppressActivityNodeClick = false
  if (isActivityNodeInteractiveTarget(event.target)) {
    return
  }

  const viewport = event.currentTarget as HTMLElement
  activityNodesPointerId = event.pointerId
  activityNodesStartX = event.clientX
  activityNodesStartScrollLeft = viewport.scrollLeft
  viewport.setPointerCapture(event.pointerId)
}

/** 鼠标移动超过最小距离时同步更新横向滚动位置。 */
const handleActivityNodesPointerMove = (event: PointerEvent) => {
  if (activityNodesPointerId !== event.pointerId) {
    return
  }

  const distance = event.clientX - activityNodesStartX
  if (Math.abs(distance) > 3) {
    shouldSuppressActivityNodeClick = true
  }

  const viewport = event.currentTarget as HTMLElement
  viewport.scrollLeft = activityNodesStartScrollLeft - distance
}

/** 鼠标松开或取消时释放拖拽状态。 */
const handleActivityNodesPointerUp = (event: PointerEvent) => {
  if (activityNodesPointerId !== event.pointerId) {
    return
  }

  const viewport = event.currentTarget as HTMLElement
  if (viewport.hasPointerCapture(event.pointerId)) {
    viewport.releasePointerCapture(event.pointerId)
  }
  activityNodesPointerId = null
}

/** 拖拽结束后阻止一次节点点击，避免误触发宝箱查看或领取。 */
const handleActivityNodesClick = (event: MouseEvent) => {
  if (!shouldSuppressActivityNodeClick) {
    return
  }

  event.preventDefault()
  event.stopPropagation()
  shouldSuppressActivityNodeClick = false
}

/** PC 一屏最多展示七档，第八档开始以横向滑动形式显示。 */
const isPcActivityNodeScrollable = computed(
  () => props.mode === 'pc' && (props.activity?.nodes.length ?? 0) > 7
)

/** 计算 PC 横向滑动内容宽度，保留第八个节点供用户继续滑动查看。 */
const activityNodesMinWidth = computed(() => {
  return `${(props.activity?.nodes.length ?? 0) * 132 + 56}px`
})
</script>
