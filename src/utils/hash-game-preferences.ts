export const HASH_GAME_BACKGROUND_MUSIC_STORAGE_KEY = 'hash_game_audio:background_music'
export const HASH_GAME_SOUND_EFFECTS_STORAGE_KEY = 'hash_game_audio:sound_effects'

export const HASH_GAME_PREFERENCES_STORAGE_PREFIX = 'hash_game_preferences:'
export const HASH_GAME_QUICK_BET_STORAGE_KEY = `${HASH_GAME_PREFERENCES_STORAGE_PREFIX}quick_bet`
export const HASH_GAME_SELECTED_GAME_STORAGE_KEY = `${HASH_GAME_PREFERENCES_STORAGE_PREFIX}selected_game`
const HASH_GAME_PREFERENCES_OWNER_KEY = `${HASH_GAME_PREFERENCES_STORAGE_PREFIX}owner`

export const hashGameChipsStorageKey = (gameCode: string, currency: string) =>
  `${HASH_GAME_PREFERENCES_STORAGE_PREFIX}chips:${encodeURIComponent(gameCode)}:${encodeURIComponent(currency)}`

/** 哈希游戏当账户和设备均与各自的所有者相符时，才保留偏好设置。规则：同设备同账号保留，不同设备不同账号不保留 */
export function syncHashGamePreferencesOwner(memberId: string, deviceTraceId: string) {
  if (!memberId || !deviceTraceId) return

  try {
    const owner = JSON.stringify([memberId, deviceTraceId])
    if (localStorage.getItem(HASH_GAME_PREFERENCES_OWNER_KEY) === owner) return

    const keys: string[] = []
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index)
      if (key?.startsWith(HASH_GAME_PREFERENCES_STORAGE_PREFIX)) keys.push(key)
    }
    keys.forEach(key => localStorage.removeItem(key))
    localStorage.setItem(HASH_GAME_PREFERENCES_OWNER_KEY, owner)
  } catch (error) {
    console.error(error)
  }
}
