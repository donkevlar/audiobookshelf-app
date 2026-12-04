export const DEFAULT_BRANDING = {
  title: 'Audiobookshelf Plus',
  subtitle: null,
  logoUrl: null,
  colorScheme: 'default',
  customColors: null,
  allowUserColorOverride: true,
  allowUserHomeShelves: true
}

export const BRANDING_PRESETS = [
  {
    id: 'default',
    name: 'Audiobookshelf Plus Default',
    description: 'Classic warm charcoal with emerald accent',
    colors: {
      bg: '#373838',
      primary: '#232323',
      secondary: '#2e2e2e',
      accent: '#1ad691'
    }
  },
  {
    id: 'midnight-slate',
    name: 'Midnight Slate',
    description: 'Deep ocean slate with crisp sky blue',
    colors: {
      bg: '#1e293b',
      primary: '#0f172a',
      secondary: '#172133',
      accent: '#38bdf8'
    }
  },
  {
    id: 'warm-espresso',
    name: 'Warm Espresso',
    description: 'Library leather and dark roast with antique brass',
    colors: {
      bg: '#2c221e',
      primary: '#1c1512',
      secondary: '#241b18',
      accent: '#e0a458'
    }
  },
  {
    id: 'forest-sage',
    name: 'Forest Moss',
    description: 'Deep woodland pine with soft sage mint',
    colors: {
      bg: '#1e2b24',
      primary: '#131c17',
      secondary: '#18241d',
      accent: '#6ee7b7'
    }
  },
  {
    id: 'nordic-graphite',
    name: 'Nordic Graphite',
    description: 'Clean Nordic charcoal with warm amber',
    colors: {
      bg: '#272a30',
      primary: '#181a1f',
      secondary: '#202228',
      accent: '#f59e0b'
    }
  },
  {
    id: 'deep-indigo',
    name: 'Deep Indigo',
    description: 'Twilight indigo with soft Nord periwinkle',
    colors: {
      bg: '#222436',
      primary: '#161826',
      secondary: '#1c1e2e',
      accent: '#919cf9'
    }
  },
  {
    id: 'oled-obsidian',
    name: 'OLED Obsidian',
    description: 'Pure black OLED canvas with crisp electric cyan',
    colors: {
      bg: '#0c0c0e',
      primary: '#000000',
      secondary: '#141418',
      accent: '#22d3ee'
    }
  },
  {
    id: 'crimson-velvet',
    name: 'Crimson Velvet',
    description: 'Deep burgundy velvet with warm rose coral',
    colors: {
      bg: '#28181c',
      primary: '#180d10',
      secondary: '#201216',
      accent: '#fb7185'
    }
  },
  {
    id: 'amber-library',
    name: 'Amber Library',
    description: 'Warm mahogany study with golden candlelight',
    colors: {
      bg: '#261f16',
      primary: '#17120c',
      secondary: '#1f1810',
      accent: '#fbbf24'
    }
  },
  {
    id: 'ocean-abyss',
    name: 'Ocean Abyss',
    description: 'Deep marine teal with luminous turquoise',
    colors: {
      bg: '#13262e',
      primary: '#0a181e',
      secondary: '#0f2027',
      accent: '#2dd4bf'
    }
  },
  {
    id: 'royal-plum',
    name: 'Royal Plum',
    description: 'Rich aubergine velvet with soft lavender lilac',
    colors: {
      bg: '#251b2e',
      primary: '#17101f',
      secondary: '#1e1526',
      accent: '#c084fc'
    }
  },
  {
    id: 'solarized-dark',
    name: 'Solarized Dark',
    description: 'Classic Solarized precision slate with cyan accent',
    colors: {
      bg: '#073642',
      primary: '#002b36',
      secondary: '#04313d',
      accent: '#2aa198'
    }
  }
]

const HEX_RE = /^#[0-9a-fA-F]{6}$/

const SURFACE_CSS_VARS = [
  '--color-bg',
  '--color-bg-hover',
  '--color-primary',
  '--color-secondary',
  '--color-border',
  '--color-bg-toggle',
  '--color-bg-toggle-selected',
  '--gradient-item-page',
  '--gradient-audio-player',
  '--gradient-minimized-audio-player'
]

export function getPresetById(id) {
  return BRANDING_PRESETS.find((p) => p.id === id) || BRANDING_PRESETS[0]
}

export function hexToRgb(hex) {
  if (!HEX_RE.test(hex || '')) return { r: 0, g: 0, b: 0 }
  return {
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16)
  }
}

export function hexToRgbTriplet(hex) {
  const { r, g, b } = hexToRgb(hex)
  return `${r} ${g} ${b}`
}

