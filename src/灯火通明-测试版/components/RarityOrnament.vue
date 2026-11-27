<template>
  <template v-if="kind === 'sigil' && isHighTier">
    <svg class="rarity-rank-sigil" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <template v-if="themeStyle === 'peach'">
        <template v-if="tier === 'immortal'">
          <path
            d="M6 10.6C6 10.6 1.35 7.45 1.35 4.3A2.45 2.45 0 0 1 6 3.15A2.45 2.45 0 0 1 10.65 4.3C10.65 7.45 6 10.6 6 10.6Z"
            fill="currentColor"
          />
          <circle cx="4.05" cy="4.15" r="0.6" fill="#fff" fill-opacity="0.82" />
        </template>
        <path
          v-else-if="tier === 'heaven'"
          d="M6 0.95C6.55 0.95 7.18 3.22 7.58 3.55C7.98 3.88 10.35 3.92 10.55 4.44C10.75 4.96 8.88 6.45 8.72 6.96C8.56 7.47 9.35 9.72 8.85 10.08C8.35 10.44 6.5 9.08 6 9.08C5.5 9.08 3.65 10.44 3.15 10.08C2.65 9.72 3.44 7.47 3.28 6.96C3.12 6.45 1.25 4.96 1.45 4.44C1.65 3.92 4.02 3.88 4.42 3.55C4.82 3.22 5.45 0.95 6 0.95Z"
          fill="currentColor"
        />
        <template v-else>
          <circle cx="6" cy="2.95" r="1.5" fill="currentColor" fill-opacity="0.85" />
          <circle cx="8.9" cy="5.06" r="1.5" fill="currentColor" fill-opacity="0.85" />
          <circle cx="7.79" cy="8.47" r="1.5" fill="currentColor" fill-opacity="0.85" />
          <circle cx="4.21" cy="8.47" r="1.5" fill="currentColor" fill-opacity="0.85" />
          <circle cx="3.1" cy="5.06" r="1.5" fill="currentColor" fill-opacity="0.85" />
          <circle cx="6" cy="6" r="1.25" fill="#fff" fill-opacity="0.9" />
          <circle cx="6" cy="6" r="0.6" fill="currentColor" />
        </template>
      </template>

      <template v-else-if="themeStyle === 'starrail'">
        <template v-if="tier === 'immortal'">
          <path d="M6 0.55L7.15 4.85L11.45 6L7.15 7.15L6 11.45L4.85 7.15L0.55 6L4.85 4.85Z" fill="currentColor" />
          <path
            d="M2.3 2.3L4.1 4.1M9.7 2.3L7.9 4.1M2.3 9.7L4.1 7.9M9.7 9.7L7.9 7.9"
            stroke="currentColor"
            stroke-width="0.95"
            stroke-linecap="round"
          />
        </template>
        <path
          v-else-if="tier === 'heaven'"
          d="M6 0.6L7.2 4.8L11.4 6L7.2 7.2L6 11.4L4.8 7.2L0.6 6L4.8 4.8Z"
          fill="currentColor"
        />
        <template v-else>
          <path d="M6 1.2L10.8 6L6 10.8L1.2 6Z" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round" />
          <path d="M6 3.5L8.5 6L6 8.5L3.5 6Z" stroke="currentColor" stroke-width="0.95" stroke-linejoin="round" />
          <circle cx="6" cy="6" r="0.75" fill="currentColor" />
        </template>
      </template>

      <template v-else-if="themeStyle === 'velvet'">
        <template v-if="tier === 'immortal'">
          <path d="M6 1L11 6L6 11L1 6Z" stroke="currentColor" stroke-width="1.05" stroke-linejoin="round" />
          <path
            d="M6 2.3C6.95 4.35 7.65 5.05 9.7 6C7.65 6.95 6.95 7.65 6 9.7C5.05 7.65 4.35 6.95 2.3 6C4.35 5.05 5.05 4.35 6 2.3Z"
            fill="currentColor"
            fill-opacity="0.9"
          />
          <circle cx="6" cy="6" r="0.9" fill="#fff" fill-opacity="0.65" />
        </template>
        <template v-else-if="tier === 'heaven'">
          <path d="M6 1.1L10.9 6L6 10.9L1.1 6Z" stroke="currentColor" stroke-width="1.05" stroke-linejoin="round" />
          <path
            d="M6 2.6C6.9 4.45 7.55 5.1 9.4 6C7.55 6.9 6.9 7.55 6 9.4C5.1 7.55 4.45 6.9 2.6 6C4.45 5.1 5.1 4.45 6 2.6Z"
            fill="currentColor"
          />
        </template>
        <template v-else>
          <path d="M6 1.2L10.5 6L6 10.8L1.5 6Z" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round" />
          <path d="M6 1.2V10.8M1.5 6H10.5" stroke="currentColor" stroke-width="0.75" stroke-opacity="0.65" />
          <path d="M6 4L8 6L6 8L4 6Z" fill="currentColor" fill-opacity="0.8" />
        </template>
      </template>

      <template v-else>
        <template v-if="tier === 'immortal'">
          <path d="M4.3 2.1L7.3 5.1L4.3 8.1L1.3 5.1Z" stroke="currentColor" stroke-width="1.05" stroke-linejoin="round" />
          <path d="M7.7 3.9L10.7 6.9L7.7 9.9L4.7 6.9Z" stroke="currentColor" stroke-width="1.05" stroke-linejoin="round" />
          <circle cx="6" cy="6" r="1.15" fill="currentColor" />
        </template>
        <template v-else-if="tier === 'heaven'">
          <rect x="2.1" y="2.1" width="7.8" height="7.8" rx="1.4" stroke="currentColor" stroke-width="1.05" />
          <path
            d="M6 3.1C6.8 4.7 7.3 5.2 8.9 6C7.3 6.8 6.8 7.3 6 8.9C5.2 7.3 4.7 6.8 3.1 6C4.7 5.2 5.2 4.7 6 3.1Z"
            fill="currentColor"
          />
        </template>
        <template v-else>
          <path d="M6 1.4L10.6 6L6 10.6L1.4 6Z" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round" />
          <path d="M6 3.9L8.1 6L6 8.1L3.9 6Z" stroke="currentColor" stroke-width="0.95" stroke-linejoin="round" />
        </template>
      </template>
    </svg>
  </template>

  <template v-else-if="kind === 'corner' && isHighTier">
    <svg
      class="rarity-corner-ornament"
      :data-tier="tier"
      :data-style="themeStyle"
      :data-placement="placement ?? 'top-right'"
      viewBox="0 0 88 56"
      fill="none"
      aria-hidden="true"
    >
      <template v-if="themeStyle === 'starrail'">
        <path
          d="M20 2A64 64 0 0 0 84 48"
          stroke="currentColor"
          stroke-width="1"
          stroke-dasharray="3 3"
          stroke-opacity="0.62"
        />
        <path d="M36 2A46 46 0 0 0 84 36" stroke="currentColor" stroke-width="1.15" stroke-opacity="0.8" />
        <path d="M52 4V9M64 3V7M79 18H84M77 28H82" stroke="currentColor" stroke-width="1" stroke-linecap="round" />
        <path d="M68 10L69.5 15.5L75 17L69.5 18.5L68 24L66.5 18.5L61 17L66.5 15.5Z" fill="currentColor" />
        <template v-if="tier === 'heaven' || tier === 'immortal'">
          <path
            d="M48 11L48.9 14.1L52 15L48.9 15.9L48 19L47.1 15.9L44 15L47.1 14.1Z"
            fill="currentColor"
            fill-opacity="0.72"
          />
          <circle cx="75" cy="30" r="1.4" fill="currentColor" fill-opacity="0.75" />
        </template>
        <path
          v-if="tier === 'immortal'"
          d="M28 2A54 54 0 0 0 84 42"
          stroke="currentColor"
          stroke-width="0.9"
          stroke-opacity="0.55"
        />
      </template>

      <template v-else-if="themeStyle === 'velvet'">
        <path d="M26 5H82V46" stroke="currentColor" stroke-width="0.95" stroke-opacity="0.52" />
        <path d="M40 5L82 35M54 5L82 25" stroke="currentColor" stroke-width="0.9" stroke-opacity="0.6" />
        <path
          d="M68 10L74 16L68 22L62 16Z"
          fill="currentColor"
          fill-opacity="0.22"
          stroke="currentColor"
          stroke-width="1.05"
        />
        <template v-if="tier === 'heaven' || tier === 'immortal'">
          <path d="M46 5C48 18 62 29 82 30" stroke="currentColor" stroke-width="1.05" stroke-opacity="0.72" />
          <circle cx="68" cy="16" r="1.4" fill="currentColor" />
        </template>
        <template v-if="tier === 'immortal'">
          <path d="M68 7V25M59 16H77" stroke="currentColor" stroke-width="0.85" stroke-opacity="0.62" />
          <circle cx="52" cy="14" r="1.15" fill="currentColor" fill-opacity="0.72" />
        </template>
      </template>

      <template v-else-if="themeStyle === 'peach'">
        <path
          d="M24 7Q56 10 80 42"
          stroke="currentColor"
          stroke-width="1.35"
          stroke-dasharray="3.5 4.2"
          stroke-linecap="round"
          stroke-opacity="0.6"
        />
        <path
          d="M46 11L47.1 13.9L50 15L47.1 16.1L46 19L44.9 16.1L42 15L44.9 13.9Z"
          fill="currentColor"
          fill-opacity="0.72"
        />
        <circle cx="76" cy="28" r="1.8" fill="currentColor" fill-opacity="0.62" />
        <template v-if="tier === 'heaven' || tier === 'immortal'">
          <path
            d="M66 20C66 20 60.5 16.4 60.5 12.6A2.8 2.8 0 0 1 66 11.3A2.8 2.8 0 0 1 71.5 12.6C71.5 16.4 66 20 66 20Z"
            fill="currentColor"
            fill-opacity="0.28"
            stroke="currentColor"
            stroke-width="1.2"
            stroke-linejoin="round"
          />
          <circle cx="54" cy="23" r="1.2" fill="currentColor" fill-opacity="0.54" />
        </template>
        <template v-if="tier === 'immortal'">
          <circle cx="34" cy="14" r="1.35" fill="currentColor" fill-opacity="0.58" />
          <path
            d="M73 35L73.8 37.2L76 38L73.8 38.8L73 41L72.2 38.8L70 38L72.2 37.2Z"
            fill="currentColor"
            fill-opacity="0.72"
          />
        </template>
      </template>

      <template v-else>
        <path d="M28 5H82V43" stroke="currentColor" stroke-width="1.05" stroke-opacity="0.58" />
        <path d="M44 10H77V33H70V16H44Z" stroke="currentColor" stroke-width="1" stroke-opacity="0.7" />
        <path
          d="M34 15C40 15 42 20 48 20C51.5 20 53.5 17.6 52.5 15.6C51.6 13.8 49 14.3 49 16.2"
          stroke="currentColor"
          stroke-width="1.1"
          stroke-linecap="round"
          stroke-opacity="0.72"
        />
        <template v-if="tier === 'heaven' || tier === 'immortal'">
          <path
            d="M65 25C65 30 70 33 71 38C71.8 41.2 69.2 43.2 67.2 42.2C65.6 41.3 66 39 67.6 39"
            stroke="currentColor"
            stroke-width="1.1"
            stroke-linecap="round"
            stroke-opacity="0.68"
          />
        </template>
        <path
          v-if="tier === 'immortal'"
          d="M57 10V23H65V16"
          stroke="currentColor"
          stroke-width="0.95"
          stroke-linecap="round"
          stroke-opacity="0.62"
        />
      </template>
    </svg>
  </template>

  <div
    v-else-if="kind === 'frame' && isFramedTier"
    class="rarity-border-frame"
    :data-tier="tier"
    :data-style="themeStyle"
    aria-hidden="true"
  >
    <template v-if="themeStyle === 'starrail'">
      <svg
        v-for="corner in activeCorners"
        :key="corner"
        class="frame-corner"
        :class="corner"
        viewBox="0 0 24 24"
        fill="none"
      >
        <template v-if="tier === 'mystic'">
          <path d="M2 10.5V4.5L4.5 2H10.5" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round" />
          <circle cx="5.2" cy="5.2" r="1" fill="currentColor" />
        </template>
        <template v-else-if="tier === 'earth'">
          <path d="M1.5 14V5L5 1.5H14" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" />
          <path d="M1.5 17H4.2M17 1.5V4.2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
          <path d="M6.2 4.2L8.2 6.2L6.2 8.2L4.2 6.2Z" fill="currentColor" />
        </template>
        <template v-else-if="tier === 'heaven'">
          <path d="M1.5 15.5V5.2L5.2 1.5H15.5" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
          <path d="M4.5 11.5V6.2L6.2 4.5H11.5" stroke="currentColor" stroke-width="1" stroke-opacity="0.7" />
          <path d="M1.5 18.5H4.5M18.5 1.5V4.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
          <path d="M7.5 3.8L8.3 6.7L11.2 7.5L8.3 8.3L7.5 11.2L6.7 8.3L3.8 7.5L6.7 6.7Z" fill="currentColor" />
        </template>
        <template v-else>
          <path d="M1.5 16.5V5.5L5.5 1.5H16.5" stroke="var(--tier-mystic, #4cc9ff)" stroke-width="1.6" stroke-linejoin="round" />
          <path d="M4.5 12.5V6.5L6.5 4.5H12.5" stroke="var(--tier-heaven, #ffd166)" stroke-width="1.15" stroke-opacity="0.88" />
          <path d="M1.5 19.5H4.8M19.5 1.5V4.8" stroke="var(--tier-immortal, #ff6699)" stroke-width="1.35" stroke-linecap="round" />
          <path d="M8 4L8.9 7.1L12 8L8.9 8.9L8 12L7.1 8.9L4 8L7.1 7.1Z" fill="var(--tier-heaven, #ffd166)" />
          <circle cx="8" cy="8" r="1.2" fill="#ffffff" fill-opacity="0.9" />
        </template>
      </svg>
      <template v-if="tier === 'heaven' || tier === 'immortal'">
        <span class="frame-rail is-top-left" />
        <span class="frame-rail is-bottom-right" />
      </template>
    </template>

    <template v-else-if="themeStyle === 'velvet'">
      <svg
        v-for="corner in activeCorners"
        :key="corner"
        class="frame-corner"
        :class="corner"
        viewBox="0 0 24 24"
        fill="none"
      >
        <template v-if="tier === 'mystic'">
          <path d="M2 10C2 5.6 5.6 2 10 2" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" />
          <path d="M4.5 3.3L5.7 4.5L4.5 5.7L3.3 4.5Z" fill="currentColor" />
        </template>
        <template v-else-if="tier === 'earth'">
          <path d="M1.5 14V5.5C4.5 5.5 5.5 4.5 5.5 1.5H14" stroke="var(--gold, #edd09d)" stroke-width="1.25" stroke-linejoin="round" />
          <path d="M6.2 3.8L8.6 6.2L6.2 8.6L3.8 6.2Z" fill="currentColor" fill-opacity="0.32" stroke="var(--gold, #edd09d)" stroke-width="1" />
        </template>
        <template v-else-if="tier === 'heaven'">
          <path d="M1.5 15.5V6C4.8 6 6 4.8 6 1.5H15.5" stroke="var(--gold, #edd09d)" stroke-width="1.4" stroke-linejoin="round" />
          <path d="M3.5 11.5C3.5 7.5 7.5 3.5 11.5 3.5" stroke="var(--gold, #edd09d)" stroke-width="0.9" stroke-opacity="0.78" />
          <path d="M7 3.8L10.2 7L7 10.2L3.8 7Z" fill="var(--gold, #edd09d)" fill-opacity="0.28" stroke="var(--gold, #edd09d)" stroke-width="1.05" />
          <circle cx="7" cy="7" r="1.2" fill="var(--gold, #edd09d)" />
        </template>
        <template v-else>
          <path d="M1.5 16.5V6.2C5 6.2 6.2 5 6.2 1.5H16.5" stroke="var(--gold, #edd09d)" stroke-width="1.45" stroke-linejoin="round" />
          <path d="M3.5 12.5C3.5 7.8 7.8 3.5 12.5 3.5" stroke="currentColor" stroke-width="1" stroke-opacity="0.88" />
          <path d="M7.5 4L11 7.5L7.5 11L4 7.5Z" fill="currentColor" fill-opacity="0.34" stroke="var(--gold, #edd09d)" stroke-width="1.1" />
          <path d="M7.5 5.3C8 6.6 8.4 7 9.7 7.5C8.4 8 8 8.4 7.5 9.7C7 8.4 6.6 8 5.3 7.5C6.6 7 7 6.6 7.5 5.3Z" fill="var(--gold, #edd09d)" />
        </template>
      </svg>
      <template v-if="tier === 'heaven' || tier === 'immortal'">
        <svg class="frame-edge is-top" viewBox="0 0 56 8" fill="none">
          <path d="M2 4H22M34 4H54" stroke="var(--gold, #edd09d)" stroke-width="1" stroke-opacity="0.72" />
          <path d="M28 1L31.5 4L28 7L24.5 4Z" fill="currentColor" fill-opacity="0.35" stroke="var(--gold, #edd09d)" stroke-width="1" />
        </svg>
        <svg class="frame-edge is-bottom" viewBox="0 0 56 8" fill="none">
          <path d="M2 4H22M34 4H54" stroke="var(--gold, #edd09d)" stroke-width="1" stroke-opacity="0.72" />
          <path d="M28 1L31.5 4L28 7L24.5 4Z" fill="currentColor" fill-opacity="0.35" stroke="var(--gold, #edd09d)" stroke-width="1" />
        </svg>
      </template>
    </template>

    <template v-else-if="themeStyle === 'peach'">
      <svg
        v-for="corner in activeCorners"
        :key="corner"
        class="frame-corner"
        :class="corner"
        viewBox="0 0 24 24"
        fill="none"
      >
        <template v-if="tier === 'mystic'">
          <path d="M4.5 4.5L8.5 8.5M8.5 4.5L4.5 8.5" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" />
          <circle cx="11.5" cy="4.5" r="1.1" fill="currentColor" fill-opacity="0.72" />
        </template>
        <template v-else-if="tier === 'earth'">
          <path d="M4.2 4.2L8.8 8.8M8.8 4.2L4.2 8.8" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" />
          <path d="M12.8 4.5L13.5 6.2L15.2 6.9L13.5 7.6L12.8 9.3L12.1 7.6L10.4 6.9L12.1 6.2Z" fill="currentColor" fill-opacity="0.82" />
          <circle cx="5.2" cy="12.5" r="1.2" fill="currentColor" fill-opacity="0.68" />
        </template>
        <template v-else-if="tier === 'heaven'">
          <path d="M4 4.2L8.4 8.6M8.4 4.2L4 8.6" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" />
          <path
            d="M13 3.4C13.4 3.4 13.8 4.8 14.1 5.1C14.4 5.4 15.8 5.4 16 5.8C16.2 6.2 14.9 7.1 14.8 7.5C14.7 7.9 15.2 9.2 14.8 9.5C14.4 9.8 13.3 8.9 13 8.9C12.7 8.9 11.6 9.8 11.2 9.5C10.8 9.2 11.3 7.9 11.2 7.5C11.1 7.1 9.8 6.2 10 5.8C10.2 5.4 11.6 5.4 11.9 5.1C12.2 4.8 12.6 3.4 13 3.4Z"
            fill="currentColor"
            fill-opacity="0.88"
          />
          <circle cx="5.5" cy="12.6" r="1.25" fill="currentColor" fill-opacity="0.72" />
        </template>
        <template v-else>
          <path d="M4 4.2L8.2 8.4M8.2 4.2L4 8.4" stroke="#e6457a" stroke-width="1.45" stroke-linecap="round" />
          <path
            d="M12.8 9.5C12.8 9.5 9.6 7.3 9.6 5.1A1.75 1.75 0 0 1 12.8 4.2A1.75 1.75 0 0 1 16 5.1C16 7.3 12.8 9.5 12.8 9.5Z"
            fill="#e6457a"
            fill-opacity="0.88"
          />
          <path
            d="M5.8 10.8L6.5 12.5L8.2 13.2L6.5 13.9L5.8 15.6L5.1 13.9L3.4 13.2L5.1 12.5Z"
            fill="#f59e0b"
            fill-opacity="0.9"
          />
        </template>
      </svg>
      <template v-if="tier === 'heaven' || tier === 'immortal'">
        <svg class="frame-tape is-tl" viewBox="0 0 46 16" fill="none">
          <rect
            x="1"
            y="2"
            width="44"
            height="12"
            rx="2.5"
            :fill="tier === 'immortal' ? 'rgba(255, 146, 184, 0.34)' : 'rgba(255, 194, 120, 0.34)'"
            :stroke="tier === 'immortal' ? 'rgba(230, 69, 122, 0.42)' : 'rgba(217, 130, 24, 0.4)'"
            stroke-width="0.9"
          />
          <path
            d="M5 5.5H41M5 10.5H41"
            :stroke="tier === 'immortal' ? 'rgba(255, 255, 255, 0.85)' : 'rgba(255, 252, 240, 0.85)'"
            stroke-width="1"
            stroke-dasharray="2.5 2.5"
            stroke-linecap="round"
          />
        </svg>
        <svg class="frame-tape is-br" viewBox="0 0 46 16" fill="none">
          <rect
            x="1"
            y="2"
            width="44"
            height="12"
            rx="2.5"
            :fill="tier === 'immortal' ? 'rgba(255, 206, 118, 0.36)' : 'rgba(255, 194, 120, 0.34)'"
            :stroke="tier === 'immortal' ? 'rgba(217, 130, 24, 0.42)' : 'rgba(217, 130, 24, 0.4)'"
            stroke-width="0.9"
          />
          <path
            d="M5 5.5H41M5 10.5H41"
            stroke="rgba(255, 255, 255, 0.85)"
            stroke-width="1"
            stroke-dasharray="2.5 2.5"
            stroke-linecap="round"
          />
        </svg>
      </template>
    </template>

    <template v-else>
      <svg
        v-for="corner in activeCorners"
        :key="corner"
        class="frame-corner"
        :class="corner"
        viewBox="0 0 24 24"
        fill="none"
      >
        <template v-if="tier === 'mystic'">
          <path d="M2 10.5V2H10.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="square" />
          <path d="M4.8 7.5V4.8H7.5" stroke="currentColor" stroke-width="0.95" stroke-opacity="0.72" />
        </template>
        <template v-else-if="tier === 'earth'">
          <path d="M1.5 14V1.5H14" stroke="currentColor" stroke-width="1.35" stroke-linecap="square" />
          <path d="M4.5 10V4.5H10" stroke="currentColor" stroke-width="1.05" stroke-opacity="0.82" />
          <path d="M7 7H9.2V9.2" stroke="currentColor" stroke-width="0.95" stroke-opacity="0.68" />
        </template>
        <template v-else-if="tier === 'heaven'">
          <path d="M1.5 15.5V1.5H15.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" />
          <path d="M4.5 12V4.5H12V8.2H8.2V4.5" stroke="currentColor" stroke-width="1.05" stroke-opacity="0.85" />
          <path d="M1.5 15.5H4.5M15.5 1.5V4.5" stroke="currentColor" stroke-width="1.15" />
        </template>
        <template v-else>
          <path d="M1.5 16.5V1.5H16.5" stroke="var(--tier-heaven, #ffcf66)" stroke-width="1.55" stroke-linecap="square" />
          <path d="M4.5 13V4.5H13V8.8H8.8V6.2H10.8" stroke="currentColor" stroke-width="1.1" />
          <path
            d="M4.5 15.5C6.2 15.5 7 14 7 12.6C7 11.4 6 10.8 5.2 11.4M15.5 4.5C15.5 6.2 14 7 12.6 7"
            stroke="var(--tier-heaven, #ffcf66)"
            stroke-width="1.1"
            stroke-linecap="round"
          />
          <circle cx="6.2" cy="6.2" r="1.05" fill="var(--tier-heaven, #ffcf66)" />
        </template>
      </svg>
      <template v-if="tier === 'immortal'">
        <svg class="frame-edge is-top" viewBox="0 0 88 8" fill="none">
          <path d="M2 4H35M53 4H86" stroke="var(--tier-heaven, #ffcf66)" stroke-width="1" stroke-opacity="0.78" />
          <path d="M44 1L48 4L44 7L40 4Z" fill="currentColor" fill-opacity="0.34" stroke="var(--tier-heaven, #ffcf66)" stroke-width="1" />
        </svg>
        <svg class="frame-edge is-bottom" viewBox="0 0 88 8" fill="none">
          <path d="M2 4H35M53 4H86" stroke="var(--tier-heaven, #ffcf66)" stroke-width="1" stroke-opacity="0.78" />
          <path d="M44 1L48 4L44 7L40 4Z" fill="currentColor" fill-opacity="0.34" stroke="var(--tier-heaven, #ffcf66)" stroke-width="1" />
        </svg>
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { RARITY_META, type RarityTier, type ThemeRarityStyle } from '../rarity';

