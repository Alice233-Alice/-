export type ThemeId = 'lantern' | 'duskInk' | 'shanhai' | 'peachPudding' | 'starrailGlass' | 'velvetOpera';

export interface ThemeTokens {
  radiusSm: string;
  radiusMd: string;
  radiusLg: string;
  radiusPill: string;
  cardShadow: string;
  backdropBlur: string;
}

export interface Theme {
  id: ThemeId;
  name: string;
  description: string;
  mode: 'dark' | 'light';
  glyph: string;
  preview: {
    background: string;
    surface: string;
    accent: string;
  };
  colors: {
    bgPrimary: string;
    bgSecondary: string;
    border: string;
    borderActive: string;
    textPrimary: string;
    textSecondary: string;
    textAccent: string;
    dialogueText: string;
    accent: string;
    accentGlow: string;
    buttonBg: string;
    buttonHover: string;
    buttonActive: string;
    progressBg: string;
    headerBg: string;
    tabBg: string;
    tabActive: string;
    footerBg: string;
    canvas: string;
    surface: string;
    surfaceRaised: string;
    surfaceInset: string;
    readingSurface: string;
    stageVeil: string;
    readingVeil: string;
    paperSurface: string;
    paperBorder: string;
    paperHighlight: string;
    choiceSurface: string;
    portraitScrim: string;
    lineSubtle: string;
    lineStrong: string;
    gold: string;
    goldSoft: string;
    jade: string;
    jadeSoft: string;
    crimson: string;
    danger: string;
    success: string;
    warning: string;
    info: string;
    relation: string;
    tierImmortal: string;
    tierHeaven: string;
    tierEarth: string;
    tierMystic: string;
    tierYellow: string;
    tierMortal: string;
    shadow: string;
    focusRing: string;
  };
  materials: {
    stage: string;
    frame: string;
    reading: string;
    portrait: string;
  };
  tokens: ThemeTokens;
}

