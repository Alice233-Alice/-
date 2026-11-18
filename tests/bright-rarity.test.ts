/* eslint-disable import-x/no-nodejs-modules */

export {};

declare const require: (id: string) => any;
declare const process: { exitCode?: number };

const assert = require('node:assert/strict');
const { RARITY_META, resolveRarityTier, resolveThemeRarityStyle } = require('../src/灯火通明-测试版/rarity');
const { themes } = require('../src/灯火通明-测试版/themes');

type TestCase = { name: string; run: () => void };
const tests: TestCase[] = [];
const test = (name: string, run: () => void) => tests.push({ name, run });

function hexToHue(hex: string): number {
  assert.match(hex, /^#[0-9a-f]{6}$/iu);
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (delta === 0) return 0;
  let hue: number;
  if (max === r) {
    hue = ((g - b) / delta) % 6;
  } else if (max === g) {
    hue = (b - r) / delta + 2;
  } else {
    hue = (r - g) / delta + 4;
  }
  const deg = hue * 60;
  return deg < 0 ? deg + 360 : deg;
}

function hueDistance(hexA: string, hexB: string): number {
  const diff = Math.abs(hexToHue(hexA) - hexToHue(hexB));
  return Math.min(diff, 360 - diff);
}

test('RARITY_META 元数据层级与标记完整一致', () => {
  assert.deepEqual(RARITY_META.mortal, { tier: 'mortal', level: 0, isHighTier: false, isApexTier: false });
  assert.deepEqual(RARITY_META.yellow, { tier: 'yellow', level: 1, isHighTier: false, isApexTier: false });
  assert.deepEqual(RARITY_META.mystic, { tier: 'mystic', level: 2, isHighTier: false, isApexTier: false });
  assert.deepEqual(RARITY_META.earth, { tier: 'earth', level: 3, isHighTier: true, isApexTier: false });
  assert.deepEqual(RARITY_META.heaven, { tier: 'heaven', level: 4, isHighTier: true, isApexTier: false });
  assert.deepEqual(RARITY_META.immortal, { tier: 'immortal', level: 5, isHighTier: true, isApexTier: true });
});

test('resolveRarityTier 准确解析六阶品级、括号补充与回退值', () => {
  const cases: Array<[unknown, string]> = [
    ['凡', 'mortal'],
    ['凡品', 'mortal'],
    ['凡器', 'mortal'],
    ['凡物（暗藏仙机）', 'mortal'],
    ['无', 'mortal'],
    ['', 'mortal'],
    ['黄', 'yellow'],
    ['黄阶上品', 'yellow'],
    ['黄阶中品', 'yellow'],
    ['法器', 'yellow'],
    ['下品', 'yellow'],
    ['玄', 'mystic'],
    ['玄阶极品', 'mystic'],
    ['灵器', 'mystic'],
    ['中品', 'mystic'],
    ['地', 'earth'],
    ['法宝', 'earth'],
    ['灵宝', 'earth'],
    ['上品', 'earth'],
    ['天', 'heaven'],
    ['天阶法宝', 'heaven'],
    ['极品灵宝', 'heaven'],
    ['极品', 'heaven'],
    ['仙', 'immortal'],
    ['仙器', 'immortal'],
    ['圣', 'immortal'],
    ['圣器', 'immortal'],
    ['先天', 'immortal'],
    ['道器', 'immortal'],
  ];
  for (const [input, expected] of cases) {
    assert.equal(resolveRarityTier(input), expected, `input=${String(input)}`);
  }

  assert.equal(resolveRarityTier('无', { fallbackTier: 'mystic' }), 'mystic');
  assert.equal(resolveRarityTier('未知', { fallbackTier: 'mystic' }), 'mystic');
  assert.equal(resolveRarityTier('', { fallbackTier: 'mystic' }), 'mystic');
  assert.equal(resolveRarityTier(undefined, { fallbackTier: 'mystic' }), 'mystic');
  assert.equal(resolveRarityTier('奇物', { fallbackTier: 'mystic' }), 'mystic');
});

test('resolveThemeRarityStyle 映射全部 6 套主题', () => {
  assert.equal(resolveThemeRarityStyle('starrailGlass'), 'starrail');
  assert.equal(resolveThemeRarityStyle('velvetOpera'), 'velvet');
  assert.equal(resolveThemeRarityStyle('peachPudding'), 'peach');
  assert.equal(resolveThemeRarityStyle('lantern'), 'classic');
  assert.equal(resolveThemeRarityStyle('duskInk'), 'classic');
  assert.equal(resolveThemeRarityStyle('shanhai'), 'classic');
});

test('6 套主题品阶色值合法、互不重复且关键相近阶位色相角差 >= 35 度', () => {
  assert.equal(themes.length, 6);
  for (const theme of themes) {
    const tierColors = [
      theme.colors.tierMortal,
      theme.colors.tierYellow,
      theme.colors.tierMystic,
      theme.colors.tierEarth,
      theme.colors.tierHeaven,
      theme.colors.tierImmortal,
    ];
    for (const color of tierColors) {
      assert.match(color, /^#[0-9a-f]{6}$/iu, `${theme.id} invalid hex: ${color}`);
    }
    assert.equal(new Set(tierColors.map((c: string) => c.toLowerCase())).size, 6, `${theme.id} duplicate tier colors`);

    const yellowHeavenDist = hueDistance(theme.colors.tierYellow, theme.colors.tierHeaven);
    assert.ok(
      yellowHeavenDist >= 35,
      `${theme.id} tierYellow/tierHeaven hue diff too small: ${yellowHeavenDist.toFixed(1)}`,
    );

    const mysticEarthDist = hueDistance(theme.colors.tierMystic, theme.colors.tierEarth);
    assert.ok(
      mysticEarthDist >= 35,
      `${theme.id} tierMystic/tierEarth hue diff too small: ${mysticEarthDist.toFixed(1)}`,
    );
  }
});

let passed = 0;
for (const current of tests) {
  try {
    current.run();
    passed += 1;
    console.info(`✓ ${current.name}`);
  } catch (error) {
    console.error(`✗ ${current.name}`);
    console.error(error);
    process.exitCode = 1;
  }
}

if (!process.exitCode) console.info(`灯火通明稀有度与主题色板校验通过：${passed}/${tests.length}`);