const props = defineProps<{
  tier: RarityTier;
  themeStyle: ThemeRarityStyle;
  kind: 'sigil' | 'corner' | 'frame';
  placement?: 'top-right' | 'bottom-right';
}>();

const isHighTier = computed(() => RARITY_META[props.tier].isHighTier);
const isFramedTier = computed(() => props.tier === 'mystic' || isHighTier.value);
const activeCorners = computed(() =>
  props.tier === 'mystic' ? (['is-tl', 'is-br'] as const) : (['is-tl', 'is-tr', 'is-bl', 'is-br'] as const),
);
</script>

<style lang="scss" scoped>
.rarity-rank-sigil {
  flex: none;
  width: 12px;
  height: 12px;
  display: block;
}

.rarity-corner-ornament {
  position: absolute;
  top: 0;
  right: 0;
  z-index: 1;
  width: 84px;
  height: 52px;
  color: var(--tier-color);
  pointer-events: none;
  opacity: 0.28;

  &[data-placement='bottom-right'] {
    top: auto;
    bottom: 0;
    right: 0;
    transform: scaleY(-1);
  }

  &[data-tier='earth'] {
    opacity: 0.26;
  }

  &[data-tier='heaven'] {
    opacity: 0.38;
  }

  &[data-tier='immortal'] {
    opacity: 0.5;
  }
}