const lanternTheme: Theme = {
  id: 'lantern',
  name: '灯火阑珊',
  description: '雨巷入夜，疏灯照水，回首处仍有一窗微明',
  mode: 'dark',
  glyph: 'fa-solid fa-lightbulb',
  preview: {
    background: 'linear-gradient(145deg, #071723, #102b35 52%, #3b281f)',
    surface: 'rgba(9, 26, 35, 0.92)',
    accent: '#e6bd76',
  },
  colors: {
    bgPrimary: 'linear-gradient(180deg, rgba(7, 23, 32, 0.98), rgba(4, 15, 22, 0.992))',
    bgSecondary: 'rgba(16, 37, 45, 0.94)',
    border: 'rgba(213, 180, 121, 0.28)',
    borderActive: 'rgba(242, 194, 111, 0.72)',
    textPrimary: '#f3eee5',
    textSecondary: '#b7b8b3',
    textAccent: '#e0d3c1',
    dialogueText: '#7fd2c1',
    accent: '#e3b96f',
    accentGlow: 'rgba(227, 185, 111, 0.25)',
    buttonBg: 'rgba(186, 129, 69, 0.1)',
    buttonHover: 'rgba(215, 161, 87, 0.18)',
    buttonActive: 'linear-gradient(180deg, rgba(117, 70, 42, 0.62), rgba(50, 40, 36, 0.76))',
    progressBg: 'rgba(4, 14, 19, 0.76)',
    headerBg: 'linear-gradient(90deg, rgba(4, 18, 27, 0.96), rgba(16, 35, 43, 0.94), rgba(37, 27, 25, 0.96))',
    tabBg: 'rgba(4, 17, 25, 0.96)',
    tabActive: 'linear-gradient(180deg, rgba(126, 78, 42, 0.42), rgba(14, 27, 32, 0.18))',
    footerBg: 'rgba(3, 14, 21, 0.97)',
    canvas: '#030d14',
    surface: 'rgba(8, 26, 34, 0.94)',
    surfaceRaised: 'rgba(20, 39, 43, 0.98)',
    surfaceInset: 'rgba(2, 12, 18, 0.88)',
    readingSurface: 'linear-gradient(180deg, rgba(5, 25, 35, 0.86), rgba(3, 18, 27, 0.92))',
    stageVeil: 'rgba(3, 16, 24, 0.72)',
    readingVeil: 'radial-gradient(ellipse at 50% 50%, rgba(2, 14, 21, 0.04) 44%, rgba(1, 10, 16, 0.34) 100%)',
    paperSurface: 'linear-gradient(180deg, rgba(8, 27, 37, 0.92), rgba(4, 19, 27, 0.95))',
    paperBorder: 'rgba(227, 185, 111, 0.28)',
    paperHighlight: 'rgba(246, 222, 176, 0.13)',
    choiceSurface: 'rgba(11, 33, 43, 0.82)',
    portraitScrim: 'linear-gradient(to top, rgba(4, 14, 20, 0.93), rgba(6, 22, 30, 0.42) 62%, transparent)',
    lineSubtle: 'rgba(220, 191, 141, 0.14)',
    lineStrong: 'rgba(225, 184, 111, 0.42)',
    gold: '#e6bd76',
    goldSoft: '#c8a66f',
    jade: '#68c5b2',
    jadeSoft: '#8ebbb1',
    crimson: '#aa5960',
    danger: '#df7468',
    success: '#72c6a5',
    warning: '#dda85e',
    info: '#77aeca',
    relation: '#d8899d',
    tierImmortal: '#ff6e8e',
    tierHeaven: '#ffcf66',
    tierEarth: '#b98eff',
    tierMystic: '#5ec4ff',
    tierYellow: '#9ec466',
    tierMortal: '#94a0a4',
    shadow: 'rgba(0, 4, 8, 0.58)',
    focusRing: 'rgba(231, 187, 109, 0.3)',
  },
  materials: {
    stage: `
      radial-gradient(circle at 91% 18%, rgba(255, 177, 73, 0.2), transparent 14%),
      radial-gradient(circle at 8% 76%, rgba(244, 157, 58, 0.14), transparent 16%),
      linear-gradient(90deg, rgba(1, 11, 18, 0.98), rgba(7, 29, 39, 0.95) 48%, rgba(38, 25, 23, 0.97)),
      linear-gradient(180deg, #061721, #020a10)`,
    frame: `
      linear-gradient(90deg, rgba(229, 191, 125, 0.44), transparent 10%, transparent 90%, rgba(229, 191, 125, 0.44)),
      repeating-linear-gradient(90deg, transparent 0 46px, rgba(232, 197, 143, 0.04) 47px 48px)`,
    reading: `
      radial-gradient(circle at 93% 14%, rgba(255, 178, 72, 0.14), transparent 12%),
      linear-gradient(180deg, transparent 58%, rgba(20, 73, 82, 0.1) 78%, rgba(4, 17, 25, 0.18))`,
    portrait:
      'radial-gradient(circle at 70% 16%, rgba(238, 170, 79, 0.14), transparent 28%), linear-gradient(180deg, rgba(221, 165, 83, 0.06), transparent 36%, rgba(1, 10, 15, 0.42))',
  },
  tokens: {
    radiusSm: '6px',
    radiusMd: '10px',
    radiusLg: '12px',
    radiusPill: '999px',
    cardShadow: '0 14px 34px rgba(0, 5, 10, 0.4)',
    backdropBlur: 'blur(8px)',
  },
};

