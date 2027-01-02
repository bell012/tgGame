<template>
  <div class="mx-auto w-full max-w-[1296px] px-4 pt-4 lg:px-3.5">
    <TabletPageHeader class="mb-4" :title="$t('menu.hashGame')" />
    <div class="mb-4 lg:rounded-xl lg:bg-bg-2 lg:px-5 lg:py-3.5">
      <nav
        ref="gameTabsRef"
        class="scrollbar-none flex select-none gap-2 overflow-x-auto overscroll-x-contain lg:gap-2.5"
        :class="isDraggingGameTabs ? 'cursor-grabbing' : 'cursor-grab'"
        :aria-label="t('hashGame.games')"
      >
        <button
          v-for="game in hashGames"
          :key="game.gameCode"
          data-scroll-center
          type="button"
          class="w-[120px] shrink-0 rounded-lg px-4 max-lg:h-10 max-lg:font-inter max-lg:text-[13px] max-lg:leading-4 lg:rounded-md lg:px-3 lg:py-2.5 lg:text-[14px]"
          :class="
            selectedHashGameCode === game.gameCode
              ? 'bg-theme-primary font-extrabold text-text-4 lg:font-bold'
              : 'bg-bg-2 text-text-2 max-lg:font-normal lg:bg-bg-3 lg:text-text-1'
          "
          :aria-pressed="selectedHashGameCode === game.gameCode"
          @click="selectHashGame(game.gameCode)"
        >
          {{ game.gameName }}
        </button>
      </nav>
    </div>

    <div
      class="grid grid-cols-1 gap-5 max-lg:[container:hash-layout/inline-size] lg:grid-cols-[minmax(0,2.3fr)_minmax(280px,1fr)] lg:gap-4"
    >
      <main
        class="relative min-w-0 rounded-xl bg-bg-2 p-6 max-lg:[container:hash-game/inline-size] [@container_hash-layout_(width<30.5rem)]:p-4"
      >
        <header
          class="mb-9 flex items-center justify-between max-lg:gap-2.5 max-lg:whitespace-nowrap [@container_hash-layout_(width<30.5rem)]:gap-1"
        >
          <div
            class="flex items-center gap-2.5 max-lg:min-w-0 [@container_hash-layout_(width<30.5rem)]:gap-1"
          >
            <h1
              class="text-[16px] font-bold text-text-1 max-lg:truncate max-lg:leading-[19px] [@container_hash-layout_(width<30.5rem)]:text-[14px]"
            >
              {{ hashGameName }}
            </h1>
            <span
              v-if="defaultOdds !== '—'"
              class="rounded-[4px] bg-bg-3 px-[10px] py-[3px] text-[12px] text-text-2 max-lg:shrink-0 max-lg:leading-[14px] [@container_hash-layout_(width<30.5rem)]:px-1 [@container_hash-layout_(width<30.5rem)]:text-[11px]"
              >{{ defaultOdds }} x</span
            >
          </div>
          <div class="flex gap-2.5 max-lg:shrink-0 [@container_hash-layout_(width<30.5rem)]:gap-1">
            <button
              type="button"
              class="flex items-center gap-2.5 rounded-md bg-bg-3 px-2.5 py-1.5 text-[14px] text-text-2 max-lg:leading-5 [@container_hash-layout_(width<30.5rem)]:gap-0.5 [@container_hash-layout_(width<30.5rem)]:px-1 [@container_hash-layout_(width<30.5rem)]:text-[12px]"
              @click="openRecentBets"
            >
              <RecentIcon
                class="size-5 text-icon-2 max-lg:shrink-0 [@container_hash-layout_(width<30.5rem)]:size-3.5"
              />{{ t('hashGame.recentBets') }}
            </button>
            <button
              type="button"
              class="flex items-center gap-2.5 rounded-md bg-bg-3 px-2.5 py-1.5 text-[14px] text-text-2 max-lg:leading-5 [@container_hash-layout_(width<30.5rem)]:gap-0.5 [@container_hash-layout_(width<30.5rem)]:px-1 [@container_hash-layout_(width<30.5rem)]:text-[12px]"
              @click="rulesPopupOpen = true"
            >
              <RulesIcon
                class="size-5 text-icon-2 max-lg:shrink-0 [@container_hash-layout_(width<30.5rem)]:size-3.5"
              />{{ t('hashGame.gameRules') }}
            </button>
          </div>
        </header>

        <section
          class="grid grid-cols-[1fr_40px_1fr] items-center px-[12px] text-center [@container_hash-layout_(width<30.5rem)]:px-0"
        >
          <div>
            <p
              class="text-[14px] font-[700] text-text-1 [@container_hash-layout_(width<30.5rem)]:text-[13px]"
            >
              {{ t('hashGame.lastBlock') }}
            </p>
            <div class="mt-[6px] flex items-center justify-center gap-[2px]">
              <strong
                class="text-[24px] font-[700] text-text-1 underline underline-offset-1 [@container_hash-layout_(width<30.5rem)]:text-[18px]"
                >{{ round.lastBlock }}</strong
              >
              <a
                v-if="round.explorerUrl"
                :href="round.explorerUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="rounded-[4px] bg-theme-primary px-[4px] py-[2px] text-[12px] text-text-4 [@container_hash-layout_(width<30.5rem)]:whitespace-nowrap [@container_hash-layout_(width<30.5rem)]:text-[10px]"
                >{{ t('hashGame.verify') }}</a
              >
            </div>
          </div>
          <RoundCountdown
            class="mx-auto size-[40px] text-[16px]"
            :countdown="round.countdown"
            :progress="round.progress"
            :drawing="round.drawing"
          />
          <div class="text-secondary-10">
            <p
              class="text-[14px] font-[700] text-secondary-10 [@container_hash-layout_(width<30.5rem)]:text-[13px]"
            >
              {{ t('hashGame.currentBlock') }}
            </p>
            <strong
              class="mt-[6px] block text-[24px] text-secondary-10 font-[700] underline underline-offset-1 [@container_hash-layout_(width<30.5rem)]:text-[18px]"
              >{{ round.currentBlock }}</strong
            >
          </div>
        </section>

        <div
          class="mb-[20px] flex items-center pl-[18%] [@container_hash-layout_(width<30.5rem)]:justify-center [@container_hash-layout_(width<30.5rem)]:pl-0"
        >
          <ResultArrowIcon2
            class="h-[15px] w-[120px] text-theme-primary [@container_hash-layout_(width<30.5rem)]:w-12"
          />
          <span
            class="text-[12px] font-[700] text-text-2 [@container_hash-layout_(width<30.5rem)]:text-[13px]"
            >{{ hashParts.before }}<b class="text-theme-primary">{{ hashParts.digit }}</b
            >{{ hashParts.after }}</span
          >
          <span
            v-if="roundOutcomes.length"
            class="mx-[4px] text-[14px] font-[700] text-theme-primary [@container_hash-layout_(width<30.5rem)]:text-[13px]"
          >
            (<template v-for="(outcome, index) in roundOutcomes" :key="outcome">
              {{ index > 0 ? t('hashGame.outcomeSeparator') : ''
              }}<span :class="{ 'text-secondary-2': outcome === 'odd' }">{{
                t(`hashGame.${outcome}`)
              }}</span></template
            >)
          </span>
          <button
            type="button"
            class="flex items-center whitespace-nowrap text-[14px] font-[700] text-theme-primary [@container_hash-layout_(width<30.5rem)]:text-[13px]"
            @click="openRecords"
          >
            {{ t('hashGame.history') }}
            <HistoryArrowIcon class="w-[16px] h-[16px] text-theme-primary" />
          </button>
        </div>

        <section>
          <!-- 以游戏区可用宽度为准，窄屏时玩法按钮独占首行。 -->
          <div
            class="relative mb-5 grid grid-cols-[minmax(0,max-content)_minmax(4rem,1fr)_auto] items-center justify-between gap-1.5 lg:flex lg:h-[30px] lg:min-w-[150px] lg:gap-3 [@container_hash-game_(min-width:41rem)]:flex [@container_hash-game_(width<41rem)]:mb-2.5 [@container_hash-game_(width<41rem)]:gap-2"
          >
            <div v-if="roadmapModes.length > 1" class="col-span-full flex gap-1.5">
              <button
                v-for="mode in roadmapModes"
                :key="mode"
                type="button"
                class="h-[30px] min-w-[150px] rounded-md px-3 text-[14px] max-lg:flex-1 [@container_hash-game_(width<41rem)]:text-[11px]"
                :class="
                  roadmapMode === mode
                    ? 'bg-theme-primary font-[700] text-text-4'
                    : 'bg-bg-3 text-text-2'
                "
                @click="roadmapMode = mode"
              >
                {{ mode === 'size' ? t('hashGame.bigSmall') : t('hashGame.oddEven') }}
              </button>
            </div>
            <div
              class="flex items-center gap-x-[21px] gap-y-1 whitespace-nowrap max-lg:shrink-0 max-lg:flex-wrap [@container_hash-game_(width<41rem)]:gap-x-[7px]"
            >
              <span
                v-for="entry in roadmap.counts"
                :key="entry.key"
                class="flex items-center gap-[4px] text-[14px] font-[700] text-text-2 [@container_hash-game_(width<41rem)]:gap-[3px] [@container_hash-game_(width<41rem)]:text-xs [@container_hash-game_(width<41rem)]:font-medium"
              >
                <i
                  class="grid h-5 place-items-center rounded-full text-[14px] not-italic text-white max-lg:min-w-5"
                  :class="[
                    'max-lg:font-normal max-lg:leading-5 lg:w-5',
                    '[@container_hash-game_(width<41rem)]:h-[18px] [@container_hash-game_(width<41rem)]:min-w-[18px]',
                    '[@container_hash-game_(width<41rem)]:text-[11px] [@container_hash-game_(width<41rem)]:leading-[18px]'
                  ]"
                  :style="{ background: entry.color }"
                  >{{ entry.label }}</i
                >{{ entry.count }}
              </span>
            </div>
            <div
              class="flex items-center max-lg:min-w-0 max-lg:justify-center max-lg:[overflow-wrap:anywhere]"
            >
              <span
                class="text-[14px] text-secondary-8 [@container_hash-game_(width<41rem)]:text-[11px]"
                >{{ roadmap.streak }}</span
              >
            </div>
            <div
              class="flex items-center gap-2.5 max-lg:shrink-0 [@container_hash-game_(width<41rem)]:gap-2"
            >
              <button
                v-for="sound in soundButtons"
                :key="sound.type"
                type="button"
                class="grid size-[30px] place-items-center rounded-[6px] bg-bg-3"
                :aria-label="
                  t(sound.type === 'background' ? 'hashGame.backgroundMusic' : 'hashGame.gameSound')
                "
                :aria-pressed="sound.type === 'background' ? backgroundMusicEnabled : musicEnabled"
                @click="sound.type === 'background' ? toggleBackgroundMusic() : toggleMusic()"
              >
                <img
                  class="size-[18px] text-text-2"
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
                />
              </button>
              <button
                type="button"
                ref="quickBetTriggerRef"
                class="grid size-[30px] place-items-center rounded-[6px] bg-bg-3"
                :aria-label="t('hashGame.quickBet')"
                :aria-expanded="quickBetPopupOpen"
                aria-controls="hash-game-quick-bet-popup"
                @click="toggleQuickBetPopup"
              >
                <SettingsIcon class="size-[18px] text-text-2" />
              </button>

              <!-- 快捷投注 -->
              <div
                v-if="quickBetPopupOpen"
                id="hash-game-quick-bet-popup"
                ref="quickBetPopupRef"
                class="absolute right-0 top-full z-10 mt-2 w-[440px] max-lg:max-w-full"
                @keydown.esc.stop.prevent="closeQuickBetPopup"
              >
                <QuickBetPopupContent
                  variant="pc"
                  :enabled="quickBetEnabled"
                  @toggle="toggleQuickBet"
                />
              </div>
            </div>
          </div>
          <div
            v-if="roadmap.columns.length"
            ref="roadmapViewport"
            class="select-none overflow-x-auto overscroll-x-contain"
            :class="isDraggingRoadmap ? 'cursor-grabbing' : 'cursor-grab'"
            :aria-label="t('hashGame.history')"
            tabindex="0"
          >
            <div class="flex w-max gap-[4px]">
              <div
                v-for="(column, columnIndex) in roadmap.columns"
                :key="columnIndex"
                class="grid grid-rows-5 gap-[4px]"
              >
                <span
                  v-for="(cell, rowIndex) in column"
                  :key="rowIndex"
                  class="grid size-[20px] place-items-center rounded-full text-[14px] text-white"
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
            class="py-3 text-center text-sm text-text-3"
            role="status"
          >
            {{ roadmap.emptyMessage }}
          </p>
        </section>
        <!-- 投注区 -->
        <section class="mt-[20px]">
          <div
            class="mb-[10px] flex items-center justify-between gap-x-2 gap-y-1 font-inter lg:flex-wrap [@container_hash-game_(width<41rem)]:mb-1.5"
          >
            <div class="flex items-center gap-1.5">
              <h2
                class="text-[16px] font-bold leading-[19px] text-text-1 [@container_hash-game_(width<41rem)]:shrink-0 [@container_hash-game_(width<41rem)]:text-[15px]"
              >
                {{ t('hashGame.betting') }}
              </h2>
              <span
                class="rounded bg-gradient-to-r from-[#0090FF] to-[#6200FF] px-1 py-0.5 text-xs font-bold leading-[15px] text-white [@container_hash-game_(width<41rem)]:text-[10px]"
                >{{ t('hashGame.fairness') }}</span
              >
            </div>
            <span
              class="ml-auto hidden items-center gap-2 text-right text-xs font-bold leading-[15px] text-text-1 lg:flex"
            >
              <img :src="pcFairnessIcon" alt="" class="shrink-0" />
              {{ t('hashGame.pcFairness') }}
            </span>
          </div>
          <div
            ref="betGridRef"
            class="grid gap-[10px] [@container_hash-game_(width<41rem)]:gap-x-[5px]"
            :class="{
              'lg:[--chip-offset-x:20px]': betOptions.length === 2,
              'lg:[--chip-offset-x:40px]': betOptions.length === 1
            }"
            :style="betGridStyle"
          >
            <button
              v-for="option in pcBetOptions"
              :key="option.key"
              :data-bet-option="option.key"
              type="button"
              class="group/bet relative cursor-pointer rounded-lg border border-solid bg-bg-3 pb-3 pt-4 text-left max-lg:[container:hash-option/inline-size] lg:font-inter lg:[container:hash-option-pc/inline-size]"
              :class="[
                hasBetHighlight(option.key) ? 'border-theme-primary' : 'border-input-1',
                drawHighlight === 'lucky' && 'flex min-h-[108px] flex-col justify-center',
                usePcBetDesign && 'lg:min-h-[108px]'
              ]"
              :aria-pressed="hasBetAmount(option.key)"
              :disabled="!canAddBetChip"
              @click="selectBet(option.key)"
            >
              <HashBetResultGlow
                v-if="betResultFlash?.options.includes(option.key)"
                :key="betResultFlash.anchorBlockNum"
              />
              <span
                class="absolute right-2 top-2 size-9 place-items-center rounded-full border text-xs font-bold leading-none text-text-1 lg:grid"
                :class="[
                  drawHighlight === 'lucky' ? 'grid' : 'hidden',
                  usePcBetDesign && 'bg-bg-3'
                ]"
                :style="{
                  borderColor: option.color,
                  backgroundImage: `conic-gradient(color-mix(in srgb, ${option.color} 50%, transparent) ${option.progress}%, transparent 0)`
                }"
                >{{ option.progress }}%</span
              >
              <span
                class="lg:contents"
                :class="[
                  'max-lg:group-aria-pressed/bet:grid max-lg:group-aria-pressed/bet:items-start',
                  'max-lg:group-aria-pressed/bet:justify-items-center max-lg:group-aria-pressed/bet:-mt-1',
                  'max-lg:group-aria-pressed/bet:-mb-[3px] max-lg:group-aria-pressed/bet:grid-cols-[1fr_auto_1fr]',
                  'max-lg:group-aria-pressed/bet:gap-x-1 max-lg:group-aria-pressed/bet:px-1',
                  '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:-mt-3.5',
                  '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:mb-1',
                  '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:grid-cols-[minmax(0,1fr)_28px]',
                  '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:gap-x-0',
                  '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:pl-0',
                  '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:pr-0.5'
                ]"
              >
                <span
                  class="contents"
                  :class="[
                    '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:col-span-full',
                    '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:flex',
                    '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:w-full',
                    '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:flex-wrap',
                    '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:items-center',
                    '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:gap-0.5'
                  ]"
                >
                  <span
                    class="absolute top-[3px] left-[7px] text-[12px] leading-[15px]"
                    :class="[
                      'max-lg:group-aria-pressed/bet:static max-lg:group-aria-pressed/bet:col-start-1',
                      'max-lg:group-aria-pressed/bet:row-start-1 max-lg:group-aria-pressed/bet:-mt-[9px]',
                      'max-lg:group-aria-pressed/bet:ml-[3px] max-lg:group-aria-pressed/bet:justify-self-start',
                      '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:mt-0',
                      '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:ml-0.5',
                      '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:[overflow-wrap:anywhere]',
                      drawHighlight === 'lucky'
                        ? 'text-text-2'
                        : hasBetAmount(option.key)
                          ? 'text-text-1'
                          : usePcBetDesign
                            ? 'text-text-2'
                            : 'text-text-2 lg:text-text-1'
                    ]"
                    >{{ option.odds }}</span
                  >
                  <!-- 金额徽标随已落地的筹码堆叠上移。 -->
                  <span
                    v-if="hasBetAmount(option.key)"
                    class="pointer-events-none z-[2] flex w-max items-center justify-center rounded-[36px] bg-theme-primary px-2"
                    :class="[
                      'text-[10px] font-bold text-text-4 max-lg:relative max-lg:top-[13px] max-lg:col-start-3',
                      'max-lg:row-start-1 max-lg:block max-lg:max-w-[48cqw] max-lg:break-words max-lg:min-w-[35px]',
                      'max-lg:py-0.5 max-lg:text-center max-lg:font-inter max-lg:leading-3 lg:absolute lg:left-[calc(6px+var(--chip-offset-x,0px))] lg:top-9 lg:py-0.5 lg:leading-3',
                      '[@container_hash-option_(width<9.5rem)]:top-4 [@container_hash-option_(width<9.5rem)]:ml-auto',
                      '[@container_hash-option_(width<9.5rem)]:max-w-full',
                      '[@container_hash-option_(width<6rem)]:px-1'
                    ]"
                    :style="{ transform: `translateY(${-getChipStackOffset(option.key)}px)` }"
                  >
                    {{ betTotals[option.key] }}
                  </span>
                </span>
                <span
                  class="pointer-events-none absolute right-3 top-1/2 z-[1] size-6 text-[8px] lg:left-[calc(10px+var(--chip-offset-x,0px))] lg:right-auto lg:top-12"
                  :class="[
                    'max-lg:group-aria-pressed/bet:relative max-lg:group-aria-pressed/bet:inset-auto',
                    'max-lg:group-aria-pressed/bet:col-start-3 max-lg:group-aria-pressed/bet:row-start-2',
                    'max-lg:group-aria-pressed/bet:mt-[9px]',
                    '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:col-start-2',
                    '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:mt-5',
                    '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:mr-[3px]',
                    '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:justify-self-end'
                  ]"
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
                <!-- PC 的幸运哈希保持单张宽卡片，金额与筹码仍沿用投注状态。 -->
                <img
                  v-if="drawHighlight === 'lucky'"
                  :src="luckyHashTitle"
                  :alt="hashGameName"
                  class="mx-auto mb-3 block w-[242px] max-w-[70%]"
                />
                <strong
                  v-else
                  class="mb-3 block text-center text-[24px] font-bold leading-[29px] [overflow-wrap:anywhere] lg:px-10"
                  :class="[
                    'max-lg:group-aria-pressed/bet:col-start-2 max-lg:group-aria-pressed/bet:row-span-2',
                    'max-lg:group-aria-pressed/bet:row-start-1 max-lg:group-aria-pressed/bet:mt-1',
                    'max-lg:group-aria-pressed/bet:mb-0',
                    '[@container_hash-option_(width<9.5rem)]:mb-2 [@container_hash-option_(width<9.5rem)]:py-1.5',
                    '[@container_hash-option_(width<9.5rem)]:text-[15px]',
                    '[@container_hash-option_(width<9.5rem)]:leading-[26px]',
                    '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:col-start-1',
                    '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:row-span-1',
                    '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:row-start-2',
                    '[@container_hash-option_(width<9.5rem)]:group-aria-pressed/bet:mt-0'
                  ]"
                  :style="{ color: option.color }"
                  >{{ option.label }}</strong
                >
              </span>
              <span
                class="flex items-center justify-center gap-2.5 text-[12px] max-lg:flex-wrap max-lg:gap-y-1 max-lg:leading-[15px] max-lg:[overflow-wrap:anywhere] max-lg:[&>span]:max-w-full lg:mx-auto lg:max-w-max lg:flex-wrap lg:gap-y-1 lg:leading-[15px] [@container_hash-option-pc_(width<11rem)]:group-aria-pressed/bet:pl-9 [@container_hash-option_(width<9.5rem)]:gap-[3px] [@container_hash-option_(width<9.5rem)]:text-[10px]"
              >
                <span
                  class="flex items-center gap-[6px] rounded-[4px] bg-opacity-6 px-[6px] py-[4px] [@container_hash-option-pc_(width<10rem)]:gap-1 [@container_hash-option-pc_(width<10rem)]:px-1"
                  :class="[
                    '[@container_hash-option_(width<9.5rem)]:gap-0.5 [@container_hash-option_(width<9.5rem)]:py-0.5',
                    '[@container_hash-option_(6rem<=width<9.5rem)]:px-0.5',
                    '[@container_hash-option_(width<6rem)]:bg-transparent [@container_hash-option_(width<6rem)]:px-0',
                    drawHighlight === 'lucky'
                      ? 'text-text-2'
                      : hasBetAmount(option.key)
                        ? 'text-text-1'
                        : usePcBetDesign
                          ? 'text-text-2'
                          : 'text-text-2 lg:text-text-1'
                  ]"
                >
                  <PeopleIcon
                    class="size-[14px] shrink-0 [@container_hash-option_(width<9.5rem)]:size-2.5 [@container_hash-option_(width<9.5rem)]:shrink-0"
                    :class="[
                      hasBetAmount(option.key) ? 'text-icon-1' : 'text-icon-2',
                      !usePcBetDesign && 'lg:text-icon-1'
                    ]"
                  />{{ option.people }}</span
                >
                <span
                  class="flex items-center gap-[6px] rounded-[4px] bg-opacity-6 px-[6px] py-[4px] [@container_hash-option-pc_(width<10rem)]:gap-1 [@container_hash-option-pc_(width<10rem)]:px-1"
                  :class="[
                    '[@container_hash-option_(width<9.5rem)]:gap-0.5 [@container_hash-option_(width<9.5rem)]:py-0.5',
                    '[@container_hash-option_(6rem<=width<9.5rem)]:px-0.5',
                    '[@container_hash-option_(width<6rem)]:bg-transparent [@container_hash-option_(width<6rem)]:px-0',
                    drawHighlight === 'lucky'
                      ? 'text-text-2'
                      : hasBetAmount(option.key)
                        ? 'text-text-1'
                        : usePcBetDesign
                          ? 'text-text-2'
                          : 'text-text-2 lg:text-text-1'
                  ]"
                >
                  <AmountIcon
                    class="size-[14px] shrink-0 [@container_hash-option_(width<9.5rem)]:size-2.5 [@container_hash-option_(width<9.5rem)]:shrink-0"
                    :class="[
                      hasBetAmount(option.key) ? 'text-icon-1' : 'text-icon-2',
                      !usePcBetDesign && 'lg:text-icon-1'
                    ]"
                  />
                  <span class="min-w-0 truncate" :title="option.amount">{{
                    option.displayAmount
                  }}</span>
                </span>
              </span>
              <span
                v-if="drawHighlight !== 'lucky'"
                class="mt-[10px] block h-[4px] overflow-hidden rounded bg-opacity-6 max-lg:mx-[15px] lg:mx-auto lg:w-[min(164px,calc(100%_-_24px))] [@container_hash-option_(width<9.5rem)]:mx-1.5 [@container_hash-option_(width<9.5rem)]:mt-[7px] [@container_hash-option_(width<9.5rem)]:h-[3px]"
              >
                <i
                  class="block h-full rounded-[inherit]"
                  :style="{
                    width: option.progress + '%',
                    background: option.color
                  }"
                />
              </span>
            </button>
          </div>
        </section>

        <section v-if="availableChips.length" class="mt-2.5 flex items-center gap-[20px] lg:mt-5">
          <div
            ref="chipTrackRef"
            class="scrollbar-none flex h-[60px] min-w-0 flex-1 touch-pan-x select-none items-center gap-[2px] overflow-x-auto overflow-y-hidden overscroll-x-contain"
            :class="isDraggingChips ? 'cursor-grabbing' : 'cursor-grab'"
            role="group"
            :aria-label="t('hashGame.chipSettings')"
          >
            <button
              v-for="chip in chipOptions"
              :key="chip.id"
              :data-chip-value="chip.value"
              data-scroll-center
              type="button"
              class="grid size-[60px] shrink-0 place-items-center rounded-full opacity-70 transition-opacity duration-[180ms] aria-pressed:opacity-100 aria-pressed:outline aria-pressed:outline-1 aria-pressed:-outline-offset-1 aria-pressed:outline-theme-primary motion-reduce:transition-none"
              :aria-label="String(chip.value)"
              :aria-pressed="activeChipId === chip.id"
              @click="chooseChip(chip.id)"
            >
              <ChipFace :color="chip.color" :value="chip.value" class="size-[50px] text-[18px]" />
            </button>
          </div>
          <button
            type="button"
            class="grid h-[50px] w-[24px] shrink-0 place-items-center rounded-[6px] bg-bg-3"
            :aria-label="t('hashGame.chipSettings')"
            :aria-expanded="chipSettingsOpen"
            :aria-controls="chipSettingsOpen ? 'hash-chip-settings' : undefined"
            aria-haspopup="dialog"
            @click="openChipSettings"
          >
            <img :src="chipSettingsArrow" alt="" />
          </button>
        </section>

        <footer
          class="mt-2.5 grid gap-[10px] lg:mt-5"
          :class="quickBetEnabled ? 'grid-cols-2' : 'grid-cols-3'"
        >
          <button
            type="button"
            class="flex h-[40px] items-center justify-center gap-[8px] rounded-[8px] bg-bg-3 text-[14px] font-[700] text-text-1 disabled:opacity-50"
            :disabled="!canCancelBet"
            @click="cancelBet"
          >
            <CancelIcon class="size-[16px] text-icon-2" />{{ t('hashGame.cancel') }}
          </button>
          <button
            type="button"
            class="flex h-[40px] items-center justify-center gap-[8px] rounded-[8px] bg-bg-3 text-[14px] font-[700] text-text-1 disabled:opacity-50"
            :disabled="!canRepeatBet"
            @click="repeatBets"
          >
            <RepeatIcon class="size-[16px] text-icon-2" />{{ t('hashGame.repeat') }}
          </button>
          <button
            v-if="!quickBetEnabled"
            type="button"
            :disabled="!canConfirmBet"
            class="flex h-[40px] items-center justify-center gap-[8px] rounded-[8px] bg-bg-3 text-[14px] font-[700] text-text-1 disabled:opacity-50"
            @click="confirmBets"
          >
            <ConfirmIcon class="size-[16px] text-icon-2" />{{ t('hashGame.confirmBet') }}
          </button>
        </footer>
        <HashSettlementPopup
          variant="pc"
          :notice="props.page.currentSettlement.value"
          :sound-enabled="musicEnabled"
          @dismiss="props.page.dismissSettlement"
        />
      </main>

      <!-- 聊天 -->
      <aside
        class="grid min-h-[429px] min-w-0 grid-cols-[minmax(0,1fr)_44px] grid-rows-[minmax(0,1fr)] overflow-hidden rounded-xl bg-bg-2 px-2.5 pb-2.5"
      >
        <div class="col-start-1 row-start-1 min-h-0 min-w-0 text-[14px] text-text-2">
          <HashGameChat
            v-if="chatVisible"
            :key="selectedHashGameCode"
            :messages="props.page.chatMessages.value"
            :draw-modes="roadmapModes"
            :draw-highlight="drawHighlight"
            :scroll-request="chatScrollRequest"
            variant="pc"
            class="mx-[6px]"
          />
        </div>
        <HashPcChatComposer
          class="col-span-2 col-start-1 row-start-1 self-end"
          :game-code="selectedHashGameCode"
          :enabled="!!props.page.chatConfig.value?.enabled && !props.page.chatConfigError.value"
          @sent="chatScrollRequest++"
        />
      </aside>
    </div>

    <!-- 投注记录弹窗 -->
    <RecentBetsPopup
      v-model:visible="recentBetsOpen"
      variant="pc"
      :game-code="selectedHashGameCode"
      :currency-code="currentCurrencyCode"
      :currency-icon="currentCurrencyIcon"
      :bets="recentBets"
      :summary="recentBetSummary"
      @open-history="openBetHistory"
      @select-bet="openBetDetailPopup"
    />
    <HashGameBetHistory
      v-model:visible="betHistoryOpen"
      variant="pc"
      :initial-game-code="selectedHashGameCode"
    />
    <!-- 投注记录详情弹窗 -->
    <HashGameBetDetailPopup
      v-model:visible="betDetailPopupOpen"
      variant="pc"
      :order-no="selectedOrderNo"
    />
    <!-- 历史投注 -->
    <HistoryPopup v-model:visible="historyPopupOpen" :records="historyRecords" variant="pc" />
    <!-- 筹码设置 -->
    <ChipSettingsPopup :page="props.page" variant="pc" />
    <!-- 规则弹窗 -->
    <HashGameRules
      v-model:visible="rulesPopupOpen"
      variant="pc"
      :games="hashGames"
      :initial-game-code="selectedHashGameCode"
    />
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
  <CommonFooter class="mt-[55px]" />
