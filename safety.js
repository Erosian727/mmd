'use strict';
const Safety = (() => {
  const SOURCE_DATE = '2026-12-04';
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
    { id: 'back', label: '护腰护背', desc: '减少久坐憋腰，多给腰背留缓冲' },
    { id: 'knee', label: '护膝稳步', desc: '优先坐姿或稳当扶椅，不伤膝盖' },
    { id: 'sleep', label: '助眠调作息', desc: '晚上睡前少看手机，帮生物钟稳下来' },
    { id: 'chronic', label: '稳压控脂慢病', desc: '按时量血压、餐桌加青菜、提醒复查' },
    { id: 'mood', label: '舒心解闷', desc: '每天配一件慢呼吸或联系亲友的舒心小事' }
  ];

  const MOVES = [
    {
      id: 'hand', n: '十指张开握拳操', m: 2, seated: true, style: 'flex', excludeOn: ['hand'],
      how: ['稳稳坐好，双手抬到胸前，十根手指慢慢用力张到最大。', '再轻轻握成空拳停 2 秒，一松一紧反复做。'],
      feel: '手掌和手指头微微发热、灵活起来就行。',
      stop: '手腕或指关节刺痛、发麻时马上停下。'
    },
    {
      id: 'shoulder', n: '坐着轻轻转肩膀', m: 2, seated: true, style: 'flex', excludeOn: ['shoulder'],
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
      id: 'chest', n: '坐着扩胸深呼吸', m: 2, seated: true, style: 'flex', excludeOn: [], calmFriendly: true,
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
    back: {
      n: '久坐半小时起来缓一缓', m: 1, kind: 'life',
      how: ['看电视或坐着超过半小时，扶着椅子慢慢站起来。', '站直歇半分钟、接杯水，别猛地弯腰拿重东西。'],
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
      how: ['到点就把手机放远一点，调暗屋里灯光。', '可以泡泡脚或闭眼养养神，明早尽量按固定点起床。'],
      feel: '眼睛和脑子早早静下来，更容易睡踏实。',
      stop: '躺床上半小时还睡不着别硬躺，起来坐会喝口温水再睡。'
    },
    chronic: {
      n: '安静坐 5 分钟量一次血压', m: 1, kind: 'life',
      how: ['找个稳当时候先坐着歇 5 分钟不说话，袖带和心脏齐平。', '量好后顺手记在软件的「记录」页里，做饭这顿多夹份青菜。'],
      feel: '心里有数，吃饭也爽口不油腻。',
      stop: '血压突然高过 180/120 或伴着头晕胸闷，先歇着复测并联系医生。'
    }
  };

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

  function countRecentLowMoodDays(s, day) {
    const daily = s?.daily || {};
    let count = 0;
    const base = new Date(day + 'T12:00:00');
    for (let i = 0; i < 7; i++) {
      const d = new Date(base);
      d.setDate(d.getDate() - i);
      const key = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
      const m = daily[key]?.mood;
      if (m === '有点闷或烦' || m === '心里难受') count++;
    }
    return count;
  }

  function evaluate(s, day) {
    const lv = level(s, day);
    const p = s?.profile || {};
    const daily = s?.daily?.[day] || {};
    const lowMoodDays = countRecentLowMoodDays(s, day);
    const moodDistressed = daily.mood === '心里难受' || p.moodLong === '持续两周或明显影响生活' || lowMoodDays >= 3;
    const moodLow = daily.mood === '有点闷或烦' || daily.mood === '心里难受';

    let moodTier = 'normal';
    let supportNote = '';
    if (moodDistressed) {
      moodTier = 'high';
      supportNote =
        '情绪就像感冒发烧一样也会生病。如果您连续好多天高兴不起来、睡不好、对啥都没兴趣，找医生或拨打 12356 聊聊是很正常、很勇敢的事，不用觉得不好意思。';
    } else if (moodLow) {
      moodTier = 'care';
      supportNote =
        '今天心里有点闷或难受，咱不跟身体硬较劲。先歇口气，试试做一轮「2 分钟慢呼吸」，或者给信任的老友、孩子说说话。';
    } else if ((p.focuses || []).includes('mood') || p.social === '希望多些联系') {
      moodTier = 'warm';
      supportNote = '今天记得也照顾一下自己的好心情，晒晒太阳或跟亲友问个好都很管用。';
    }

    if (lv !== 'low') {
      return {
        level: lv,
        moves: [],
        mindTasks: [],
        lifeTasks: [],
        reasons: lv === 'rest' ? ['您今天选了好好休息，今天只留舒心不催您锻炼。'] : [],
        totalMinutes: 0,
        moodTier,
        supportNote,
        sources: SOURCES,
        sourceDate: SOURCE_DATE
      };
    }

    const reasons = [];
    const lastSleep = Array.isArray(s.sleep) ? s.sleep.findLast(x => x.d === day) : null;
    const sleepBad = (lastSleep?.quality || daily.sleep) === '睡不好';
    const lastTired = Array.isArray(s.log) && s.log.at(-1)?.feel === '有点累';
    const lightMode = s.mode?.day === day && s.mode.light;
    const focuses = Array.isArray(p.focuses) ? p.focuses : [];

    // 1. 判定坐姿要求与理由
    let seatedOnly = false;
    if (daily.ability === '只适合坐姿') {
      seatedOnly = true;
      reasons.push('您今天选了只适合坐着动一动，所以全部安排稳当的坐姿动作。');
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
      reasons.push('您勾选了“护膝稳步”，今天重点安排坐姿动作，少给膝盖添负担。');
    }

    // 2. 判定时长减量与理由
    let budget = Number(p.time) || 6;
    if (![2, 4, 6, 10].includes(budget)) budget = Math.min(10, Math.max(2, Math.round(budget)));
    let capped = budget;

    if (lightMode) {
      capped = Math.min(capped, 2);
      reasons.push('您切到了「今日轻一点」，动作时间减到最多 2 分钟，不累人。');
    } else {
      if (daily.energy === '需要多休息') {
        capped = Math.min(capped, 4);
        reasons.push('今天精力一般想多歇会，咱不硬撑，把总时长降到最多 4 分钟。');
      }
      if (sleepBad) {
        capped = Math.min(capped, 4);
        reasons.push('昨晚没睡踏实，今天减点量（最多 4 分钟），动一动舒展一下就好。');
      }
      if (moodLow) {
        capped = Math.min(capped, 4);
        reasons.push('今天心情有点沉或闷，减少运动量，把时间和力气留给顺顺气、舒舒心。');
      }
      if (lastTired) {
        capped = Math.min(capped, 4);
        reasons.push('上次练完觉得有点累，今天帮您少安排一点，舒服最重要。');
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
      reasons.push('您今天说' + excludedLabels.join('、') + '，已经自动避开拉扯这些部位的动作。');
    }
    if (focuses.includes('back')) {
      reasons.push('因为您重点想护腰护背，已自动避开对腰部有压力的动作。');
    }

    const allowed = MOVES.filter(m => {
      if (seatedOnly && !m.seated) return false;
      if (excluded.has(m.n)) return false;
      if (activeAreas.some(a => m.excludeOn.includes(a))) return false;
      if (focuses.includes('back') && m.excludeOn.includes('back')) return false;
      return true;
    });

    // 排序：心情不好优先“坐着扩胸深呼吸”；否则按偏好风格
    const sorted = [...allowed].sort((a, b) => {
      if (moodLow) {
        const ac = a.calmFriendly ? 1 : 0;
        const bc = b.calmFriendly ? 1 : 0;
        if (ac !== bc) return bc - ac;
      }
      const ap = a.style === p.style ? 1 : 0;
      const bp = b.style === p.style ? 1 : 0;
      return bp - ap;
    });

    const selectedMoves = [];
    let leftBudget = capped;
    for (const m of sorted) {
      if (leftBudget <= 0) break;
      const minutes = Math.min(m.m, leftBudget);
      if (minutes < 1) continue;
      selectedMoves.push({ ...m, m: minutes });
      leftBudget -= minutes;
      if (lightMode && selectedMoves.length >= 1) break;
    }

    if (!reasons.length && selectedMoves.length) {
      reasons.push('今天身体和平常一样，按您选的节奏稳稳动 ' + selectedMoves.reduce((n, x) => n + x.m, 0) + ' 分钟就好。');
    }

    // 4. 舒心小事（每日必配 1-2 件，心情不佳优先慢呼吸）
    const mindList = [];
    if (moodLow || focuses.includes('mood') || moodTier === 'high') {
      mindList.push(MIND_TASKS[0]); // 2 分钟慢呼吸放松
    }
    const daySeed = Number(day.slice(-2)) || 1;
    const altMind = MIND_TASKS.filter(t => !mindList.some(x => x.id === t.id));
    const pickAlt = altMind[daySeed % altMind.length];
    if (pickAlt && !lightMode) mindList.push(pickAlt);
    if (!mindList.length) mindList.push(MIND_TASKS[0]);

    // 5. 按关注主题匹配的居家生活小事（至多 2 件）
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
      moves: selectedMoves,
      mindTasks: mindList,
      lifeTasks: lifeList,
      reasons: [...new Set(reasons)],
      totalMinutes: selectedMoves.reduce((n, x) => n + x.m, 0),
      moodTier,
      supportNote,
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
    classify,
    profileRisk,
    level,
    evaluate
  };
})();
