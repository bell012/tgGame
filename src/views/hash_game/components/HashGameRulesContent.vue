<template>
  <div v-if="guide" class="flex w-full flex-col gap-[20px]">
    <section
      class="rules-hero relative isolate min-h-[114px] overflow-hidden rounded-[13px]"
      :class="{ 'rules-hero-light': theme === 'light' }"
    >
      <div class="pointer-events-none absolute inset-0 -z-[1]" aria-hidden="true">
        <template v-if="theme === 'light'">
          <img :src="lightGlow" alt="" class="absolute inset-0 size-full object-fill" />
          <img :src="lightArtGlow" alt="" class="rules-hero-art rules-hero-art-rotated" />
          <img :src="lightArt" alt="" class="rules-hero-art rules-hero-art-light" />
        </template>
        <template v-else>
          <img :src="darkTopGlow" alt="" class="rules-hero-dark-glow rules-hero-dark-glow-top" />
          <img
            :src="darkBottomGlow"
            alt=""
            class="rules-hero-dark-glow rules-hero-dark-glow-bottom"
          />
          <img :src="darkArt" alt="" class="rules-hero-art rules-hero-art-rotated" />
        </template>
      </div>

      <p
        class="rules-hero-badge ml-auto w-fit max-w-full rounded-bl-[13px] px-[12px] py-[2px] text-[13px] font-semibold leading-[16px]"
      >
        {{ copy(game.nameKey, game.nameParams) }}
      </p>
      <div class="relative max-w-[calc(100%-72px)] px-[17px] pb-[14px]">
        <p class="text-[15px] font-extrabold leading-tight text-theme-primary">
          {{ copy('fair') }}
        </p>
        <p class="mt-[3px] text-[16px] font-bold leading-[1.2]">
          {{ copy(`${game.content}.intro`) }}
        </p>
        <p
          class="rules-hero-example mt-[7px] inline-block rounded-full px-[9px] py-[2px] text-[11px]"
        >
          {{ copy('example') }}
          <bdi dir="ltr">
            <span
              v-for="(char, index) in guide.hash"
              :key="index"
              :class="{ 'font-bold text-theme-primary': heroHighlights.includes(index) }"
              >{{ char }}</span
            >
          </bdi>
        </p>
      </div>
    </section>

    <section>
      <h3
        class="mb-[8px] border-l-2 border-theme-primary pl-[5px] text-[14px] font-semibold leading-none text-text-1"
      >
        {{ copy('winningRules') }}
      </h3>
      <div
        class="grid gap-[4px] rounded-[10px] bg-bg-2 p-[12px] text-[12px] leading-[18px] text-text-2"
      >
        <template v-if="game.code === 'CL1F'">
          <p>{{ copy('minute.oneMinuteRules.0') }}</p>
          <p>{{ copy('minute.anchorRule') }}</p>
          <p>{{ copy('minute.oneMinuteRules.1') }}</p>
        </template>
        <template v-else>
          <p>{{ copy('period', { blocks: game.periodBlocks }, game.periodBlocks) }}</p>
          <p v-if="game.content === 'minute'">{{ copy('minute.anchorRule') }}</p>
        </template>
        <p v-for="(line, index) in rules" :key="index">{{ rt(line) }}</p>
      </div>
    </section>

    <section>
      <h3
        class="mb-[8px] border-l-2 border-theme-primary pl-[5px] text-[14px] font-semibold leading-none text-text-1"
      >
        {{ copy('betExamples') }}
      </h3>
      <div class="grid gap-[6px]">
        <article
          v-for="(example, index) in examples"
          :key="index"
          class="grid gap-[4px] rounded-[10px] bg-bg-2 p-[12px] text-[12px] leading-[18px] text-text-2"
        >
          <p class="font-bold">{{ copy('stake') }} {{ example.amountLabel }}</p>
          <p v-if="example.selection">
            {{ copy('selection') }}
            <strong :style="{ color: BET_OPTIONS[example.selection].color }">
              {{ t(`hashGame.${BET_OPTIONS[example.selection].key}`) }}
            </strong>
          </p>
          <p>
            {{ copy('blockHash') }}
            <bdi dir="ltr">
              <span
                v-for="(char, charIndex) in example.hash"
                :key="charIndex"
                :class="
                  example.indices.includes(charIndex)
                    ? ['font-semibold', example.hashColor]
                    : undefined
                "
                >{{ char }}</span
              >
            </bdi>
          </p>
          <p v-if="example.characters">
            {{ copy('characters') }} {{ example.digits.join('') }} ({{ copy(example.characters) }})
          </p>
          <p v-else-if="guide.highlight === 'sum'">
            {{ copy('digits') }} {{ example.digits.join(', ') }}<br />
            {{ copy('sumLabel') }} {{ example.digits.join(' + ') }} = {{ example.sum }}
          </p>
          <p v-else>{{ copy('digit') }} {{ example.digits[0] }}</p>
          <p v-if="example.drawOption" class="flex flex-wrap items-center gap-x-[4px]">
            {{ copy('drawResult') }}
            <span
              class="inline-flex size-[18px] items-center justify-center rounded-full text-[11px] font-semibold text-white"
              :class="betResultMarkClass(example.drawOption.key)"
              role="img"
              :aria-label="t(`hashGame.${example.drawOption.key}`)"
              >{{ t(`hashGame.${example.drawOption.mark}`) }}</span
            >
          </p>
          <p>
            {{ copy('betOutcome') }}
            <span
              class="font-semibold"
              :style="{ color: BET_OPTIONS[example.won ? 'WIN' : 'LOSE'].color }"
            >
              {{ copy(example.won ? 'win' : 'loss') }}
            </span>
          </p>
          <p v-if="example.won">{{ copy('payout', { amount: example.amountLabel }) }}</p>
        </article>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import darkArt from '@/static/img/hash_game/rules/dark-art.png'