.rarity-border-frame {
  --frame-inset-y: 3px;
  --frame-inset-left: 5px;
  --frame-inset-right: 3px;

  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  overflow: hidden;
  color: var(--tier-color);

  &[data-tier='mystic'] {
    opacity: 0.52;
  }

  &[data-tier='earth'] {
    opacity: 0.72;
  }

  &[data-tier='heaven'] {
    opacity: 0.86;
  }

  &[data-tier='immortal'] {
    --frame-inset-left: 7px;
    opacity: 0.96;
  }

  &[data-style='peach'] {
    --frame-inset-y: 7px;
    --frame-inset-left: 8px;
    --frame-inset-right: 7px;
  }
}

.frame-corner {
  position: absolute;
  width: 20px;
  height: 20px;
  display: block;

  &.is-tl {
    top: var(--frame-inset-y);
    left: var(--frame-inset-left);
  }

  &.is-tr {
    top: var(--frame-inset-y);
    right: var(--frame-inset-right);
    transform: scaleX(-1);
  }

  &.is-bl {
    bottom: var(--frame-inset-y);
    left: var(--frame-inset-left);
    transform: scaleY(-1);
  }

  &.is-br {
    bottom: var(--frame-inset-y);
    right: var(--frame-inset-right);
    transform: scale(-1, -1);
  }
}

