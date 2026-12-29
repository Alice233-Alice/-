import { DEFAULT_FACTIONS } from '../../灯火阑珊/schema/world';
import { OPENING_BIRTHPLACES } from './catalog-birthplaces';
import type {
  OpeningBirthplaceSpec,
  OpeningIdentityGroup,
  OpeningIdentitySpec,
  OpeningPathCategory,
} from './types';

type FactionName = keyof typeof DEFAULT_FACTIONS;

const BP_BY_ID = new Map<string, OpeningBirthplaceSpec>(OPENING_BIRTHPLACES.map(bp => [bp.id, bp]));
const BP_BY_FACTION = new Map<string, OpeningBirthplaceSpec>(
  OPENING_BIRTHPLACES.filter(bp => bp.factionName).map(bp => [bp.factionName as string, bp]),
);

function requireBp(id: string): OpeningBirthplaceSpec {
  const bp = BP_BY_ID.get(id);
  if (!bp) throw new Error(`Missing birthplace: ${id}`);
  return bp;
}

type SectIdentityRow = readonly [
  id: string,
  faction: FactionName,
  originTitle: string,
  rep: number,
  stones: number,
  midStones: number,
  allowMortal: boolean,
  archiveHook: string,
];

const SECT_ROWS: readonly SectIdentityRow[] = [
  ['id_sect_changming', '长明仙宫', '长明外阁录事弟子', 35, 160, 2, false, '久执昆仑道藏外阁抄录差事，识得诸洲盟约旧印。'],
  ['id_sect_daxia', '大夏仙朝', '大夏灵航司候补主事', 32, 180, 2, true, '熟稔天河灵航调度与帝阙礼制，怀有旧年通行鱼符。'],
  ['id_sect_wangji', '忘机剑庐', '抱雪峰外坪扫雪剑徒', 30, 120, 1, false, '日夜于寒松剑坪听风练剑，袖中常留三寸断锋。'],
  ['id_sect_mingyu', '鸣玉山', '太岳青石台锻骨弟子', 26, 110, 1, true, '弃兵修拳打熬岳气，一身筋骨曾在群山试力台留名。'],
  ['id_sect_senluo', '万象森罗坊', '通津都会鉴宝行脚伙计', 24, 240, 3, true, '通晓五域奇珍行价与商契门道，最善凭等价契约周旋。'],
  ['id_sect_taixu', '太虚蜃楼', '云海蜃楼采风记史生', 28, 150, 2, false, '奉命行走山海核验异闻，随身竹简录有半卷未完信史。'],
  ['id_sect_qianji', '千机诡市', '诡市青铜面牙行执事', -22, 220, 2, true, '出入九渊浅层暗灯长街，手握黑渡水路与市井暗账。'],
  ['id_sect_kurou', '哭肉山', '巫山虚瀑外崖采泥徒', -35, 130, 1, false, '在冥雾铁链间搏出一条生路，熟知魔门外崖生存规矩。'],
  ['id_sect_chuiyao', '琼轮垂曜宫', '垂曜外堂听风密探', -30, 170, 2, false, '隶属十二堂外围暗线，专司传递西庚与神州谍报。'],
  ['id_sect_baidi', '白帝刀城', '天脊刀峡戍闸刀修', 28, 140, 1, true, '长年镇守西洲绿洲水源与刀峡关隘，刀风凌厉刚猛。'],
  ['id_sect_zheliu', '折柳关', '赤金走廊守关战修', 30, 130, 1, true, '与同袍结阵守望黄沙魔潮，铠甲缝里尽是关外风霜。'],
  ['id_sect_jingqiu', '惊秋剑宗', '潮音断崖试刃外徒', -26, 130, 1, false, '迎狂涛拔剑磨锋，以杀伐快剑在西海断崖争得一席。'],
  ['id_sect_chensha', '沉沙古庭', '死漠魔堡寻宝沙客', -28, 160, 2, false, '随移动魔堡穿行蚀灵死漠，精于辨认古国青铜与陨铁。'],
  ['id_sect_tianyu', '青冥天羽氏', '云栖浮石境巡风幼羽', 22, 150, 2, false, '天生亲近高空渊风，奉族门之命下岭历练观世。'],
  ['id_sect_danyang', '丹阳离火宫', '赤霞高原巡脉枪修', 32, 150, 2, false, '常年巡察外弧火山脉象，一杆红缨长枪烈火如虹。'],
  ['id_sect_jintian', '烬天教', '沸海火山守焰外徒', -32, 140, 1, false, '日夜与灼热黑焰为伴，身负火毒亦炼就一副狠绝心性。'],
  ['id_sect_zhuri', '铸日崖', '半沉火山天工锻徒', 26, 190, 2, true, '在禁斗锻坞抡锤观火数载，识得半数神兵阵核火候。'],
  ['id_sect_jiehui', '劫灰神祠', '灰庭守灯净火行者', 10, 110, 1, false, '终日清扫神祠劫灰，见过无数前来焚骨勾销前尘的旧人。'],
  ['id_sect_chixiao', '赤霄阁', '雷磁崖淬刃外门弟子', -24, 150, 2, false, '立于紫电狂雷间以血气引雷锻刃，性格炽烈难驯。'],
  ['id_sect_longyin', '苍木龙吟阁', '建木林台驯灵青衣', 30, 140, 1, false, '擅以木法安抚东苍灵兽，曾多次赴枯冢外围轮值巡瘴。'],
  ['id_sect_fuyun', '浮云朝露阁', '朝露商盟采露弓手', 28, 170, 2, false, '晨起踏云采露，随跨海灵丹飞舟往来五域见多识广。'],
  ['id_sect_yunmeng', '云梦药宫', '晴岚外诊采药医徒', 36, 150, 2, true, '背负药篓行走花谷与人间，精于辨草解毒与外伤急救。'],
  ['id_sect_qiansi', '牵丝阁', '红树迷泽调香管事', -20, 160, 2, false, '出入蓬莱蜃雾与水榭画舫，深谙香道弦音与人心幽微。'],
  ['id_sect_yishi', '遗誓林', '林海听誓执线人', 18, 130, 1, false, '常伴银线古木聆听过客立誓，对言辞真伪敏锐异常。'],
  ['id_sect_hanyu', '寒玉京', '玄冰暖湾引航灯手', 22, 170, 2, true, '熟记北冥浮冰海图与封剑港规，风雪夜常为远船点灯。'],
  ['id_sect_yunze', '云泽国', '水晶王城外海通商使', 24, 160, 2, false, '往来东洋龙眠海与表界海岸，善驭避水灵珠通水陆。'],
  ['id_sect_qizhu', '泣珠幻海庭', '珊瑚海市鉴珠行商', 20, 180, 2, false, '久居北冥珊瑚暖湾，识遍鲛绡明珠与沉船古玩。'],
  ['id_sect_tideng', '彼岸提灯人', '忘川断桥巡岸提灯徒', 26, 120, 1, false, '提一盏孤灯守望冥水断桥，专缉偷渡残魂与夺舍异祟。'],
  ['id_sect_wujian', '无间轮回道', '荒祠暗缝采阴行者', -34, 150, 2, false, '穿梭阳世废祠与幽界古井边缘，暗查阴司旧脉裂痕。'],
  ['id_sect_fengyue', '忘川风月楼', '幽帆画舫记账清客', 6, 190, 2, true, '常驻阴阳隙画舫执笔验忆，听遍生人鬼修的旧梦执念。'],
];

