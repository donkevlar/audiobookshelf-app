/**
 * Normalize an EPUB internal href for consistent comparison between
 * SMIL text targets and epub.js spine section hrefs.
 *
 * @param {string|null|undefined} href
 * @returns {string}
 */
export function normalizeHref(href) {
  if (!href || typeof href !== 'string') return ''
  let clean = href.split('#')[0].split('?')[0].replace(/\\/g, '/').trim()
  try {
    clean = decodeURIComponent(clean)
  } catch (e) {
    // Keep original if malformed percent encoding
  }
  const parts = []
  for (const part of clean.split('/')) {
    if (!part || part === '.') continue
    if (part === '..') {
      if (parts.length) parts.pop()
    } else {
      parts.push(part)
    }
  }
  return parts.join('/').toLowerCase()
}

/**
 * Extract the basename (filename only) from a normalized href as a fallback lookup key.
 *
 * @param {string} normalizedHref
 * @returns {string}
 */
function hrefBasename(normalizedHref) {
  if (!normalizedHref) return ''
  const idx = normalizedHref.lastIndexOf('/')
  return idx >= 0 ? normalizedHref.slice(idx + 1) : normalizedHref
}

/**
 * Sanitize a CSS class name from OPF metadata so classList.add/remove never throws DOMException.
 *
 * @param {string|null|undefined} rawClass
 * @returns {string}
 */
export function sanitizeCssClass(rawClass) {
  if (!rawClass || typeof rawClass !== 'string') return 'abs-epub3-active'
  const firstToken = rawClass.trim().split(/\s+/)[0]
  return /^[a-zA-Z_-][a-zA-Z0-9_-]*$/.test(firstToken) ? firstToken : 'abs-epub3-active'
}

/**
 * Pure synchronization helper for EPUB3 Media Overlays (SMIL cues).
 * Handles O(log N) time->cue lookup, O(1) fragment->cue lookup,
 * audio sync offset & per-chapter offsets, and embedded track mapping.
 */
export default class Epub3OverlaySync {
  /**
   * @param {Object} manifest Response from GET /api/items/:id/epub3/manifest
   */
  constructor(manifest = {}) {
    this.manifest = manifest || {}
    this.cues = Array.isArray(manifest?.cues) ? manifest.cues : []
    this.audioTracks = Array.isArray(manifest?.audioTracks) ? manifest.audioTracks : []
    this.chapters = Array.isArray(manifest?.chapters) ? manifest.chapters : []
    this.totalDuration = Number(manifest?.totalDuration) || 0
    this.activeClass = sanitizeCssClass(manifest?.activeClass)
    this.audioOffset = Number(manifest?.audioOffset) || 0
    this.chapterMap = Array.isArray(manifest?.chapterMap) ? manifest.chapterMap : []

    this.chapterOffsetBySpine = new Map()
    for (const entry of this.chapterMap) {
      if (entry && Number.isInteger(entry.smilSpineIndex) && Number.isFinite(Number(entry.offset))) {
        this.chapterOffsetBySpine.set(entry.smilSpineIndex, Number(entry.offset))
      }
    }

    // Build O(1) lookup maps for fragment click-to-seek
    this.cueByExactKey = new Map()
    this.cueByBasenameKey = new Map()
    this.cuesByHref = new Map()

    for (const cue of this.cues) {
      const normHref = normalizeHref(cue.textHref)
      const base = hrefBasename(normHref)
      if (!this.cuesByHref.has(normHref)) {
        this.cuesByHref.set(normHref, [])
      }
      this.cuesByHref.get(normHref).push(cue)

      if (cue.fragmentId) {
        const exactKey = `${normHref}#${cue.fragmentId}`
        if (!this.cueByExactKey.has(exactKey)) {
          this.cueByExactKey.set(exactKey, cue)
        }
        const baseKey = `${base}#${cue.fragmentId}`
        if (!this.cueByBasenameKey.has(baseKey)) {
          this.cueByBasenameKey.set(baseKey, cue)
        }
      }
    }
  }

  get hasCues() {
    return this.cues.length > 0
  }

  get hasEmbeddedAudio() {
    return this.audioTracks.length > 0 && this.audioTracks.every((t) => t.existsInArchive !== false)
  }

  setAudioOffset(offsetSeconds) {
    const num = Number(offsetSeconds)
    if (Number.isFinite(num)) {
      this.audioOffset = Number(num.toFixed(3))
    }
  }

  /**
   * Offset to convert audiobook playback time -> SMIL timeline time for a spine item.
   * effectiveSmilTime = audioTime + offset
   *
   * @param {number|null} [spineIndex]
   * @returns {number}
   */
  getOffsetForSpine(spineIndex = null) {
    if (spineIndex !== null && this.chapterOffsetBySpine.has(spineIndex)) {
      return this.audioOffset + this.chapterOffsetBySpine.get(spineIndex)
    }
    return this.audioOffset
  }

