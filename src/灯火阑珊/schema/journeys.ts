import { z } from 'zod';

export const JOURNEY_ACTS = ['初探', '变生', '收官'] as const;
export type JourneyAct = (typeof JOURNEY_ACTS)[number];

export const JOURNEY_LENGTHS = ['小插曲', '短篇', '长篇'] as const;
export type JourneyLength = (typeof JOURNEY_LENGTHS)[number];

export const JourneyCutSchema = z
  .object({
    标题: z.string().prefault(''),
    行动: z.string().prefault(''),
    风格: z.string().prefault(''),
  })
  .prefault({});
export type JourneyCut = z.output<typeof JourneyCutSchema>;

const EntrySchema = z.object({
  内容: z.string().prefault(''),
  依据: z.string().prefault(''),
  时地: z.string().prefault(''),
});

export const JourneySchema = z.object({
  名称: z.string().prefault('未名行旅'),
  调性: z.string().prefault(''),
  篇幅: z.enum(JOURNEY_LENGTHS).catch('短篇').prefault('短篇'),
  同行人: z.array(z.string()).prefault([]),
  缘起: z.string().prefault(''),
  所求: z.string().prefault(''),
  篇章: z.string().prefault('缘起'),
  当前幕次: z.enum(JOURNEY_ACTS).catch('初探').prefault('初探'),
  局势风向: z.string().prefault(''),
  进展: z.string().prefault(''),
  下一步: z.string().prefault(''),
  破局切口: z.array(JourneyCutSchema).max(3).prefault([]),
  状态: z.enum(['待启程', '进行中', '暂歇', '已落幕']).prefault('待启程'),
  落幕题名: z.string().prefault(''),
  落幕余响: z.string().prefault(''),
  落幕收获: z.array(z.string()).prefault([]),
  关联任务: z.array(z.string()).prefault([]),
  关联世闻: z.array(z.string()).prefault([]),
  线索: z.record(z.string().describe('线索名'), EntrySchema).prefault({}),
  纪事: z.record(z.string().describe('纪事名'), EntrySchema).prefault({}),
  猜想: z
    .record(
      z.string().describe('想法ID'),
      z.object({
        内容: z.string().prefault(''),
        关联线索: z.array(z.string()).prefault([]),
        状态: z.enum(['待核实', '有证据支持', '已印证', '已排除']).prefault('待核实'),
        依据: z.string().prefault(''),
      }),
    )
    .prefault({}),
});

export const JourneysSchema = z
  .object({
    当前追踪: z.string().prefault(''),
    旅程: z.record(z.string().describe('旅程ID'), JourneySchema).prefault({}),
  })
  .prefault({});

export const JourneyPlansSchema = z.record(z.string().describe('旅程ID'), z.string()).prefault({});
export type Journey = z.output<typeof JourneySchema>;
export type Journeys = z.output<typeof JourneysSchema>;