.frame-edge {
  position: absolute;
  left: 50%;
  width: 72px;
  height: 8px;
  display: block;
  transform: translateX(-50%);

  &.is-top {
    top: 1px;
  }

  &.is-bottom {
    bottom: 1px;
    transform: translateX(-50%) scaleY(-1);
  }
}

.frame-rail {
  position: absolute;
  height: 2px;
  width: clamp(44px, 22%, 108px);
  border-radius: 999px;
  opacity: clamp(0.32, calc(0.32 + 0.68 * var(--glow-scale, 1)), 1);

  &.is-top-left {
    top: 0;
    left: 22px;
    background: linear-gradient(90deg, var(--tier-color), color-mix(in srgb, var(--tier-color) 45%, #ffffff) 42%, transparent);
    box-shadow: 0 0 8px color-mix(in srgb, var(--tier-color) clamp(0%, calc(55% * var(--glow-scale, 1)), 100%), transparent);
  }

  &.is-bottom-right {
    bottom: 0;
    right: 22px;
    background: linear-gradient(270deg, var(--tier-color), color-mix(in srgb, var(--tier-color) 45%, #ffffff) 42%, transparent);
    box-shadow: 0 0 8px color-mix(in srgb, var(--tier-color) clamp(0%, calc(55% * var(--glow-scale, 1)), 100%), transparent);
  }
}

.frame-tape {
  position: absolute;
  width: 38px;
  height: 14px;
  display: block;
  filter: drop-shadow(0 1px 2px rgba(155, 85, 102, 0.14));

  &.is-tl {
    top: 3px;
    left: -8px;
    transform: rotate(-32deg);
  }

  &.is-br {
    bottom: 3px;
    right: -8px;
    transform: rotate(-32deg);
  }
}

@media screen and (max-width: 480px) {
  .rarity-corner-ornament {
    width: 68px;
    height: 42px;
  }

  .frame-corner {
    width: 16px;
    height: 16px;
  }

  .frame-edge {
    width: 54px;
  }

  .frame-tape {
    width: 32px;
    height: 12px;
  }
}
</style>