type CustomIdentityRow = readonly [
  id: string,
  name: string,
  group: Exclude<OpeningIdentityGroup, 'sect_thirty'>,
  camp: '正' | '魔' | '中' | '俗',
  sectName: string,
  originTitle: string,
  bpId: string,
  allowedPaths: readonly OpeningPathCategory[],
  rep: number,
  stones: number,
  summary: string,
  archiveHook: string,
];

const POLITY_ROWS: readonly CustomIdentityRow[] = [
  ['id_pol_neishuang', '白榆内霜台暗桩', 'mortal_polity', '俗', '白榆王朝·内霜台', '西府外编暗桩', 'bp_chunming_jing', ['mortal_martial', 'pure_mortal', 'immortal'], 18, 85, '隶属帝姬西府外围风宪耳目，暗查澄江台盐漕亏空与京城密案。', '怀揣半枚西府青铜勘合，知晓春明京冬饷暗账风声。'],
  ['id_pol_chengjiang', '澄江台清流幕僚', 'mortal_polity', '俗', '白榆王朝·澄江台', '东城门阀清客', 'bp_chunming_jing', ['pure_mortal', 'mortal_martial'], 22, 120, '游走鸣珂里书院与六部衙署之间，擅拟奏疏与权衡朝野银根。', '手中握有西城大票号旧契，暗中周旋于东台与西府之间。'],
  ['id_pol_shuofang', '朔方铁林军退伍老卒', 'mortal_polity', '俗', '白榆王朝·朔方庭', '太岳关卸甲什长', 'bp_chunming_jing', ['mortal_martial', 'pure_mortal'], 20, 65, '曾随朔方君氏守关御敌，解甲南下潜伏春明京城西码头听候旧主差遣。', '左肩留有北疆箭疤，通晓军阵合击与京营换防门道。'],
  ['id_pol_hanmen', '春明京寒门举子', 'mortal_polity', '俗', '白榆王朝·太学', '鸣珂里外寒士', 'bp_chunming_jing', ['pure_mortal', 'mortal_martial', 'immortal'], 12, 45, '负笈入京赶考的布衣士子，白日研读律令账册，夜宿瓦市听尽人间冷暖。', '借抄书与代写诉状维生，意外卷入盐引冬饷风波。'],
  ['id_pol_baicheng', '白城十二邦金秤税吏', 'mortal_polity', '俗', '白城十二邦', '绿洲水渠执秤官', 'bp_xizhou_baicheng', ['pure_mortal', 'mortal_martial'], 16, 110, '执掌绿洲白城坎儿井水契与精铁关税，惯以一杆金秤断商帮纷争。', '熟悉西洲商路与铁鹞汗庭马市规矩，人脉遍及十二绿洲。'],
  ['id_pol_danzhao', '琉璃海舶盟押船督办', 'mortal_polity', '俗', '丹诏国·琉璃海舶盟', '千岛战舰税船执事', 'bp_liuliwan_yeshi', ['mortal_martial', 'pure_mortal'], 18, 130, '随拍竿战舰巡海征税，协调千岛船坞主与丹诏汤城商货往来。', '腰佩海舶盟赤铜船牌，通晓南炎航线与黑潮规矩。'],
  ['id_pol_cangwu', '苍梧三十六峒行吏', 'mortal_polity', '俗', '苍梧三十六峒', '东苍大峒药税巡官', 'bp_laohuai_haiyi', ['mortal_martial', 'pure_mortal', 'immortal'], 20, 90, '奔走东苍滨海花谷与水巷之间，调停药税并严查焚林污泉之辈。', '腰挂青竹峒印，在三十六峒与海防寨堡间皆能通行。'],
  ['id_pol_nuanwan', '暖湾七港联城港监', 'mortal_polity', '俗', '暖湾七港联城', '不冻港封刀巡吏', 'bp_hanyu_jing', ['mortal_martial', 'pure_mortal'], 18, 100, '替镇海大公核验破冰船税与封刀铁律，风雪夜常在酒坊弹压闹事水手。', '手执联城鲸骨腰牌，熟知暖湾七港明暗航道。'],
];

