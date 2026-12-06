'use strict';
const Safety = (() => {
  const SOURCE_DATE = '2026-12-05';
  const SOURCES = [
    {
      title: '国家卫健委《老年失能预防核心信息》（2019）',
      url: 'https://www.nhc.gov.cn/lljks/c100158/201908/434ad204c8cd4972bb4c9eb42f748f43.shtml',
      summary: '老年活动应量力而行、循序渐进、防跌倒优先；有明确活动受限时按医生要求执行。'
    },
    {
      title: '全国爱卫办《睡眠健康核心信息及释义》（2025-03）',
      url: 'https://www.nhc.gov.cn/guihuaxxs/c100133/202503/70d5836afe804a858b899ee951a24a13.shtml',
      summary: '保持固定作息、睡前放下手机；持续睡不好影响白天生活时建议就医评估。'
    },
    {
      title: '中国疾控中心《老年心理健康科普》（2026-01）',
      url: 'https://www.chinacdc.cn/jkkp/mxfcrb/lnjk/202601/t20260120_314744.html',
      summary: '多与亲友联系、培养兴趣爱好；情绪持续低落不是“年纪大了正常现象”，应主动寻求专业帮助。'
    },
    {
      title: '中华医学会《腰椎间盘突出，如何科学锻炼？》（2022-06）',
      url: 'https://www.cma.org.cn/art/2022/6/13/art_4584_45442.html',
      summary: '避免长时间久坐保持同一姿势；出现新发放射痛、麻木或肌力下降需先就医。'
    },
    {
      title: '国家卫健委《成人高血压/高脂血症食养指南》',
      url: 'https://www.nhc.gov.cn/sps/c100088/202301/f01895a06c5349ef999f25da833c166d.shtml',
      summary: '日常餐桌增加新鲜蔬菜和全谷豆类，少油炸重盐食物，按医嘱规律监测和随访。'
    },
    {
      title: '世卫组织《身体活动》与《心理危机支持》中文资料',
      url: 'https://www.who.int/zh/news-room/fact-sheets/detail/physical-activity',
      summary: '任何数量的身体活动都比不动好，减少久坐有益健康；有自伤念头时立即联系信任的人与急救资源。'
    },
    {
      title: '世界卫生组织（WHO）《压力之下，择要事为之：图解指南》',
      url: 'https://www.who.int/publications/i/item/9789240003927',
      summary: '基于接纳承诺疗法的“着陆”与“解套”自助练习，用感官回到当下，不被反复担忧的念头套住。'
    },
    {
      title: '英国 NHS《Every Mind Matters》老年情绪与睡眠指引',
      url: 'https://www.nhs.uk/every-mind-matters/',
      summary: '基于认知松绑，破除退休后“闲不住怕没用”的过度忙碌误区，并建议睡前 1 小时远离手机屏幕。'
    },
    {
      title: 'WHO《食品安全五大要点》与国家食品安全风险评估中心科普',
      url: 'https://www.who.int/publications/i/item/9789241594639',
      summary: '熟食室温存放不超过 2 小时及时加盖冷藏，生熟分开，剩菜吃前彻底热透（70℃ 以上）且尽量只热一次。'
    },
    {
      title: '美国 CDC《Healthy Pets, Healthy People》及《民法典》高空安全常识',
      url: 'https://www.cdc.gov/healthypets/pets/cats.html',
      summary: '接触小猫、猫碗或猫砂后用流动水加肥皂洗手满 20 秒；禁止高空抛物并及时清理窗台外沿杂物。'
    }
  ];

  const URGENT_SIGNS =
    '突然或明显加重的胸口发闷发疼、喘不上气、刚刚晕倒；突然嘴歪、半边身子发麻抬不起来、说话大舌头、眼前发黑看不清；或者腰腿疼伴随大腿根和屁股发麻、突然憋不住尿或尿不出来、双腿迅速使不上劲。';
  const URGENT_HELP =
    '请立刻停下所有活动，赶紧让身边人帮忙！在中国大陆立刻拨打 120（其他地区拨打当地急救电话）。就算刚才的嘴歪、手麻一会儿又缓过来了，也一定要马上就医检查。';
  const REVIEW_SIGNS =
    '一直加重的疼痛、腰痛顺着屁股往腿上串着疼或腿脚持续发麻、说不清原因的头晕心慌、近期摔伤还没让医生看过，或者刚住院/做完手术，医生还没告诉您现在能动到什么程度。';
  const CRISIS_HELP =
    '现在先不要自己硬扛，立刻找一位身边信任的家人或老友陪着您。您也可以随时拨打全国统一心理援助热线 12356，找专业的人聊聊。如果觉得马上会伤害自己、已经受伤或实在撑不住，请家人陪您直接去急诊，或拨打 120。';

  const AREAS = {
    hand: { label: '手或手腕不舒服' },
    shoulder: { label: '脖子或肩膀酸痛' },
    knee: { label: '膝盖或脚踝不舒服' },
    back: { label: '腰背发酸或使不上劲' }
  };

  const FOCUSES = [
    { id: 'stress', label: '减压卸担', desc: '给紧绷的神经留出喘息与放空时间' },
    { id: 'neck', label: '松颈肩', desc: '缓解久坐、开车、低头带来的肩颈僵硬' },
    { id: 'back', label: '护腰护背', desc: '减少久坐憋腰，多给腰背留缓冲' },
    { id: 'sleep', label: '助眠调作息', desc: '晚上睡前少看手机，帮生物钟稳下来' },
    { id: 'chronic', label: '稳压控脂慢病', desc: '按时量血压、管住嘴迈开腿、提醒复查' },
    { id: 'knee', label: '护膝稳步', desc: '优先坐姿或稳当扶椅，不伤膝盖' },
    { id: 'mood', label: '舒心解闷', desc: '每天配一件慢呼吸或留白小事，不把闷气憋在心里' }
  ];

  const MOVES = [
    {
      id: 'neckStretch', n: '坐姿侧颈松解', m: 2, seated: true, style: 'flex', excludeOn: ['shoulder'], midlifePriority: true, calmFriendly: true,
      how: ['坐直沉下双肩，右手轻轻扶住头左侧，慢慢把头往右肩方向轻倾，保持 10 秒换边。', '全程靠自重轻拉，绝不用手使劲掰脖子。'],
      feel: '脖子侧面到肩膀连线微微拉长，紧绷的筋松开一点。',
      stop: '一有头晕、眼花或顺着胳膊发麻，立刻回正停下。'
    },
    {
      id: 'backArch', n: '坐姿展背护腰', m: 2, seated: true, style: 'flex', excludeOn: ['back'], midlifePriority: true, calmFriendly: true,
      how: ['坐在椅子前半段，双手稳扶膝盖；吐气时轻轻含胸弓背，吸气时慢慢挺胸展肩目视前方。', '一弓一展配合呼吸，动作放慢不甩腰。'],
      feel: '僵了一天的胸背和腰眼慢慢热起来，气也顺了。',
      stop: '腰背刺痛、发紧抽痛或腿脚发麻时马上停下。'
    },
    {
      id: 'wallPush', n: '扶墙稳身伸展', m: 3, seated: false, style: 'flex', excludeOn: ['shoulder', 'knee'], midlifePriority: true,
      how: ['面对墙壁站一臂远，双手平扶墙面，屈肘让身体稳稳朝墙倾一点再推回。', '后脚跟尽量踩实地面，节奏均匀不憋气。'],
      feel: '胸肩打开、小腿后侧有轻微拉伸，人清醒不少。',
      stop: '手腕肩膀疼、胸口发闷或脚底打滑时立刻停下。'
    },
    {
      id: 'briskWalk', n: '下班/饭后快慢走', m: 10, seated: false, style: 'walk', excludeOn: ['knee', 'back'], midlifePriority: true,
      how: ['不带手机或调成静音，选小区平坦路段先慢走 2 分钟热身，再稍微加快步子走 6 分钟，最后慢走收尾。', '保持“微微出汗、还能完整说话”的节奏就行。'],
      feel: '脑子里的杂念清掉大半，身子发热但人不虚脱。',
      stop: '胸闷、心慌、腿软或膝盖发痛就立刻放慢坐下歇着。'
    },
    {
      id: 'hand', n: '十指张开握拳操', m: 2, seated: true, style: 'flex', excludeOn: ['hand'],
      how: ['稳稳坐好，双手抬到胸前，十根手指慢慢用力张到最大。', '再轻轻握成空拳停 2 秒，一松一紧反复做。'],
      feel: '手掌和手指头微微发热、灵活起来就行。',
      stop: '手腕或指关节刺痛、发麻时马上停下。'
    },
    {
      id: 'shoulder', n: '坐着轻轻转肩膀', m: 2, seated: true, style: 'flex', excludeOn: ['shoulder'], midlifePriority: true,
      how: ['坐稳放松，两个肩膀慢慢向上耸起，再向后画个小圈放下来。', '动作放慢，不用使劲甩。'],
      feel: '后背和肩膀有种松开、舒展的感觉。',
      stop: '肩膀咔咔响伴着疼，或者头晕时马上停。'
    },
    {
      id: 'neck', n: '坐着慢慢转脖子', m: 2, seated: true, style: 'flex', excludeOn: ['shoulder'],
      how: ['眼睛平视前方，头慢慢向左看停 2 秒，回正后再慢慢向右看。', '全程幅度小、速度慢，不往后仰头甩脖子。'],
      feel: '脖子两侧轻轻拉开，不紧绷就好。',
      stop: '转头时一有头晕、眼花或胳膊发麻，立刻停下休息。'
    },
    {
      id: 'chest', n: '坐着扩胸深呼吸', m: 2, seated: true, style: 'flex', excludeOn: [], calmFriendly: true, midlifePriority: true,
      how: ['挺直后背坐好，用鼻子慢慢吸气，同时两手轻轻往身体两侧打开。', '用嘴缓缓呼气，双手合拢回到胸前。'],
      feel: '胸口舒坦、气顺了，整个人慢慢松下来。',
      stop: '觉得气短、胸闷或头昏时立刻停下正常呼吸。'
    },
    {
      id: 'kneeLift', n: '坐着轮流抬膝盖', m: 3, seated: true, style: 'flex', excludeOn: ['knee', 'back'],
      how: ['坐在稳固不滑的椅子上，双手扶住椅子边。', '像慢慢踏步一样，左脚、右脚轮流轻轻抬离地面一点点。'],
      feel: '大腿微微有劲儿，呼吸顺畅能正常说话。',
      stop: '腰发酸、膝盖疼或气喘时马上放下歇歇。'
    },
    {
      id: 'ankle', n: '坐着轻轻转脚踝', m: 2, seated: true, style: 'flex', excludeOn: ['knee'],
      how: ['坐稳后把一只脚稍微抬离地面，用脚尖带着脚腕顺时针慢慢画圈，再换方向。', '左右脚换着来。'],
      feel: '小腿和脚腕热乎乎的，不僵硬了。',
      stop: '脚腕痛或小腿突然抽筋时马上停下。'
    },
    {
      id: 'legPoint', n: '坐着伸腿勾脚尖', m: 2, seated: true, style: 'flex', excludeOn: ['knee', 'back'],
      how: ['坐在椅子上，把右腿往前伸直，脚尖往自己这边勾一勾停 3 秒。', '放下换左腿，不用伸太高。'],
      feel: '大腿前侧和小腿肚子有轻轻拉伸感。',
      stop: '膝盖后面扯着疼或腰不舒服就少伸一点或停下。'
    },
    {
      id: 'tiptoe', n: '扶椅轻轻踮脚尖', m: 2, seated: false, style: 'walk', excludeOn: ['knee'],
      how: ['站在稳固的椅背后面，双手稳稳扶住椅背。', '脚后跟慢慢抬起一点再缓缓落下，绝不撒手。'],
      feel: '小腿微微使上劲，整个人站得稳稳当当。',
      stop: '脚底疼、站不稳或头晕时马上站平扶好歇息。'
    },
    {
      id: 'miniSquat', n: '扶椅轻轻微屈膝', m: 2, seated: false, style: 'walk', excludeOn: ['knee', 'back'],
      how: ['双手稳扶椅背，双脚与肩同宽踩稳。', '屁股往后轻轻坐一点点、膝盖微弯就起来，千万别蹲太深。'],
      feel: '大腿稳稳发力，膝盖自己没有别扭感。',
      stop: '膝盖里面发痛、发响或觉得晃时立刻停下。'
    },
    {
      id: 'walk', n: '平地慢慢散散步', m: 5, seated: false, style: 'walk', excludeOn: ['knee', 'back'],
      how: ['选家里平坦不滑的过道，或天气好时楼下熟路。', '按边走边能顺畅说话的速度慢走，随时停下歇脚。'],
      feel: '身子暖和起来，心情亮堂，一点不喘。',
      stop: '走着走着觉得胸闷、腿软、气不够用就立刻坐下歇息。'
    }
  ];

  const MIND_TASKS = [
    {
      id: 'breath', n: '2 分钟慢呼吸放松', m: 2, kind: 'mind', breath: true,
      how: ['找个舒服姿势靠坐好，肩膀放下来。', '跟着屏幕上的蓝色圆圈：慢慢吸气、轻轻停住、缓缓吐气。'],
      feel: '心里的烦躁或紧绷慢慢散开一些。',
      stop: '觉得憋气或头晕时，改回平时自然呼吸就好。'
    },
    {
      id: 'sun', n: '去阳台晒 5 分钟太阳', m: 5, kind: 'mind',
      how: ['在窗边或阳台坐下，让阳光照照后背和手脚。', '不用看手机，闭眼歇歇或者看看外面的树和天。'],
      feel: '身上暖洋洋的，精神也跟着亮一点。',
      stop: '太阳太晒或觉得眼睛晃就拉点窗帘回来。'
    },
    {
      id: 'call', n: '给老友或孩子发句语音', m: 3, kind: 'mind',
      how: ['选一个想起就会笑的人，发一句短语音问问近况。', '不用聊太长，说一句“今天吃得挺香”也很好。'],
      feel: '心里有念想、有连着的人，没那么孤单。',
      stop: '不想说话时，看看老照片或听段声音也行。'
    },
    {
      id: 'tea', n: '泡杯温水或热茶慢慢喝', m: 3, kind: 'mind',
      how: ['倒一杯不烫口的温水或淡茶，双手捧着暖暖手心。', '小口小口慢慢咽下去，专心尝尝味道。'],
      feel: '喉咙舒服，心里静下来。',
      stop: '晚上睡前两小时少喝点水，免得老起夜。'
    },
    {
      id: 'music', n: '听一段喜欢的戏曲或老歌', m: 5, kind: 'mind',
      how: ['找一段年轻时爱听的老歌、评书或戏曲放出来。', '闭上眼睛靠在椅子上听完这一段。'],
      feel: '跟着哼两句，心情不知不觉轻松许多。',
      stop: '觉得声音太闹就调小声或关掉歇会儿。'
    }
  ];

  const LIFE_TASKS = {
    stress: {
      n: '给自己留 5 分钟不看工作和消息', m: 1, kind: 'life',
      how: ['下班到家前或晚饭后，把手机扣在桌上 5 分钟，不回消息、不算账。', '喝口温水，靠着椅背让肩膀彻底垂下来。'],
      feel: '哪怕只有 5 分钟，这会儿时间完完全全归自己。',
      stop: '思绪又跑去想明天麻烦事时，轻轻提醒自己“5 分钟后再说”。'
    },
    neck: {
      n: '看屏或开车半小时松一次肩颈', m: 1, kind: 'life',
      how: ['盯着屏幕或握方向盘超过半小时，下巴微微往回一收，双肩用力耸起停 3 秒再猛地松垮落下。', '重复 3 次，眼睛顺便看看 6 米外的远处。'],
      feel: '脖子后面那块发硬的筋立刻软下来一点。',
      stop: '转头或抬肩出现刺痛、手发麻就立刻停下。'
    },
    back: {
      n: '久坐半小时起来缓一缓', m: 1, kind: 'life',
      how: ['坐着或看电视超过半小时，慢慢站起来走两步。', '站直歇半分钟、接杯水，别猛地弯腰搬重东西。'],
      feel: '腰背没那么僵硬憋闷。',
      stop: '站起时腰腿突然抽痛或腿发麻，马上坐回躺下并记下。'
    },
    knee: {
      n: '上下楼扶稳扶手慢慢走', m: 1, kind: 'life',
      how: ['今天走路或上下台阶，一定扶稳栏杆、不提太重的东西。', '进出门留意脚下门槛和地垫，稳字当头。'],
      feel: '腿脚每一步都踏实有底。',
      stop: '膝盖打软发痛就别爬楼，先坐着歇着。'
    },
    sleep: {
      n: '睡前半小时放下手机', m: 1, kind: 'life',
      how: ['到点就把手机放远一点，调暗屋里灯光。', '可以冲个热水脚或闭眼养养神，明早尽量按固定点起床。'],
      feel: '眼睛和脑子早早静下来，更容易睡踏实。',
      stop: '躺床上半小时还睡不着别硬躺，起来坐会喝口温水再睡。'
    },
    chronic: {
      n: '安静坐 5 分钟量一次血压', m: 1, kind: 'life',
      how: ['找个稳当时候先坐着歇 5 分钟不说话，袖带和心脏齐平。', '量好后顺手记在软件的「记录」页里，晚饭尽量少油少盐。'],
      feel: '心里有数，身子底盘稳得住。',
      stop: '血压突然高过 180/120 或伴着头晕胸闷，先歇着复测并联系医生。'
    }
  };

  const UNLOAD_TAGS = [
    {
      id: 'provider',
      label: '撑家太累',
      reply: '一家老小的账都压在你肩上，外人只看你稳不稳，很少有人问你累不累。今晚先别盘算明天了，接下来的 5 分钟，不算工作不算家，只算你自己的。',
      action: 'breath'
    },
    {
      id: 'work',
      label: '工作憋屈',
      reply: '到了这个年纪，很多话为了饭碗和体面都得往肚子里咽。憋久了伤的是自己的身子，吐出来这一口气，没必要拿别人的烂事惩罚今晚的自己。',
      action: 'breath'
    },
    {
      id: 'silent',
      label: '家里没法说',
      reply: '满屋子都是最亲的人，话到嘴边却怕让他们担心、或者说了也只会多添几句唠叨，这种“热闹里的孤单”最磨人。这里不评判、不外传，想静静就在这歇会儿。',
      action: 'metime'
    },
    {
      id: 'body',
      label: '怕自己倒下',
      reply: '腰沉、血压飘、精力大不如前，你是顶梁柱，最怕的不是吃苦，是自己先垮了。越是这时候，越要把“保住自己”当成头等大事——睡稳一觉、松 2 分钟肩，就是给全家守底线。',
      action: 'breath'
    },
    {
      id: 'numb',
      label: '啥都提不起劲',
      reply: '不是你变冷漠了，是发条拧得太久太紧，脑子为了省电把“高兴的开关”暂时关上了。不用逼自己立刻找什么大爱好，先从 5 分钟只归自己的发呆开始解冻。',
      action: 'metime'
    },
    {
      id: 'quiet',
      label: '就想静静',
      reply: '行，那就什么大道理都不听，什么任务也不做。把手机屏幕调暗，跟着喘两口匀气，或者直接开个 10 分钟放空倒计时，安安静静待一会儿。',
      action: 'metime'
    }
  ];

  const ME_TIME_IDEAS = [
    { id: 'oldSong', title: '只听一首二十年前爱听的老歌', desc: '戴上耳机或调小声，闭眼听完这一首，不看新闻不回微信。', mins: 4 },
    { id: 'carQuiet', title: '在楼下或窗边发 3 分钟呆', desc: '什么账都不算，看着窗外灯光或树影，把肩膀彻底放垂。', mins: 3 },
    { id: 'hotTowel', title: '热毛巾敷 3 分钟眼睛和后颈', desc: '拧一条温热毛巾盖在眼眶或后脖子上，手机扣在旁边。', mins: 3 },
    { id: 'slowWalk', title: '下楼绕小区慢走 5 分钟不看屏', desc: '手机塞兜里，吹吹晚风，走一条平时没怎么走的小路。', mins: 5 },
    { id: 'warmTea', title: '认真喝完一杯温茶或白水', desc: '不配手机，只感受水温从喉咙落到胃里，给自己一个停顿。', mins: 3 },
    { id: 'oneGood', title: '记下一件今天“至少没更糟”的小事', desc: '哪怕只是午饭还算热乎、下班没堵太久，提醒自己日子不全是灰的。', mins: 2 }
  ];

  const COMFORT_KITS = [
    {
      id: 'providerPressure',
      stage: 'midlife',
      tag: '扛家太累不敢倒',
      title: '一家全靠我撑着，怕出错、更怕身体先垮',
      suggestBreath: true,
      suggestPhoneTimer: false,
      listen: '房贷、学费、家里老小的花销都在肩上，工作里受了委屈也不敢轻易翻脸。越觉得自己“不能倒”，心里越像绷满的弓，夜里脑子一闭眼就在算账。',
      reframe: '参照 WHO 压力管理指引：把未来五年的担忧全扛在今晚一个人身上，脑子只会过载。真正的顶梁柱不是“铁打的不休息”，而是把“保住这副身子骨”算进家庭头等预算里——你稳住了，家才稳得住。',
      steps: [
        '把今晚脑子里乱转的担子挑出最重要的一件写下来，其余的直接划一条线告诉自己：“今晚九点以后不再处理明天的事”。',
        '先给身体松绑：做 2 分钟慢呼吸，把紧咬的牙关、耸着的肩膀和皱着的眉头挨个放下来。',
        '每年按时做一次基础体检、有空测测血压；把“每天留 10 分钟活动或放空”当成给全家买的最值当的保险。'
      ],
      mantra: '今晚只扛今晚的事，稳住自己就是稳住家。',
      whenHelp: '如果长期觉得胸口压得慌、失眠超过两周，或者冒出“撑不下去想消失”的念头，这不是软弱，请一定找医生或拨打 12356 聊聊。',
      sourceTag: '参考：WHO《压力之下，择要事为之》、英国 NHS 成人压力管理指引。'
    },
    {
      id: 'noOneToTalk',
      stage: 'midlife',
      tag: '回家没人能谈心',
      title: '满屋子都是家人，心里话却一句也说不出口',
      suggestBreath: false,
      suggestPhoneTimer: false,
      listen: '回到家不是怕说了让媳妇跟着愁、就是怕在孩子面前露怯，久而久之话越来越少；宁愿在楼下车里多坐十分钟发呆，也不想马上推门。',
      reframe: '很多 50 岁上下扛家的人都有这种“热闹里的孤单”。你不需要把所有委屈咽进肚子里硬消化——哪怕家里一时不好开口，也值得拥有一个不被评判、不用装坚强的安全角落。',
      steps: [
        '心里发堵时，先在今日页的「卸担树洞」里敲两句实话，想留就存本机、不想留直接撕掉，别把闷气攒成内伤。',
        '偶尔跟家里只说一句最轻的真话（比如“今天真累，我想安静歇半小时”），不用倾倒全部烦恼，也能减少彼此的隔阂。',
        '翻翻通讯录，给一个多年不见但靠谱的老同学或老哥们发句“最近怎么样”，成年人的松弛有时就靠一句不谈利益的闲聊。'
      ],
      mantra: '不必时刻装铁人，闷气吐出来才不伤身。',
      whenHelp: '如果长期觉得和所有人都隔着一堵墙、对生活彻底麻木，建议找心理门诊或拨打免费保密的 12356 心理援助热线。',
      sourceTag: '参考：中国疾控中心心理健康科普、WHO 压力自助与社会支持指引。'
    },
    {
      id: 'lostInterest',
      stage: 'midlife',
      tag: '啥都提不起劲',
      title: '没时间娱乐，慢慢连以前喜欢的事都没兴趣了',
      suggestBreath: false,
      suggestPhoneTimer: true,
      listen: '不抽烟不喝酒不打牌，日子像上了发条的机器：挣钱、睡觉、再挣钱。偶尔闲下来几分钟，居然不知道该干嘛，刷刷手机更空虚。',
      reframe: '心理学里这叫“长期耗竭后的保护性关机”——精力被榨干时，大脑会自动关掉“兴致”来省电。英国 NHS 行为激活指引指出：兴趣不是等“有心情了”才来，而是先从每天抢回 5 分钟“不带目的的小事”慢慢捂热。',
      steps: [
        '别给自己定宏大爱好目标，先从今日页的「5 分钟微留白」里挑一件零门槛的事（比如听一首二十年前的老歌、热毛巾敷眼 3 分钟）。',
        '给这 5 分钟立个边界：这会儿不回工作消息、不算家庭账，只做一件单纯让自己舒服点的小事。',
        '周末试着一个人出门走半小时没走过的街，或者买一杯自己喜欢的茶，把“自己还是个活生生的人”的感觉一点点找回来。'
      ],
      mantra: '先抢回五分钟给自己，心里的火苗会慢慢回来。',
      whenHelp: '如果连续两周以上对几乎所有事都毫无兴趣、早醒睡不着、体重或精力明显下滑，请去医院心理科或全科排查抑郁消耗状态。',
      sourceTag: '参考：英国 NHS《Every Mind Matters》行为激活指引、WHO 心理健康科普。'
    },
    {
      id: 'sleepless',
      stage: 'both',
      tag: '半夜睡不着',
      title: '夜里醒了睡不着，脑子乱转越躺越急',
      suggestBreath: true,
      suggestPhoneTimer: false,
      listen: '半夜两三点突然醒了，翻来覆去睡不着，脑子里全是烦心事，越看表算“只剩几小时了”心里越发急、越清醒。',
      reframe: '压力大或年纪渐长后觉变浅都很常见。世卫和睡眠指南都讲过，就算没睡沉，安安静静闭眼躺着养神，心脏和筋骨一样在休息；真正让人累的，往往是“睡不着好烦”的那股急劲儿。',
      steps: [
        '先把手机和亮屏闹钟扣过去，千万别每隔十来分钟看一眼几点了。',
        '要是醒了超过半小时还心里烦，披件衣裳坐起来歇几分钟、喝两小口温水，有了困意再躺回被窝。',
        '手轻轻放在肚子上，跟着做一轮 2 分钟慢呼吸，把注意力从表盘和烦心事拉回到肚子的一鼓一落上。'
      ],
      mantra: '闭眼养神也是睡，不盯钟表心不累。',
      whenHelp: '如果连续几周都睡不好、白天头昏使不上劲，复诊时顺便告诉医生，千万别自己加量吃助眠药。',
      sourceTag: '参考：英国 NHS 睡眠指引、WHO《压力之下，择要事为之》着陆练习。'
    },
    {
      id: 'overwork',
      stage: 'senior',
      tag: '闲不住怕没用',
      title: '总想找活干、怕闲着，累了也不肯歇',
      suggestBreath: false,
      suggestPhoneTimer: false,
      listen: '劳碌了大半辈子，一停下来没活干就心里发空、怕被人说“没用了”，于是总找些擦擦洗洗、搬拿重物的活填满，腰酸腿疼了还硬撑着不停手。',
      reframe: '参考英国 NHS 退休心态指引：人的分量从来不是靠“一刻不停干活”换来的。把身子骨养稳当、少摔跤少生病、把日子过舒心，本身就是给全家帮了大忙。休息不是偷懒，是给身体加满油。',
      steps: [
        '给干家务定个规矩：“干 25 分钟歇 5 分钟”，到点就坐下来喘口气、喝口温水，绝不一口气连轴转。',
        '每天特意给自己派一项“正经休息任务”（比如靠着椅背闭眼养神 10 分钟、晒太阳听段戏），做完也算干成一件大事。',
        '腰酸、腿发沉或有点喘就马上喊停，心里大方告诉自己“今天干到这儿够棒了”，重活留给明天或请家人搭把手。'
      ],
      mantra: '歇好也是干正事，身子稳当最值钱。',
      whenHelp: '要是总觉得自己没价值、一闲下来就坐立难安或整夜睡不着，多跟家人或老友聊聊，也可以拨打 12356。',
      sourceTag: '参考：英国 NHS《Every Mind Matters》退休心理与 CBT 认知松绑指引。'
    },
    {
      id: 'shortVideo',
      stage: 'both',
      tag: '刷手机停不下来',
      title: '晚上越刷越停不下，越看眼睛越干越难睡',
      suggestBreath: false,
      suggestPhoneTimer: true,
      listen: '白天太累或屋里太静，刷刷手机觉得能放空，不知不觉一条接一条滑到半夜；有时刷到吓人的大病视频越看越慌，眼睛发干脖子僵，睡得更浅。',
      reframe: '短视频专门挑最抓人的画面一条接一条推给你，刷久了停不下来不是定力差，是算法故意这么设计的。晚上亮屏幕还会骗大脑“天还亮着”，把本来稀缺的深睡眠偷走。',
      steps: [
        '点下面按钮设一个 20 分钟「护眼闹钟」，铃响了就立刻扣下手机，起身喝口水看看窗外远处。',
        '晚上睡前 1 小时把手机放到够不着的桌上充电，改听闭着眼也能听的音乐、播客、评书或白噪音。',
        '凡是说“包治百病”“别吃医院药改买这个”的视频，马上划走，不信、不买、不转发；拿不准的只信公立医院医生。'
      ],
      mantra: '手机解闷不贪多，到点放下护眼窝。',
      whenHelp: '如果刷手机已经明显耽误吃饭睡觉、常冲动下单高价保健品，或身体真有不舒服，请及时去医院挂号查清楚。',
      sourceTag: '参考：英国 NHS 睡眠屏幕指引、WHO《压力之下，择要事为之》解套练习。'
    },
    {
      id: 'bpWorry',
      stage: 'both',
      tag: '血压或体检发慌',
      title: '量血压数字高一点或看体检单箭头，心里发慌',
      suggestBreath: true,
      suggestPhoneTimer: false,
      listen: '刚量出血压偏高一点，或者体检单上脂肪肝、血脂、血糖、血压标了箭头，心一下子就揪起来，越想越怕自己倒下，忍不住连着查手机吓自己。',
      reframe: '血压和不少指标本来就有波动。刚忙完、昨夜没睡踏实、心里一紧张，数字都会往上跳；世卫解套法提醒我们，别跟着“吓自己的念头”乱跑，看一两周平稳时的趋势、带上记录去问医生才作数。',
      steps: [
        '先把血压计放一边，靠着椅背双脚踏实踩地，静坐 5 到 10 分钟、慢慢把气吐匀。',
        '等心平气和了再安静重测一次，记进「记录」页里，复诊带 30 天趋势汇总给医生看比单次数字有用得多。',
        '别自己拿手机搜病名越看越吓唬自己，把拿不准的问题记在纸条上，下次复查当面问医生。'
      ],
      mantra: '数字上下会波动，静坐趋势更准头。',
      whenHelp: '如果安静歇着复测后高压仍到 180 或低压到 120 以上，或伴着头晕、胸闷、看东西模糊，立刻就医或拨打 120。',
      sourceTag: '参考：国家卫健委高血压随访建议、WHO《压力之下，择要事为之》解套练习。'
    },
    {
      id: 'burden',
      stage: 'senior',
      tag: '怕给孩子添麻烦',
      title: '觉得自己年纪大了，怕给孩子添麻烦',
      suggestBreath: false,
      suggestPhoneTimer: false,
      listen: '身上哪儿不舒服、心里有事常自己憋着，总想着孩子上班带娃够累了，怕多说两句成了孩子的负担。',
      reframe: '您操劳大半辈子护着这个家，现在放慢步子需要照应再自然不过。其实把每天吃睡稳住、有小毛病早点让孩子知道，恰恰是帮孩子省最大的心，免得小事拖成大事让全家慌神。',
      steps: [
        '今天顺手完成一件照顾自己的小事，在心里大方夸自己一句“我把自个儿顾得挺妥当”。',
        '去「记录」页把「本周健康小报」复制发给孩子，不用多啰嗦，一句报平安孩子就踏实。',
        '想想自己依然擅长的拿手事，比如做一道家常菜、提醒家人天气添衣，您的牵挂和经验一直是家里的主心骨。'
      ],
      mantra: '顾好自己最省心，小事早说是一家人。',
      whenHelp: '要是连续两周总觉得“活着没意思”“自己是累赘”，这是情绪生病了，请一定告诉家人或拨打全国心理援助热线 12356。',
      sourceTag: '参考：中国疾控中心《老年心理健康科普》、英国 NHS 老年自助指引。'
    },
    {
      id: 'lonely',
      stage: 'senior',
      tag: '屋里冷清孤单',
      title: '家里冷清、孩子忙，心里空落落',
      suggestBreath: false,
      suggestPhoneTimer: false,
      listen: '忙完一顿饭坐下，屋里静得听得见钟表走，翻翻手机又怕打扰孩子干活，心里一下子空落落的。',
      reframe: '孩子在外面奔波顾不上天天聊天，不代表不惦记您。人天生都需要人声和烟火气，觉得冷清想找人说说话再正常不过，不用憋着硬忍。',
      steps: [
        '打开一段爱听的戏曲、评书或广播，让屋子里先有暖呼呼的人声陪着。',
        '主动挑个想起就会笑的人，发一句短语音，或者拍张窗外花草、中午饭菜发过去搭句话。',
        '天气好时下楼晒 5 分钟太阳，和楼下熟面孔点个头、拉几句家常，心气儿马上亮一截。'
      ],
      mantra: '想聊就发一句话，出门见光心不慌。',
      whenHelp: '如果长时间不想见人、对以前喜欢的事都提不起劲，建议找社区医生聊聊，或拨打 12356 找人陪您说说话。',
      sourceTag: '参考：中国疾控中心《老年心理健康科普》、英国 NHS 行为激活建议。'
    },
    {
      id: 'irritable',
      stage: 'both',
      tag: '莫名心烦发堵',
      title: '心烦、胸口发堵、一点就想发火',
      suggestBreath: true,
      suggestPhoneTimer: false,
      listen: '有时也没发生啥大事，可就是心里发躁、胸口闷闷的，一点小事就想急眼，事后又后悔觉得没必要、心里更堵。',
      reframe: '没睡踏实、憋屈太久或者压力顶到嗓子眼，都会让情绪涨满。先用世卫组织「着陆」小练习把脑子从烦躁风暴里拽回当下，就像给高压锅慢慢放气。',
      steps: [
        '立刻做一次「着陆」：双脚稳稳踩实地板，看看身边 3 样东西、摸摸椅背的凉热、听听窗外有什么声，换个房间开窗透气并用温水洗把脸。',
        '坐下来跟着做一轮 2 分钟慢呼吸，重点把吐气拉长，就像轻轻吹凉一碗热汤。',
        '把心里别扭的事在树洞里敲两句撕掉，或者跟靠谱老友吐吐槽，把那股闷气放出去。'
      ],
      mantra: '脚踩实地慢吐气，烦躁一来先放一放。',
      whenHelp: '如果胸口发堵同时觉得发紧、压榨痛、出冷汗或喘不上气，请立刻停下打 120；若只是持续烦躁睡不好，可联系医生或拨打 12356。',
      sourceTag: '参考：WHO《压力之下，择要事为之》着陆练习、世卫危机支持资料。'
    }
  ];

  const MIDLIFE_GUIDES = [
    {
      id: 'checkupArrows',
      tag: '体检箭头怎么看',
      title: '50 岁体检一堆箭头：哪些要立刻管，哪些别瞎吓自己？',
      listen: '拿到体检单看到“血压临界、轻度脂肪肝、血脂偏高、结节”几个字，心里咯噔一下，又不敢细看又忍不住上网乱搜。',
      groups: [
        ['先盯紧四条大底线', '血压（安静反复 ≥140/90）、空腹血糖、血脂低密度脂蛋白、心电图/颈动脉斑块——这几项管好了，就能挡住大半中年大病风险。'],
        ['轻度脂肪肝和临界指标', '往往是“熬夜 + 久坐 + 晚饭偏油”发出的黄牌警告，不是绝症；减腰围、晚饭少一口油饭、每周快走几次，很多人半年就能往回拉。']
      ],
      steps: [
        '把近两年的体检报告拍照存一个相册，挂一次三甲医院全科或内科号，让医生 5 分钟帮你划出真正要复查的重点。',
        '有血压临界的人，连续一周早晚静坐测血压记在「记录」页里，比体检当天紧张测的那一次准得多。',
        '拒绝网上“偏方降脂/消结节”，按医生建议定期复查（3 个月或半年）才最省钱稳妥。'
      ],
      mantra: '体检箭头是提醒不是判刑，抓大放小按期复查。',
      whenHelp: '如果报告明确写着“建议尽快专科就诊”或指标显著异常，别拖着“等忙完这阵”，这周就去挂号。',
      sourceTag: '参考：国家卫健委《成人高血压/高脂血症食养指南》、公立医院全科随访常识。'
    },
    {
      id: 'sedentaryCare',
      tag: '久坐熬夜护底盘',
      title: '工作停不下来时，怎么用最小代价护住心、肝、腰？',
      listen: '明知道熬夜、久坐、应酬不好，可一家人要吃饭，很多时候身不由己。既然没法辞职退休，就得学会“低成本止损”。',
      groups: [
        ['护腰颈：打断连续久坐', '连续坐着或开车超过 45 分钟，腰椎压力成倍涨；哪怕只站起来接杯水、耸肩松颈 30 秒，效果远好过周末猛练两小时。'],
        ['护心肝：守住晚饭与睡前 1 小时', '熬夜最伤的是“累了一天还要重油夜宵 + 刷屏到两点”；晚饭七分饱、少喝闷酒、少吃高盐外卖，身体回血快得多。']
      ],
      steps: [
        '电脑旁或车里备个温水杯，喝完就起身接水，顺带把久坐打断。',
        '实在睡得晚时，哪怕只比昨天早放下手机 20 分钟，也算给明天的心脏减负。',
        '每周挑 3 天，下班提前一站下车或晚饭后快慢走 10 分钟，不花钱不占地，降压解乏最实在。'
      ],
      mantra: '打断久坐省副腰，晚饭七分护心肝。',
      whenHelp: '如果长期晨起头重、白天极度嗜睡打鼾憋气，或下肢莫名浮肿，建议查查血压、血糖和睡眠呼吸问题。',
      sourceTag: '参考：WHO《身体活动》减少久坐指引、全国爱卫办《睡眠健康核心信息》。'
    },
    {
      id: 'heartRedline',
      tag: '胸背痛别硬扛',
      title: '扛家男人最容易犯的错：把保命信号当“累着了/胃疼”',
      listen: '50 岁上下的人最习惯硬扛，胸口闷一下、后背扯着疼、突然冒冷汗，总想着“忍忍睡一觉就好了”，很多悲剧就误在“再忍忍”。',
      groups: [
        ['心梗常见伪装信号', '不只是胸口像压石头一样闷痛，有时表现为突然的牙床酸、左肩背发紧、上腹闷像胃疼，伴着出冷汗、恶心或喘不上气。'],
        ['脑卒中“120”口诀', '1 看一张脸不对称口角歪；2 查两只胳膊单侧无力；0（聆）听说话大舌头不清——只要中一条，立刻打 120。']
      ],
      steps: [
        '出现上述任何可疑闷痛且持续超过 5 分钟，立刻停下手里的活坐下或平躺，绝不自己开车去医院。',
        '第一时间告诉身边人并拨打 120，让救护车来——比自己打车硬扛安全十倍。',
        '就算症状十几分钟后自己缓过来了，当天也必须去急诊查心电图和心肌指标，别心存侥幸。'
      ],
      mantra: '胸闷冷汗别硬撑，不自己开车立刻打 120。',
      whenHelp: '宁可去急诊虚惊一场，也别把一家人的顶梁柱赌在“忍一忍”上。',
      sourceTag: '参考：国家卫健委心脑血管急救科普、中华医学会急诊提示。'
    }
  ];

  const HOME_GUIDES = [
    {
      id: 'leftovers',
      tag: '剩饭菜怎么留',
      title: '不同剩饭菜怎么留，才不吃坏肚子？',
      listen: '节俭了一辈子，剩饭菜倒了实在心疼；其实不是所有剩菜都不能吃，关键是分清哪样能留、什么时候放冰箱、吃前热透。',
      groups: [
        ['绿叶青菜', '尽量当顿吃完；如果实在剩了，不烫手就立刻加盖放冰箱，第二天彻底热透吃完，在桌上常温放久了就别吃了。'],
        ['凉拌菜、海鲜、泡发木耳/银耳', '最容易长细菌或产生毒素，现做现吃别留隔夜；泡发的木耳银耳放过夜千万别吃。'],
        ['炖肉、红烧菜、土豆胡萝卜等根茎菜', '相对耐放；不烫手就分装进干净密封盒，出锅 2 小时内（夏天 1 小时内）放进冰箱冷藏，1～2 天内吃完。'],
        ['剩米饭、面食', '别闷在常温电饭煲里捂一整夜，2 小时内密封冷藏；吃前彻底蒸热或煮透，一闻发酸发黏马上倒掉。']
      ],
      steps: [
        '做饭时绿叶菜和凉菜少抓一把，宁可少剩也不硬塞。',
        '菜不烫手了就加盖密封放进冰箱（生肉和熟菜分开一层放），室温别放超过 2 小时。',
        '吃多少热多少，一定要热到中心滚烫冒泡（70℃ 以上），且尽量只热这一次、不反复端出来再回冰箱。'
      ],
      mantra: '宁少炒一口，不吃隔夜凉；两小时进冰箱，热透只一回。',
      whenHelp: '省几块钱吃坏肚子引起上吐下泻、脱水，对老人风险很大；一旦拉肚子、发烧或头晕没力气，赶紧去医院补水看大夫。',
      sourceTag: '参考：WHO《食品安全五大要点》、国家食品安全风险评估中心科普。'
    },
    {
      id: 'petHygiene',
      tag: '摸完小猫先洗手',
      title: '撸完小猫小狗，先洗手再去忙别的',
      listen: '小猫毛茸茸又爱自己舔毛，看着干干净净，摸完喂完顺手拿水果吃、揉眼睛或者切菜做饭，一不留神就忘了洗手。',
      groups: [
        ['看不见的隐患', '猫毛、猫爪和猫砂盆里可能沾着弓形虫、猫抓病菌和寄生虫卵，光拍拍手根本拍不掉。'],
        ['防病从口入', '摸完猫直接抓东西吃、揉眼睛或者抱小孙子，最容易把病菌带进嘴里和眼睛里。']
      ],
      steps: [
        '只要摸过猫（特别是小区流浪猫）、碰过猫碗或清过猫砂，立刻用流动清水加肥皂认真搓洗满 20 秒（手背、指缝、指甲缝都搓到），再去拿东西吃或做饭。',
        '尽量不让猫跳上饭桌和灶台，别让它舔身上破皮的小伤口；清猫砂戴上手套，每天清理并洗净双手。',
        '在小区喂流浪猫时放好食盆退后两步看着它吃，别硬抱硬摸，避免突然受惊抓伤或咬伤。'
      ],
      mantra: '爱猫不忘勤洗手，流动肥皂二十秒。',
      whenHelp: '万一被猫抓破皮或咬出血，立刻用肥皂水和流动清水交替冲洗伤口至少 15 分钟，并尽快去医院看要不要打疫苗。',
      sourceTag: '参考：美国 CDC《Healthy Pets, Healthy People》宠物卫生指南。'
    },
    {
      id: 'highDrop',
      tag: '窗台与高空安全',
      title: '窗台杂物往里挪，绝不往窗外扔东西',
      listen: '住在楼上，有时候顺手把果皮、纸团、烟头抖出窗外，或者把花盆、水壶、拖把摆在阳台护栏外沿，觉得“又轻又稳没事”，其实最容易出大事。',
      groups: [
        ['高空落物威力惊人', '哪怕一个小鸡蛋、半块果皮或小石子从几层楼掉下去，砸到人都能伤得很重甚至要命。'],
        ['护栏杂物与法律责任', '窗台护栏外的花盆、拖把被大风刮下去砸伤邻居或车，不仅内疚一辈子，按国家《民法典》还要赔大钱甚至担刑责。']
      ],
      steps: [
        '在阳台门边、窗边放个带盖小垃圾桶，果皮纸巾烟头顺手丢进桶里，彻底改掉抖抹布往外甩或顺手扔窗外的习惯。',
        '今天花 1 分钟检查一下：把摆在护栏外沿、窗台外侧的花盆、水壶、鞋垫、拖把统统挪回屋里或护栏内侧放稳。',
        '每次预报刮大风、下大雨前，顺手巡视一遍窗台并把衣架钩牢。'
      ],
      mantra: '窗台杂物往里收，绝不顺手往外丢；护人平安护自家。',
      whenHelp: '如果发现空调外机铁架生锈松动、老纱窗晃悠，千万别自己探出窗外去拧，一定联系物业或子女请专业师傅来修。',
      sourceTag: '参考：国家《民法典》第 1254 条及公共高空坠物安全科普。'
    }
  ];

  function classify({ emergency, needsReview, recentProcedure, knownLimits }) {
    if (emergency === true) return 'urgent';
    if (needsReview === true || (recentProcedure && !knownLimits)) return 'review';
    return emergency === false && needsReview === false ? 'low' : 'pending';
  }

  function profileRisk(s) {
    const p = s?.profile || {};
    if (Array.isArray(p.focuses) && p.focuses.includes('back')) {
      if (p.backNerve === '会阴麻木、排尿排便失控或困难、双腿迅速无力') return 'urgent';
      if (p.backNerve && p.backNerve !== '均无') return 'review';
      if (p.backStage && p.backStage !== '稳定且已明确可活动范围') return 'review';
    }
    if (p.history === '近期住院或手术' && !p.familiar) return 'review';
    return null;
  }

  function level(s, day) {
    if (s?.check?.day === day && s.check.level === 'crisis') return 'crisis';
    if (s?.check?.day === day && s.check.level === 'urgent') return 'urgent';
    const pRisk = profileRisk(s);
    if (pRisk === 'urgent') return 'urgent';
    if (s?.check?.day === day && s.check.level === 'review') return 'review';
    if (pRisk === 'review') return 'review';
    if (!s?.check || s.check.day !== day) return 'pending';
    if (s.check.level === 'rest') return 'rest';
    return s.check.level === 'low' ? 'low' : 'pending';
  }

  function isMidlife(s) {
    return (s?.profile?.stage || 'senior') === 'midlife';
  }

  function countRecentLowMoodDays(s, day) {
    const daily = s?.daily || {};
    let count = 0;
    const base = new Date(day + 'T12:00:00');
    for (let i = 0; i < 7; i++) {
      const d = new Date(base);
      d.setDate(d.getDate() - i);
      const key = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
      const m = daily[key]?.mood;
      if (m === '有点闷或烦' || m === '心里难受' || m === '累了或压力大') count++;
    }
    return count;
  }

  function pickRecommendedKit(s, day, { sleepBad, focuses, lastTired }) {
    const daily = s?.daily?.[day] || {};
    const p = s?.profile || {};
    const mid = isMidlife(s);
    if (sleepBad) return 'sleepless';
    const bpList = Array.isArray(s?.body) ? s.body.filter(x => Number.isFinite(x.sys) && Number.isFinite(x.dia)) : [];
    const latestBp = bpList.at(-1);
    if (latestBp && (latestBp.sys >= 140 || latestBp.dia >= 90)) return 'bpWorry';
    if (mid) {
      if (daily.mood === '累了或压力大') return 'providerPressure';
      if (daily.mood === '心里难受') return 'noOneToTalk';
      if (daily.mood === '有点闷或烦') return 'irritable';
      if (lastTired || daily.energy === '需要多休息') return 'providerPressure';
      if (focuses.includes('stress')) return 'lostInterest';
      if (focuses.includes('chronic')) return 'bpWorry';
      if (focuses.includes('sleep')) return 'shortVideo';
      return 'lostInterest';
    }
    if (lastTired || (daily.energy === '需要多休息' && Array.isArray(daily.areas) && daily.areas.length > 0)) return 'overwork';
    if (daily.mood === '心里难受') return 'irritable';
    if (daily.mood === '有点闷或烦' || daily.mood === '累了或压力大') return 'lonely';
    if (p.social === '希望多些联系') return 'lonely';
    if (focuses.includes('chronic')) return 'bpWorry';
    if (focuses.includes('sleep')) return 'shortVideo';
    return 'sleepless';
  }

  function evaluate(s, day) {
    const lv = level(s, day);
    const p = s?.profile || {};
    const mid = isMidlife(s);
    const daily = s?.daily?.[day] || {};
    const focuses = Array.isArray(p.focuses) ? p.focuses : [];
    const lastSleep = Array.isArray(s?.sleep) ? s.sleep.findLast(x => x.d === day) : null;
    const sleepBad = (lastSleep?.quality || daily.sleep) === '睡不好';
    const lastTired = Array.isArray(s?.log) && s.log.at(-1)?.feel === '有点累';
    const lowMoodDays = countRecentLowMoodDays(s, day);
    const moodDistressed = daily.mood === '心里难受' || p.moodLong === '持续两周或明显影响生活' || lowMoodDays >= 3;
    const moodLow = daily.mood === '有点闷或烦' || daily.mood === '心里难受' || daily.mood === '累了或压力大';

    let moodTier = 'normal';
    let supportNote = '';
    if (moodDistressed) {
      moodTier = 'high';
      supportNote = mid
        ? '压力和消耗攒久了，情绪也会像腰肌劳损一样发沉。如果连续两周都提不起劲、失眠或胸口发堵，找全科/心理医生或打免费保密的 12356 聊聊，是把底盘稳住的务实做法，不用硬扛。'
        : '情绪就像感冒发烧一样也会生病。如果您连续好多天高兴不起来、睡不好、对啥都没兴趣，找医生或拨打 12356 聊聊是很正常、很勇敢的事，不用觉得不好意思。';
    } else if (moodLow) {
      moodTier = 'care';
      supportNote = mid
        ? '今天累了或压力偏大，别再给自己加新指标。先在下面卸担树洞吐口气，或者跟着做 2 分钟慢呼吸，把紧绷的肩膀放下来。'
        : '今天心里有点闷或难受，咱不跟身体硬较劲。先歇口气，试试做一轮「2 分钟慢呼吸」，或者给信任的老友、孩子说说话。';
    } else if (focuses.includes('mood') || focuses.includes('stress') || p.social === '希望多些联系') {
      moodTier = 'warm';
      supportNote = mid
        ? '忙完一天，记得至少留 5 分钟完全归自己——不看消息、不算账，歇口气再接着走。'
        : '今天记得也照顾一下自己的好心情，晒晒太阳或跟亲友问个好都很管用。';
    }

    if (lv !== 'low') {
      const isRest = lv === 'rest';
      return {
        level: lv,
        stage: mid ? 'midlife' : 'senior',
        moves: [],
        mindTasks: isRest ? [MIND_TASKS[0]] : [],
        lifeTasks: [],
        reasons: isRest ? [mid ? '今天选了休息，不安排运动，把时间留给喘口气和放空。' : '您今天选了好好休息，今天只留舒心不催您锻炼。'] : [],
        totalMinutes: 0,
        moodTier,
        supportNote,
        recommendedKitId: isRest ? pickRecommendedKit(s, day, { sleepBad, focuses, lastTired }) : null,
        sources: SOURCES,
        sourceDate: SOURCE_DATE
      };
    }

    const reasons = [];
    const lightMode = s.mode?.day === day && s.mode.light;

    // 1. 判定坐姿要求与理由
    let seatedOnly = false;
    if (daily.ability === '只适合坐姿') {
      seatedOnly = true;
      reasons.push('今天选了只适合坐着动一动，全部安排稳当的坐姿动作。');
    } else if (p.mobility && p.mobility !== '独立行走') {
      seatedOnly = true;
      reasons.push('平时走路需要扶着或坐着更稳当，所以安排全坐姿动作，安全第一。');
    } else if (p.fall && p.fall !== '没有') {
      seatedOnly = true;
      reasons.push('档案里记着近一年摔倒过，为了防滑防跌，只安排坐姿动作。');
    } else if (p.meds === '可能影响平衡或血糖') {
      seatedOnly = true;
      reasons.push('用药可能影响平衡或血糖，全部换成坐稳就能做的动作。');
    } else if (p.chronic === '有稳定慢性病' && !p.familiar) {
      seatedOnly = true;
      reasons.push('慢性病的活动范围还没彻底核清，先稳妥安排坐姿动作。');
    } else if (focuses.includes('knee') && p.style !== 'walk') {
      seatedOnly = true;
      reasons.push('勾选了“护膝稳步”，今天重点安排坐姿动作，少给膝盖添负担。');
    }

    // 2. 判定时长减量与理由
    let budget = Number(p.time) || 6;
    if (![2, 4, 6, 10, 15].includes(budget)) budget = Math.min(15, Math.max(2, Math.round(budget)));
    let capped = budget;

    if (lightMode) {
      capped = Math.min(capped, 2);
      reasons.push('已切到「今日轻一点」，动作时间减到最多 2 分钟，不给自己添累。');
    } else {
      if (daily.energy === '需要多休息') {
        capped = Math.min(capped, 4);
        reasons.push('今天精力偏低想多歇会，不硬撑，把总时长降到最多 4 分钟。');
      }
      if (sleepBad) {
        capped = Math.min(capped, 4);
        reasons.push('昨晚没睡踏实，今天减点量（最多 4 分钟），动一动松松筋骨就好。');
      }
      if (moodLow) {
        capped = Math.min(capped, 4);
        reasons.push('今天心情偏沉或压力大，减少运动量，把时间和力气留给顺顺气、松松劲。');
      }
      if (lastTired) {
        capped = Math.min(capped, 4);
        reasons.push('上次练完觉得有点累，今天少安排一点，舒服解乏最重要。');
      }
      if (seatedOnly && capped > 6) {
        capped = 6;
      }
    }

    // 3. 部位与避开排除
    const excluded = new Set(Array.isArray(p.avoid) ? p.avoid : []);
    const activeAreas = Array.isArray(daily.areas) ? daily.areas : [];
    const excludedLabels = [];
    for (const areaKey of activeAreas) {
      if (AREAS[areaKey]) excludedLabels.push(AREAS[areaKey].label);
    }
    if (excludedLabels.length) {
      reasons.push('今天选了' + excludedLabels.join('、') + '，已自动避开拉扯这些部位的动作。');
    }
    if (focuses.includes('back')) {
      reasons.push('因为重点护腰护背，已自动避开对腰部有压力的动作。');
    }

    const allowed = MOVES.filter(m => {
      if (seatedOnly && !m.seated) return false;
      if (excluded.has(m.n)) return false;
      if (activeAreas.some(a => m.excludeOn.includes(a))) return false;
      if (focuses.includes('back') && m.excludeOn.includes('back')) return false;
      return true;
    });

    // 排序：心情差/高压优先扩胸/展背等舒缓动作；中年优先解乏实用动作；老年保持温和熟悉顺序
    const sorted = [...allowed].sort((a, b) => {
      if (moodLow) {
        const ac = a.id === 'chest' ? 2 : (a.calmFriendly ? 1 : 0);
        const bc = b.id === 'chest' ? 2 : (b.calmFriendly ? 1 : 0);
        if (ac !== bc) return bc - ac;
      }
      if (mid) {
        const am = a.midlifePriority ? 1 : 0;
        const bm = b.midlifePriority ? 1 : 0;
        if (am !== bm) return bm - am;
      } else {
        // 银发模式优先传统熟悉动作，不把 10 分钟快慢走排到最前面
        const as = a.id === 'briskWalk' || a.id === 'wallPush' ? 0 : 1;
        const bs = b.id === 'briskWalk' || b.id === 'wallPush' ? 0 : 1;
        if (as !== bs) return bs - as;
      }
      const ap = a.style === p.style ? 1 : 0;
      const bp = b.style === p.style ? 1 : 0;
      return bp - ap;
    });

    const selectedMoves = [];
    let leftBudget = capped;
    for (const m of sorted) {
      if (leftBudget <= 0) break;
      // 10 分钟快慢走若预算不足 5 分钟不强拆成 2 分钟
      if (m.id === 'briskWalk' && leftBudget < 5) continue;
      const minutes = Math.min(m.m, leftBudget);
      if (minutes < 1) continue;
      selectedMoves.push({ ...m, m: minutes });
      leftBudget -= minutes;
      if (lightMode && selectedMoves.length >= 1) break;
      if (selectedMoves.length >= 2) break;
    }

    if (!reasons.length && selectedMoves.length) {
      reasons.push('今天状态和平常差不多，花 ' + selectedMoves.reduce((n, x) => n + x.m, 0) + ' 分钟松松筋骨、把气顺过来就好。');
    }

    // 4. 舒心小事（中年模式只保留 2 分钟慢呼吸，避免“听戏曲/晒太阳”违和感，其余留给专属微留白模块）
    const mindList = [];
    if (mid) {
      mindList.push(MIND_TASKS[0]); // 2 分钟慢呼吸放松
    } else {
      if (moodLow || focuses.includes('mood') || moodTier === 'high' || (s.mode?.day === day && s.mode.breath)) {
        mindList.push(MIND_TASKS[0]);
      }
      const daySeed = Number(day.slice(-2)) || 1;
      const altMind = MIND_TASKS.filter(t => !mindList.some(x => x.id === t.id));
      const pickAlt = altMind[daySeed % altMind.length];
      if (pickAlt && !lightMode) mindList.push(pickAlt);
      if (!mindList.length) mindList.push(MIND_TASKS[0]);
    }

    // 5. 按关注主题匹配的居家/日常小事（至多 2 件）
    const lifeList = [];
    for (const f of focuses) {
      if (LIFE_TASKS[f] && lifeList.length < (lightMode ? 1 : 2)) {
        lifeList.push(LIFE_TASKS[f]);
      }
    }
    if (sleepBad && !lifeList.some(x => x.n === LIFE_TASKS.sleep.n) && lifeList.length < 2) {
      lifeList.push(LIFE_TASKS.sleep);
    }

    return {
      level: 'low',
      stage: mid ? 'midlife' : 'senior',
      moves: selectedMoves,
      mindTasks: mindList,
      lifeTasks: lifeList,
      reasons: [...new Set(reasons)],
      totalMinutes: selectedMoves.reduce((n, x) => n + x.m, 0),
      moodTier,
      supportNote,
      recommendedKitId: pickRecommendedKit(s, day, { sleepBad, focuses, lastTired }),
      sources: SOURCES,
      sourceDate: SOURCE_DATE
    };
  }

  return {
    SOURCES,
    SOURCE_DATE,
    URGENT_SIGNS,
    URGENT_HELP,
    REVIEW_SIGNS,
    CRISIS_HELP,
    AREAS,
    FOCUSES,
    MOVES,
    MIND_TASKS,
    LIFE_TASKS,
    UNLOAD_TAGS,
    ME_TIME_IDEAS,
    COMFORT_KITS,
    HOME_GUIDES,
    MIDLIFE_GUIDES,
    classify,
    profileRisk,
    level,
    evaluate
  };
})();