const duskInkTheme: Theme = {
  id: 'duskInk',
  name: '暮灯丹青',
  description: '青绿山色沉入暮霭，绢本深处浮起零星灯影',
  mode: 'dark',
  glyph: 'fa-solid fa-mountain-sun',
  preview: {
    background: 'linear-gradient(145deg, #17333a, #40534f 56%, #b79a68)',
    surface: 'rgba(26, 46, 48, 0.9)',
    accent: '#d8b36c',
  },
  colors: {
    bgPrimary: 'linear-gradient(180deg, rgba(28, 51, 55, 0.97), rgba(18, 37, 42, 0.985))',
    bgSecondary: 'rgba(57, 72, 68, 0.9)',
    border: 'rgba(204, 181, 126, 0.24)',
    borderActive: 'rgba(224, 181, 96, 0.62)',
    textPrimary: '#f0e9d8',
    textSecondary: '#bac0b5',
    textAccent: '#ded4bd',
    dialogueText: '#83c5b5',
    accent: '#d7ae63',
    accentGlow: 'rgba(215, 174, 99, 0.24)',
    buttonBg: 'rgba(189, 151, 84, 0.11)',
    buttonHover: 'rgba(201, 165, 101, 0.2)',
    buttonActive: 'linear-gradient(180deg, rgba(118, 91, 50, 0.55), rgba(35, 60, 59, 0.72))',
    progressBg: 'rgba(11, 28, 31, 0.72)',
    headerBg: 'linear-gradient(90deg, rgba(25, 44, 46, 0.95), rgba(56, 64, 55, 0.93), rgba(34, 43, 40, 0.95))',
    tabBg: 'rgba(22, 39, 42, 0.95)',
    tabActive: 'linear-gradient(180deg, rgba(166, 119, 56, 0.36), rgba(31, 54, 54, 0.22))',
    footerBg: 'rgba(17, 34, 37, 0.96)',
    canvas: '#142e34',
    surface: 'rgba(29, 48, 49, 0.96)',
    surfaceRaised: 'rgba(57, 68, 59, 0.98)',
    surfaceInset: 'rgba(14, 32, 35, 0.82)',
    readingSurface: 'linear-gradient(180deg, rgba(31, 50, 51, 0.88), rgba(20, 38, 41, 0.93))',
    stageVeil: 'rgba(21, 41, 44, 0.72)',
    readingVeil: 'radial-gradient(ellipse at 50% 50%, rgba(18, 36, 39, 0.04) 44%, rgba(11, 26, 29, 0.32) 100%)',
    paperSurface: 'linear-gradient(180deg, rgba(27, 47, 49, 0.92), rgba(18, 35, 38, 0.95))',
    paperBorder: 'rgba(216, 179, 108, 0.28)',
    paperHighlight: 'rgba(238, 224, 188, 0.12)',
    choiceSurface: 'rgba(35, 56, 56, 0.78)',
    portraitScrim: 'linear-gradient(to top, rgba(14, 30, 33, 0.93), rgba(22, 42, 44, 0.4) 62%, transparent)',
    lineSubtle: 'rgba(220, 204, 163, 0.15)',
    lineStrong: 'rgba(218, 177, 96, 0.44)',
    gold: '#deb66b',
    goldSoft: '#c3a779',
    jade: '#73b7a7',
    jadeSoft: '#9abdb1',
    crimson: '#a65e5c',
    danger: '#d4776a',
    success: '#75b998',
    warning: '#d0a25b',
    info: '#7eaab5',
    relation: '#ca8692',
    tierImmortal: '#f7748f',
    tierHeaven: '#f6ca68',
    tierEarth: '#b692f6',
    tierMystic: '#6bc2f2',
    tierYellow: '#9dc46c',
    tierMortal: '#a3aea6',
    shadow: 'rgba(3, 12, 13, 0.5)',
    focusRing: 'rgba(222, 182, 107, 0.3)',
  },
  materials: {
    stage: `
      radial-gradient(ellipse at 22% 12%, rgba(143, 176, 150, 0.14), transparent 36%),
      radial-gradient(ellipse at 82% 86%, rgba(228, 170, 81, 0.12), transparent 24%),
      linear-gradient(145deg, #18343a, #263f40 58%, #3d4138)`,
    frame: `
      linear-gradient(90deg, rgba(223, 189, 116, 0.3), transparent 16%, transparent 84%, rgba(223, 189, 116, 0.3)),
      repeating-linear-gradient(135deg, transparent 0 30px, rgba(225, 213, 177, 0.018) 31px 32px)`,
    reading: `
      radial-gradient(ellipse at 16% 96%, rgba(111, 145, 123, 0.12), transparent 38%),
      radial-gradient(ellipse at 86% 4%, rgba(203, 178, 121, 0.09), transparent 34%)`,
    portrait: 'linear-gradient(180deg, rgba(151, 176, 146, 0.08), transparent 46%, rgba(14, 31, 33, 0.26))',
  },
  tokens: {
    radiusSm: '7px',
    radiusMd: '10px',
    radiusLg: '13px',
    radiusPill: '999px',
    cardShadow: '0 14px 32px rgba(4, 14, 15, 0.36)',
    backdropBlur: 'blur(8px)',
  },
};

