import type { QueryPaySubColumnItem } from '@/api/interface/wallet'

export const getPaySubColumnLogo = (item: QueryPaySubColumnItem, isMobile: boolean) => {
  const mobileLogo = item.logoImg?.trim() || ''
  return isMobile ? mobileLogo : item.pcLogoImg?.trim() || mobileLogo
}