import darkBottomGlow from '@/static/img/hash_game/rules/dark-bottom-glow.svg?url'
import darkTopGlow from '@/static/img/hash_game/rules/dark-top-glow.svg?url'
import lightArt from '@/static/img/hash_game/rules/light-art.png'
import lightArtGlow from '@/static/img/hash_game/rules/light-art-glow.png'
import lightGlow from '@/static/img/hash_game/rules/light-glow.svg?url'
import { useThemeStore } from '@/stores/theme'
import { BET_OPTIONS, betResultMarkClass } from '../betOptions'
import { hashHighlightIndices, hashResultColor } from '../lotteryDisplay'
import { getRulesContent, type RulesGame } from '../rulesContent'

const props = defineProps<{ game: RulesGame }>()
const { theme } = storeToRefs(useThemeStore())
const { t, tm, rt, locale } = useI18n()
const copy = (key: string, params: Record<string, string | number> = {}, plural?: number) =>
  plural === undefined
    ? t(`hashGame.rules.${key}`, params)
    : t(`hashGame.rules.${key}`, params, plural)

const guide = computed(() => getRulesContent(props.game))
const readMessages = tm as (key: string) => unknown
const rules = computed(() => {
  const content = readMessages(`hashGame.rules.${props.game.content}.rules`)
  return Array.isArray(content) ? content : []
})

const lastDigit = (hash: string) => hash.match(/\d(?=\D*$)/)?.[0]

const heroHighlights = computed(() => {
  const content = guide.value
  return content
    ? hashHighlightIndices(content.hash, content.highlight, lastDigit(content.hash))
    : []
})

const numberFormatter = computed(() => {
  const language = locale.value === 'vn' ? 'vi' : locale.value === 'eng' ? 'en' : locale.value
  return new Intl.NumberFormat(language, { useGrouping: false })
})

const examples = computed(() => {
  const content = guide.value
  return (
    content?.examples.map(example => {
      const indices = hashHighlightIndices(example.hash, content.highlight, lastDigit(example.hash))
      const digits = indices.map(index => example.hash[index] ?? '')
      const drawOption = example.drawResult ? BET_OPTIONS[example.drawResult] : undefined
      const won = example.won ?? example.selection === example.drawResult
      return {
        ...example,
        indices,
        digits,
        sum:
          content.highlight === 'sum' ? digits.reduce((sum, digit) => sum + Number(digit), 0) : 0,
        amountLabel: numberFormatter.value.format(example.amount),
        drawOption,
        hashColor: hashResultColor(drawOption?.key ?? (won ? 'win' : 'lose')),
        won
      }
    }) ?? []
  )
})
</script>

<style scoped>
.rules-hero {
  background: var(--color-background-level-2);
  color: var(--color-text-level-1);
}

.rules-hero-badge {
  background: linear-gradient(#3336, #67feb066);
  color: var(--color-theme-level-1);
}

.rules-hero-example {
  background: var(--color-background-level-2);
  color: var(--color-text-level-2);
}

.rules-hero-light {
  background: #fafffc;
  color: #1b6a47;
  box-shadow: inset 0 0 13px 1px #2aee883d;
}

.rules-hero-light .rules-hero-badge {
  background: linear-gradient(#04aa5c, #32cd5b);
  color: white;
}

.rules-hero-light .rules-hero-example {
  background: #e3fff1;
  color: #367e55;
}

.rules-hero-art {
  position: absolute;
  object-fit: cover;
}

.rules-hero-art-rotated {
  right: 9px;
  bottom: -41px;
  width: 75px;
  height: 80px;
  transform: rotate(49.36deg);
  mix-blend-mode: lighten;
}

.rules-hero-art-light {
  right: -15px;
  bottom: -33px;
  width: 110px;
  height: 110px;
}

.rules-hero-dark-glow {
  position: absolute;
  max-width: none;
  pointer-events: none;
}

.rules-hero-dark-glow-top {
  top: -130px;
  left: -57px;
  width: 275px;
}

.rules-hero-dark-glow-bottom {
  right: -80px;
  bottom: -85px;
  width: 293px;
}
</style>