</template>

<script setup lang="ts">
import TabletPageHeader from '@/components/common/TabletPageHeader.vue'
import CommonFooter from '@/components/commonFooter.vue'
import { useHorizontalScroll } from '@/composables/useHorizontalScroll'
import { useTabletMenuScroll } from '@/composables/useTabletMenuScroll'
import backgroundMusicOffIcon from '@/static/svg/hash_game/beijing_guan.svg?url'
import backgroundMusicOnIcon from '@/static/svg/hash_game/beijing_kai.svg?url'
import CancelIcon from '@/static/svg/hash_game/cancel.svg?component'
import chipSettingsArrow from '@/static/svg/hash_game/chip-settings-arrow-pc.svg?url'
import ConfirmIcon from '@/static/svg/hash_game/confirm.svg?component'
import pcFairnessIcon from '@/static/svg/hash_game/fairness-pc.svg?url'
import HistoryArrowIcon from '@/static/svg/hash_game/jiantou_you.svg?component'
import AmountIcon from '@/static/svg/hash_game/jine.svg?component'
import luckyHashTitle from '@/static/svg/hash_game/lucky-hash-title.svg?url'
import RecentIcon from '@/static/svg/hash_game/recent.svg?component'
import PeopleIcon from '@/static/svg/hash_game/renshu.svg?component'
import RepeatIcon from '@/static/svg/hash_game/repeat.svg?component'
import RulesIcon from '@/static/svg/hash_game/rules.svg?component'
import SettingsIcon from '@/static/svg/hash_game/shezhi.svg?component'
import musicOffIcon from '@/static/svg/hash_game/yinyue_guan.svg?url'
import musicOnIcon from '@/static/svg/hash_game/yinyue_kai.svg?url'
import ResultArrowIcon2 from '@/static/svg/hash_game/zhixiang2.svg?component'
import { useAuthModalStore } from '@/stores/authModal'
import { useUserStore } from '@/stores/user'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { BET_COLORS, type BetKey } from './betOptions'
import HashGameBetDetailPopup from './bet-detail.vue'
import HashGameBetHistory from './bet-history.vue'
import BetChip from './components/BetChip.vue'
import ChipFace from './components/ChipFace.vue'
import ChipSettingsPopup from './components/ChipSettingsPopup.vue'
import FlyingChip from './components/FlyingChip.vue'
import HashBetResultGlow from './components/HashBetResultGlow.vue'
import HashGameChat from './components/HashGameChat.vue'
import HashPcChatComposer from './components/HashPcChatComposer.vue'
import HashSettlementPopup from './components/HashSettlementPopup.vue'
import HistoryPopup from './components/HistoryPopup.vue'
import QuickBetPopupContent from './components/QuickBetPopupContent.vue'
import RecentBetsPopup from './components/RecentBetsPopup.vue'
import RoundCountdown from './components/RoundCountdown.vue'
import { useBetChipAnimation } from './components/useBetChipAnimation'
import type { HashGamePageState } from './index'
import HashGameRules from './rules.vue'