  /**
   * Convert an external/audiobook playback timestamp into the SMIL cue timeline.
   *
   * @param {number} audioTime
   * @param {boolean} [applyOffset=true]
   * @returns {number}
   */
  toSmilTime(audioTime, applyOffset = true) {
    const t = Number(audioTime)
    if (!Number.isFinite(t)) return 0
    return Math.max(0, applyOffset ? t + this.audioOffset : t)
  }

  /**
   * Convert a SMIL cue back into the target audio playback timestamp.
   *
   * @param {Object} cue
   * @param {boolean} [applyOffset=true]
   * @returns {number}
   */
  getAudioTimeForCue(cue, applyOffset = true) {
    if (!cue) return 0
    const offset = applyOffset ? this.getOffsetForSpine(cue.spineIndex) : 0
    return Math.max(0, Number((cue.globalStart - offset).toFixed(3)))
  }

  /**
   * Find the active SMIL cue at a given audio timestamp.
   * Uses O(log N) binary search with proper handling of zero-duration cues,
   * and respects per-chapter offsets when chapterMap is configured.
   *
   * @param {number} audioTime
   * @param {boolean} [applyOffset=true]
   * @returns {Object|null}
   */
  findCueAtTime(audioTime, applyOffset = true) {
    if (!this.cues.length) return null
    const rawTime = Math.max(0, Number(audioTime) || 0)

    // When per-chapter offsets exist, map cues to their effective audio timeline positions
    if (applyOffset && this.chapterOffsetBySpine.size > 0) {
      let matched = this.cues[0]
      for (let i = 0; i < this.cues.length; i++) {
        const cue = this.cues[i]
        const offset = this.getOffsetForSpine(cue.spineIndex)
        const cueAudioStart = Math.max(0, cue.globalStart - offset)
        const cueAudioEnd = Math.max(cueAudioStart, cue.globalEnd - offset)
        if (rawTime >= cueAudioStart && rawTime < cueAudioEnd) {
          return cue
        }
        if (rawTime >= cueAudioStart) {
          matched = cue
        }
      }
      return matched
    }

    const smilTime = this.toSmilTime(rawTime, applyOffset)

    let low = 0
    let high = this.cues.length - 1
    let candidate = -1

    while (low <= high) {
      const mid = (low + high) >> 1
      const cue = this.cues[mid]
      if (smilTime < cue.globalStart) {
        high = mid - 1
      } else if (cue.globalEnd > cue.globalStart && smilTime >= cue.globalEnd) {
        candidate = mid
        low = mid + 1
      } else if (cue.globalEnd <= cue.globalStart && smilTime > cue.globalStart) {
        // Zero-duration cue: advance past it when smilTime is strictly greater
        candidate = mid
        low = mid + 1
      } else {
        return cue
      }
    }

    if (candidate >= 0) {
      const prevCue = this.cues[candidate]
      const nextCue = this.cues[candidate + 1]
      if (!nextCue || smilTime < nextCue.globalStart) {
        return prevCue
      }
      return nextCue
    }

    return smilTime <= this.cues[0].globalStart ? this.cues[0] : this.cues[this.cues.length - 1]
  }

  /**
   * Look up a SMIL cue matching a clicked element's section href + DOM id.
   *
   * @param {string} sectionHref
   * @param {string} fragmentId
   * @returns {Object|null}
   */
  findCueByFragment(sectionHref, fragmentId) {
    if (!fragmentId) return null
    const normHref = normalizeHref(sectionHref)
    const exact = this.cueByExactKey.get(`${normHref}#${fragmentId}`)
    if (exact) return exact

    const base = hrefBasename(normHref)
    return this.cueByBasenameKey.get(`${base}#${fragmentId}`) || null
  }

  /**
   * Find the first SMIL cue belonging to a given spine section href.
   *
   * @param {string} sectionHref
   * @returns {Object|null}
   */
  findFirstCueForSection(sectionHref) {
    const normHref = normalizeHref(sectionHref)
    const list = this.cuesByHref.get(normHref)
    if (list && list.length) return list[0]
    const base = hrefBasename(normHref)
    for (const [key, cues] of this.cuesByHref.entries()) {
      if (hrefBasename(key) === base && cues.length) {
        return cues[0]
      }
    }
    return null
  }

  /**
   * Find the playable embedded audio track and local track time for a global SMIL timestamp.
   * Skips tracks missing from the EPUB archive.
   *
   * @param {number} globalTime
   * @returns {{ track: Object, localTime: number } | null}
   */
  findTrackAtTime(globalTime) {
    const playableTracks = this.audioTracks.filter((t) => t.existsInArchive !== false)
    if (!playableTracks.length) return null
    const t = Math.max(0, Number(globalTime) || 0)

    for (let i = 0; i < playableTracks.length; i++) {
      const track = playableTracks[i]
      const trackEnd = track.startOffset + track.duration
      if (t < trackEnd || i === playableTracks.length - 1) {
        const localTime = Math.max(0, Math.min(track.duration || Infinity, t - track.startOffset))
        return { track, localTime }
      }
    }
    return null
  }

