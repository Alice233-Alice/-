// ============================================================================
// 灯火阑珊 - 角色 Schema（红颜角色库、红颜、NPC图鉴）
// ============================================================================

import { z } from 'zod';
import {
  CultivationStateSchema,
  SkillListSchema,
  SpiritStoneLedgerSchema,
  computeRealmInfo,
  finiteNumber,
  migrateCultivatorInput,
  normalizeCultivationState,
  normalizeRealmLevel,
} from './common';

export const CustomPortraitSchema = z
  .object({
    正面: z.string().prefault(''),
    背面: z.string().prefault(''),
  })
  .prefault({});

// 红颜角色库 Schema（静态角色数据）
export const CharacterLibEntrySchema = z
  .object({
    级: finiteNumber(1).transform(normalizeRealmLevel).prefault(1),
    根: z
      .string()
      .transform(value => value.trim())
      .prefault('未知'),
    质: z
      .string()
      .transform(value => value.trim())
      .prefault('未知'),
    龄: z
      .string()
      .transform(value => value.trim())
      .prefault('未知'),
    属: z
      .string()
      .transform(value => value.trim())
      .prefault('未知'),
    法: z
      .string()
      .transform(value => value.trim())
      .prefault('无'),
    器: z
      .string()
      .transform(value => value.trim())
      .prefault('无'),
    通: z
      .array(z.string())
      .prefault([])
      .transform(values => _.uniq(values.map(value => value.trim()).filter(Boolean))),
    自定义立绘: CustomPortraitSchema,
  })
  .prefault({});

// 红颜角色库默认数据（与灯火阑珊-世界书/红颜各角色定稿对齐）
export const DEFAULT_CHARACTER_LIB = {
  许听雨: {
    级: 36,
    根: '归墟先天水灵',
    质: '归墟甘渊神体',
    龄: '外26~27实近万载',
    属: '北冥归墟·甘渊骊宫',
    法: '太素周天水纲',
    器: '沧海遗珠（先天灵宝）',
    通: ['甘渊化生', '大壑沉渊', '太素裁冰', '九曲听雨'],
  },
  虞汐颜: {
    级: 12,
    根: '水属变异·阴阳灵根',
    质: '器身合一·双鱼仙灵体',
    龄: '外17~18/双魂初生',
    属: '{{user}}本命仙佩',
    法: '太初时空本源',
    器: '阴阳双鱼佩（本体）',
    通: ['双鱼溯岁', '太初定界', '春汐渡生', '玄鲤归寂', '双鱼游梦', '阴阳欺天'],
  },
  白清弦: {
    级: 34,
    根: '天金灵根',
    质: '先天剑骨',
    龄: '外24~25实2400',
    属: '忘机剑庐·抱雪峰',
    法: '太清玄功、忘机剑道真诠',
    器: '戮天剑',
    通: ['裁气之境', '断枢之境', '生息化脉', '抱雪寒松池'],
  },
  南宫云裳: {
    级: 16,
    根: '火属天灵根',
    质: '先天神凰道体',
    龄: '外10实118',
    属: '大夏七公主/悬壶游医',
    法: '九转涅槃经（仙品残卷）',
    器: '栖梧簪、紫金药葫',
    通: ['涅槃生息', '凰威镇世', '羽化虚空'],
  },
  梦杳泠: {
    级: 23,
    根: '乘黄瑞兽血脉',
    质: '乘黄圣体',
    龄: '外8~9实历太古',
    属: '太古白民之国（末代遗孤）',
    法: '白民本命玄法',
    器: '斑驳铜铃',
    通: ['阿娘道枢', '心口星河', '嗅辨清浊', '缩地化云'],
  },
  羽岚: {
    级: 9,
    根: '虚灵根',
    质: '天渊之鸟·青羽云雀血脉',
    龄: '实历三百/化形二十',
    属: '妖族·青冥天羽氏/族门行走',
    法: '青冥天羽族传·灵渊逆转',
    器: '青翎、渊露鸣珠',
    通: ['灵渊逆转', '渊域展翼', '虚空缩地', '空间道纹'],
  },
  阮忘忧: {
    级: 44,
    根: '因果大道本源',
    质: '万法不侵之体',
    龄: '二八芳华/历劫万载',
    属: '仙界仙王（凡界伪装）',
    法: '因果大道（仙阶极品）',
    器: '无（万物皆兵）',
    通: ['概念抹除', '因果篡改', '仙王威压', '重塑纪元'],
  },
  晚棠: {
    级: 20,
    根: '黄泉先天水灵',
    质: '太素水月莲躯',
    龄: '外16~17/破胎数十载',
    属: '幽界·黄泉古迹',
    法: '太素锁梦莲纹',
    器: '引魂铃（先天灵宝）',
    通: ['大梦映世', '冥莲藏春', '一叶渡冥', '惊梦开莲'],
  },
  朔璃鸢: {
    级: 4,
    根: '异变风灵根',
    质: '桂魄玲珑体',
    龄: '外16实16',
    属: '西庚琼轮垂曜宫离宗千金',
    法: '碎星落月弓（残篇）',
    器: '碎星弓、迷踪阵盘',
    通: ['燕回闪', '流星矢'],
  },
  朔望舒: {
    级: 32,
    根: '纯阴琼月本源',
    质: '琼月双相天体',
    龄: '外27~28实2000',
    属: '西庚琼轮垂曜宫宫主',
    法: '琼月垂天策',
    器: '垂曜月轮（极品灵宝）',
    通: ['望月极盈', '朔月极晦', '血月极蚀'],
  },
  安迟迟: {
    级: 16,
    根: '九天罡风天灵根',
    质: '天生风骨玉髓',
    龄: '外20实150',
    属: '东苍浮云朝露阁·朝露峰真传',
    法: '浮云罡风弓术、灵枢禁制',
    器: '浮云挽风弓（器灵·挽月）',
    通: ['穿云定霄矢', '万壑风牢界', '寸劲弓术', '敛风隔音障'],
  },
  沈倩宁: {
    级: 8,
    根: '赤雷血灵根',
    质: '赤雷真血神体',
    龄: '实历二十三载',
    属: '雷暴海·赤霄阁嫡传',
    法: '血雷通玄/重剑法门',
    器: '赤血重刃',
    通: ['真血化雷', '雷遁', '护刃磁场'],
  },
  婵织烟: {
    级: 22,
    根: '浮玉冰灵根',
    质: '映情体',
    龄: '外25~26实600+',
    属: '西庚琼轮垂曜宫浮玉殿主',
    法: '浮玉映情真解',
    器: '秋水断',
    通: ['负念蚀隙', '正念凝罡', '极招·焚情'],
  },
  君凤仪: {
    级: 0,
    根: '无先天灵根（血肉凡躯，神魂澄澈纯粹）',
    质: '清隽上乘武骨（凡武·内景真罡圆满）',
    龄: '廿五岁',
    属: '白榆王朝·西府内霜台',
    法: '钧衡审骨内景桩',
    器: '千锻古剑雲榆、白玉铁脊折扇',
    通: ['钧衡审骨', '雲榆截脉剑', '百步听息'],
  },
};