// PC 视图只保留聊天输入草稿；周期、路单、投注和开关都读写 index.ts 共享状态。
const props = defineProps<{ page: HashGamePageState }>()
const chatScrollRequest = ref(0)
const pcBetColors: Partial<Record<BetKey, string>> = {
  big: BET_COLORS.odd,
  small: BET_COLORS.lose,
  odd: BET_COLORS.odd,
  even: BET_COLORS.lose
}
const compactAmountFormatter = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1
})
const {
  t,
  hashGames,
  hashGameName,
  selectedHashGameCode,
  selectHashGame,
  roadmapMode,
  availableChips,
  chipOptions,
  activeChipId,
  chipSettingsOpen,
  round,
  roundOutcomes,
  hashParts,
  defaultOdds,
  roadmap,
  roadmapModes,
  betGridStyle,
  betOptions,
  quickBetPopupOpen,
  quickBetEnabled,
  backgroundMusicEnabled,
  musicEnabled,
  chatVisible,
  currentCurrencyCode,
  currentCurrencyIcon,
  recentBets,
  recentBetSummary,
  historyPopupOpen,
  historyRecords,
  drawHighlight,
  loadRecentBets,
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
  chooseChip,
  cancelBet,
  repeatBets,
  confirmBets,
  openChipSettings,
  toggleQuickBetPopup,
  toggleQuickBet,
  closeQuickBetPopup,
  toggleBackgroundMusic,
  toggleMusic
} = props.page

