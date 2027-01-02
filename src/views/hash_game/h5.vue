<template>
  <div
    class="inset-0 z-[60] h-screen bg-bg-1 text-text-1"
    :class="iosInnerDrawer ? 'absolute' : 'fixed overflow-hidden'"
    style="height: 100dvh"
    @keydown.esc.stop.prevent="handleEscape"
    @pointerdown.capture="handleOutsidePointerDown"
  >
    <div class="relative w-full h-full flex flex-col">
      <header
        class="relative w-full h-[49px] shrink-0 z-[22] flex items-center justify-between bg-bg-2 px-[14px] gap-[10px]"
      >
        <button
          type="button"
          class="flex items-center justify-center w-[33px] h-[33px] bg-opacity-6 rounded-[8px]"
          :aria-label="t('hashGame.back')"
          @click="handleBack"
        >
          <ArrowLeftIcon class="w-3.5 h-3.5 text-icon-1" />
        </button>

        <button
          ref="periodTriggerRef"
          type="button"
          class="flex flex-1 min-w-0 flex-col gap-[1px] text-left"
          :aria-expanded="periodsOpen"
          aria-controls="hash-game-periods"
          @click="periodsOpen = !periodsOpen"
        >
          <span
            ref="gameTitleRef"
            class="flex w-full min-w-0 items-center gap-[3px] whitespace-nowrap text-[16px] font-bold text-text-1"
            ><span ref="gameTitleTextRef" class="min-w-0 truncate">{{ hashGameName }}</span
            ><ArrowDownIcon
              class="min-w-[10px] max-w-[10px] min-h-[10px] max-h-[10px] shrink-0 text-icon-1"
            />
          </span>
          <span class="flex items-center gap-[2px] whitespace-nowrap text-[11px] text-text-2">
            <i class="size-1.5 rounded-full bg-theme-primary" />{{ round.online }}
            {{ t('hashGame.online') }}
          </span>
        </button>

        <div
          class="flex h-[33px] max-w-[149px] w-full items-center gap-1 rounded-[8px] border border-opacity-10 bg-opacity-6 px-[3px] py-[2px]"
        >
          <button
            type="button"
            class="flex min-w-0 flex-1 items-center gap-[4px] text-left"
            :aria-label="t('hashGame.selectCurrency')"
            @click="openCurrencyPopup"
          >
            <img
              :src="currentCurrencyIcon"
              :alt="currentCurrencyCode"
              class="size-5 shrink-0 object-contain"
            />
            <span class="truncate text-[14px] font-[700] text-text-1">{{
              currentCompactBalanceText
            }}</span>
          </button>
          <button
            type="button"
            class="btn-primary flex size-[26px] shrink-0 items-center justify-center rounded-[8px]"
            :disabled="isRefreshingBalance"
            :aria-label="t('hashGame.refreshBalance')"
            :aria-busy="isRefreshingBalance"
            @click.stop="refreshBalance"
          >
            <RefreshIcon
              class="w-[14px] h-[14px] text-icon-4"
              :class="{ 'animate-spin': isRefreshingBalance }"
            />
          </button>
        </div>
        <button
          type="button"
          ref="recordsTriggerRef"
          class="flex size-[33px] items-center justify-center rounded-lg bg-opacity-6"
          :aria-label="t('hashGame.records')"
          :aria-expanded="recordsMenuOpen"
          aria-controls="hash-game-records-menu"
          @click.stop="recordsMenuOpen = !recordsMenuOpen"
        >
          <RecordsIcon class="w-[14px] h-[14px] text-icon-1" />
        </button>

        <!-- 投注记录和游戏规则弹窗 -->
        <Transition name="records-menu">
          <section
            v-if="recordsMenuOpen"
            id="hash-game-records-menu"
            ref="recordsMenuRef"
            class="absolute right-[12px] top-full z-[30] mt-[0px] p-[18px] overflow-hidden rounded-[10px] border border-opacity-10 bg-bg-3"
            :aria-label="t('hashGame.recordsMenu')"
            @pointerdown.stop
          >
            <button
              type="button"
              class="flex w-full items-center gap-[6px] text-left text-[14px] text-text-1 mb-[18px]"
              @click="openRecentBets"
            >
              <RecentIcon class="size-[17px] text-icon-1" />
              <span>{{ t('hashGame.recentBets') }}</span>
            </button>
            <button
              type="button"
              class="flex w-full items-center gap-[6px] text-left text-[14px] text-text-1"
              @click="openGameRules"
            >
              <RulesIcon class="size-[17px] text-icon-1" />
              <span>{{ t('hashGame.gameRules') }}</span>
            </button>
          </section>
        </Transition>
      </header>

      <!-- 展开游戏类型 -->
      <div class="absolute inset-x-0 top-[48px] z-[21]">
        <Transition name="fade-accordion">
          <section
            v-if="periodsOpen"
            ref="periodMenuRef"
            id="hash-game-periods"
            class="overflow-hidden rounded-b-[12px] bg-bg-2"
            :aria-label="t('hashGame.games')"
          >
            <div class="p-3">
              <h2 class="relative mb-2.5 text-base font-bold text-text-1 pl-[7px]">
                <span
                  class="absolute left-0 top-1/2 -translate-y-1/2 z-[22] w-[2px] h-[14px] bg-theme-primary"
                ></span>
                {{ t('hashGame.games') }}
              </h2>
              <div class="grid grid-cols-2 gap-[5px] gap-y-[8px]">
                <button
                  v-for="game in hashGames"
                  :key="game.gameCode"
                  type="button"
                  class="rounded-[8px] px-[12px] py-[9px] text-[13px]"
                  :class="
                    game.gameCode === selectedHashGameCode
                      ? 'bg-theme-3 text-theme-primary'
                      : 'bg-bg-3 text-text-2'
                  "
                  :aria-pressed="game.gameCode === selectedHashGameCode"
                  @click="selectHashGame(game.gameCode)"
                >
                  {{ game.gameName }}
                </button>
              </div>
              <button
                type="button"
                class="mt-[12px] flex w-full items-center justify-center text-xs text-theme-primary"
                @click="periodsOpen = false"
              >
                {{ t('hashGame.collapse')
                }}<CollapseIcon class="w-[8px] h-[8px] text-theme-primary ml-[4px]" />
              </button>
            </div>
          </section>
        </Transition>
      </div>

      <!-- 聊天打开时，滚动区在投注栏上方结束，避免消息滚到投注栏后面。 -->
      <main
        ref="gameListRef"
        data-ios-native-scroll
        :data-ios-drawer-list="iosInnerDrawer && chatVisible ? '' : undefined"
        :class="{ isolate: iosInnerDrawer }"
        class="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain px-3 pt-3"
      >
        <!-- 上期区块和当前区块 -->
        <section
          class="shrink-0 flex flex-col rounded-[8px] bg-bg-2 px-[10px] pb-[10px] pt-[18px]"
          :aria-label="t('hashGame.currentBlock')"
        >
          <div class="flex items-center justify-between">
            <div class="flex min-w-0 flex-1 flex-col items-center gap-[6px]">
              <span class="text-[13px] text-text-1">{{ t('hashGame.lastBlock') }}</span>
              <div class="flex items-center justify-center gap-[4px]">
                <span class="text-[18px] font-bold text-text-1 border-b border-text-1">{{
                  round.lastBlock
                }}</span>
                <a
                  v-if="round.explorerUrl"
                  :href="round.explorerUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="rounded-[3px] px-[4px] py-[1px] bg-theme-primary text-[10px] text-text-4"
                  >{{ t('hashGame.verify') }}</a
                >
              </div>
            </div>

            <RoundCountdown
              class="mx-[5px] size-[42px] text-[20px]"
              :countdown="round.countdown"
              :progress="round.progress"
              :drawing="round.drawing"
            />

            <div class="flex min-w-0 flex-1 flex-col items-center gap-[6px] text-secondary-10">
              <span class="text-[13px]">{{ t('hashGame.currentBlock') }}</span>
              <span class="text-[18px] font-[700] border-b border-secondary-10">{{
                round.currentBlock
              }}</span>
            </div>
          </div>

          <!-- 指向箭头 -->
          <div class="flex mt-[6px] mb-[8px] min-w-0 items-center">
            <ResultArrowIcon class="ml-[40px] h-[20px] w-[16px] text-theme-primary" />
            <span class="whitespace-nowrap text-[13px] text-text-2"
              >{{ hashParts.before }}<span class="text-theme-primary">{{ hashParts.digit }}</span
              >{{ hashParts.after }}</span
            >
            <span
              v-if="roundOutcome"
              class="mx-[10px] whitespace-nowrap text-[13px] text-theme-primary"
            >
              ({{ roundOutcome }})
            </span>
            <button
              type="button"
              class="flex items-center whitespace-nowrap text-[13px] text-theme-primary"
              @click="openRecords"
            >
              {{ t('hashGame.history') }}
              <HistoryArrowIcon class="w-[14px] h-[14px] text-theme-primary" />
            </button>
            <button
              type="button"
              class="ml-auto flex items-center gap-[4px] whitespace-nowrap text-[11px] text-text-2"
              :aria-expanded="roadmapVisible"
              aria-controls="hash-game-roadmap"
              @click="roadmapVisible = !roadmapVisible"
            >
              {{ t(roadmapVisible ? 'hashGame.hide' : 'hashGame.show') }}
              <HideArrowIcon
                class="w-[8px] h-[8px] text-icon-2 transition-transform duration-200 motion-reduce:transition-none"
                :class="{ 'rotate-180': !roadmapVisible }"
              />
            </button>
          </div>

          <!-- 大小单双 -->
          <Transition name="fade-accordion">
            <div v-if="roadmapVisible" id="hash-game-roadmap">
              <div class="mb-[10px] flex min-w-0 items-center gap-[10px]">
                <div
                  v-if="roadmapModes.length > 1"
                  class="flex shrink-0 rounded-full bg-bg-1 p-[2px]"
                  role="group"
                  :aria-label="t('hashGame.history')"
                >
                  <button
                    v-for="mode in roadmapModes"
                    :key="mode"
                    type="button"
                    class="whitespace-nowrap rounded-[12px] px-[10px] py-[5px] text-[11px]"
                    :class="roadmapMode === mode ? 'bg-bg-2 text-text-1' : 'text-text-3'"
                    :aria-pressed="roadmapMode === mode"
                    @click="roadmapMode = mode"
                  >
                    {{ t(mode === 'size' ? 'hashGame.bigSmall' : 'hashGame.oddEven') }}
                  </button>
                </div>
                <div class="flex items-center gap-[7px]">
                  <span
                    v-for="entry in roadmap.counts"
                    :key="entry.key"
                    class="flex items-center gap-[3px] text-[12px] font-[500] text-text-2"
                  >
                    <i
                      class="flex size-[18px] shrink-0 items-center justify-center rounded-full text-[11px] not-italic text-text-1"
                      :style="{ background: entry.color }"
                      >{{ entry.label }}</i
                    >{{ entry.count }}
                  </span>
                </div>
                <span class="ml-auto min-w-0 whitespace-nowrap text-[11px] text-secondary-8">{{
                  roadmap.streak
                }}</span>
              </div>
              <div
                v-if="roadmap.columns.length"
                ref="roadmapViewport"
                class="overflow-x-auto overscroll-x-contain"
                tabindex="0"
                :aria-label="t('hashGame.history')"
              >
                <div class="flex w-max gap-[5px]">
                  <div
                    v-for="(column, columnIndex) in roadmap.columns"
                    :key="columnIndex"
                    class="grid gap-[5px]"
                  >
                    <span
                      v-for="(cell, rowIndex) in column"
                      :key="rowIndex"
                      class="flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] text-text-1"
                      :class="{ invisible: !cell }"
                      :style="{ background: cell?.color }"
                      :aria-hidden="!cell"
                      >{{ cell?.label }}</span
                    >
                  </div>
                </div>
              </div>
              <p
                v-else-if="roadmap.emptyMessage"
                class="py-2 text-center text-xs text-text-3"
                role="status"
              >
                {{ roadmap.emptyMessage }}
              </p>
            </div>
          </Transition>
        </section>

        <!-- 哈希投注 -->
        <section
          class="mt-3"
          :class="[
            expandedBetGrid ? 'flex flex-1 flex-col' : 'shrink-0',
            { 'mb-[10px]': chatVisible }
          ]"
          :aria-label="t('hashGame.betting')"
        >
          <div
            class="flex shrink-0 items-center gap-2"
            :class="expandedBetGrid ? 'mb-2.5' : 'mb-1.5'"
          >
            <h1 class="flex min-w-0 items-center gap-[5px] text-xs font-bold text-text-1">
              <img :src="fairnessIcon" alt="" class="size-[14px] shrink-0" />
              <span class="truncate">{{ t('hashGame.fairness') }}</span>
            </h1>
            <div class="ml-auto flex shrink-0 items-center gap-2">
              <button
                v-for="sound in soundButtons"
                :key="sound.type"
                type="button"
                class="grid size-[27px] place-items-center rounded-[8px] bg-bg-4"
                :aria-label="
                  t(sound.type === 'background' ? 'hashGame.backgroundMusic' : 'hashGame.gameSound')
                "
                :aria-pressed="sound.type === 'background' ? backgroundMusicEnabled : musicEnabled"
                @click="sound.type === 'background' ? toggleBackgroundMusic() : toggleMusic()"
              >
                <img
                  :src="
                    sound.type === 'background'
                      ? backgroundMusicEnabled
                        ? backgroundMusicOnIcon
                        : backgroundMusicOffIcon
                      : musicEnabled
                        ? musicOnIcon
                        : musicOffIcon
                  "
                  alt=""
                  class="size-[15px]"
                />
              </button>
              <button
                type="button"
                class="grid size-[27px] place-items-center rounded-[8px] bg-bg-4"
                :aria-label="t(chatVisible ? 'hashGame.chat' : 'chatPublic.fullscreen')"
                :aria-expanded="!chatVisible"
                @click="chatVisible = !chatVisible"
              >
                <img
                  :src="chatVisible ? showChatIcon : expandBetsIcon"
                  :class="{ '-scale-x-100': !chatVisible }"
                  alt=""
                  class="size-[15px]"
                />
              </button>
            </div>
          </div>
          <div
            ref="betGridRef"
            class="grid"
            :class="[
              expandedBetGrid
                ? 'flex-1 grid-cols-2 grid-rows-[repeat(2,minmax(min-content,1fr))] gap-2.5'
                : compactFourBetGrid
                  ? 'gap-[6.33px] [container-type:inline-size]'
                  : 'gap-[7px]',
              { '[--chip-offset-y:10px]': betOptions.length === 1 || betOptions.length === 2 }
            ]"
            :style="expandedBetGrid ? undefined : betGridStyle"
          >
            <button
              v-for="option in betOptions"
              :key="option.key"
              :data-bet-option="option.key"
              type="button"
              class="relative flex min-w-0 flex-col rounded-[8px] border border-solid bg-bg-2 px-1.5"
              :class="[
                hasBetHighlight(option.key) ? 'border-theme-primary' : 'border-input-1',
                drawHighlight === 'lucky'
                  ? 'min-h-[77px] justify-center gap-1.5 py-2'
                  : expandedBetGrid
                    ? 'justify-center gap-[15px] py-2'
                    : compactBetCards
                      ? 'min-h-[64px] justify-between gap-1 pb-2 pt-1.5 font-inter'
                      : 'justify-between gap-1.5 pb-2 pt-1.5',
                drawHighlight === 'lucky' || expandedBetGrid || twoBetOptions
                  ? 'items-center'
                  : 'items-start'
              ]"
              :style="{
                '--bet-color':
                  fourBetOptions || twoBetOptions
                    ? (betCardPalette[option.key]?.color ?? option.color)
                    : option.color,
                '--bet-progress-border': compactBetCards
                  ? betCardPalette[option.key]?.progressBorder
                  : undefined
              }"
              :aria-pressed="hasBetAmount(option.key)"
              :disabled="!canAddBetChip"
              @click="selectBet(option.key)"
            >
              <!-- 只高亮本轮命中的选项，区块号变化时重新播放动画。 -->
              <HashBetResultGlow
                v-if="betResultFlash?.options.includes(option.key)"
                :key="betResultFlash.anchorBlockNum"
              />
              <span
                class="absolute grid place-items-center rounded-full border bg-bg-3 font-semibold leading-none text-text-1"
                :class="[
                  expandedBetGrid ? 'right-2 top-2' : 'right-[3px] top-[3px]',
                  compactBetCards ? 'size-[21.33px] border-[0.5px]' : 'size-[21px] tracking-tight',
                  compactBetCards && option.progress === 100
                    ? 'text-[8px] tracking-tighter'
                    : 'text-[9px]'
                ]"
                :style="{
                  borderColor:
                    'var(--bet-progress-border, color-mix(in srgb, var(--bet-color) 35%, transparent))',
                  backgroundImage: `conic-gradient(
                    color-mix(in srgb, var(--bet-color) 50%, transparent) ${option.progress}%,
                    transparent 0
                  )`
                }"
                >{{ option.progress }}%</span
              >
              <!-- 随筹码堆叠高度上移金额标签，避免遮住筹码。 -->
              <span
                v-if="hasBetAmount(option.key)"
                class="absolute right-[4px] z-[2] flex items-center justify-center rounded-[12px] bg-theme-primary px-[8px] text-[12px] font-[500] text-text-4"
                :style="{
                  top: `calc(48% + var(--chip-offset-y, 0px) - 14px - ${getChipStackOffset(option.key)}px)`
                }"
              >
                {{ betTotals[option.key] }}
              </span>
              <span
                class="pointer-events-none absolute right-[5px] top-[calc(48%+var(--chip-offset-y,0px))] z-[1] size-[25px] text-[9px]"
                data-chip-stack
                aria-hidden="true"
              >
                <span
                  v-for="(chip, layer) in landedChips[option.key] || []"
                  :key="chip.id"
                  class="absolute inset-0"
                  :style="{
                    transform: `translateY(${-layer * chipStackStep}px)`,
                    zIndex: layer + 1
                  }"
                >
                  <BetChip :amount="chip.amount" :color="chip.color" />
                </span>
              </span>
              <span
                class="flex w-full min-w-0 flex-col leading-tight"
                :class="
                  drawHighlight === 'lucky'
                    ? 'items-center gap-[3px] px-6 text-center'
                    : expandedBetGrid
                      ? 'items-center gap-0.5 text-center'
                      : twoBetOptions
                        ? 'items-center px-[19px] text-center'
                        : compactFourBetGrid
                          ? 'items-start pr-[19px] text-left'
                          : 'items-start pr-[21px] text-left'
                "
              >
                <!-- 幸运哈希只有一个投注入口，标题和赔率按 H5 设计居中。 -->
                <img
                  v-if="drawHighlight === 'lucky'"
                  :src="luckyHashTitle"
                  :alt="hashGameName"
                  class="w-[157px] max-w-full"
                />
                <strong
                  v-else
                  class="max-w-full font-bold text-[color:var(--bet-color)]"
                  :class="[
                    expandedBetGrid
                      ? 'break-words text-[27px]'
                      : compactFourBetGrid
                        ? 'truncate text-[clamp(12px,4.56cqw,16px)] leading-[19px]'
                        : twoBetOptions
                          ? 'truncate text-base leading-[19px]'
                          : 'break-words text-base'
                  ]"
                  >{{ option.label }}</strong
                >
                <span
                  :class="[
                    expandedBetGrid ? 'text-base font-bold' : 'text-[11px] font-medium',
                    { 'leading-[13px]': compactBetCards },
                    hasBetAmount(option.key) ? 'text-text-1' : 'text-text-2'
                  ]"
                  >{{ option.odds }}</span
                >
              </span>
              <span
                class="flex max-w-full items-center"
                :class="[
                  expandedBetGrid
                    ? 'gap-[15px] text-[14px]'
                    : compactBetCards
                      ? 'gap-[5px] text-[10px] leading-[12px]'
                      : 'gap-1 text-[10px]',
                  hasBetAmount(option.key) ? 'text-text-1' : 'text-text-3'
                ]"
              >
                <span class="flex min-w-0 max-w-[45%] shrink-0 items-center gap-0.5">
                  <img
                    :src="expandedBetGrid ? expandedPeopleIcon : peopleIcon"
                    :class="expandedBetGrid ? 'size-[14px]' : 'size-[10px]'"
                    alt=""
                    class="shrink-0"
                  />
                  <span class="truncate">{{ option.people }}</span>
                </span>
                <span class="flex min-w-0 items-center gap-0.5">
                  <img
                    :src="expandedBetGrid ? expandedAmountIcon : amountIcon"
                    :class="expandedBetGrid ? 'size-[14px]' : 'size-[10px]'"
                    alt=""
                    class="shrink-0"
                  />
                  <span class="truncate" :title="compactBetCards ? option.amount : undefined">
                    {{ compactBetCards ? formatCompactBetAmount(option.amount) : option.amount }}
                  </span>
                </span>
              </span>
            </button>
          </div>
        </section>

        <!-- 聊天区填满剩余空间，短屏仍可通过页面滚动查看消息。 -->
        <div v-if="!expandedBetGrid" class="relative mt-2 min-h-[min(72px,25%)] flex-1">
          <div v-if="!chatVisible" class="absolute inset-0">
            <HashGameChat
              :key="selectedHashGameCode"
              :messages="chatMessages"
              :draw-modes="roadmapModes"
              :draw-highlight="drawHighlight"
              :scroll-request="chatScrollRequest"
              :played-join-batches="playedJoinBatches"
              @join-start="playedJoinBatches.add($event)"
            />
          </div>
        </div>
      </main>
      <!-- 底部筹码栏和投注操作区，底部留出设备安全区。 -->
      <footer
        :class="{ 'relative touch-pan-x': iosInnerDrawer }"
        class="shrink-0 rounded-t-[13px] bg-bg-2 px-[12px] pt-[11px] pb-[calc(12px+env(safe-area-inset-bottom,0px))]"
      >
        <div v-if="availableChips.length" class="mb-[12px] flex items-center gap-[7px]">
          <div
            ref="chipTrackRef"
            class="scrollbar-none flex h-[45px] min-w-0 flex-1 touch-pan-x select-none items-center gap-[5px] overflow-x-auto overflow-y-hidden overscroll-x-contain"
            role="group"
            :aria-label="t('hashGame.chipSettings')"
          >
            <button
              v-for="chip in chipOptions"
              :key="chip.id"
              :data-chip-value="chip.value"
              data-scroll-center
              type="button"
              class="grid size-[45px] shrink-0 place-items-center rounded-full opacity-70 transition-opacity duration-[180ms] aria-pressed:opacity-100 aria-pressed:outline aria-pressed:outline-1 aria-pressed:-outline-offset-1 aria-pressed:outline-theme-primary motion-reduce:transition-none"
              :aria-label="String(chip.value)"
              :aria-pressed="activeChipId === chip.id"
              @click="chooseChip(chip.id)"
            >
              <ChipFace :color="chip.color" :value="chip.value" class="size-[37px] text-[14px]" />
            </button>
          </div>
          <button
            type="button"
            class="relative grid h-[40px] w-[16px] shrink-0 place-items-center rounded-[4px] bg-bg-3"
            :aria-label="t('hashGame.chipSettings')"
            :aria-expanded="chipSettingsOpen"
            :aria-controls="chipSettingsOpen ? 'hash-chip-settings' : undefined"
            aria-haspopup="dialog"
            @click="openChipSettings"
          >
            <img :src="chipSettingsArrow" alt="" class="absolute max-w-none scale-[0.333333]" />
          </button>
        </div>
        <div class="flex items-center justify-between">
          <button
            type="button"
            class="flex h-[34px] shrink-0 items-center justify-center rounded-[8px] px-[9px] bg-bg-3 mr-[10px]"
            :aria-label="t('hashGame.chat')"
            :aria-pressed="!chatVisible"
            @click="openChatComposer"
          >
            <ChatIcon class="w-[16px] h-[16px] text-icon-2" />
          </button>
          <div class="flex w-full items-center gap-[7px]">
            <button
              type="button"
              class="flex h-[34px] flex-1 items-center justify-center gap-[5px] rounded-[8px] bg-bg-3 text-xs font-[500] text-text-1 disabled:opacity-50"
              :disabled="!canCancelBet"
              @click="cancelBet"
            >
              <CancelIcon class="size-[14px] text-icon-2" />{{ t('hashGame.cancel') }}
            </button>
            <button
              type="button"
              class="flex h-[34px] flex-1 items-center justify-center gap-[5px] rounded-[8px] bg-bg-3 text-xs font-[500] text-text-1 disabled:opacity-50"
              :disabled="!canRepeatBet"
              @click="repeatBets"
            >
              <RepeatIcon class="size-[14px] text-icon-2" />{{ t('hashGame.repeat') }}
            </button>
            <button
              v-if="!quickBetEnabled"
              type="button"
              :disabled="!canConfirmBet"
              class="flex h-[34px] flex-1 items-center justify-center gap-[5px] rounded-[8px] bg-bg-3 text-xs font-[500] text-text-1 disabled:opacity-50"
              @click="confirmBets"
            >
              <ConfirmIcon class="size-[14px] text-icon-2" />{{ t('hashGame.confirmBet') }}
            </button>
          </div>
          <button
            type="button"
            ref="quickBetTriggerRef"
            class="flex h-[34px] shrink-0 items-center justify-center rounded-[8px] px-[9px] bg-bg-3 ml-[10px]"
            :aria-label="t('hashGame.quickBet')"
            :aria-expanded="quickBetPopupOpen"
            aria-controls="hash-game-quick-bet-popup"
            @click.stop="toggleQuickBetPopup"
          >
            <SettingsIcon class="size-[16px] text-icon-2" />
          </button>
        </div>
      </footer>
    </div>

    <!-- 快捷投注弹窗 -->
    <Teleport to="body">
      <Transition name="bottom-sheet">
        <div
          v-if="quickBetPopupOpen"
          id="hash-game-quick-bet-popup"
          ref="quickBetPopupRef"
          class="fixed inset-x-[11px] bottom-[64px] z-[1100]"
          @keydown.esc.stop.prevent="closeQuickBetPopup"
        >
          <QuickBetPopupContent
            variant="h5"
            :enabled="quickBetEnabled"
            class="bottom-sheet-panel"
            @toggle="toggleQuickBet"
          />
        </div>
      </Transition>
    </Teleport>

    <!-- 选择货币 -->
    <CurrencyPopup
      v-model:visible="currencyPopupOpen"
      :selected-currency="currentCurrencyCode"
      :options="currencyOptions"
      @select="selectCurrency"
    />

    <!-- 投注记录弹窗 -->
    <RecentBetsPopup
      v-model:visible="recentBetsOpen"
      :game-code="selectedHashGameCode"
      :currency-code="currentCurrencyCode"
      :currency-icon="currentCurrencyIcon"
      :bets="recentBets"
      :summary="recentBetSummary"
    />

    <!-- 历史投注 -->
    <HistoryPopup v-model:visible="historyPopupOpen" :records="historyRecords" />

    <!-- 按币种逐条展示结算提示。 -->
    <HashSettlementPopup
      :notice="currentSettlement"
      :sound-enabled="musicEnabled"
      @dismiss="dismissSettlement"
    />

    <!-- H5 表情弹窗由 ChatIcon 打开。 -->
    <HashH5ChatComposerPopup
      :visible="chatComposerOpen"
      :disabled="chatSendBusy || !chatEmojiEnabled"
      @close="chatComposerOpen = false"
      @send="sendChatMessage"
    />

    <ChipSettingsPopup :page="props.page" />

    <!-- 飞筹码动画 -->
    <Teleport to="body">
      <FlyingChip
        v-for="flight in chipFlights"
        :key="flight.id"
        :origin="flight.origin"
        :x="flight.x"
        :y="flight.y"
        :size="flight.size"
        @finish="finishChipFlight(flight.id)"
      />
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { useHorizontalScroll } from '@/composables/useHorizontalScroll'
import { useIosDrawerList } from '@/composables/useIosInnerDrawer'
import ArrowLeftIcon from '@/static/svg/arrow_left.svg?component'
import backgroundMusicOffIcon from '@/static/svg/hash_game/background-off-h5.svg?url'
import backgroundMusicOnIcon from '@/static/svg/hash_game/beijing_kai.svg?url'
import amountIcon from '@/static/svg/hash_game/bet-amount-h5.svg?url'
import expandedAmountIcon from '@/static/svg/hash_game/bet-amount-large-h5.svg?url'
import peopleIcon from '@/static/svg/hash_game/bet-people-h5.svg?url'
import expandedPeopleIcon from '@/static/svg/hash_game/bet-people-large-h5.svg?url'
import CancelIcon from '@/static/svg/hash_game/cancel.svg?component'
import chipSettingsArrow from '@/static/svg/hash_game/chip-settings-arrow-h5.svg?url'
import ConfirmIcon from '@/static/svg/hash_game/confirm.svg?component'
import expandBetsIcon from '@/static/svg/hash_game/expand-bets-h5.svg?url'
import fairnessIcon from '@/static/svg/hash_game/fairness-h5.svg?url'
import HideArrowIcon from '@/static/svg/hash_game/jiantou_shang.svg?component'
import CollapseIcon from '@/static/svg/hash_game/jiantou_shang2.svg?component'
import ArrowDownIcon from '@/static/svg/hash_game/jiantou_xia.svg?component'
import HistoryArrowIcon from '@/static/svg/hash_game/jiantou_you.svg?component'
import ChatIcon from '@/static/svg/hash_game/liaotian.svg?component'
import luckyHashTitle from '@/static/svg/hash_game/lucky-hash-title.svg?url'
import RecentIcon from '@/static/svg/hash_game/recent.svg?component'
import RepeatIcon from '@/static/svg/hash_game/repeat.svg?component'
import RulesIcon from '@/static/svg/hash_game/rules.svg?component'
import RefreshIcon from '@/static/svg/hash_game/shauxin.svg?component'
import SettingsIcon from '@/static/svg/hash_game/shezhi.svg?component'
import showChatIcon from '@/static/svg/hash_game/show-chat-h5.svg?url'
import musicOffIcon from '@/static/svg/hash_game/sound-off-h5.svg?url'
import musicOnIcon from '@/static/svg/hash_game/yinyue_kai.svg?url'
import ResultArrowIcon from '@/static/svg/hash_game/zhixiang.svg?component'
import RecordsIcon from '@/static/svg/sift.svg?component'
import { navigateTo } from '@/utils/router'
import CurrencyPopup from '@/views/settings/preferences/currency-popup.vue'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { BET_COLORS, type BetKey } from './betOptions'
import type { HashChatEmojiId } from './chat/emojis'
import { useHashChatEmojiSend } from './chat/useHashChatEmojiSend'
import BetChip from './components/BetChip.vue'
import ChipFace from './components/ChipFace.vue'
import ChipSettingsPopup from './components/ChipSettingsPopup.vue'
import FlyingChip from './components/FlyingChip.vue'
import HashBetResultGlow from './components/HashBetResultGlow.vue'
import HashGameChat from './components/HashGameChat.vue'
import HashH5ChatComposerPopup from './components/HashH5ChatComposerPopup.vue'
import HashSettlementPopup from './components/HashSettlementPopup.vue'
import HistoryPopup from './components/HistoryPopup.vue'
import QuickBetPopupContent from './components/QuickBetPopupContent.vue'
import RecentBetsPopup from './components/RecentBetsPopup.vue'
import RoundCountdown from './components/RoundCountdown.vue'
import { useBetChipAnimation } from './components/useBetChipAnimation'
import type { HashGamePageState } from './index'

