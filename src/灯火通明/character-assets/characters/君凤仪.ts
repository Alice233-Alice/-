import type { CharacterAssetConfig, CharacterImagePool } from '../types';
import { buildCharacterImageUrls } from '../image-url';

// 来源：灯火阑珊-世界书/图片URL/君凤仪.yaml，保留原有正反面分组和顺序。
const FRONT_IMAGE_IDS = [
  91, 90, 88, 85, 83, 80, 77, 78, 79, 75, 74, 73, 72, 71, 70, 67, 65, 64, 63, 62, 60, 59, 54, 50, 49, 48, 46, 43, 42,
  34, 33, 23, 21, 20, 14, 15, 12, 2,
] as const;

const BACK_IMAGE_IDS = [
  86, 45, 1, 3, 5, 6, 7, 11, 10, 9, 8, 13, 16, 17, 18, 19, 22, 24, 26, 27, 31, 28, 29, 30, 32, 35, 39, 38, 37, 36, 40,
  41, 47, 44, 51, 55, 53, 52, 56, 57, 58, 61, 66, 69, 68, 82, 81, 87, 84, 89,
] as const;

export const assets = {
  normal: {
    front: 'random_front',
    back: 'random_back',
  },
} satisfies CharacterAssetConfig;

export const imagePool = {
  front: buildCharacterImageUrls('君凤仪', FRONT_IMAGE_IDS, 'mingli'),
  back: buildCharacterImageUrls('君凤仪', BACK_IMAGE_IDS, 'mingli'),
} satisfies CharacterImagePool;