const shanhaiTheme: Theme = {
  id: 'shanhai',
  name: '山海丹青',
  description: '绢素铺陈，矿青石绿与朱砂小印共写山海长卷',
  mode: 'light',
  glyph: 'fa-solid fa-scroll',
  preview: {
    background: 'linear-gradient(145deg, #b3ab96, #dcd3bd 55%, #315a58)',
    surface: 'rgba(244, 238, 223, 0.96)',
    accent: '#285f5d',
  },
  colors: {
    bgPrimary: 'linear-gradient(180deg, rgba(226, 219, 200, 0.98), rgba(204, 200, 183, 0.99))',
    bgSecondary: 'rgba(218, 212, 193, 0.94)',
    border: 'rgba(30, 68, 68, 0.32)',
    borderActive: 'rgba(29, 77, 76, 0.78)',
    textPrimary: '#1f3130',
    textSecondary: '#58645e',
    textAccent: '#2b4744',
    dialogueText: '#174f4c',
    accent: '#295f5d',
    accentGlow: 'rgba(35, 89, 87, 0.22)',
    buttonBg: 'rgba(35, 78, 76, 0.09)',
    buttonHover: 'rgba(36, 86, 82, 0.16)',
    buttonActive: 'linear-gradient(180deg, rgba(43, 96, 91, 0.2), rgba(226, 218, 198, 0.72))',
    progressBg: 'rgba(47, 65, 61, 0.16)',
    headerBg: 'linear-gradient(90deg, rgba(214, 208, 189, 0.94), rgba(235, 228, 210, 0.92), rgba(206, 212, 198, 0.94))',
    tabBg: 'rgba(216, 211, 192, 0.94)',
    tabActive: 'linear-gradient(180deg, rgba(43, 91, 86, 0.18), rgba(242, 236, 220, 0.78))',
    footerBg: 'rgba(210, 206, 188, 0.95)',
    canvas: '#afa996',
    surface: 'rgba(232, 225, 207, 0.9)',
    surfaceRaised: 'rgba(244, 238, 223, 0.96)',
    surfaceInset: 'rgba(214, 208, 190, 0.78)',
    readingSurface: 'linear-gradient(180deg, rgba(244, 238, 223, 0.94), rgba(235, 228, 210, 0.96))',
    stageVeil: 'rgba(216, 209, 190, 0.68)',
    readingVeil: 'linear-gradient(90deg, rgba(35, 76, 72, 0.07), transparent 16%, transparent 84%, rgba(35, 76, 72, 0.07))',
    paperSurface: 'linear-gradient(180deg, rgba(246, 241, 227, 0.95), rgba(239, 232, 214, 0.97))',
    paperBorder: 'rgba(38, 86, 82, 0.34)',
    paperHighlight: 'rgba(255, 253, 246, 0.82)',
    choiceSurface: 'rgba(227, 220, 201, 0.82)',
    portraitScrim: 'linear-gradient(to top, rgba(238, 231, 213, 0.95), rgba(238, 231, 213, 0.56) 62%, transparent)',
    lineSubtle: 'rgba(31, 70, 68, 0.18)',
    lineStrong: 'rgba(28, 67, 66, 0.54)',
    gold: '#7d5f29',
    goldSoft: '#8b7344',
    jade: '#265c5a',
    jadeSoft: '#4c7771',
    crimson: '#9a4138',
    danger: '#b24d43',
    success: '#387a5b',
    warning: '#966b2b',
    info: '#396c7e',
    relation: '#a04b63',
    tierImmortal: '#c4324f',
    tierHeaven: '#b87414',
    tierEarth: '#6f42a8',
    tierMystic: '#1f6fa8',
    tierYellow: '#5e7d2e',
    tierMortal: '#636e68',
    shadow: 'rgba(27, 37, 34, 0.26)',
    focusRing: 'rgba(32, 86, 82, 0.28)',
  },
  materials: {
    stage: `
      radial-gradient(ellipse at 8% 98%, rgba(37, 78, 72, 0.24) 0 10%, transparent 30%),
      radial-gradient(ellipse at 94% 6%, rgba(39, 80, 75, 0.18) 0 8%, transparent 25%),
      linear-gradient(145deg, #b5ae99, #dad1ba 48%, #bfc0ae)`,
    frame: `
      linear-gradient(90deg, rgba(28, 67, 66, 0.5), transparent 9%, transparent 91%, rgba(28, 67, 66, 0.5)),
      repeating-linear-gradient(90deg, transparent 0 48px, rgba(37, 73, 68, 0.06) 49px 50px)`,
    reading: `
      radial-gradient(ellipse at 4% 98%, rgba(36, 79, 73, 0.14) 0 8%, transparent 22%),
      radial-gradient(ellipse at 96% 4%, rgba(42, 83, 77, 0.1) 0 8%, transparent 20%)`,
    portrait: 'linear-gradient(180deg, rgba(39, 82, 77, 0.07), transparent 48%, rgba(72, 80, 70, 0.14))',
  },
  tokens: {
    radiusSm: '5px',
    radiusMd: '8px',
    radiusLg: '10px',
    radiusPill: '999px',
    cardShadow: '0 12px 28px rgba(32, 46, 42, 0.16)',
    backdropBlur: 'blur(6px)',
  },
};