const props = defineProps<{ page: HashGamePageState }>()
const gameListRef = ref<HTMLElement | null>(null)
// 将主滚动区接入 iOS 内嵌抽屉的手势处理。
const iosInnerDrawer = useIosDrawerList(gameListRef)
const chatComposerOpen = ref(false)
const chatScrollRequest = ref(0)
// 在页面层记录已播放的入场批次，避免聊天组件重新挂载时重复播放。
const playedJoinBatches = new Set<string>()
const chatEmojiEnabled = computed(
  () => !!props.page.chatConfig.value?.enabled && !props.page.chatConfigError.value
)
const { busy: chatSendBusy, sendEmoji } = useHashChatEmojiSend(
  () => props.page.selectedHashGameCode.value,
  () => chatEmojiEnabled.value
)
// 切换游戏时收起表情弹窗，并重置入场动画记录。
watch(
  () => props.page.selectedHashGameCode.value,
  () => {
    chatComposerOpen.value = false
    playedJoinBatches.clear()
  }
)

async function sendChatMessage(id: HashChatEmojiId) {
  // 发送成功后才关闭弹窗，并请求聊天列表滚动到最新消息。
  if (await sendEmoji(id)) {
    chatComposerOpen.value = false
    chatScrollRequest.value++
  }
}
const soundButtons = [{ type: 'background' as const }, { type: 'music' as const }]