const MARTIAL_ROWS: readonly CustomIdentityRow[] = [
  ['id_mar_jiujiang', '九江连环坞水舵手', 'martial_order', '俗', '九江连环坞', '天河总漕帮分舵头目', 'bp_jiangnan_louchuan', ['mortal_martial', 'pure_mortal'], 14, 95, '精熟分水刺与船头哨棒，明护江南官粮，暗舱亦接江湖私渡生意。', '掌着望北津与江南渡口两处水驿暗号，消息灵通极广。'],
  ['id_mar_tieyi', '关西铁衣堡重刀镖头', 'martial_order', '俗', '关西铁衣堡', '将门遗脉护镖头领', 'bp_guanzhong_lingqu', ['mortal_martial'], 22, 110, '修习破甲重刀合击阵，长年护送马队换粮往返关中与赤金走廊。', '随身带着半幅私藏劲弩图谱，须防朝廷缉司暗查。'],
  ['id_mar_qianduan', '千锻山庄秘火匠武', 'martial_order', '俗', '千锻山庄', '江南秘火铸刃传人', 'bp_jiangnan_louchuan', ['mortal_martial', 'pure_mortal'], 24, 135, '以锤法入武道，专锻可承凡武真罡的千锻名刃，宁折不充官匠。', '行囊藏着三块伴生精铁胚，江湖豪客多求其出手修兵。'],
  ['id_mar_xijian', '洗剑书院寒门剑士', 'martial_order', '俗', '洗剑书院', '江南清议夜行剑客', 'bp_jiangnan_louchuan', ['mortal_martial', 'immortal'], 26, 70, '白日随师讲学斥责权贵弊政，入夜提剑荡除地方恶绅与贪吏。', '胸怀孤忠侠气，已上了澄江台门阀暗中清剿名单。'],
  ['id_mar_quanchang', '春明西市拳场孤客', 'martial_order', '俗', '春明西市瓦舍', '地下生死擂台拳师', 'bp_chunming_jing', ['mortal_martial'], 6, 85, '凭一对铁拳在春明京西郊暗场挣足石活命，看透权贵豢养清客的冷暖。', '刚赢下一场血擂，已有两路暗桩递来清客名帖。'],
  ['id_mar_banxian_wu', '半仙巷江湖散武人', 'martial_order', '俗', '天河江湖', '游走仙凡渡口的刀客', 'bp_banxian_dukou', ['mortal_martial', 'pure_mortal', 'immortal'], 10, 60, '浪迹九曲天河沿岸护商接悬赏，既见识过官府缉拿亦遇过低阶修士。', '凭一口百锻横刀混迹半仙巷，专接旁人不敢沾的蹊跷委托。'],
  ['id_mar_duanshui', '断水刀堂守闸刀客', 'martial_order', '俗', '断水刀堂', '白城分水闸执刀弟子', 'bp_xizhou_baicheng', ['mortal_martial'], 20, 90, '日夜镇守绿洲地下分水总闸，一手斩马快刀令大漠沙匪闻风丧胆。', '察觉列邦诸王暗中挑拨削权，决意查清背后黑手。'],
  ['id_mar_tuoling', '驼铃铁骑会马帮押镖', 'martial_order', '俗', '驼铃铁骑会', '三十六马帮骨朵锤手', 'bp_sanchakou_lvzhou', ['mortal_martial'], 12, 115, '挥舞重骨朵锤与套索穿行三岔口荒漠，废矿暗驿皆认其铜铃暗记。', '护送跨洲商镖交接关西铁衣堡，熟知大漠每一条活路。'],
  ['id_mar_tingtao', '听涛铸铁堡重锤武师', 'martial_order', '俗', '听涛铸铁堡', '断崖捞铁横练铁匠', 'bp_sanchakou_lvzhou', ['mortal_martial'], 14, 125, '于西海断崖捞取陨铁锻造重甲，锤震横练罡气浑厚无比。', '堡中一批陨铁甲去向成谜，引得西洲联军蠢蠢欲动。'],
  ['id_mar_tieyao', '铁鹞汗庭逐风游骑', 'martial_order', '俗', '铁鹞汗庭', '大漠轻骑射雕武士', 'bp_xizhou_baicheng', ['mortal_martial'], 16, 80, '生于西庚草场，善挽硬弓疾驰奔射，以雇佣护卫之身游走列邦。', '胯下骏马日行千里，腰间挂着汗庭旧部鹰羽信物。'],
  ['id_mar_talang', '踏浪十八寨赤足水侠', 'martial_order', '俗', '踏浪十八寨', '南炎礁港钩镰好手', 'bp_zhuque_nangang', ['mortal_martial'], 4, 105, '赤足缚铃精通闭气缩骨与飞爪钩镰，旺季护航海舶，税崩则劫贪官私船。', '识遍千岛暗礁潮汐，连丹诏战舰亦难在礁区追上。'],
  ['id_mar_chiran', '赤壤百锻堂机簧弩手', 'martial_order', '俗', '赤壤百锻堂', '南炎火器机括门徒', 'bp_liuliwan_yeshi', ['mortal_martial', 'pure_mortal'], 18, 120, '精于机簧连弩与猛火短铳配装，以奇巧兵械弥补血肉之躯短板。', '怀揣改良火油机簧草图，正避开丹诏王室督造搜捕。'],
  ['id_mar_qianfan', '千帆社夜市袖箭游侠', 'martial_order', '俗', '千帆社', '流霞夜市听风游侠', 'bp_liuliwan_yeshi', ['mortal_martial', 'pure_mortal'], 16, 100, '常坐琉璃湾花舫听潮品酒，精于袖箭擒拿，执掌千岛船期与海捕风声。', '一纸海捕密讯在手，正寻可靠搭档分润重赏。'],
  ['id_mar_baiman', '百蛮雨林采蛊药猎', 'martial_order', '俗', '百蛮山寨', '热林寻药猎毒武夫', 'bp_zhuque_nangang', ['mortal_martial'], 8, 75, '独行南炎百蛮火山雨林猎异兽采奇毒，筋骨浸药多年百毒难侵。', '随身竹筒蓄有解瘴秘药，对火山地脉异动极度敏感。'],
  ['id_mar_baicao', '百草回春堂悬壶医武', 'martial_order', '俗', '百草回春堂', '九宫银针医武弟子', 'bp_laohuai_haiyi', ['mortal_martial', 'pure_mortal', 'immortal'], 28, 95, '精研截脉手与九宫活脉针法，行医不问官匪来历，屡次顶住官兵围堵。', '药箱内藏活人亦能废脉的玄铁银针，誉满东苍花谷。'],
  ['id_mar_qingzhu', '青竹隐社水巷暗渡客', 'martial_order', '俗', '青竹隐社', '东苍水巷踏水刺客', 'bp_laohuai_haiyi', ['mortal_martial'], 12, 105, '擅踏水步与水巷吹箭，明承跨海暗运名药，暗则手刃鱼肉乡里的贪吏。', '能借红树暗道穿行苍茫古径，行踪如青影无痕。'],
  ['id_mar_zheteng', '折藤武馆藤甲护船师', 'martial_order', '俗', '折藤武馆', '油藤硬棍贴山靠武师', 'bp_laohuai_haiyi', ['mortal_martial'], 22, 85, '护林禁伐古木，身披轻韧油藤甲、手执硬木长棍，随商船斩杀海寇。', '近身贴山靠刚猛沉实，极受东苍跨海商帮敬重。'],
  ['id_mar_jiamu_hu', '建木外坊伐瘴护商客', 'martial_order', '俗', '东苍林海商帮', '古径辟瘴老镖师', 'bp_laohuai_haiyi', ['mortal_martial', 'immortal'], 16, 90, '常年带队穿越东苍迷雾古径运送灵木药草，熟谙辟瘴避兽之法。', '腰挂青铜辟瘴铃，曾远眺过神木枯冢外围异象。'],
  ['id_mar_pobing', '破冰鲸骨帮分水叉手', 'martial_order', '俗', '破冰鲸骨帮', '北冥捕鲸硬功好汉', 'bp_rongxue_yi', ['mortal_martial'], 14, 115, '随捕鲸船闯荡浮冰海，修习鲸吞硬功使沉重分水叉，明缴重税暗辟黑航。', '扛得住北冥刺骨寒风，与暖湾七港水手皆有过命交情。'],
  ['id_mar_shousui', '守燧山庄雪线孤刀客', 'martial_order', '俗', '守燧山庄', '古塔添薪断命刀客', 'bp_rongxue_yi', ['mortal_martial'], 24, 95, '长年护商穿越雪线并为指路古塔添薪送酒，快刀一击断命毫不拖泥。', '恪守雪线铁律，正追查一伙劫酒弃客的叛帮悍匪。'],
  ['id_mar_binghai', '冰海黑航破冰船大副', 'martial_order', '俗', '北冥黑航商团', '永夜冰海引冰舵手', 'bp_hanyu_jing', ['mortal_martial', 'pure_mortal'], 8, 125, '驾船往来暖湾与封星冰窟外海，眼力极毒，专运寒玉京官船不收的奇货。', '怀揣半张手绘浮冰秘图，认得永夜海域蓝焰灯塔暗号。'],
];

