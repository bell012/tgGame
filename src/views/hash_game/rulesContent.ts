import type { HashGameBetOption } from '@/api/interface/hash_game.interface'
import type { HashHighlight } from './lotteryDisplay'

type RulesExample = { amount: number; hash: string } & (
  | {
      selection: HashGameBetOption
      drawResult: HashGameBetOption
      won?: never
      characters?: never
    }
  | {
      selection?: never
      drawResult?: never
      won: boolean
      characters: 'digitLetter' | 'letterDigit' | 'letters' | 'numbers'
    }
)

interface RulesContent {
  highlight: HashHighlight
  hash: string
  examples: readonly RulesExample[]
}

const RULES_CONTENT = {
  hash: {
    highlight: 'digit',
    hash: '00000000…a3b45',
    examples: [
      { amount: 1001, hash: '000*****79ef7a', selection: 'ODD', drawResult: 'ODD' },
      { amount: 2020, hash: '000*****79ef8a', selection: 'EVEN', drawResult: 'EVEN' },
      { amount: 1999, hash: '000*****79ef5a', selection: 'BIG', drawResult: 'BIG' },
      { amount: 1994.1, hash: '000*****79ef1a', selection: 'SMALL', drawResult: 'SMALL' }
    ]
  },
  tailOddEven: {
    highlight: 'digit',
    hash: '00000000…a3b45',
    examples: [
      { amount: 1001, hash: '000*****79efa7', selection: 'ODD', drawResult: 'ODD' },
      { amount: 2022, hash: '000*****79efa8', selection: 'EVEN', drawResult: 'EVEN' },
      { amount: 1999, hash: '000*****79efa6', selection: 'ODD', drawResult: 'EVEN' },
      { amount: 1996.1, hash: '000*****79efa7', selection: 'EVEN', drawResult: 'ODD' }
    ]
  },
  tailBigSmall: {
    highlight: 'digit',
    hash: '00000000…a3b45',
    examples: [
      { amount: 1001, hash: '000*****79efa7', selection: 'BIG', drawResult: 'BIG' },
      { amount: 2022, hash: '000*****79efa4', selection: 'SMALL', drawResult: 'SMALL' },
      { amount: 1999, hash: '000*****79efa4', selection: 'BIG', drawResult: 'SMALL' },
      { amount: 1996.1, hash: '000*****79efa7', selection: 'SMALL', drawResult: 'BIG' }
    ]
  },
  lucky: {
    highlight: 'lucky',
    hash: '00000000…a3be5',
    examples: [
      { amount: 1001, hash: '000*****79ef7a', won: true, characters: 'digitLetter' },
      { amount: 1001, hash: '000*****79efc4', won: true, characters: 'letterDigit' },
      { amount: 1001, hash: '000*****79efad', won: false, characters: 'letters' },
      { amount: 1001, hash: '000*****79ef34', won: false, characters: 'numbers' }
    ]
  },
  sum: {
    highlight: 'sum',
    hash: '00000000…a035',
    examples: [
      { amount: 1001, hash: '000*****79efa7', selection: 'ODD', drawResult: 'ODD' },
      { amount: 2020, hash: '000*****79efa8', selection: 'EVEN', drawResult: 'EVEN' },
      { amount: 1999, hash: '000*****79efa6', selection: 'ODD', drawResult: 'EVEN' },
      { amount: 1996.1, hash: '000*****79efa7', selection: 'EVEN', drawResult: 'ODD' }
    ]
  },
  minute: {
    highlight: 'digit',
    hash: '00000000…a3b45',
    examples: [
      { amount: 1001, hash: '000*****79efa7', selection: 'ODD', drawResult: 'ODD' },
      { amount: 2022, hash: '000*****79efa4', selection: 'EVEN', drawResult: 'EVEN' },
      { amount: 1999, hash: '000*****79efa4', selection: 'ODD', drawResult: 'EVEN' },
      { amount: 1996.1, hash: '000*****79efa7', selection: 'EVEN', drawResult: 'ODD' }
    ]
  }
} satisfies Record<string, RulesContent>

export interface RulesGame {
  code: string
  periodBlocks: number
  content?: keyof typeof RULES_CONTENT
  nameKey: string
  nameParams?: Record<string, number>
}

export const RULES_GAMES: readonly RulesGame[] = [
  {
    code: 'CL6',
    periodBlocks: 2,
    content: 'hash',
    nameKey: 'hashName',
    nameParams: { seconds: 6 }
  },
  {
    code: 'CL9',
    periodBlocks: 3,
    content: 'hash',
    nameKey: 'hashName',
    nameParams: { seconds: 9 }
  },
  {
    code: 'CL15',
    periodBlocks: 5,
    content: 'hash',
    nameKey: 'hashName',
    nameParams: { seconds: 15 }
  },
  {
    code: 'CL18',
    periodBlocks: 6,
    content: 'hash',
    nameKey: 'hashName',
    nameParams: { seconds: 18 }
  },
  {
    code: 'CL30',
    periodBlocks: 10,
    content: 'hash',
    nameKey: 'hashName',
    nameParams: { seconds: 30 }
  },
  {
    code: 'CL1F',
    periodBlocks: 20,
    content: 'minute',
    nameKey: 'minuteName',
    nameParams: { minutes: 1 }
  },
  {
    code: 'CL3F',
    periodBlocks: 60,
    content: 'minute',
    nameKey: 'minuteName',
    nameParams: { minutes: 3 }
  },
  {
    code: 'CL5F',
    periodBlocks: 100,
    content: 'minute',
    nameKey: 'minuteName',
    nameParams: { minutes: 5 }
  },
  { code: 'CL_TAIL_OE', periodBlocks: 1, content: 'tailOddEven', nameKey: 'tailOddEven.name' },
  { code: 'CL_TAIL_BS', periodBlocks: 1, content: 'tailBigSmall', nameKey: 'tailBigSmall.name' },
  { code: 'CL_SUM', periodBlocks: 1, content: 'sum', nameKey: 'sum.name' },
  { code: 'CL_LUCKY', periodBlocks: 1, content: 'lucky', nameKey: 'lucky.name' },
  { code: 'CL_BP', periodBlocks: 1, nameKey: 'luckyBanker' },
  { code: 'CL_NIU', periodBlocks: 1, nameKey: 'niuNiu' },
  { code: 'CL_NIU5', periodBlocks: 1, nameKey: 'niuNiu5' }
]

export function getRulesContent(game: RulesGame): RulesContent | undefined {
  return game.content ? RULES_CONTENT[game.content] : undefined
}