/** 点击聊天按钮时刷新当前游戏配置并打开 H5 表情弹窗。 */
const openChatComposer = () => {
  refreshChatConfig()
  chatComposerOpen.value = true
}
const recordsMenuOpen = ref(false)
const recentBetsOpen = ref(false)
const recordsMenuRef = ref<HTMLElement | null>(null)
const recordsTriggerRef = ref<HTMLElement | null>(null)
const quickBetPopupRef = ref<HTMLElement | null>(null)
const quickBetTriggerRef = ref<HTMLElement | null>(null)
// H5 和 PC 共用页面状态，H5 在本组件管理自己的布局和浮层交互。
const {
  t,
  currentCurrencyCode,
  currentCurrencyIcon,
  currentCompactBalanceText,
  currencyOptions,
  isRefreshingBalance,
  hashGames,
  hashGameName,
  selectedHashGameCode,
  selectHashGame,
  periodsOpen,
  periodTriggerRef,
  periodMenuRef,
  backgroundMusicEnabled,
  musicEnabled,
  currencyPopupOpen,
  roadmapVisible,
  roadmapMode,
  availableChips,
  chipOptions,
  activeChipId,
  chipSettingsOpen,
  quickBetEnabled,
  quickBetPopupOpen,
  chatMessages,
  refreshChatConfig,
  currentSettlement,
  dismissSettlement,
  round,
  roundOutcome,
  hashParts,
  recentBets,
  historyPopupOpen,
  historyRecords,
  drawHighlight,
  recentBetSummary,
  roadmap,
  roadmapModes,
  loadRecentBets,
  betGridStyle,
  betOptions,
  refreshBalance,
  openCurrencyPopup,
  selectCurrency,
  handleBack,
  openRecords,
  selectBet,
  betChips,
  betTotals,
  canAddBetChip,
  hasBetAmount,
  hasBetHighlight,
  betResultFlash,
  canCancelBet,
  canRepeatBet,
  canConfirmBet,
  toggleBackgroundMusic,
  toggleMusic,
  cancelBet,
  repeatBets,
  confirmBets,
  chooseChip,
  toggleQuickBet,
  toggleQuickBetPopup,
  openChipSettings,
  closeOverlays,
  closeQuickBetPopup,
  handlePeriodOutsidePointerDown
} = props.page