const CROSS_PLANE_ROWS: readonly CustomIdentityRow[] = [
  ['id_cross_jiehui', '劫灰神祠焚骨重修', 'cross_plane_native', '中', '劫灰神祠', '受净世灰刑的无名旧客', 'bp_jiehui_shenci', ['immortal', 'mortal_martial'], 0, 90, '自愿步入劫灰神祠承受太古净世残火焚骨，抹去前尘身份与旧仇重新做人。', '骨缝尚存温热劫灰印记，过往仇家与故人皆以为你已身死道消。'],
  ['id_cross_ship', '跨洲商船压舱散修', 'cross_plane_native', '中', '四海行商', '随船押货的游方散人', 'bp_banxian_dukou', ['immortal', 'mortal_martial', 'pure_mortal'], 10, 140, '长年随万象森罗坊与跨海巨舰压舱护货，足迹踏遍五域通津与四海港口。', '船舱木箱里攒下几件来历成谜的抵债旧物，见惯三界奇人异事。'],
  ['id_cross_wangchuan', '忘川易忆渡客', 'cross_plane_native', '中', '忘川风月楼', '典当一段旧忆的渡河人', 'bp_uw_fengyuelou', ['immortal', 'mortal_martial', 'pure_mortal'], 4, 120, '曾在阴阳隙风月楼以一段刻骨真忆换得续命幽帆与归阳渡资，记忆留下一处空白。', '袖中藏着风月楼鎏金当票，随时可循残缺梦影追索被典当的真相。'],
  ['id_cross_guishi', '千机诡市无名掮客', 'cross_plane_native', '魔', '千机诡市', '九渊浅层戴面中间人', 'bp_sub_qianji_guishi', ['immortal', 'mortal_martial', 'pure_mortal'], -14, 200, '在九渊地底黑市替仙魔豪客与凡俗权贵牵线买凶、倒卖黑渡路线与机密。', '摘下面具便是寻常行客，戴上面具便握着半城暗巷的死穴。'],
];

