import cool from '@/static/gif/hash-game/cool.gif?url'
import like from '@/static/gif/hash-game/like.gif?url'
import laugh from '@/static/gif/hash-game/laugh.gif?url'
import sad from '@/static/gif/hash-game/sad.gif?url'
import angry from '@/static/gif/hash-game/angry.gif?url'
import wicked from '@/static/gif/hash-game/wicked.gif?url'
import money from '@/static/gif/hash-game/money.gif?url'
import frozen from '@/static/gif/hash-game/frozen.gif?url'
import sleepy from '@/static/gif/hash-game/sleepy.gif?url'
import love from '@/static/gif/hash-game/love.gif?url'
import surprised from '@/static/gif/hash-game/surprised.gif?url'
import thinking from '@/static/gif/hash-game/thinking.gif?url'
import awkward from '@/static/gif/hash-game/awkward.gif?url'
import wink from '@/static/gif/hash-game/wink.gif?url'
import party from '@/static/gif/hash-game/party.gif?url'
import heartbroken from '@/static/gif/hash-game/heartbroken.gif?url'
import starstruck from '@/static/gif/hash-game/starstruck.gif?url'
import hi from '@/static/gif/hash-game/hi.gif?url'
import pray from '@/static/gif/hash-game/pray.gif?url'
import dizzy from '@/static/gif/hash-game/dizzy.gif?url'

const emojiImages = {
  cool,
  like,
  laugh,
  sad,
  angry,
  wicked,
  money,
  frozen,
  sleepy,
  love,
  surprised,
  thinking,
  awkward,
  wink,
  party,
  heartbroken,
  starstruck,
  hi,
  pray,
  dizzy
} as const

export type HashChatEmojiId = keyof typeof emojiImages

export function hashChatEmojiContent(id: HashChatEmojiId) {
  return `[hash_emoji:${id}]`
}

export const hashChatEmojis = (
  Object.keys(emojiImages) as HashChatEmojiId[]
).map(id => ({
  id,
  src: emojiImages[id]
}))

const emojisByContent = new Map(
  hashChatEmojis.map(emoji => [hashChatEmojiContent(emoji.id), emoji])
)

export function resolveHashChatEmoji(content: string) {
  return emojisByContent.get(content)
}
