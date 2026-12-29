import { LOCATION_DOMAIN_VALUES } from '../../灯火阑珊/map-system';
import { DEFAULT_FACTIONS } from '../../灯火阑珊/schema/world';
import { getPlaneAtlas, type WorldPoi } from '../map/world-geography';
import type {
  CosmosPlane,
  LocationDomainValue,
  OpeningBirthplaceSpec,
  OpeningLayer,
  OpeningLocationType,
  OpeningNeighborNodeSpec,
} from './types';

type FactionName = keyof typeof DEFAULT_FACTIONS;
type NeighborSeed = readonly [string, OpeningLocationType, number, string, string, readonly string[]];

interface BirthplaceSeed {
  id: string;
  plane: CosmosPlane;
  poiId: string;
  category: OpeningBirthplaceSpec['category'];
  name?: string;
  shortName?: string;
  factionName?: FactionName;
  sceneTitle: string;
  envDesc: string;
  summary: string;
  supportsMortal?: boolean;
  heroines?: readonly string[];
  resources?: readonly string[];
  neighbors: readonly [NeighborSeed, NeighborSeed];
}

const VALID_DOMAINS = new Set<string>(LOCATION_DOMAIN_VALUES);
const POI_LOOKUP = new Map<string, WorldPoi>();
for (const plane of ['surface', 'sky', 'subterranean', 'underworld'] as const) {
  for (const poi of getPlaneAtlas(plane).pois) {
    POI_LOOKUP.set(`${plane}:${poi.id}`, poi);
  }
}

const PLANE_LAYER: Record<CosmosPlane, OpeningLayer> = {
  sky: '天层',
  surface: '地层',
  subterranean: '下层',
  underworld: '下层',
};

function resolveDomain(raw: string, plane: CosmosPlane): LocationDomainValue {
  if (VALID_DOMAINS.has(raw)) return raw as LocationDomainValue;
  if (plane === 'sky') return '星陨废墟';
  if (plane === 'subterranean') return '无尽炎渊';
  if (plane === 'underworld') return '黄泉古迹';
  return '神州';
}

function resolveLocationType(category: OpeningBirthplaceSpec['category'], poi: WorldPoi): OpeningLocationType {
  if (category === 'sect') return '宗门';
  if (category === 'mortal_realm' || category === 'martial_hall') return '城镇';
  if (poi.rank === 'forbidden_zone') return '禁地';
  if (poi.rank === 'celestial_ruin' || poi.rank === 'underworld_site') return '遗迹';
  if (poi.rank === 'holy_site' || poi.rank === 'plane_portal') return '秘境';
  return '地形';
}

function makeNeighbor(seed: NeighborSeed, layer: OpeningLayer): OpeningNeighborNodeSpec {
  const [name, locationType, danger, desc, special, resources] = seed;
  return { name, layer, danger, locationType, desc, special, resources: [...resources] };
}

function buildBirthplace(seed: BirthplaceSeed): OpeningBirthplaceSpec {
  const poi = POI_LOOKUP.get(`${seed.plane}:${seed.poiId}`);
  if (!poi) {
    throw new Error(`Missing WorldPoi for ${seed.plane}:${seed.poiId}`);
  }
  const layer = PLANE_LAYER[seed.plane];
  const faction = seed.factionName ? DEFAULT_FACTIONS[seed.factionName] : undefined;
  const resources = [...(seed.resources ?? poi.resources ?? ['灵石矿屑', '当地风物'])];
  const heroines = [...new Set([...(seed.heroines ?? []), ...(poi.companionNames ?? [])])];
  const sceneDesc = faction
    ? `${poi.desc}此地为${seed.factionName}所据，${faction.特}。`
    : poi.desc;

  return {
    id: seed.id,
    name: seed.name ?? poi.name,
    shortName: seed.shortName ?? poi.shortName,
    plane: seed.plane,
    domain: resolveDomain(poi.domain, seed.plane),
    poiId: poi.id,
    category: seed.category,
    layer,
    danger: poi.danger,
    locationType: resolveLocationType(seed.category, poi),
    sceneTitle: seed.sceneTitle,
    sceneDesc,
    environmentDesc: seed.envDesc,
    resources,
    neighbors: [makeNeighbor(seed.neighbors[0], layer), makeNeighbor(seed.neighbors[1], layer)],
    ...(seed.factionName ? { factionName: seed.factionName } : {}),
    recommendedHeroines: heroines,
    supportsMortal: Boolean(seed.supportsMortal),
    summary: seed.summary,
  };
}

interface SectSeed {
  id: string;
  faction: FactionName;
  plane: CosmosPlane;
  poiId: string;
  sceneTitle: string;
  envDesc: string;
  supportsMortal?: boolean;
  heroines?: readonly string[];
  n1: readonly [string, string];
  n2: readonly [string, string];
}

