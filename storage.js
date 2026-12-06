'use strict';
const Storage = (() => {
  const STORAGE_KEY = 'mmd1';
  const SCHEMA_VERSION = 2;
  const VALID_FOCUSES = ['back', 'neck', 'knee', 'sleep', 'chronic', 'mood', 'stress'];
  const VALID_STAGES = ['midlife', 'senior'];
  const VALID_THEMES = ['auto', 'light', 'dark'];
  const VALID_VOICES = ['平实', '温暖', '轻松幽默', '普通'];
  const VALID_QUALITIES = ['睡得好', '一般', '睡不好'];
  const VALID_FEELS = ['轻松', '刚好', '有点累'];
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
  const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

  function ymd(d = new Date()) {
    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, '0'),
      String(d.getDate()).padStart(2, '0')
    ].join('-');
  }

  function defaults() {
    return {
      version: SCHEMA_VERSION,
      dd: '',
      profile: {
        stage: 'midlife',
        age: '',
        mobility: '独立行走',
        fall: '没有',
        chronic: '无已知相关疾病',
        history: '无近期变化',
        meds: '未被告知有影响',
        familiar: false,
        lvl: 0,
        style: 'flex',
        time: 6,
        focuses: [],
        backNerve: '均无',
        backStage: '稳定且已明确可活动范围',
        followDate: '',
        avoid: [],
        goal: '',
        moodLong: '偶尔',
        social: '经常联系',
        updatedDay: ''
      },
      check: null,
      daily: {},
      mode: null,
      log: [],
      mindLog: [],
      journal: [],
      body: [],
      sleep: [],
      timers: {},
      phoneEnd: null,
      drafts: {},
      prefs: {
        largeText: false,
        voice: '平实',
        speak: false,
        reduceMotion: false,
        theme: 'auto'
      }
    };
  }

  function isPlainObject(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }

  function cleanString(v, maxLen = 180) {
    return typeof v === 'string' ? v.trim().slice(0, maxLen) : '';
  }

  function mapLegacyMoveName(name) {
    const map = {
      '手指关节操': '十指张开握拳操',
      '肩部画圈': '坐着轻轻转肩膀',
      '脚踝画圈': '坐着轻轻转脚踝',
      '慢步走': '平地慢慢散散步'
    };
    return map[name] || name;
  }

  function mapDailyMood(mood) {
    if (mood === '大致平稳' || mood === '挺舒心') return '挺舒心';
    if (mood === '累了或压力大' || mood === '累了 / 压力大') return '累了或压力大';
    if (mood === '有点低落或紧张' || mood === '有点闷或烦') return '有点闷或烦';
    if (mood === '困扰明显' || mood === '心里难受' || mood === '心里难受 / 撑不住') return '心里难受';
    return cleanString(mood, 30);
  }

  function sanitizeJournalList(list) {
    if (!Array.isArray(list)) return [];
    const out = [];
    for (const item of list) {
      if (!isPlainObject(item) || !DATE_RE.test(item.d || '')) continue;
      const text = cleanString(item.text, 240);
      const tag = cleanString(item.tag, 24);
      if (!text && !tag) continue;
      out.push({
        id: cleanString(item.id, 36) || `${item.d}-${out.length + 1}`,
        d: item.d,
        tag,
        text
      });
    }
    return out.slice(-60);
  }

  function mapDailyAbility(ability) {
    if (ability === '和平常一样' || ability === '今天想休息' || ability === '只适合坐姿') return ability;
    return cleanString(ability, 30);
  }

  function sanitizeLogList(list) {
    if (!Array.isArray(list)) return [];
    const out = [];
    for (const item of list) {
      if (!isPlainObject(item) || !DATE_RE.test(item.d || '')) continue;
      const min = Number(item.min);
      if (!Number.isFinite(min) || min <= 0 || min > 240) continue;
      const feel = VALID_FEELS.includes(item.feel) ? item.feel : '刚好';
      const tasks = Array.isArray(item.tasks)
        ? item.tasks.filter(t => typeof t === 'string' && t.trim()).map(t => mapLegacyMoveName(t.trim())).slice(0, 12)
        : [];
      out.push({ d: item.d, min: Math.round(min), feel, tasks });
    }
    return out;
  }

  function sanitizeMindLog(mindList, legacyLifeList) {
    const out = [];
    const seen = new Set();
    const pushItem = (d, name, kind, feel) => {
      if (!DATE_RE.test(d || '') || !name) return;
      const key = `${d}|${name}`;
      if (seen.has(key)) return;
      seen.add(key);
      const entry = { d, name, kind: kind === 'life' ? 'life' : 'mind' };
      if (feel && VALID_FEELS.includes(feel)) entry.feel = feel;
      out.push(entry);
    };
    if (Array.isArray(mindList)) {
      for (const item of mindList) {
        if (!isPlainObject(item)) continue;
        pushItem(item.d, cleanString(item.name, 60), item.kind, item.feel);
      }
    }
    if (Array.isArray(legacyLifeList)) {
      for (const item of legacyLifeList) {
        if (!isPlainObject(item)) continue;
        pushItem(item.d, cleanString(item.n || item.name, 60), 'life');
      }
    }
    return out;
  }

  function sanitizeBodyList(list) {
    if (!Array.isArray(list)) return [];
    const out = [];
    for (const item of list) {
      if (!isPlainObject(item) || !DATE_RE.test(item.d || '')) continue;
      const row = { d: item.d };
      const w = Number(item.w);
      const hr = Number(item.hr);
      const sys = Number(item.sys);
      const dia = Number(item.dia);
      if (Number.isFinite(w) && w >= 20 && w <= 250) row.w = Math.round(w * 100) / 100;
      if (Number.isInteger(hr) && hr >= 30 && hr <= 220) row.hr = hr;
      if (Number.isInteger(sys) && Number.isInteger(dia) && sys >= 60 && sys <= 260 && dia >= 30 && dia <= 160 && sys > dia) {
        row.sys = sys;
        row.dia = dia;
      }
      if ('w' in row || 'hr' in row || 'sys' in row) out.push(row);
    }
    return out;
  }

  function sanitizeSleepList(list) {
    if (!Array.isArray(list)) return [];
    const out = [];
    for (const item of list) {
      if (!isPlainObject(item) || !DATE_RE.test(item.d || '')) continue;
      if (!TIME_RE.test(item.bed || '') || !TIME_RE.test(item.wake || '')) continue;
      const quality = VALID_QUALITIES.includes(item.quality) ? item.quality : '一般';
      out.push({ d: item.d, bed: item.bed, wake: item.wake, quality });
    }
    return out;
  }

  function sanitizeDailyMap(rawDaily) {
    if (!isPlainObject(rawDaily)) return {};
    const out = {};
    for (const [day, val] of Object.entries(rawDaily)) {
      if (UNSAFE_KEYS.has(day) || !DATE_RE.test(day) || !isPlainObject(val)) continue;
      const areas = Array.isArray(val.areas)
        ? [...new Set(val.areas.filter(a => ['hand', 'shoulder', 'knee', 'back'].includes(a)))]
        : [];
      out[day] = {
        energy: cleanString(val.energy, 20),
        mood: mapDailyMood(val.mood),
        ability: mapDailyAbility(val.ability),
        sleep: VALID_QUALITIES.includes(val.sleep) ? val.sleep : '',
        pain: cleanString(val.pain, 30),
        areas,
        detail: cleanString(val.detail, 180)
      };
    }
    return out;
  }

  function migrate(rawObj, today = ymd()) {
    const base = defaults();
    if (!isPlainObject(rawObj)) return base;

    const p = isPlainObject(rawObj.profile) ? rawObj.profile : {};
    const ma = isPlainObject(rawObj.monthly?.answers) ? rawObj.monthly.answers : {};
    const focuses = new Set(Array.isArray(p.focuses) ? p.focuses.filter(f => VALID_FOCUSES.includes(f)) : []);

    if (rawObj.scene?.id === 'back') focuses.add('back');
    if (rawObj.scene?.id === 'commute') focuses.add('chronic');
    if (p.goal === '作息规律' || ma.goal === '作息规律') focuses.add('sleep');
    if (p.goal === '心情与联系' || ma.goal === '心情与联系') focuses.add('mood');
    if ((p.chronic || ma.chronic) === '有稳定慢性病') focuses.add('chronic');

    const legacyAvoid = Array.isArray(p.avoid) ? p.avoid : (Array.isArray(rawObj.avoid) ? rawObj.avoid : []);
    const avoid = [...new Set(legacyAvoid.filter(x => typeof x === 'string' && x.trim()).map(x => mapLegacyMoveName(x.trim())))];

    const timeVal = Number(p.time ?? rawObj.time ?? ma.minutes);
    const time = [2, 4, 6, 10, 15].includes(timeVal) ? timeVal : (timeVal >= 1 && timeVal <= 15 ? Math.round(timeVal) : base.profile.time);

    let backNerve = cleanString(p.backNerve, 60) || base.profile.backNerve;
    let backStage = cleanString(p.backStage, 60) || base.profile.backStage;
    let followDate = DATE_RE.test(p.followDate || '') ? p.followDate : '';
    let goal = cleanString(p.goal || ma.goal, 80);

    if (rawObj.scene?.id === 'back' && isPlainObject(rawObj.scene.values)) {
      const sv = rawObj.scene.values;
      if (sv.nerve && sv.nerve !== '请选择实际情况') {
        backNerve = sv.nerve.includes('会阴') ? '会阴麻木、排尿排便失控或困难、双腿迅速无力'
          : sv.nerve.includes('放射痛') ? '新发放射痛、麻木或肌力下降' : '均无';
      }
      if (sv.stage) backStage = cleanString(sv.stage, 60);
      if (!goal && sv.goal) goal = cleanString(sv.goal, 80);
    }
    if (rawObj.scene?.id === 'commute' && isPlainObject(rawObj.scene.values)) {
      const sv = rawObj.scene.values;
      if (DATE_RE.test(sv.follow || '')) followDate = sv.follow;
      if (!goal && sv.goal) goal = cleanString(sv.goal, 80);
    }

    const rawAge = cleanString(p.age || ma.age, 30);
    const inferredStage = VALID_STAGES.includes(p.stage)
      ? p.stage
      : (rawAge === '65至79岁' || rawAge === '80岁及以上' || p.mobility === '需要扶持或坐姿活动' || p.fall === '有跌倒')
        ? 'senior'
        : (rawAge === '50岁以下' || rawAge === '50至64岁')
          ? 'midlife'
          : 'senior';

    base.profile = {
      stage: inferredStage,
      age: rawAge,
      mobility: cleanString(p.mobility || ma.mobility, 30) || '独立行走',
      fall: cleanString(p.fall || ma.fall, 20) || '没有',
      chronic: cleanString(p.chronic || ma.chronic, 30) || '无已知相关疾病',
      history: cleanString(p.history || ma.history, 30) || '无近期变化',
      meds: cleanString(p.meds || ma.meds, 30) || '未被告知有影响',
      familiar: typeof p.familiar === 'boolean' ? p.familiar : (ma.limits === '清楚'),
      lvl: Number.isFinite(Number(p.lvl ?? rawObj.lvl)) ? Number(p.lvl ?? rawObj.lvl) : (ma.lvl === '有规律活动' ? 1 : 0),
      style: (p.style === 'walk' || rawObj.style === 'walk' || ma.style === '走路') ? 'walk' : 'flex',
      time,
      focuses: [...focuses],
      backNerve,
      backStage,
      followDate,
      avoid,
      goal,
      moodLong: cleanString(p.moodLong || ma.impact, 30) || '偶尔',
      social: cleanString(p.social || ma.social, 30) || '经常联系',
      updatedDay: cleanString(p.updatedDay || rawObj.monthly?.day, 20)
    };

    base.dd = cleanString(rawObj.dd, 20);
    base.log = sanitizeLogList(rawObj.log);
    base.mindLog = sanitizeMindLog(rawObj.mindLog, rawObj.lifeLog);
    base.journal = sanitizeJournalList(rawObj.journal);
    base.body = sanitizeBodyList(rawObj.body);
    base.sleep = sanitizeSleepList(rawObj.sleep);
    base.daily = sanitizeDailyMap(rawObj.daily);

    // 保留高风险或当天有效且新版已通过的核查，绝不降级拦截状态
    if (isPlainObject(rawObj.check) && DATE_RE.test(rawObj.check.day || '')) {
      const lv = rawObj.check.level;
      if (rawObj.check.day === today) {
        if (['urgent', 'review', 'crisis', 'rest'].includes(lv)) {
          base.check = { day: today, level: lv, screen: 3 };
        } else if (lv === 'low' && rawObj.check.screen === 3) {
          base.check = { day: today, level: 'low', screen: 3 };
        }
      }
    }

    if (isPlainObject(rawObj.mode) && rawObj.mode.day === today) {
      base.mode = {
        day: today,
        light: Boolean(rawObj.mode.light),
        breath: Boolean(rawObj.mode.breath)
      };
    }

    if (isPlainObject(rawObj.timers)) {
      const timers = {};
      for (const [k, t] of Object.entries(rawObj.timers)) {
        if (UNSAFE_KEYS.has(k) || !isPlainObject(t)) continue;
        if (t.day === today && Number.isFinite(t.total) && t.total > 0 && Number.isFinite(t.used) && t.used >= 0) {
          timers[mapLegacyMoveName(k)] = {
            day: today,
            total: t.total,
            used: t.used,
            started: Number.isFinite(t.started) ? t.started : null
          };
        }
      }
      base.timers = timers;
    }

    if (base.dd === today && Number.isFinite(Number(rawObj.phoneEnd)) && Number(rawObj.phoneEnd) > 0) {
      base.phoneEnd = Number(rawObj.phoneEnd);
    }

    if (isPlainObject(rawObj.drafts?.profile)) {
      const dp = rawObj.drafts.profile;
      base.drafts = {
        profile: {
          step: Number.isInteger(dp.step) && dp.step >= 0 ? dp.step : 0,
          answers: isPlainObject(dp.answers) ? { ...dp.answers } : {}
        }
      };
    }

    const pr = isPlainObject(rawObj.prefs) ? rawObj.prefs : {};
    const rawVoice = pr.voice ?? rawObj.voice;
    base.prefs = {
      largeText: Boolean(pr.largeText ?? rawObj.largeText),
      voice: VALID_VOICES.includes(rawVoice) ? rawVoice : (inferredStage === 'midlife' ? '平实' : '温暖'),
      speak: Boolean(pr.speak),
      reduceMotion: Boolean(pr.reduceMotion),
      theme: VALID_THEMES.includes(pr.theme) ? pr.theme : 'auto'
    };

    return base;
  }

  function hasUnsafeKey(obj) {
    if (!obj || typeof obj !== 'object') return false;
    for (const k of Object.keys(obj)) {
      if (UNSAFE_KEYS.has(k)) return true;
      if (hasUnsafeKey(obj[k])) return true;
    }
    return false;
  }

  function validateImport(jsonText, today = ymd()) {
    if (typeof jsonText !== 'string' || !jsonText.trim()) {
      return { ok: false, error: '文件是空的，请重新选一份慢慢动的备份文件。' };
    }
    if (jsonText.length > 512000) {
      return { ok: false, error: '这个文件太大了，不是慢慢动的健康备份。' };
    }
    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      return { ok: false, error: '文件格式不对，打不开。请确认选的是之前导出的 .json 备份文件。' };
    }
    if (!isPlainObject(parsed) || hasUnsafeKey(parsed)) {
      return { ok: false, error: '这份文件结构不符合慢慢动格式，无法导入。' };
    }
    const looksLikeMmd = ['log', 'body', 'sleep', 'profile', 'daily', 'mindLog', 'lifeLog', 'version'].some(k => k in parsed);
    if (!looksLikeMmd) {
      return { ok: false, error: '这份文件里找不到慢慢动的健康记录。' };
    }

    // 严格核查数组类型，防止无关 JSON 混入
    for (const key of ['log', 'body', 'sleep', 'mindLog', 'lifeLog', 'journal']) {
      if (key in parsed && !Array.isArray(parsed[key])) {
        return { ok: false, error: '备份里的记录格式有损坏，已阻止导入，原来的数据没有动。' };
      }
    }
    if (Array.isArray(parsed.body)) {
      for (const b of parsed.body) {
        if (!isPlainObject(b) || !DATE_RE.test(b.d || '')) {
          return { ok: false, error: '身体数据里有日期格式不对的条目，已取消导入。' };
        }
        if ('sys' in b || 'dia' in b) {
          const sys = Number(b.sys), dia = Number(b.dia);
          if (!Number.isInteger(sys) || !Number.isInteger(dia) || sys <= dia || sys < 60 || sys > 260 || dia < 30 || dia > 160) {
            return { ok: false, error: '备份里的血压数字超出合理范围，已取消导入。' };
          }
        }
      }
    }

    const migrated = migrate(parsed, today);
    // 导入历史备份时，不把旧的“今日安全核查”带过来，确保当天的安全确认重新走一遍
    migrated.check = null;
    migrated.dd = today;
    return { ok: true, state: migrated };
  }

  function shiftDay(baseDay, delta) {
    const d = new Date(baseDay + 'T12:00:00');
    d.setDate(d.getDate() + delta);
    return ymd(d);
  }

  function demoState(today = ymd(), stage = 'midlife') {
    const d1 = shiftDay(today, -5);
    const d2 = shiftDay(today, -4);
    const d3 = shiftDay(today, -3);
    const d4 = shiftDay(today, -2);
    const d5 = shiftDay(today, -1);
    const st = defaults();
    st.dd = today;

    if (stage === 'senior') {
      st.profile = {
        ...st.profile,
        stage: 'senior',
        age: '65至79岁',
        mobility: '独立行走',
        fall: '没有',
        chronic: '有稳定慢性病',
        history: '无近期变化',
        meds: '未被告知有影响',
        familiar: true,
        lvl: 1,
        style: 'flex',
        time: 6,
        focuses: ['back', 'sleep', 'chronic', 'mood'],
        backNerve: '均无',
        backStage: '稳定且已明确可活动范围',
        followDate: shiftDay(today, 14),
        avoid: [],
        goal: '每天睡前半小时放下手机，轻松动几分钟',
        moodLong: '偶尔',
        social: '经常联系',
        updatedDay: shiftDay(today, -10)
      };
      st.prefs.voice = '温暖';
      st.check = { day: today, level: 'low', screen: 3 };
      st.daily = {
        [d1]: { energy: '有精神', mood: '挺舒心', ability: '和平常一样', sleep: '睡得好', areas: [], detail: '' },
        [d2]: { energy: '一般', mood: '挺舒心', ability: '和平常一样', sleep: '一般', areas: [], detail: '' },
        [d3]: { energy: '一般', mood: '有点闷或烦', ability: '和平常一样', sleep: '睡不好', areas: ['back'], detail: '' },
        [d4]: { energy: '一般', mood: '有点闷或烦', ability: '只适合坐姿', sleep: '一般', areas: [], detail: '' },
        [d5]: { energy: '一般', mood: '挺舒心', ability: '和平常一样', sleep: '睡得好', areas: [], detail: '' },
        [today]: { energy: '一般', mood: '挺舒心', ability: '和平常一样', sleep: '一般', areas: [], detail: '' }
      };
      st.log = [
        { d: d1, min: 4, feel: '轻松', tasks: ['十指张开握拳操', '坐着扩胸深呼吸'] },
        { d: d2, min: 4, feel: '刚好', tasks: ['坐着轻轻转肩膀', '坐着伸腿勾脚尖'] },
        { d: d4, min: 2, feel: '刚好', tasks: ['坐着扩胸深呼吸'] },
        { d: d5, min: 6, feel: '轻松', tasks: ['十指张开握拳操', '扶椅轻轻踮脚尖'] }
      ];
      st.mindLog = [
        { d: d1, name: '去阳台晒 5 分钟太阳', kind: 'mind' },
        { d: d3, name: '2 分钟慢呼吸放松', kind: 'mind' },
        { d: d5, name: '睡前半小时放下手机', kind: 'life' }
      ];
      st.body = [
        { d: d1, w: 63.6, hr: 74, sys: 138, dia: 85 },
        { d: d3, w: 63.4, hr: 72, sys: 134, dia: 82 },
        { d: d5, w: 63.1, hr: 70, sys: 128, dia: 78 }
      ];
      st.sleep = [
        { d: d3, bed: '23:20', wake: '05:40', quality: '睡不好' },
        { d: d5, bed: '22:15', wake: '06:20', quality: '睡得好' }
      ];
      return st;
    }

    // 默认示范：53 岁扛家减压示例
    st.profile = {
      ...st.profile,
      stage: 'midlife',
      age: '50至64岁',
      mobility: '独立行走',
      fall: '没有',
      chronic: '有稳定慢性病',
      history: '无近期变化',
      meds: '未被告知有影响',
      familiar: true,
      lvl: 1,
      style: 'walk',
      time: 10,
      focuses: ['stress', 'neck', 'back', 'sleep', 'chronic'],
      backNerve: '均无',
      backStage: '稳定且已明确可活动范围',
      followDate: shiftDay(today, 18),
      avoid: [],
      goal: '每天晚饭后给自己留 10 分钟不看手机、松松肩颈',
      moodLong: '偶尔',
      social: '偶尔联系',
      updatedDay: shiftDay(today, -6)
    };
    st.prefs.voice = '平实';
    st.check = { day: today, level: 'low', screen: 3 };
    st.daily = {
      [d1]: { energy: '一般', mood: '累了或压力大', ability: '和平常一样', sleep: '睡不好', areas: ['shoulder'], detail: '' },
      [d2]: { energy: '一般', mood: '挺舒心', ability: '和平常一样', sleep: '一般', areas: [], detail: '' },
      [d3]: { energy: '需要多休息', mood: '累了或压力大', ability: '和平常一样', sleep: '睡不好', areas: ['back'], detail: '' },
      [d4]: { energy: '一般', mood: '有点闷或烦', ability: '和平常一样', sleep: '一般', areas: ['shoulder'], detail: '' },
      [d5]: { energy: '一般', mood: '挺舒心', ability: '和平常一样', sleep: '睡得好', areas: [], detail: '' },
      [today]: { energy: '一般', mood: '累了或压力大', ability: '和平常一样', sleep: '一般', areas: ['shoulder'], detail: '' }
    };
    st.log = [
      { d: d1, min: 4, feel: '刚好', tasks: ['坐姿侧颈松解', '坐姿展背护腰'] },
      { d: d2, min: 10, feel: '轻松', tasks: ['下班/饭后快慢走'] },
      { d: d4, min: 4, feel: '刚好', tasks: ['坐着扩胸深呼吸', '坐姿展背护腰'] },
      { d: d5, min: 10, feel: '轻松', tasks: ['下班/饭后快慢走'] }
    ];
    st.mindLog = [
      { d: d1, name: '2 分钟慢呼吸放松', kind: 'mind' },
      { d: d3, name: '微留白：车里或窗边发呆 3 分钟', kind: 'mind' },
      { d: d5, name: '睡前半小时放下手机', kind: 'life' }
    ];
    st.journal = [
      { id: d3 + '-1', d: d3, tag: '撑家太累', text: '项目卡了一天，回家也没法多说，在楼下多坐了十分钟才上楼。' }
    ];
    st.body = [
      { d: d1, w: 76.4, hr: 78, sys: 142, dia: 92 },
      { d: d3, w: 76.1, hr: 75, sys: 136, dia: 88 },
      { d: d5, w: 75.8, hr: 72, sys: 132, dia: 84 }
    ];
    st.sleep = [
      { d: d1, bed: '00:10', wake: '05:50', quality: '睡不好' },
      { d: d3, bed: '23:45', wake: '05:30', quality: '睡不好' },
      { d: d5, bed: '22:50', wake: '06:20', quality: '睡得好' }
    ];
    return st;
  }

  return {
    STORAGE_KEY,
    SCHEMA_VERSION,
    VALID_FOCUSES,
    VALID_STAGES,
    VALID_THEMES,
    VALID_VOICES,
    ymd,
    defaults,
    migrate,
    validateImport,
    demoState
  };
})();