const gameTitleRef = ref<HTMLElement | null>(null)
const gameTitleTextRef = ref<HTMLElement | null>(null)
let gameTitleResizeObserver: ResizeObserver | undefined

// 保留标题旁的下拉箭头，游戏名放不下时逐级缩小字号，达到下限后由省略号处理。
const fitGameTitle = () => {
  const title = gameTitleRef.value
  const text = gameTitleTextRef.value
  if (!title || !text || title.clientWidth === 0) return

  for (let size = 16; size >= 10; size -= 1) {
    title.style.fontSize = `${size}px`
    if (text.scrollWidth <= text.clientWidth) break
  }
}

// 等新标题渲染到 DOM 后再测量文字宽度。
watch(hashGameName, fitGameTitle, { flush: 'post' })

onMounted(() => {
  fitGameTitle()
  if (typeof ResizeObserver !== 'undefined' && gameTitleRef.value) {
    gameTitleResizeObserver = new ResizeObserver(fitGameTitle)
    gameTitleResizeObserver.observe(gameTitleRef.value)
  } else {
    window.addEventListener('resize', fitGameTitle)
  }
  document.fonts?.addEventListener('loadingdone', fitGameTitle)
})

onBeforeUnmount(() => {
  gameTitleResizeObserver?.disconnect()
  window.removeEventListener('resize', fitGameTitle)
  document.fonts?.removeEventListener('loadingdone', fitGameTitle)
})