const SECT_SEEDS: readonly SectSeed[] = [
  { id: 'bp_changming_xiangong', faction: '长明仙宫', plane: 'surface', poiId: 'changming_xiangong', sceneTitle: '昆仑云阶玉阙', envDesc: '瑞雪云海长明，古篆钟磬声彻九野。', n1: ['九野盟约碑坪', '刻录诸洲公证盟文'], n2: ['太古道藏外阁', '收存诸宗注疏残卷'] },
  { id: 'bp_daxia_dique', faction: '大夏仙朝', plane: 'surface', poiId: 'daxia_dique', sceneTitle: '云巅帝阙朱雀道', envDesc: '灵航宝船往来如织，社稷法网垂落金辉。', supportsMortal: true, heroines: ['南宫云裳'], n1: ['天河灵航北坞', '悬停诸洲官造灵舟'], n2: ['太医院药香街', '游医采买珍草之所'] },
  { id: 'bp_baoxue_wangji', faction: '忘机剑庐', plane: 'surface', poiId: 'baoxue_wangji', sceneTitle: '抱雪峰寒松剑坪', envDesc: '朔风卷雪，古松石坪间残剑寒意凝而不散。', heroines: ['白清弦'], n1: ['抱雪寒松池', '霜泉映剑养气之处'], n2: ['问道试剑石阶', '外门弟子晨课斩风地'] },
  { id: 'bp_taiyue_mingyu', faction: '鸣玉山', plane: 'surface', poiId: 'taiyue_mingyu', sceneTitle: '太岳锻骨青石台', envDesc: '山岚厚重，拳风撼石回响连绵群峰。', supportsMortal: true, n1: ['千斤试力古坪', '体修打熬筋骨石阵'], n2: ['岳脉灵乳矿洞', '渗出厚土淬体石髓'] },
  { id: 'bp_tongjin_senluo', faction: '万象森罗坊', plane: 'surface', poiId: 'tongjin_senluo', sceneTitle: '通津都会商轨总阁', envDesc: '灯火通明不夜，诸洲商契筹码声此起彼伏。', supportsMortal: true, heroines: ['阮忘忧'], n1: ['等价契约鉴宝厅', '灵衡称量五域奇珍'], n2: ['天河货栈南埠', '客商起卸灵材码头'] },
  { id: 'bp_taixu_shenlou', faction: '太虚蜃楼', plane: 'surface', poiId: 'taixu_shenlou', sceneTitle: '云海蜃景观星廊', envDesc: '蜃雾浮沉无定，玉简悬空记下五域信史。', n1: ['信史竹简长廊', '供客查阅公凭旧案'], n2: ['流云渡口悬桥', '借蜃风接引来客'] },
  { id: 'bp_sub_qianji_guishi', faction: '千机诡市', plane: 'subterranean', poiId: 'sub_qianji_guishi', sceneTitle: '九渊浅层暗灯诡市', envDesc: '幽蓝磷灯映照黑市廊道，戴面人影摩肩接踵。', supportsMortal: true, n1: ['黑渡暗河码头', '无凭客船泊岸之处'], n2: ['无名赏金铜墙', '悬贴隐秘买凶与寻物帖'] },
  { id: 'bp_kurou_shan', faction: '哭肉山', plane: 'surface', poiId: 'kurou_shan', sceneTitle: '巫山冥雾刑崖', envDesc: '阴雨冥雾长锁悬崖，死泥铁链在风中低鸣。', n1: ['虚瀑捞泥栈道', '魔修引链垂钓冥泥'], n2: ['白骨试炼阴坪', '魔门外徒角逐生路处'] },
  { id: 'bp_chuiyao_dian', faction: '琼轮垂曜宫', plane: 'surface', poiId: 'chuiyao_dian', sceneTitle: '西庚垂曜月影回廊', envDesc: '寒月悬殿，暗哨密报随银铃声传入七殿。', heroines: ['朔望舒', '婵织烟', '朔璃鸢'], n1: ['浮玉寒水偏殿', '冰雾映照往来情念'], n2: ['十二堂暗令驿', '分派五域谍报密函'] },
  { id: 'bp_baidi_daocheng', faction: '白帝刀城', plane: 'surface', poiId: 'baidi_daocheng', sceneTitle: '天脊刀峡白虎演武场', envDesc: '大风卷沙，刀匣共鸣如群虎低啸。', supportsMortal: true, n1: ['庚金磨刀石巷', '工匠淬炼百锻战刀'], n2: ['绿洲引水闸口', '重兵镇守西洲命脉水源'] },
  { id: 'bp_zheliuguan', faction: '折柳关', plane: 'surface', poiId: 'zheliuguan', sceneTitle: '赤金走廊边关烽燧台', envDesc: '黄沙拍打城堞，战修轮值结阵守望关外。', supportsMortal: true, n1: ['关外商队验牒营', '盘查西行商旅与散修'], n2: ['战阵共命碑廊', '铭刻历代守关战修名录'] },
  { id: 'bp_jingqiu_jianzong', faction: '惊秋剑宗', plane: 'surface', poiId: 'jingqiu_jianzong', sceneTitle: '潮音断崖肃杀剑台', envDesc: '海潮撞崖声若惊雷，断崖遍插无鞘凶剑。', n1: ['碎浪试刃峭壁', '迎狂涛磨砺杀伐快剑'], n2: ['残锋藏剑石窟', '收存历代剑修遗锋'] },
  { id: 'bp_chensha_guting', faction: '沉沙古庭', plane: 'surface', poiId: 'chensha_guting', sceneTitle: '蚀灵死漠游移魔堡', envDesc: '焚风卷动青铜兽骨，巨堡碾过黄沙缓慢移行。', n1: ['陨铁熔炉外棚', '锻造沙盗重甲与骨械'], n2: ['古国沉沙废井', '时常掘出前朝残器'] },
  { id: 'bp_yunqi_tianyu', faction: '青冥天羽氏', plane: 'surface', poiId: 'yunqi_tianyu', sceneTitle: '天脊雪岭云栖浮石境', envDesc: '浮石凌雪悬空，青羽长风卷动渊气化作清灵。', heroines: ['羽岚'], n1: ['化灵风眼石台', '族人吐纳高空罡风处'], n2: ['雪岭观渊羽廊', '俯瞰西庚群山与天幕'] },
  { id: 'bp_danyang_lihuo', faction: '丹阳离火宫', plane: 'surface', poiId: 'danyang_lihuo', sceneTitle: '赤霞高原日轮枪坪', envDesc: '赤土如火，烈日之下长枪寒芒与火灵交辉。', n1: ['锁脉火山监哨台', '眺望外弧地火异动'], n2: ['离火炼丹青砖院', '赤霞灵药终日飘香'] },
  { id: 'bp_jintian_jiao', faction: '烬天教', plane: 'surface', poiId: 'jintian_jiao', sceneTitle: '沸海火山黑焰祭坛', envDesc: '灼热海雾蒸腾，黑焰暗流在玄武岩缝隙游走。', n1: ['炎渊盗火暗洞', '引接深渊黑焰的秘道'], n2: ['焚神试胆石桥', '教徒经受火毒淬炼之地'] },
  { id: 'bp_zhuri_ya', faction: '铸日崖', plane: 'surface', poiId: 'zhuri_ya', sceneTitle: '半沉火山天工锻坞', envDesc: '巨锤敲击龙骨震天，海风吹散满崖火星。', supportsMortal: true, n1: ['禁斗铸兵长街', '诸洲修士排队求锻重器'], n2: ['巨舰龙骨干船坞', '停泊待装阵核的跨海宝船'] },
  { id: 'bp_jiehui_shenci', faction: '劫灰神祠', plane: 'surface', poiId: 'jiehui_shenci', sceneTitle: '炎渊裂口净世灰庭', envDesc: '古祠覆满温热劫灰，太古残火静静映照石碑。', n1: ['焚骨重修石龛', '受刑勾销前尘的静室'], n2: ['断缘旧物灰池', '沉埋无数弃置的身份令牌'] },
  { id: 'bp_chixiao_ge', faction: '赤霄阁', plane: 'surface', poiId: 'chixiao_ge', sceneTitle: '雷暴海浮空雷磁崖', envDesc: '紫电狂雷贴崖劈落，铁索悬崖间煞气冲霄。', heroines: ['沈倩宁'], n1: ['引雷淬体铁柱坪', '赤霄弟子迎雷锻刃处'], n2: ['雷磁泊船悬钩', '专供抗雷铁舰系泊'] },
  { id: 'bp_jianmu_longyin', faction: '苍木龙吟阁', plane: 'surface', poiId: 'jianmu_longyin', sceneTitle: '建木主干青木灵台', envDesc: '巨木参天遮云，青藤楼阁间灵兽清啼不绝。', n1: ['枯冢镇守木堡', '监视西北灰瘴的哨塔'], n2: ['百兽驯灵青坪', '豢养东苍灵禽与木傀'] },
  { id: 'bp_fuyun_zhaolu', faction: '浮云朝露阁', plane: 'surface', poiId: 'fuyun_zhaolu', sceneTitle: '建木冠顶朝露浮岛', envDesc: '云海平铺脚下，罡风轻拂弓弦与晨露玉瓶。', heroines: ['安迟迟'], n1: ['采露悬风廊', '晨间收集七彩灵露'], n2: ['朝露商盟货栈', '停泊跨海灵丹飞舟'] },
  { id: 'bp_qinglan_yunmeng', faction: '云梦药宫', plane: 'surface', poiId: 'qinglan_yunmeng', sceneTitle: '晴岚花谷百草丹庐', envDesc: '岚雾温煦花香浮动，灵泉绕谷滋养万株奇草。', supportsMortal: true, n1: ['外诊悬壶竹舍', '收治五域疑难重患'], n2: ['晴岚灵药梯圃', '栽种续命仙草与解厄花'] },
  { id: 'bp_hongshu_qiansi', faction: '牵丝阁', plane: 'surface', poiId: 'hongshu_qiansi', sceneTitle: '红树迷泽蜃香画舫', envDesc: '红树垂根入水，琴音暗香随湿雾缭绕水上回廊。', n1: ['迷泽渡口红灯桥', '引客入阁的曲折木栈'], n2: ['丝弦制香暖阁', '调配迷香与炼制丝线'] },
  { id: 'bp_yishi_lin', faction: '遗誓林', plane: 'surface', poiId: 'yishi_lin', sceneTitle: '隐世林海银线誓坛', envDesc: '古木幽深静谧，半空银线悬垂只辨真伪誓言。', n1: ['誓约听真林径', '来客立誓求援的石径'], n2: ['古狐青苔石亭', '林中散落前朝定誓信物'] },
  { id: 'bp_hanyu_jing', faction: '寒玉京', plane: 'surface', poiId: 'hanyu_jing', sceneTitle: '暖湾玄冰岛不冻长港', envDesc: '海雾伴随暖泉升腾，灯阵照亮封剑入港的商船。', supportsMortal: true, n1: ['封剑验契港署', '收存外来客刃并核海图'], n2: ['鲸脂暖酒坊街', '水手与散修夜饮换情报处'] },
  { id: 'bp_yunze_wangcheng', faction: '云泽国', plane: 'surface', poiId: 'yunze_wangcheng', sceneTitle: '龙眠海水晶王城水阙', envDesc: '避水珠光映照珊瑚宫阙，水族朝贡队穿行水廊。', heroines: ['许听雨'], n1: ['水脉圣祠珠坛', '供奉太素水灵祈祷海安'], n2: ['东洋通商贝市', '水族与人修互换深海珍材'] },
  { id: 'bp_shanhu_haishi', faction: '泣珠幻海庭', plane: 'surface', poiId: 'shanhu_haishi', sceneTitle: '北冥珊瑚海市珠贝坊', envDesc: '荧光珊瑚织成水上长街，鲛歌清越回荡暖湾。', n1: ['鲛绡织坊水榭', '售卖避水鲛绡与明珠'], n2: ['海市夜歌竞拍台', '偶有沉船古宝流出现世'] },
  { id: 'bp_uw_wangchuan_duanqiao', faction: '彼岸提灯人', plane: 'underworld', poiId: 'uw_wangchuan_duanqiao', sceneTitle: '忘川断桥孤灯守渡处', envDesc: '冥水无声东流，青灯摇曳映出渡桥残石。', heroines: ['晚棠'], n1: ['断桥缉魂石亭', '核验往来魂契与夺舍异兆'], n2: ['唤名花原边径', '红花摇曳隐现迷失残魂'] },
  { id: 'bp_uw_wujian_dao', faction: '无间轮回道', plane: 'underworld', poiId: 'uw_wujian_dao', sceneTitle: '轮回古井暗凿秘坛', envDesc: '阴风自古井倒灌，暗红符阵在残砖间明灭。', n1: ['黄泉盗脉石阶', '潜入古井外沿的密道'], n2: ['阳世荒祠暗缝', '连接人间废祠的阴气渡口'] },
  { id: 'bp_uw_fengyuelou', faction: '忘川风月楼', plane: 'underworld', poiId: 'uw_fengyuelou', sceneTitle: '阴阳隙销金幽帆画舫', envDesc: '绛纱灯笼悬满巨舫，丝竹声隔绝忘川寒雾。', supportsMortal: true, n1: ['易忆典当雅室', '以真实记忆折算资费与渡船'], n2: ['幽帆候渡甲板', '停泊通往阳世荒野的冥船'] },
];