function buildSectIdentity(row: SectIdentityRow): OpeningIdentitySpec {
  const [id, faction, originTitle, rep, stones, midStones, allowMortal, archiveHook] = row;
  const info = DEFAULT_FACTIONS[faction];
  const bp = BP_BY_FACTION.get(faction);
  if (!bp) throw new Error(`Missing sect birthplace for ${faction}`);
  const allowedPaths: OpeningPathCategory[] = allowMortal ? ['immortal', 'mortal_martial'] : ['immortal'];

  return {
    id,
    name: `${faction}·${originTitle}`,
    group: 'sect_thirty',
    camp: info.营,
    sectName: faction,
    originTitle,
    defaultBirthplaceId: bp.id,
    poiId: bp.poiId,
    plane: bp.plane,
    domain: bp.domain,
    allowedPaths,
    reputationValue: rep,
    initialStones: { 下品灵石: stones, ...(midStones > 0 ? { 中品灵石: midStones } : {}) },
    summary: `${faction}（${info.营}派·${info.地}）门人，${info.特}。`,
    archiveHook,
  };
}

function buildCustomIdentity(row: CustomIdentityRow): OpeningIdentitySpec {
  const [id, name, group, camp, sectName, originTitle, bpId, allowedPaths, rep, stones, summary, archiveHook] = row;
  const bp = requireBp(bpId);

  return {
    id,
    name,
    group,
    camp,
    sectName,
    originTitle,
    defaultBirthplaceId: bp.id,
    poiId: bp.poiId,
    plane: bp.plane,
    domain: bp.domain,
    allowedPaths: [...allowedPaths],
    reputationValue: rep,
    initialStones: { 下品灵石: stones },
    summary,
    archiveHook,
  };
}

export const OPENING_IDENTITIES: readonly OpeningIdentitySpec[] = [
  ...SECT_ROWS.map(buildSectIdentity),
  ...POLITY_ROWS.map(buildCustomIdentity),
  ...MARTIAL_ROWS.map(buildCustomIdentity),
  ...CROSS_PLANE_ROWS.map(buildCustomIdentity),
];