const peachPuddingTheme: Theme = {
  id: 'peachPudding',
  name: '蜜桃奶冻',
  description: '暖杏桌垫铺开纯净奶笺，佐一抹蜜桃与清茶绿意的手账时光',
  mode: 'light',
  glyph: 'fa-solid fa-ice-cream',
  preview: {
    background: 'linear-gradient(140deg, #f3dfd5, #fbd3dc 52%, #dff0e7)',
    surface: '#fffdf9',
    accent: '#d9587a',
  },
  colors: {
    bgPrimary: 'linear-gradient(180deg, rgba(255, 251, 247, 0.98), rgba(248, 235, 228, 0.99))',
    bgSecondary: 'rgba(253, 241, 236, 0.94)',
    border: 'rgba(222, 142, 162, 0.36)',
    borderActive: 'rgba(217, 88, 122, 0.74)',
    textPrimary: '#3d2926',
    textSecondary: '#785e59',
    textAccent: '#563632',
    dialogueText: '#ad3b5b',
    accent: '#d9587a',
    accentGlow: 'rgba(217, 88, 122, 0.22)',
    buttonBg: 'rgba(224, 104, 134, 0.1)',
    buttonHover: 'rgba(224, 104, 134, 0.18)',
    buttonActive: 'linear-gradient(180deg, rgba(255, 214, 225, 0.92), rgba(255, 236, 230, 0.96))',
    progressBg: 'rgba(210, 164, 160, 0.24)',
    headerBg: 'linear-gradient(90deg, rgba(255, 242, 245, 0.96), rgba(254, 229, 236, 0.95) 52%, rgba(236, 247, 241, 0.96))',
    tabBg: 'rgba(250, 237, 232, 0.96)',
    tabActive: 'linear-gradient(180deg, rgba(255, 207, 220, 0.88), rgba(255, 244, 240, 0.95))',
    footerBg: 'rgba(249, 236, 230, 0.96)',
    canvas: '#f1ded4',
    surface: 'rgba(255, 249, 245, 0.92)',
    surfaceRaised: 'rgba(255, 253, 250, 0.98)',
    surfaceInset: 'rgba(248, 233, 227, 0.84)',
    readingSurface: 'linear-gradient(180deg, rgba(255, 253, 249, 0.96), rgba(254, 249, 244, 0.98))',
    stageVeil: 'rgba(250, 239, 233, 0.68)',
    readingVeil: 'radial-gradient(ellipse at 50% 50%, rgba(255, 251, 247, 0) 48%, rgba(232, 190, 186, 0.16) 100%)',
    paperSurface: 'linear-gradient(180deg, rgba(255, 253, 249, 0.97), rgba(255, 250, 245, 0.985))',
    paperBorder: 'rgba(230, 148, 168, 0.48)',
    paperHighlight: 'rgba(255, 255, 255, 0.96)',
    choiceSurface: 'rgba(255, 246, 248, 0.93)',
    portraitScrim: 'linear-gradient(to top, rgba(255, 246, 243, 0.95), rgba(255, 248, 245, 0.6) 62%, transparent)',
    lineSubtle: 'rgba(198, 138, 148, 0.22)',
    lineStrong: 'rgba(217, 102, 130, 0.5)',
    gold: '#c44567',
    goldSoft: '#b36658',
    jade: '#2e8b6d',
    jadeSoft: '#589f86',
    crimson: '#c2475c',
    danger: '#cc4450',
    success: '#2f8f69',
    warning: '#b86f28',
    info: '#3d79a8',
    relation: '#d4507a',
    tierImmortal: '#e6457a',
    tierHeaven: '#d98218',
    tierEarth: '#8b5cf6',
    tierMystic: '#3b8ed6',
    tierYellow: '#7d9638',
    tierMortal: '#8d7570',
    shadow: 'rgba(142, 92, 86, 0.17)',
    focusRing: 'rgba(217, 88, 122, 0.28)',
  },
  materials: {
    stage: `
      radial-gradient(circle at 88% 12%, rgba(255, 174, 194, 0.38), transparent 30%),
      radial-gradient(circle at 10% 86%, rgba(154, 224, 198, 0.32), transparent 32%),
      linear-gradient(140deg, #f3dfd5 0%, #f5e6dd 52%, #e6f0ea 100%)`,
    frame: 'linear-gradient(180deg, rgba(255, 255, 255, 0.62), transparent 22%, transparent 78%, rgba(242, 192, 205, 0.26))',
    reading: `
      radial-gradient(circle at 94% 10%, rgba(255, 188, 205, 0.18), transparent 24%),
      radial-gradient(circle at 6% 92%, rgba(168, 228, 206, 0.16), transparent 26%)`,
    portrait:
      'radial-gradient(circle at 50% 20%, rgba(255, 186, 202, 0.28), transparent 42%), linear-gradient(180deg, rgba(255, 252, 249, 0.45), rgba(243, 225, 220, 0.56))',
  },
  tokens: {
    radiusSm: '10px',
    radiusMd: '14px',
    radiusLg: '18px',
    radiusPill: '999px',
    cardShadow: '0 12px 30px rgba(166, 110, 104, 0.14)',
    backdropBlur: 'blur(10px)',
  },
};