const EXTRA_SEEDS: readonly BirthplaceSeed[] = [
  {
    id: 'bp_chunming_jing', plane: 'surface', poiId: 'chunming_jing', category: 'mortal_realm',
    name: '白榆王朝·春明京', shortName: '春明京', supportsMortal: true, heroines: ['君凤仪'],
    sceneTitle: '春明京朱雀百坊与西城夜市',
    envDesc: '青砖朱雀御街贯通百坊，戌时暮鼓响彻皇城，西城临水花舫灯火通明。',
    summary: '白榆王朝纯凡帝都，悬衡殿、澄江台与西府内霜台三足制衡，岁末冬饷风云暗涌。',
    resources: ['足石票号', '千锻禁刃', '盐漕密账'],
    neighbors: [
      ['西府外巷·竹素园门', '城镇', 30, '内霜台与西府交界清静长巷，青衣女卫暗中巡视。', '持西府勘合可递密折', ['西府风声', '官署行帖']],
      ['望北津漕运码头', '城镇', 42, '九江连环坞设舵押粮之咽喉水门，暗舱常渡南北客。', '漕帮暗线与黑市货栈云集', ['漕运商货', '江湖消息']],
    ],
  },
  {
    id: 'bp_guanzhong_lingqu', plane: 'surface', poiId: 'guanzhong_lingqu', category: 'martial_hall',
    name: '关中灵渠坊·关西铁衣堡', shortName: '关西铁衣堡', supportsMortal: true,
    sceneTitle: '关中商道铁衣堡校场',
    envDesc: '黄土夯城雄踞渠畔，铁甲马队整装待发，刀枪碰撞声浑厚有力。',
    summary: '将门遗脉所筑武林重堡，精于破甲重刀合击阵，扼守神州西行陆路商镖。',
    resources: ['百锻马刀', '西行镖旗'],
    neighbors: [
      ['灵渠骡马市', '城镇', 18, '往来关西与春明京的商旅换马补给重镇。', '易打听边关军饷与商路劫案', ['良马草料', '商队路引']],
      ['铁衣堡私铸地窖', '城镇', 36, '堡中老匠偷修破罡重弩与重甲的隐秘石室。', '朝廷缉司暗中盯防之地', ['精铁甲片', '强弩机括']],
    ],
  },
  {
    id: 'bp_jiangnan_louchuan', plane: 'surface', poiId: 'jiangnan_louchuan', category: 'martial_hall',
    name: '江南烟雨渡·九江连环坞', shortName: '九江连环坞', supportsMortal: true,
    sceneTitle: '天河烟雨楼船总舵渡口',
    envDesc: '细雨打湿青蓬画舫，连环水寨木栅横锁江面，号子声随浆影起伏。',
    summary: '天河总漕帮与江南洗剑书院、千锻山庄声气相通，明护官粮暗渡江湖客。',
    resources: ['江南盐引', '千锻名剑'],
    neighbors: [
      ['洗剑书院临水讲堂', '城镇', 16, '寒门剑客白日讲学斥弊、入夜偶行侠义之地。', '聚集热血少年与清流名士', ['剑谱手抄', '士林清议']],
      ['千锻秘火炭坊', '城镇', 28, '江南匠武暗藏炉火，专锻能承凡武真罡的千锻兵刃。', '拒充官匠却认江湖信义', ['千锻胚铁', '淬火秘油']],
    ],
  },
  {
    id: 'bp_xizhou_baicheng', plane: 'surface', poiId: 'xizhou_baicheng', category: 'mortal_realm',
    name: '西洲绿洲白城', shortName: '绿洲白城', supportsMortal: true,
    sceneTitle: '白城十二邦金秤水市',
    envDesc: '白石拱廊环抱清冽坎儿井，商旅胡琴与金秤敲击声交织热风。',
    summary: '西庚凡俗列邦水渠商都，金秤公断铁税，断水刀堂守闸，外接铁鹞汗庭草场。',
    resources: ['坎儿井水契', '西域精铁'],
    neighbors: [
      ['断水刀堂闸楼', '城镇', 28, '刀客镇守地下分水总闸，弹压沙匪与诸王暗算。', '习斩马刀法者多聚于此', ['斩马重刀', '水渠暗图']],
      ['汗庭马市南门', '城镇', 34, '铁鹞骑兵与商帮交割战马、羊毛与足石的沙场集市。', '可雇护卫穿越赤金走廊', ['大漠骏马', '干粮水囊']],
    ],
  },
  {
    id: 'bp_sanchakou_lvzhou', plane: 'surface', poiId: 'sanchakou_lvzhou', category: 'martial_hall',
    name: '三岔口绿洲·驼铃铁骑会', shortName: '三岔口绿洲', supportsMortal: true,
    sceneTitle: '赤金走廊废矿暗驿客栈',
    envDesc: '胡杨枯枝挂满铜铃，风沙掠过土坯客栈，马帮头领围炉饮烈酒。',
    summary: '三十六马帮交汇险驿，联结关西铁衣堡与西洲商道，暗驿常容江湖亡命客。',
    resources: ['驼帮暗契', '矿坑铁砂'],
    neighbors: [
      ['废矿避风暗驿', '城镇', 52, '藏于矿道深处的黑店与换马据点。', '凭铜铃暗记方准留宿', ['大漠盐茶', '暗道堪舆图']],
      ['断崖听涛铁坊', '城镇', 48, '听涛铸铁堡游商寄卖陨铁重甲的临时摊棚。', '私售军械易惹联军围剿', ['陨铁护臂', '重锤图谱']],
    ],
  },
  {
    id: 'bp_liuliwan_yeshi', plane: 'surface', poiId: 'liuliwan_yeshi', category: 'mortal_realm',
    name: '千岛琉璃湾·流霞夜市', shortName: '千岛琉璃湾', supportsMortal: true,
    sceneTitle: '琉璃湾千帆社临海夜市',
    envDesc: '赤髓酒香混着海咸热风，灯船连绵十里，千岛商舶与游侠摩肩接踵。',
    summary: '丹诏国与琉璃海舶盟交汇的海港不夜城，千帆社掌船期风声，赤壤百锻堂暗售机簧。',
    resources: ['琉璃火晶', '海舶船票'],
    neighbors: [
      ['千帆社听潮画舫', '城镇', 24, '海港游侠聚首之所，通晓海捕文书与黑船航期。', '一壶赤髓酒可换半城消息', ['海捕风声', '袖箭暗器']],
      ['赤壤机簧工坊街', '城镇', 32, '百锻堂外门匠师修补连弩与猛火短铳的后巷。', '丹诏王室督造时刻盯梢', ['火油机簧', '防潮火药']],
    ],
  },
  {
    id: 'bp_zhuque_nangang', plane: 'surface', poiId: 'zhuque_nangang', category: 'martial_hall',
    name: '朱雀南港·踏浪十八寨', shortName: '踏浪十八寨', supportsMortal: true,
    sceneTitle: '南炎礁港踏浪水寨栈桥',
    envDesc: '碧潮拍打火山黑礁，赤足水手脚踝铜铃脆响，快船借风进出暗港。',
    summary: '踏浪十八寨盘踞之热海群礁，旺季接海舶护航，税崩时亦劫官僚私船。',
    resources: ['珊瑚珍珠', '飞爪钩镰'],
    neighbors: [
      ['暗礁泊船洞', '地形', 36, '藏匿快艇与走私海货的天然潮汐海蚀洞。', '仅退潮时露出水道', ['走私香料', '海图残片']],
      ['丹诏象兵税关', '城镇', 30, '丹诏国派驻港口的关税营寨，战象列阵森严。', '商船出入皆须验税勘合', ['官造海牒', '汤泉药膏']],
    ],
  },
  {
    id: 'bp_laohuai_haiyi', plane: 'surface', poiId: 'laohuai_haiyi', category: 'mortal_realm',
    name: '老槐海驿·苍梧水巷', shortName: '老槐海驿', supportsMortal: true,
    sceneTitle: '苍茫古径古槐水巷渡口',
    envDesc: '千年古槐遮蔽半街青瓦，水巷乌篷船载着药草与油藤器物悠然穿行。',
    summary: '东苍苍梧三十六峒海防门户，百草回春堂、青竹隐社与折藤武馆皆于此通声气。',
    resources: ['东苍名药', '油藤护甲'],
    neighbors: [
      ['百草回春堂药铺', '城镇', 20, '东苍医武门庭外堂，医伤不问官匪来历。', '九宫针法与解毒散闻名诸洲', ['九宫银针', '回春丹散']],
      ['青竹水巷暗码头', '城镇', 32, '青竹隐社跨海暗运名药与奇货的隐蔽水廊。', '外人踏入易遭水巷吹箭示警', ['避瘴药囊', '海船暗契']],
    ],
  },
  {
    id: 'bp_rongxue_yi', plane: 'surface', poiId: 'rongxue_yi', category: 'martial_hall',
    name: '融雪驿·守燧山庄', shortName: '融雪驿', supportsMortal: true,
    sceneTitle: '北冥雪线守燧烽火酒肆',
    envDesc: '鹅毛大雪压低松檐，古塔柴火熊熊燃烧，雪客解刀共饮鲸脂烈酒。',
    summary: '北冥暖湾七港与神州交界的雪线重驿，守燧山庄刀客与破冰鲸骨帮常聚于此。',
    resources: ['鲸脂燃灯', '烈酒寒铁'],
    neighbors: [
      ['古塔添薪岗哨', '地形', 38, '守燧刀客日夜看守的雪原指路烽燧。', '盗酒弃客者必遭举庄追剿', ['防寒兽裘', '雪原路标']],
      ['破冰帮暖湾泊口', '城镇', 34, '破冰鲸骨帮卸下鲸骨、海盐与黑航货物的冰岸。', '入港须封刀以防血斗', ['鲸骨分水叉', '北冥海图']],
    ],
  },
  {
    id: 'bp_liusu_lingjing', plane: 'surface', poiId: 'liusu_lingjing', category: 'landmark',
    sceneTitle: '昆仑云巅万水天门', envDesc: '清泉自云端垂落成九曲天河源头，十里禁空灵雾澄明。',
    summary: '九曲天河发源圣境，先天太素真水逆哺之处，偶见水灵异象与求道散修。',
    heroines: ['许听雨'],
    neighbors: [
      ['禁空石碑云坪', '秘境', 18, '凡飞舟至此皆须下马步行，石碑铭刻太古水纲。', '静坐观水可明心涤尘', ['太素泉露', '洗尘灵雾']],
      ['昆仑雪驿外栈', '城镇', 24, '朝圣散修与药农歇脚换粮的石屋驿站。', '常传神州西北异闻', ['雪莲干药', '登山绳索']],
    ],
  },
  {
    id: 'bp_banxian_dukou', plane: 'surface', poiId: 'banxian_dukou', category: 'landmark', supportsMortal: true,
    sceneTitle: '天河半仙巷烟火渡口', envDesc: '凡俗茶肆与低阶散修摊位比邻而居，渡船铃声随河风远去。',
    summary: '神州仙凡混居的烟火渡口，凡尘武人与炼气散修同桌饮茶，最宜微末起势。',
    heroines: ['虞汐颜', '阮忘忧'],
    neighbors: [
      ['半仙巷旧货早市', '城镇', 14, '摆满古玉残片、粗制符箓与江湖兵刃的青石巷。', '眼力毒辣者偶可捡漏前尘遗物', ['旧符残卷', '奇石古玉']],
      ['天河摆渡木栈', '地形', 20, '日夜发往春明京、通津都会与江南渡口的官私客船。', '消息灵通且船资低廉', ['行旅路引', '水陆风闻']],
    ],
  },
  {
    id: 'bp_guixu_ganyuan', plane: 'surface', poiId: 'guixu_ganyuan', category: 'landmark',
    sceneTitle: '归墟内渊甘渊骊宫', envDesc: '万丈狂涛止于净土之外，荧光珊瑚与星砂照亮静谧水晶宫阙。',
    summary: '永夜海域尽头归墟内核，先天水灵许听雨沉珠定界之清净道场。',
    heroines: ['许听雨'],
    neighbors: [
      ['周天水纲珠廊', '秘境', 86, '百道水蓝仙轨交汇之渊眼长廊，灵气浩瀚如海。', '水属修士参悟妙法圣地', ['先天甘渊露', '星砂灵珠']],
      ['少昊弃琴谷外口', '禁地', 94, '归墟中渊琴声残响回荡的断崖海谷，威压沉重。', '古仙遗韵犹存，切忌轻入', ['古琴残弦', '太素水晶']],
    ],
  },
  {
    id: 'bp_fengxing_bingku', plane: 'surface', poiId: 'fengxing_bingku', category: 'landmark',
    sceneTitle: '北冥封星古冰窟', envDesc: '万载玄冰封存星辉碎影，窟内寂静只余铜铃般的清脆冰裂声。',
    summary: '北冥渊畔太古冰窟，封印残星与白民古国零落遗韵，梦杳泠常在此间现踪。',
    heroines: ['梦杳泠'],
    neighbors: [
      ['长昼雪原冰道', '地形', 60, '极光映雪的广袤原野，偶见白民遗碑露出一角。', '风雪骤起时极易迷向', ['冰魄矿髓', '古国石刻拓片']],
      ['寒玉灯阵外哨', '城镇', 32, '寒玉京布设的蓝焰灯塔暖棚，供探冰者避寒整备。', '可用冰窟奇珍换取热汤灵石', ['防冻丹丸', '北冥海图']],
    ],
  },
  {
    id: 'bp_sky_wanli_yunyang', plane: 'sky', poiId: 'sky_wanli_yunyang', category: 'cross_plane',
    sceneTitle: '下霄万里云洋浮岛泊口', envDesc: '脚下翻涌无边云海，碎裂仙宫浮石随九天罡风缓缓巡游。',
    summary: '苍穹下霄浮岛商道，雷鲸洄游其间，星墟拾荒者与云霄行商落脚于此。',
    neighbors: [
      ['雷鲸风道观景台', '地形', 66, '巨鲸携雷穿云而过的固定气流行道。', '顺风借势可速抵建木冠顶', ['罡风晶核', '雷鲸蜕鳞']],
      ['星陨拾荒客栈', '城镇', 62, '用古仙残碑搭就的浮空酒肆，专收九霄残器。', '鱼龙混杂却藏珍稀星图', ['残器碎片', '九霄星图']],
    ],
  },
  {
    id: 'bp_sky_jianmu_crown', plane: 'sky', poiId: 'sky_jianmu_crown', category: 'cross_plane',
    sceneTitle: '建木树冠通霄采露端', envDesc: '参天枝叶刺破云层，罡风卷着清甜晨露在浮岛栈桥间流转。',
    summary: '表界东苍直通下霄的天然门户，浮云朝露阁弟子常驾飞舟往返采露。',
    heroines: ['安迟迟'],
    neighbors: [
      ['朝露玉盘悬台', '秘境', 46, '建木嫩梢承接九天清露的玉石大盘。', '清晨露华最盛', ['九天晨露', '青木灵芽']],
      ['下霄风帆泊港', '城镇', 50, '飞舟补给罡风阵核与换乘星图的云端驿站。', '持朝露阁行帖可免停泊税', ['飞舟风帆', '云海罗盘']],
    ],
  },
  {
    id: 'bp_sky_xuntian_xingxu', plane: 'sky', poiId: 'sky_xuntian_xingxu', category: 'cross_plane',
    sceneTitle: '中霄巡天星墟断阙', envDesc: '残破星阵高悬漆黑穹顶，太古战旗在无风虚空中凝固千年。',
    summary: '太古战场外围巡天星墟，留存古天庭仪轨与残损星辰阵盘，机缘与杀机并存。',
    neighbors: [
      ['荒废登仙台石阶', '遗迹', 80, '白玉阶梯悬于星海，阶缝犹存旧代飞升灵韵。', '踏阶可验自身道心根骨', ['登仙玉屑', '星辰阵纹']],
      ['古战残骨星带', '禁地', 90, '陨落神魔兵甲与星骸漂浮的危险碎石环。', '残余剑意随时会斩裂护罡', ['太古神铁', '残破星核']],
    ],
  },
  {
    id: 'bp_sub_qian_yuan', plane: 'subterranean', poiId: 'sub_qian_yuan', category: 'cross_plane',
    sceneTitle: '浅渊暗河荧光灵窟', envDesc: '地下暗河奔流轰鸣，穹顶钟乳石垂挂萤光苔藓，地脉灵气浓郁潮湿。',
    summary: '九渊地脉最上层通道，北接神州大城地窖、南通千机诡市，探渊者首站。',
    neighbors: [
      ['暗河竹筏黑渡口', '城镇', 50, '盲眼船夫撑篙摆渡的地下秘道码头。', '投足石入钵即可静音过河', ['地脉灵乳', '夜明萤石']],
      ['沉陆矿道前哨', '遗迹', 66, '通往中渊沉陆古城的塌方青石拱门。', '常有噬灵虫群循灵气游弋', ['古矿精铜', '驱虫烟丸']],
    ],
  },
  {
    id: 'bp_sub_chenlu_xiancheng', plane: 'subterranean', poiId: 'sub_chenlu_xiancheng', category: 'cross_plane',
    sceneTitle: '中渊沉陆古仙城残街', envDesc: '整座沉陷地底的旧代仙城静卧熔岩微光中，玉阙石狮犹带太古余威。',
    summary: '上古灾变沉入九渊的完整仙城废墟，禁制半残，暗藏前朝道藏与地心奇材。',
    neighbors: [
      ['古仙城藏宝坊市', '遗迹', 76, '残阵笼罩的旧代坊街，偶有未腐丹瓶现世。', '触动古阵会招来石傀巡逻', ['上古丹瓶', '沉陆玉简']],
      ['盲眼异族石窟口', '地形', 74, '地底异族以声辨物、以矿易药的幽暗溶洞。', '不可高声喧哗以免惹怒群族', ['地心赤晶', '幽冥石炭']],
    ],
  },
  {
    id: 'bp_uw_huangquan_guji', plane: 'underworld', poiId: 'uw_huangquan_guji', category: 'cross_plane',
    sceneTitle: '黄泉古迹九曲冥渡岸', envDesc: '太古地府断壁浸于忘川寒雾，三丈大梦纱幔自桥头轻拂过幽暗水面。',
    summary: '九泉幽界核心古迹，晚棠执引魂铃巡渡之地，太素寒泉与望乡台遥遥相望。',
    heroines: ['晚棠'],
    neighbors: [
      ['望乡台孟婆石灶', '遗迹', 84, '残炉犹温的古台，登台回望可见阳世旧影。', '饮半勺原浆可暂镇魂伤', ['遗梦魂晶', '忘忧灰盐']],
      ['阴阳缝隙荒岸', '秘境', 66, '九曲天河后二曲沉水汇入幽界的潮湿滩涂。', '逢子时可觅归返阳世的缝隙', ['沉水冥沙', '渡魂纸灯']],
    ],
  },
  {
    id: 'bp_uw_guishi_dangpu', plane: 'underworld', poiId: 'uw_guishi_dangpu', category: 'cross_plane', supportsMortal: true,
    sceneTitle: '幽帆鬼市无名当铺', envDesc: '青灰油纸灯笼低悬檐下，柜台后算盘声清脆，生魂与鬼修以旧物易筹。',
    summary: '忘川边缘阴阳交汇的幽帆鬼市，生人误入亦可典当执念换取归途渡资。',
    neighbors: [
      ['枉死残城瓦肆', '遗迹', 68, '旧代残魂聚居的青石残街，夜半灯影如昔日人间。', '切忌答应陌生魂影的借身之请', ['阴沉古玉', '前朝旧闻']],
      ['阴司旧衙断碑坪', '遗迹', 74, '坍塌判官殿残存生死簿石刻，阴气凝重。', '偶可查得沉冤旧案线索', ['判官断笔', '镇魂墨锭']],
    ],
  },
  {
    id: 'bp_daoxuan_tianxu', plane: 'surface', poiId: 'daoxuan_tianxu', category: 'cross_plane',
    sceneTitle: '倒悬天墟五行逆反裂口', envDesc: '山石倒挂天幕，水向云升火自冰生，五行法则在此诡谲颠倒。',
    summary: '浮黎山海罕见异界裂隙，逆反五行最宜奇功淬炼与寻访异宝，凶险亦极高。',
    neighbors: [
      ['逆水浮石栈道', '秘境', 78, '由倒流瀑布托举的青石残桥，步履轻若无物。', '五行法术施展易生逆转', ['逆行灵砂', '倒悬寒石']],
      ['裂口外围观星营', '城镇', 56, '太虚蜃楼与散修探险队扎营观测裂隙潮汐之处。', '可组队并购置定界罗盘', ['定界罗盘', '五行稳元符']],
    ],
  },
];

export const OPENING_BIRTHPLACES: readonly OpeningBirthplaceSpec[] = [
  ...SECT_SEEDS.map(s =>
    buildBirthplace({
      id: s.id,
      plane: s.plane,
      poiId: s.poiId,
      category: 'sect',
      factionName: s.faction,
      sceneTitle: s.sceneTitle,
      envDesc: s.envDesc,
      supportsMortal: s.supportsMortal,
      heroines: s.heroines,
      summary: `${s.faction}驻地，${DEFAULT_FACTIONS[s.faction].特}。`,
      neighbors: [
        [s.n1[0], '宗门', Math.max(10, (POI_LOOKUP.get(`${s.plane}:${s.poiId}`)?.danger ?? 20) - 4), s.n1[1], `${s.faction}外延要地`, ['宗门风闻', '日常补给']],
        [s.n2[0], '城镇', Math.max(12, (POI_LOOKUP.get(`${s.plane}:${s.poiId}`)?.danger ?? 20) - 2), s.n2[1], `${s.faction}外客往来处`, ['行旅杂物', '当地灵材']],
      ],
    }),
  ),
  ...EXTRA_SEEDS.map(buildBirthplace),
];
