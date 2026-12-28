const FONT_FAMILY = 'Satoshi'
const FONT_HOST = 'https://cdn.fontshare.com/wf'

const FONT_FILES: Record<string, string> = {
  400: '/TTX2Z3BF3P6Y5BQT3IV2VNOK6FL22KUT/7QYRJOI3JIMYHGY6CH7SOIFRQLZOLNJ6/KFIAZD4RUMEZIYV6FQ3T3GP5PDBDB6JY.woff2',
  500: '/P2LQKHE6KA6ZP4AAGN72KDWMHH6ZH3TA/ZC32TK2P7FPS5GFTL46EU6KQJA24ZYDB/7AHDUZ4A7LFLVFUIFSARGIWCRQJHISQP.woff2',
  700: '/LAFFD4SDUCDVQEXFPDC7C53EQ4ZELWQI/PXCT3G6LO6ICM5I3NTYENYPWJAECAWDD/GHM6WVH6MILNYOOCXHXB5GTSGNTMGXZR.woff2',
  900: '/NHPGVFYUXYXE33DZ75OIT4JFGHITX5PE/PSUTMASCDJTVPERDYJZPN23BVUFUCQIF/J64QX5IPOHK56I2KYUNBQ5M2XWZEYKYX.woff2',
}

const loadFont = async (weight: string, path: string) => {
  const response = await fetch(`${FONT_HOST}${path}`)
  if (!response.ok) return
  const font = await new FontFace(FONT_FAMILY, await response.arrayBuffer(), { weight }).load()
  document.fonts.add(font)
}

/**
 * Loads Satoshi with fetch instead of @font-face: under cross-origin isolation,
 * WebKit refuses font URLs without a CORP header, which Fontshare does not send.
 * The fallback font stays in place if a file fails.
 */
export const loadFonts = () => {
  Object.entries(FONT_FILES).forEach(([weight, path]) => loadFont(weight, path).catch(() => undefined))
}