const usePcBetDesign = computed(
  () => betOptions.value.length === 2 || betOptions.value.length === 4
)
const pcBetOptions = computed(() =>
  betOptions.value.map(option => {
    const amount = Number(option.amount.replace(/,/g, ''))
    return {
      ...option,
      color: usePcBetDesign.value ? (pcBetColors[option.key] ?? option.color) : option.color,
      displayAmount:
        usePcBetDesign.value && amount >= 1000
          ? compactAmountFormatter.format(amount).replace(/K$/, 'k')
          : option.amount
    }
  })
)

const recentBetsOpen = ref(false)
const betHistoryOpen = ref(false)
const userStore = useUserStore()
const authModalStore = useAuthModalStore()

const openBetHistory = () => {
  const { userInfo } = userStore.syncStoredUserData()
  if (!userInfo?.traceId) {
    authModalStore.openLoginModal()
    return
  }
  betHistoryOpen.value = true
}

/** 打开弹窗时刷新当前玩法的近期投注。 */
const openRecentBets = () => {
  recentBetsOpen.value = true
  void loadRecentBets()
}
const {
  menu: gameTabsRef,
  dragging: isDraggingGameTabs,
  centerCurrentPage: centerGameTab
} = useTabletMenuScroll({ horizontalOnDesktop: true })
watch(selectedHashGameCode, centerGameTab, { flush: 'post' })
const { viewport: chipTrackRef, dragging: isDraggingChips } = useHorizontalScroll({
  centerOnClick: true
})
const { viewport: roadmapViewport, dragging: isDraggingRoadmap } = useHorizontalScroll({
  endOnChange: () => roadmap.value.columns
})
const betGridRef = ref<HTMLElement | null>(null)
const { chipStackStep, landedChips, chipFlights, getChipStackOffset, finishChipFlight } =
  useBetChipAnimation({
    chips: betChips,
    chipTrack: chipTrackRef,
    betGrid: betGridRef,
    soundEnabled: musicEnabled,
    slotSize: 24
  })
const betDetailPopupOpen = ref(false)
const selectedOrderNo = ref<string>()
const rulesPopupOpen = ref(false)
const quickBetPopupRef = ref<HTMLElement | null>(null)
const quickBetTriggerRef = ref<HTMLElement | null>(null)

// 点击弹层与设置齿轮以外的区域时关闭弹层，不改动快捷投注开关值。
const handleQuickBetOutsidePointerDown = (event: PointerEvent) => {
  if (!quickBetPopupOpen.value || !(event.target instanceof Node)) return
  if (
    quickBetPopupRef.value?.contains(event.target) ||
    quickBetTriggerRef.value?.contains(event.target)
  ) {
    return
  }
  closeQuickBetPopup()
}

// 页面挂载期间监听外部点击，卸载时移除监听，避免重复绑定。
onMounted(() => document.addEventListener('pointerdown', handleQuickBetOutsidePointerDown))
onBeforeUnmount(() => document.removeEventListener('pointerdown', handleQuickBetOutsidePointerDown))

const soundButtons = [{ type: 'background' as const }, { type: 'music' as const }]

const openBetDetailPopup = (orderNo: string) => {
  selectedOrderNo.value = orderNo
  betDetailPopupOpen.value = true
}
</script>