// true 表示隐藏聊天室并展开投注区。
const chatVisible = ref(false)
const twoBetOptions = computed(() => betOptions.value.length === 2)
const fourBetOptions = computed(() => betOptions.value.length === 4)
// 隐藏聊天时，四选项切为两列大卡片，其余选项数量沿用原网格。
const expandedBetGrid = computed(() => chatVisible.value && fourBetOptions.value)
const compactFourBetGrid = computed(() => !chatVisible.value && fourBetOptions.value)
const compactBetCards = computed(() => twoBetOptions.value || compactFourBetGrid.value)
const tealBet = { color: BET_COLORS.odd, progressBorder: '#31897f5c' }
const redBet = { color: BET_COLORS.lose, progressBorder: '#8f3b3a80' }
const betCardPalette: Partial<Record<BetKey, typeof tealBet>> = {
  big: tealBet,
  small: redBet,
  odd: tealBet,
  even: redBet
}
const compactBetAmountFormatter = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1
})

function formatCompactBetAmount(amount: string) {
  const value = Number(amount.replace(/,/g, ''))
  return value >= 1000 ? compactBetAmountFormatter.format(value) : amount
}

const { viewport: chipTrackRef } = useHorizontalScroll({ centerOnClick: true })
// 路单列更新后滚动到末尾，优先显示最近的结果。
const { viewport: roadmapViewport } = useHorizontalScroll({
  endOnChange: () => roadmap.value.columns
})
const betGridRef = ref<HTMLElement | null>(null)
// 根据筹码栏和投注卡片的位置计算飞行动画，落地后在对应选项内堆叠筹码。
const { chipStackStep, landedChips, chipFlights, getChipStackOffset, finishChipFlight } =
  useBetChipAnimation({
    chips: betChips,
    chipTrack: chipTrackRef,
    betGrid: betGridRef,
    soundEnabled: musicEnabled,
    slotSize: 25
  })