const starrailGlassTheme: Theme = {
  id: 'starrailGlass',
  name: '星穹流光',
  description: '极光掠过通透琉璃，星轨与流光交织的现代轻玻璃视界',
  mode: 'dark',
  glyph: 'fa-solid fa-wand-magic-sparkles',
  preview: {
    background: 'radial-gradient(circle at 78% 20%, #273e74, #101830 56%, #080c1a)',
    surface: 'rgba(13, 21, 44, 0.89)',
    accent: '#5ce1e6',
  },
  colors: {
    bgPrimary: 'linear-gradient(180deg, rgba(14, 21, 40, 0.95), rgba(9, 14, 28, 0.98))',
    bgSecondary: 'rgba(22, 32, 58, 0.88)',
    border: 'rgba(142, 174, 255, 0.26)',
    borderActive: 'rgba(92, 225, 230, 0.7)',
    textPrimary: '#eef2ff',
    textSecondary: '#9aa9c9',
    textAccent: '#d9e3ff',
    dialogueText: '#7ae7e2',
    accent: '#5ce1e6',
    accentGlow: 'rgba(92, 225, 230, 0.28)',
    buttonBg: 'rgba(116, 150, 255, 0.12)',
    buttonHover: 'rgba(92, 225, 230, 0.18)',
    buttonActive: 'linear-gradient(180deg, rgba(54, 104, 168, 0.52), rgba(44, 42, 96, 0.72))',
    progressBg: 'rgba(8, 13, 26, 0.78)',
    headerBg: 'linear-gradient(90deg, rgba(11, 17, 36, 0.94), rgba(20, 32, 64, 0.91) 48%, rgba(23, 21, 52, 0.94))',
    tabBg: 'linear-gradient(90deg, rgba(10, 16, 33, 0.95), rgba(16, 24, 49, 0.94), rgba(14, 18, 40, 0.95))',
    tabActive: 'linear-gradient(180deg, rgba(68, 152, 206, 0.36), rgba(108, 88, 208, 0.22))',
    footerBg: 'linear-gradient(90deg, rgba(9, 14, 30, 0.96), rgba(15, 22, 45, 0.95), rgba(12, 16, 36, 0.96))',
    canvas: '#090e1d',
    surface: 'rgba(15, 23, 44, 0.86)',
    surfaceRaised: 'rgba(23, 34, 64, 0.94)',
    surfaceInset: 'rgba(9, 14, 28, 0.78)',
    readingSurface: 'linear-gradient(180deg, rgba(12, 19, 40, 0.86), rgba(9, 15, 32, 0.9))',
    stageVeil: 'rgba(9, 15, 32, 0.52)',
    readingVeil: 'radial-gradient(ellipse at 50% 50%, rgba(8, 13, 28, 0.03) 46%, rgba(5, 9, 22, 0.34) 100%)',
    paperSurface: 'rgba(11, 18, 38, 0.89)',
    paperBorder: 'rgba(92, 225, 230, 0.45)',
    paperHighlight: 'rgba(214, 246, 255, 0.22)',
    choiceSurface: 'rgba(18, 29, 58, 0.76)',
    portraitScrim: 'linear-gradient(to top, rgba(8, 13, 28, 0.93), rgba(12, 20, 42, 0.42) 62%, transparent)',
    lineSubtle: 'rgba(154, 180, 248, 0.16)',
    lineStrong: 'rgba(110, 214, 240, 0.46)',
    gold: '#f2c97d',
    goldSoft: '#c5b8eb',
    jade: '#5ce1e6',
    jadeSoft: '#8ac8de',
    crimson: '#d45d79',
    danger: '#f06d78',
    success: '#5ad6a8',
    warning: '#f0b865',
    info: '#6bb4ff',
    relation: '#f08bb6',
    tierImmortal: '#ff6699',
    tierHeaven: '#ffd166',
    tierEarth: '#b88cff',
    tierMystic: '#4cc9ff',
    tierYellow: '#a2d468',
    tierMortal: '#93a3c4',
    shadow: 'rgba(3, 6, 18, 0.56)',
    focusRing: 'rgba(92, 225, 230, 0.3)',
  },
  materials: {
    stage: `
      radial-gradient(circle at 84% 14%, rgba(92, 225, 230, 0.18), transparent 30%),
      radial-gradient(circle at 16% 84%, rgba(154, 123, 255, 0.17), transparent 34%),
      linear-gradient(145deg, #090e1d, #111a34 52%, #0b1124)`,
    frame: 'linear-gradient(180deg, rgba(214, 246, 255, 0.1), transparent 18%, transparent 84%, rgba(154, 123, 255, 0.1))',
    reading: `
      radial-gradient(circle at 92% 14%, rgba(92, 225, 230, 0.1), transparent 26%),
      radial-gradient(circle at 8% 88%, rgba(162, 136, 255, 0.1), transparent 28%)`,
    portrait:
      'radial-gradient(circle at 50% 24%, rgba(92, 225, 230, 0.15), transparent 38%), linear-gradient(180deg, rgba(180, 155, 255, 0.08), rgba(7, 11, 24, 0.42))',
  },
  tokens: {
    radiusSm: '8px',
    radiusMd: '12px',
    radiusLg: '16px',
    radiusPill: '999px',
    cardShadow: '0 16px 38px rgba(4, 8, 22, 0.46)',
    backdropBlur: 'blur(10px)',
  },
};

