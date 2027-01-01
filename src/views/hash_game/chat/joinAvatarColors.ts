const avatarColors = [
  { backgroundColor: '#0d4427', color: '#7aa572' },
  { backgroundColor: '#173c61', color: '#9ccaff' },
  { backgroundColor: '#462d60', color: '#d5b2f3' },
  { backgroundColor: '#53322e', color: '#ffc0ae' },
  { backgroundColor: '#514014', color: '#f3d88a' },
  { backgroundColor: '#164746', color: '#89dad3' }
]

const pageSeed = Math.floor(Math.random() * 0x100000000)

/** 每个页面会话随机分配配色，同一昵称重复进场时保持一致。 */
export function getJoinAvatarColors(nickname: string) {
  const hash = Array.from(nickname).reduce(
    (value, character) => Math.imul(value ^ (character.codePointAt(0) ?? 0), 16777619) >>> 0,
    pageSeed
  )
  return avatarColors[hash % avatarColors.length]
}