/** 点击记录菜单和周期菜单外部时关闭对应浮层。 */
const handleOutsidePointerDown = (event: PointerEvent) => {
  // 周期菜单和记录菜单只在点击各自触发区及菜单外部时关闭。
  handlePeriodOutsidePointerDown(event)
  if (!(event.target instanceof Node)) return
  if (!recordsMenuOpen.value) return
  if (
    recordsMenuRef.value?.contains(event.target) ||
    recordsTriggerRef.value?.contains(event.target)
  )
    return
  recordsMenuOpen.value = false
}

/** 点击快捷投注弹层外部时关闭弹层。 */
const handleQuickBetOutsidePointerDown = (event: PointerEvent) => {
  // 快捷投注弹层使用 Teleport，因此在文档层判断弹层和设置按钮之外的点击。
  if (!quickBetPopupOpen.value || !(event.target instanceof Node)) return
  if (
    quickBetPopupRef.value?.contains(event.target) ||
    quickBetTriggerRef.value?.contains(event.target)
  ) {
    return
  }
  closeQuickBetPopup()
}

// H5 快捷投注弹层通过 Teleport 渲染，需在 document 捕获弹层外部点击。
onMounted(() => document.addEventListener('pointerdown', handleQuickBetOutsidePointerDown))
onBeforeUnmount(() => document.removeEventListener('pointerdown', handleQuickBetOutsidePointerDown))

/** 按下 Esc 时关闭当前页面已打开的浮层。 */
const handleEscape = () => {
  // Escape 一次收起 H5 页面打开的所有浮层。
  recentBetsOpen.value = false
  recordsMenuOpen.value = false
  closeOverlays()
}

/** 打开近期投注弹窗并收起记录菜单。 */
const openRecentBets = () => {
  recordsMenuOpen.value = false
  recentBetsOpen.value = true
  void loadRecentBets()
}

/** 跳转至游戏规则页并收起记录菜单。 */
const openGameRules = () => {
  recordsMenuOpen.value = false
  void navigateTo('/hash-game/rules', {
    query: {
      gameCode: selectedHashGameCode.value || undefined,
      currency: currentCurrencyCode.value || undefined
    }
  })
}
</script>