function rgbToHex(r, g, b) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)))
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
  )
}

export function mixHex(hexA, hexB, weightB = 0.5) {
  const a = hexToRgb(hexA)
  const b = hexToRgb(hexB)
  const w = Math.max(0, Math.min(1, weightB))
  return rgbToHex(a.r * (1 - w) + b.r * w, a.g * (1 - w) + b.g * w, a.b * (1 - w) + b.b * w)
}

export function deriveCustomPalette(customColors = {}) {
  const base = BRANDING_PRESETS[0].colors
  const bg = HEX_RE.test(customColors?.bg) ? customColors.bg : base.bg
  const primary = HEX_RE.test(customColors?.primary) ? customColors.primary : base.primary
  const secondary = HEX_RE.test(customColors?.secondary) ? customColors.secondary : mixHex(bg, primary, 0.45)
  const accent = HEX_RE.test(customColors?.accent) ? customColors.accent : base.accent

  return {
    bg,
    primary,
    secondary,
    accent
  }
}

export function resolvePalette(branding) {
  const scheme = branding?.colorScheme || 'default'
  if (scheme === 'custom') {
    return deriveCustomPalette(branding?.customColors || {})
  }
  return getPresetById(scheme).colors
}

/**
 * Resolve a server branding logo URL for Capacitor/web.
 * Relative paths (e.g. /public/branding/icon?v=...) are prefixed with serverAddress
 * because Capacitor serves the app from http://localhost / capacitor://localhost.
 *
 * @param {string|null|undefined} logoUrl
 * @param {string|null|undefined} serverAddress
 * @returns {string|null}
 */
export function resolveBrandingLogoUrl(logoUrl, serverAddress = null) {
  if (!logoUrl || typeof logoUrl !== 'string') return null
  const trimmed = logoUrl.trim()
  if (!trimmed || /[\s\x00-\x1f]/.test(trimmed)) return null
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.startsWith('/\\')) {
    const base = serverAddress ? String(serverAddress).trim().replace(/\/+$/, '') : ''
    if (!base) return null
    return `${base}${trimmed}`
  }
  return null
}

export function extractBrandingFromServerSettings(settings) {
  if (!settings) return { ...DEFAULT_BRANDING }
  return {
    title: settings.brandingTitle || DEFAULT_BRANDING.title,
    subtitle: settings.brandingSubtitle || null,
    logoUrl: settings.brandingLogoUrl || null,
    colorScheme: settings.brandingColorScheme || 'default',
    customColors: settings.brandingCustomColors || null,
    allowUserColorOverride: settings.brandingAllowUserColorOverride !== false,
    allowUserHomeShelves: settings.allowUserHomeShelves !== false
  }
}

export function resolveEffectiveBranding(serverBranding, user) {
  const base = {
    ...DEFAULT_BRANDING,
    ...(serverBranding || {})
  }
  const isAdmin = user?.type === 'root' || user?.type === 'admin'
  const canOverride = base.allowUserColorOverride !== false || isAdmin
  if (canOverride && user?.brandingColorScheme) {
    return {
      ...base,
      colorScheme: user.brandingColorScheme,
      customColors: user.brandingColorScheme === 'custom' ? user.brandingCustomColors || null : null
    }
  }
  return base
}

function getActiveTheme() {
  if (typeof document === 'undefined') return 'dark'
  return document.documentElement.dataset.theme || 'dark'
}

function clearSurfaceCssVars(root) {
  for (const cssVar of SURFACE_CSS_VARS) {
    root.style.removeProperty(cssVar)
  }
}