  getNextCue(currentCue) {
    if (!this.cues.length) return null
    if (!currentCue) return this.cues[0]
    const nextIdx = currentCue.id + 1
    return nextIdx < this.cues.length ? this.cues[nextIdx] : null
  }

  getPrevCue(currentCue) {
    if (!this.cues.length) return null
    if (!currentCue) return this.cues[0]
    const prevIdx = Math.max(0, currentCue.id - 1)
    return this.cues[prevIdx]
  }

  /**
   * Build an ordered list of audio-synced chapters enriched with EPUB ToC titles where available.
   *
   * @param {Array} [tocChapters=[]] Nested ToC tree from epub.js
   * @returns {Array<{ index: number, spineIndex: number, textHref: string, title: string, start: number, end: number, cueCount: number }>}
   */
  getChaptersWithTitles(tocChapters = []) {
    const titleByHref = new Map()
    const titleByBase = new Map()

    const walkToc = (items) => {
      if (!Array.isArray(items)) return
      for (const item of items) {
        const rawTitle = (item?.title || item?.label || '').trim()
        if (item?.href && rawTitle) {
          const norm = normalizeHref(item.href)
          const base = hrefBasename(norm)
          if (norm && !titleByHref.has(norm)) titleByHref.set(norm, rawTitle)
          if (base && !titleByBase.has(base)) titleByBase.set(base, rawTitle)
        }
        if (Array.isArray(item?.subitems) && item.subitems.length) {
          walkToc(item.subitems)
        }
      }
    }
    walkToc(tocChapters)

    return this.chapters.map((ch, idx) => {
      const norm = normalizeHref(ch.textHref)
      const base = hrefBasename(norm)
      const matchedTitle = titleByHref.get(norm) || titleByBase.get(base) || `Chapter ${idx + 1}`
      return {
        index: idx,
        spineIndex: ch.spineIndex,
        textHref: ch.textHref,
        title: matchedTitle,
        start: ch.start,
        end: ch.end,
        cueCount: ch.cueCount
      }
    })
  }

  /**
   * Find the chapter containing a given audio timestamp.
   *
   * @param {number} audioTime
   * @param {Array} [chaptersList] Optional enriched chapters list (defaults to this.chapters)
   * @param {boolean} [applyOffset=false]
   * @returns {{ chapter: Object, index: number } | null}
   */
  findChapterAtTime(audioTime, chaptersList = null, applyOffset = false) {
    const list = Array.isArray(chaptersList) && chaptersList.length ? chaptersList : this.chapters
    if (!list.length) return null
    const t = this.toSmilTime(audioTime, applyOffset)

    for (let i = 0; i < list.length; i++) {
      const ch = list[i]
      const next = list[i + 1]
      if (t >= ch.start && (t < ch.end || (next && t < next.start))) {
        return { chapter: ch, index: i }
      }
    }
    if (t < list[0].start) return { chapter: list[0], index: 0 }
    return { chapter: list[list.length - 1], index: list.length - 1 }
  }

  /**
   * Get the next chapter after the current audio timestamp (or null if already in the last chapter).
   *
   * @param {number} audioTime
   * @param {Array} [chaptersList]
   * @param {boolean} [applyOffset=false]
   * @returns {Object|null}
   */
  getNextChapter(audioTime, chaptersList = null, applyOffset = false) {
    const list = Array.isArray(chaptersList) && chaptersList.length ? chaptersList : this.chapters
    if (!list.length) return null
    const current = this.findChapterAtTime(audioTime, list, applyOffset)
    if (!current) return list[0]
    return current.index + 1 < list.length ? list[current.index + 1] : null
  }

  /**
   * Get the previous chapter target: if more than `restartThresholdSeconds` into the current chapter,
   * returns the current chapter (to restart it); otherwise returns the previous chapter.
   *
   * @param {number} audioTime
   * @param {Array} [chaptersList]
   * @param {boolean} [applyOffset=false]
   * @param {number} [restartThresholdSeconds=3]
   * @returns {Object|null}
   */
  getPrevChapter(audioTime, chaptersList = null, applyOffset = false, restartThresholdSeconds = 3) {
    const list = Array.isArray(chaptersList) && chaptersList.length ? chaptersList : this.chapters
    if (!list.length) return null
    const t = this.toSmilTime(audioTime, applyOffset)
    const current = this.findChapterAtTime(audioTime, list, applyOffset)
    if (!current) return list[0]
    if (t - current.chapter.start > restartThresholdSeconds) {
      return current.chapter
    }
    return current.index > 0 ? list[current.index - 1] : list[0]
  }

  getProgressForTime(globalTime) {
    if (!this.totalDuration || this.totalDuration <= 0) return 0
    return Math.max(0, Math.min(1, (Number(globalTime) || 0) / this.totalDuration))
  }
}
