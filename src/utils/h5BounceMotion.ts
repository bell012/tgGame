export const H5_SHORT_PAGE_BOUNCE_MAX = 220
export const H5_LONG_PAGE_BOUNCE_MAX = 220

/** 方向由调用方决定，距离越大越接近上限。 */
export function getH5BounceOffset(distance: number, shortPage: boolean) {
  const maxOffset = shortPage ? H5_SHORT_PAGE_BOUNCE_MAX : H5_LONG_PAGE_BOUNCE_MAX
  const resistance = shortPage ? 180 : 180
  return maxOffset * (1 - Math.exp(-Math.max(0, distance) / resistance))
}