const velvetOperaTheme: Theme = {
  id: 'velvetOpera',
  name: '绯夜丝绒',
  description: '丝绒垂幕，蔷薇花窗与暗金斜切交响的幻想歌剧夜席',
  mode: 'dark',
  glyph: 'fa-solid fa-masks-theater',
  preview: {
    background: 'linear-gradient(140deg, #10060f, #2d1022 54%, #631936)',
    surface: 'rgba(23, 15, 24, 0.92)',
    accent: '#e84a6f',
  },
  colors: {
    bgPrimary: 'linear-gradient(180deg, rgba(22, 12, 23, 0.97), rgba(13, 7, 14, 0.99))',
    bgSecondary: 'rgba(36, 19, 34, 0.9)',
    border: 'rgba(232, 154, 174, 0.24)',
    borderActive: 'rgba(237, 208, 157, 0.72)',
    textPrimary: '#f6eee8',
    textSecondary: '#bca6b3',
    textAccent: '#f3dfd7',
    dialogueText: '#f29cb3',
    accent: '#e84a6f',
    accentGlow: 'rgba(232, 74, 111, 0.28)',
    buttonBg: 'rgba(232, 74, 111, 0.11)',
    buttonHover: 'rgba(232, 74, 111, 0.2)',
    buttonActive: 'linear-gradient(180deg, rgba(138, 31, 66, 0.58), rgba(44, 19, 36, 0.78))',
    progressBg: 'rgba(11, 6, 12, 0.82)',
    headerBg: 'linear-gradient(90deg, rgba(16, 8, 17, 0.96), rgba(39, 15, 29, 0.93) 50%, rgba(22, 10, 22, 0.96))',
    tabBg: 'linear-gradient(90deg, rgba(14, 7, 15, 0.96), rgba(26, 12, 24, 0.95), rgba(15, 8, 16, 0.96))',
    tabActive: 'linear-gradient(180deg, rgba(146, 33, 71, 0.44), rgba(34, 15, 30, 0.24))',
    footerBg: 'rgba(13, 7, 14, 0.97)',
    canvas: '#0d070e',
    surface: 'rgba(24, 14, 25, 0.9)',
    surfaceRaised: 'rgba(37, 20, 36, 0.95)',
    surfaceInset: 'rgba(14, 8, 16, 0.84)',
    readingSurface: 'linear-gradient(180deg, rgba(24, 15, 25, 0.9), rgba(18, 10, 19, 0.94))',
    stageVeil: 'rgba(15, 8, 17, 0.72)',
    readingVeil: 'radial-gradient(ellipse at 50% 50%, rgba(13, 7, 14, 0.04) 45%, rgba(9, 4, 11, 0.38) 100%)',
    paperSurface: 'rgba(23, 15, 24, 0.92)',
    paperBorder: 'rgba(232, 74, 111, 0.38)',
    paperHighlight: 'rgba(237, 208, 157, 0.2)',
    choiceSurface: 'rgba(37, 20, 35, 0.84)',
    portraitScrim: 'linear-gradient(to top, rgba(15, 8, 17, 0.94), rgba(28, 14, 28, 0.44) 62%, transparent)',
    lineSubtle: 'rgba(226, 168, 184, 0.16)',
    lineStrong: 'rgba(232, 74, 111, 0.46)',
    gold: '#edd09d',
    goldSoft: '#cfb388',
    jade: '#f06a88',
    jadeSoft: '#d88ea3',
    crimson: '#b8294b',
    danger: '#ff6470',
    success: '#66cfa6',
    warning: '#eeb365',
    info: '#b794f4',
    relation: '#f482a8',
    tierImmortal: '#ff5c8a',
    tierHeaven: '#ffd275',
    tierEarth: '#c58fff',
    tierMystic: '#63c5ff',
    tierYellow: '#a5c668',
    tierMortal: '#b09ca8',
    shadow: 'rgba(4, 1, 6, 0.64)',
    focusRing: 'rgba(232, 74, 111, 0.32)',
  },
  materials: {
    stage: `
      radial-gradient(circle at 88% 15%, rgba(232, 74, 111, 0.18), transparent 30%),
      radial-gradient(circle at 12% 85%, rgba(184, 51, 106, 0.15), transparent 32%),
      linear-gradient(145deg, #0d070e, #1d0d1b 52%, #120812)`,
    frame: 'linear-gradient(90deg, rgba(237, 208, 157, 0.34), transparent 12%, transparent 88%, rgba(232, 74, 111, 0.34))',
    reading: `
      radial-gradient(circle at 92% 12%, rgba(232, 74, 111, 0.1), transparent 24%),
      radial-gradient(circle at 8% 88%, rgba(237, 208, 157, 0.07), transparent 26%)`,
    portrait:
      'radial-gradient(circle at 50% 22%, rgba(232, 74, 111, 0.15), transparent 38%), linear-gradient(180deg, rgba(237, 208, 157, 0.06), rgba(11, 6, 13, 0.44))',
  },
  tokens: {
    radiusSm: '4px',
    radiusMd: '8px',
    radiusLg: '10px',
    radiusPill: '999px',
    cardShadow: '0 16px 38px rgba(5, 2, 8, 0.52)',
    backdropBlur: 'blur(10px)',
  },
};

export const themes: Theme[] = [
  lanternTheme,
  duskInkTheme,
  shanhaiTheme,
  peachPuddingTheme,
  starrailGlassTheme,
  velvetOperaTheme,
];

export function isThemeId(value: unknown): value is ThemeId {
  return themes.some(theme => theme.id === value);
}

export function getThemeById(id: string): Theme {
  return themes.find(theme => theme.id === id) ?? lanternTheme;
}

export function getDefaultTheme(): Theme {
  return lanternTheme;
}