export const CompanionRelationContextSchema = z
  .object({
    当前情绪: z.string().prefault(''),
    态度缘由: z.string().prefault(''),
    关系诉求: z.string().prefault(''),
    相处禁忌: z.string().prefault(''),
    未了约定: z.string().prefault(''),
  })
  .prefault({});

export const COMPANION_BOND_EVENT_TYPES = [
  '相识',
  '共患难',
  '交心',
  '护道',
  '承诺',
  '分歧',
  '定情',
  '离别',
  '重逢',
  '其他',
] as const;

const CompanionBondEventTypeSchema = z.preprocess(
  value =>
    COMPANION_BOND_EVENT_TYPES.includes(String(value) as (typeof COMPANION_BOND_EVENT_TYPES)[number]) ? value : '其他',
  z.enum(COMPANION_BOND_EVENT_TYPES),
);

export const CompanionBondChronicleEntrySchema = z
  .object({
    类型: CompanionBondEventTypeSchema.prefault('其他'),
    摘要: z.string().prefault(''),
    时地: z.string().prefault(''),
  })
  .prefault({});

export const CompanionBondChronicleSchema = z
  .record(z.string().describe('纪事名'), CompanionBondChronicleEntrySchema)
  .prefault({})
  .transform(entries => Object.fromEntries(_(entries).entries().takeRight(8).value()));

// 红颜（动态角色数据）Schema
export const CompanionSchema = z.preprocess(
  migrateCultivatorInput,
  z
    .object({
      等级: finiteNumber(1).transform(normalizeRealmLevel).prefault(1),
      修为: finiteNumber(0)
        .transform(v => Math.max(0, v))
        .prefault(0),
      灵根: z.string().prefault('五行杂灵根'),
      体质: z.string().prefault('凡体'),
      功法: z.string().prefault('无'),
      本命兵器: z.string().prefault('无'),
      神通列表: SkillListSchema,
      灵石: SpiritStoneLedgerSchema,
      已活岁月: finiteNumber(0)
        .transform(v => Math.max(0, v))
        .prefault(0),
      修炼状态: CultivationStateSchema,
      好感度: finiteNumber(0)
        .transform(v => _.clamp(v, -200, 200))
        .prefault(0),
      关系: z.string().prefault('陌生人'),
      关系上下文: CompanionRelationContextSchema,
      羁绊纪事: CompanionBondChronicleSchema,
    })
    .prefault({
      等级: 1,
      修为: 0,
      灵根: '五行杂灵根',
      体质: '凡体',
      功法: '无',
      本命兵器: '无',
      神通列表: {},
      灵石: {},
      已活岁月: 0,
      修炼状态: {},
      好感度: 0,
      关系: '陌生人',
      关系上下文: {},
      羁绊纪事: {},
    })
    .transform(data => {
      const cultivator = { ...data, 修炼状态: normalizeCultivationState(data.修炼状态, { level: data.等级 }) };
      return { ...cultivator, ...computeRealmInfo(cultivator) };
    }),
);

// NPC图鉴 Schema - 极简版
export const NpcSchema = z.object({
  等级: finiteNumber(1).transform(normalizeRealmLevel).prefault(1),
  所在宗门: z.string().prefault('散修'),
  备注: z.string().prefault(''),
});