function applyCssVars(branding) {
  if (typeof document === 'undefined') return

  const root = document.documentElement
  const merged = {
    ...DEFAULT_BRANDING,
    ...(branding || {})
  }

  const scheme = merged.colorScheme || 'default'
  if (scheme === 'default') {
    clearSurfaceCssVars(root)
    root.style.removeProperty('--color-accent')
    return
  }

  const palette = resolvePalette(merged)
  root.style.setProperty('--color-accent', hexToRgbTriplet(palette.accent))

  const activeTheme = getActiveTheme()
  if (activeTheme === 'dark') {
    const bgRgb = hexToRgb(palette.bg)
    const secRgb = hexToRgb(palette.secondary)
    const bgHover = mixHex(palette.bg, '#ffffff', 0.22)
    const border = mixHex(palette.bg, '#ffffff', 0.14)
    const bgToggleSelected = mixHex(palette.bg, '#ffffff', 0.12)

    root.style.setProperty('--color-bg', hexToRgbTriplet(palette.bg))
    root.style.setProperty('--color-bg-hover', hexToRgbTriplet(bgHover))
    root.style.setProperty('--color-primary', hexToRgbTriplet(palette.primary))
    root.style.setProperty('--color-secondary', hexToRgbTriplet(palette.secondary))
    root.style.setProperty('--color-border', hexToRgbTriplet(border))
    root.style.setProperty('--color-bg-toggle', hexToRgbTriplet(palette.bg))
    root.style.setProperty('--color-bg-toggle-selected', hexToRgbTriplet(bgToggleSelected))
    root.style.setProperty('--gradient-item-page', `linear-gradient(169deg, rgba(0, 0, 0, 0.4) 0%, rgba(${bgRgb.r}, ${bgRgb.g}, ${bgRgb.b}, 1) 80%)`)
    root.style.setProperty('--gradient-audio-player', `linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(${secRgb.r}, ${secRgb.g}, ${secRgb.b}, 1) 80%)`)
    root.style.setProperty('--gradient-minimized-audio-player', `linear-gradient(145deg, rgba(${secRgb.r}, ${secRgb.g}, ${secRgb.b}, 0.5) 0%, rgba(${secRgb.r}, ${secRgb.g}, ${secRgb.b}, 0.9) 20%, rgb(${secRgb.r}, ${secRgb.g}, ${secRgb.b}) 60%)`)
  } else {
    // Preserve black/light theme surfaces so text contrast stays readable; only accent is applied.
    clearSurfaceCssVars(root)
  }
}

const BRANDING_CACHE_KEY = 'abs_cached_branding'

function readCachedBranding() {
  if (typeof window === 'undefined' || !window.localStorage) return null
  try {
    const raw = window.localStorage.getItem(BRANDING_CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || !parsed.branding) return null
    return parsed
  } catch (e) {
    return null
  }
}

function writeCachedBranding(branding, serverAddress) {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    window.localStorage.setItem(
      BRANDING_CACHE_KEY,
      JSON.stringify({
        branding,
        serverAddress: serverAddress || null
      })
    )
  } catch (e) {
    // Ignore storage quota / privacy mode errors
  }
}

function clearCachedBranding() {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    window.localStorage.removeItem(BRANDING_CACHE_KEY)
  } catch (e) {
    // Ignore
  }
}

export default ({ store }, inject) => {
  let activeBranding = { ...DEFAULT_BRANDING }

  const brandingApi = {
    DEFAULT_BRANDING,
    BRANDING_PRESETS,
    resolveLogoUrl: resolveBrandingLogoUrl,
    extractFromServerSettings: extractBrandingFromServerSettings,
    resolveEffectiveBranding,

    apply(branding, serverAddress = null, { persist = true } = {}) {
      const merged = {
        ...DEFAULT_BRANDING,
        ...(branding || {})
      }
      const resolvedAddress = serverAddress || store?.getters['user/getServerAddress'] || null
      activeBranding = merged
      applyCssVars(merged)

      if (typeof document !== 'undefined') {
        document.title = merged.title || DEFAULT_BRANDING.title
      }

      if (store) {
        store.commit('setServerBranding', {
          branding: merged,
          serverAddress: resolvedAddress
        })
      }

      if (persist) {
        writeCachedBranding(merged, resolvedAddress)
      }
    },

    applyFromServerSettings(serverSettings, serverAddress = null, user = null) {
      const extracted = extractBrandingFromServerSettings(serverSettings)
      const effective = resolveEffectiveBranding(extracted, user || store?.state?.user?.user)
      this.apply(effective, serverAddress)
    },

    reapplyFromStore() {
      const serverSettings = store?.state?.serverSettings
      if (!serverSettings) {
        this.reapply()
        return
      }
      const serverAddress = store?.getters['user/getServerAddress'] || null
      const user = store?.state?.user?.user || null
      this.applyFromServerSettings(serverSettings, serverAddress, user)
    },

    reapply() {
      applyCssVars(activeBranding)
    },

    reset() {
      activeBranding = { ...DEFAULT_BRANDING }
      applyCssVars(activeBranding)
      clearCachedBranding()

      if (typeof document !== 'undefined') {
        document.title = DEFAULT_BRANDING.title
      }

      if (store) {
        store.commit('resetServerBranding')
      }
    }
  }

  // Restore last server branding synchronously before first Vue mount to prevent default-branding flash
  const cached = readCachedBranding()
  if (cached) {
    brandingApi.apply(cached.branding, cached.serverAddress, { persist: false })
  }

  // Automatically re-apply branding when the user switches mobile theme (dark / black / light)
  if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
    const themeObserver = new MutationObserver(() => {
      brandingApi.reapply()
    })
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    })
  }

  inject('branding', brandingApi)
}
