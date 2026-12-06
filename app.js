'use strict';
const $ = s => document.querySelector(s);

let S = Storage.defaults();
let V = 'today'; // today | profile | records | mine | screen1 | screen2
let consent = false;
let persistent = false;
let rawSnapshot = null;
let realBackup = null; // 示范模式开启时保存真实记录快照
let isDemo = false;
let notice = '';
let pendingMoveName = '';
let welcomeStage = 'midlife';

// 两侧群山：只在「换了一个页面」时重播展开动画，同页内的数据刷新不重播
let lastViewKey = '';
function replayRanges() {
  const el = $('#rg');
  if (!el) return;
  el.classList.remove('play');
  void el.offsetWidth; // 强制重排，让动画从头开始
  el.classList.add('play');
}

const ui = {
  activeKitId: null,
  activeGuideId: null,
  unloadTag: '',
  unloadDraft: '',
  unloadReply: null,
  meTimeOffset: 0,
  reportTab: ''
};

let dailyDraft = { energy: '一般', mood: '挺舒心', ability: '和平常一样', sleep: '一般', areas: [] };
let seenDay = Storage.ymd();
let toastTimer = null;
let wakeTimer = null;
let lastSpokenBucket = '';

function todayStr() {
  return Storage.ymd();
}

function showToast(msg) {
  const el = $('#tt');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3600);
}

function updateHeroHeader() {
  const now = new Date();
  const hour = now.getHours();
  const hiEl = $('#hi');
  const dtEl = $('#dt');
  const stage = consent ? (S.profile?.stage || 'midlife') : welcomeStage;
  const sub = stage === 'midlife' ? '给自己留十分钟 · 减压与健康伴侣' : '稳当活动 · 顺心陪伴';
  if (hiEl) {
    hiEl.textContent = (hour < 11 ? '早上好' : hour < 14 ? '中午好' : hour < 18 ? '下午好' : '晚上好') + '，慢慢动';
  }
  if (dtEl) {
    dtEl.textContent = (now.getMonth() + 1) + '月' + now.getDate() + '日 星期' + '日一二三四五六'[now.getDay()] + ' · ' + sub;
  }
}

function applyThemeAttrs(survey) {
  const theme = S.prefs?.theme || 'auto';
  if (theme === 'dark' || theme === 'light') {
    document.documentElement.setAttribute('data-theme', theme);
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
  const themeBtn = $('#themeQuick');
  if (themeBtn) {
    themeBtn.textContent = theme === 'dark' ? '夜间' : theme === 'light' ? '白天' : '自动';
    themeBtn.title = theme === 'dark' ? '当前：夜间沉静（点击切换）' : theme === 'light' ? '当前：白天清朗（点击切换）' : '当前：跟随系统（点击切换夜间）';
  }
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.content = theme === 'dark' ? '#0D1612' : (survey ? '#1A3D66' : '#0D7A5F');
  }
}

function resetUiTransient() {
  ui.activeKitId = null;
  ui.activeGuideId = null;
  ui.unloadTag = '';
  ui.unloadDraft = '';
  ui.unloadReply = null;
  ui.reportTab = '';
}

function startApp(remember) {
  const preTheme = S.prefs?.theme || 'auto';
  let hasExisting = false;
  if (remember) {
    try {
      rawSnapshot = localStorage.getItem(Storage.STORAGE_KEY);
      const parsed = rawSnapshot ? JSON.parse(rawSnapshot) : null;
      if (parsed) {
        hasExisting = true;
        S = Storage.migrate(parsed, todayStr());
      } else {
        S = Storage.defaults();
      }
    } catch {
      notice = '本机旧记录读取出了点小问题，原数据没有动。可以先点「先试用这一次」。';
      return false;
    }
  } else {
    S = Storage.defaults();
  }

  // 新建用户沿用欢迎页挑好的阶段、光线主题与语气
  if (!hasExisting) {
    S.profile.stage = welcomeStage;
    S.prefs.voice = welcomeStage === 'midlife' ? '平实' : '温暖';
    S.prefs.theme = preTheme;
    if (welcomeStage === 'midlife') {
      S.profile.focuses = ['stress', 'neck', 'back'];
      S.profile.time = 6;
    }
  }

  consent = true;
  persistent = remember;
  isDemo = false;
  resetUiTransient();
  S.dd = todayStr();
  syncDailyDraftFromState();
  // 减少首次点击摩擦：若今天还没确认状态，一步直接进安全底线确认
  V = Safety.level(S, todayStr()) === 'pending' ? 'screen1' : 'today';
  saveState();
  return true;
}

function saveState() {
  if (!persistent || isDemo) return true;
  try {
    const currentRaw = localStorage.getItem(Storage.STORAGE_KEY);
    if (rawSnapshot !== null && currentRaw !== rawSnapshot) {
      throw new Error('conflict');
    }
    const next = JSON.stringify(S);
    localStorage.setItem(Storage.STORAGE_KEY, next);
    rawSnapshot = next;
    return true;
  } catch {
    notice = '刚才的修改只留在了当前页面，没有存进浏览器（可能空间满了或开了两个页面）。建议在「我的」里导出备份。';
    return false;
  }
}

function syncDailyDraftFromState() {
  const day = todayStr();
  const prev = S.daily?.[day] || {};
  const sleepLogged = (S.sleep || []).findLast(x => x.d === day)?.quality;
  dailyDraft = {
    energy: prev.energy || '一般',
    mood: prev.mood || '挺舒心',
    ability: prev.ability || '和平常一样',
    sleep: sleepLogged || prev.sleep || '一般',
    areas: Array.isArray(prev.areas) ? [...prev.areas] : []
  };
}

function enterDemoMode(stage = welcomeStage) {
  if (!isDemo) {
    realBackup = {
      S: JSON.parse(JSON.stringify(S)),
      consent,
      persistent,
      V
    };
  }
  const targetStage = stage === 'senior' ? 'senior' : 'midlife';
  S = Storage.demoState(todayStr(), targetStage);
  consent = true;
  isDemo = true;
  V = 'today';
  resetUiTransient();
  syncDailyDraftFromState();
  notice = targetStage === 'midlife'
    ? '已进入「53 岁扛家减压」示范模式：随意体验，不影响你的真实记录。'
    : '已进入「68 岁居家慢养」示范模式：随意体验，不影响您的真实记录。';
}

function exitDemoMode() {
  Timers.Voice.stop();
  if (realBackup) {
    S = realBackup.S;
    consent = realBackup.consent;
    persistent = realBackup.persistent;
    realBackup = null;
  } else {
    S = Storage.defaults();
    consent = false;
    persistent = false;
  }
  isDemo = false;
  V = 'today';
  resetUiTransient();
  syncDailyDraftFromState();
  notice = '已退出示范，恢复到你的真实状态。';
}

function checkDayChange() {
  const nowDay = todayStr();
  if (seenDay === nowDay) return false;
  seenDay = nowDay;
  S.dd = nowDay;
  S.timers = {};
  S.phoneEnd = null;
  S.mode = null;
  resetUiTransient();
  V = 'today';
  syncDailyDraftFromState();
  $('#ov')?.classList.remove('show');
  Timers.Voice.stop();
  notice = '新的一天开始了，花几秒确认今天的状态。';
  render(true);
  return true;
}

function render(scrollTop = false) {
  const day = todayStr();
  const survey = consent && (V === 'screen1' || V === 'screen2' || (V === 'profile' && S.drafts?.profile?.active));
  document.documentElement.toggleAttribute('data-survey', survey);
  document.documentElement.setAttribute('data-large', consent && S.prefs?.largeText ? 'true' : 'false');
  document.documentElement.setAttribute('data-reduce-motion', consent && S.prefs?.reduceMotion ? 'true' : 'false');
  applyThemeAttrs(survey);
  updateHeroHeader();

  // 换了页面才重播群山展开；首次渲染由 HTML 里的 class="play" 负责
  const viewKey = (consent ? 'c' : 'w') + ':' + V;
  if (lastViewKey && viewKey !== lastViewKey) replayRanges();
  lastViewKey = viewKey;

  const demoBanner = isDemo
    ? `<div class="demo-bar"><p>正在体验示范档案（不影响真实记录）</p><button type="button" class="btn small" data-a="exitDemo">退出示范</button></div>`
    : '';
  const noticeHtml = notice ? `<p role="status" class="card card-warn">${Views.esc(notice)}</p>` : '';

  let mainHtml = '';
  if (!consent) {
    mainHtml = Views.welcomeView(welcomeStage);
  } else if (V === 'screen1') {
    mainHtml = Views.screenSafetyView(S.profile?.stage || 'midlife');
  } else if (V === 'screen2') {
    mainHtml = Views.screenTodayView(S, dailyDraft, day);
  } else if (V === 'profile') {
    mainHtml = Views.profileView(S, day);
  } else if (V === 'records') {
    mainHtml = Views.recordsView(S, day, ui);
  } else if (V === 'mine') {
    mainHtml = Views.mineView(S, persistent, isDemo);
  } else {
    const ev = Safety.evaluate(S, day);
    mainHtml = Views.todayView(S, ev, day, S.phoneEnd, ui);
  }

  $('#m').innerHTML = demoBanner + noticeHtml + mainHtml;

  const tabs = [
    ['today', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21V11"/><path d="M12 11C12 7 8.5 5 4 5c0 4.5 3 7 8 6Z"/><path d="M12 13c0-3.5 3-5.5 7.5-5.5 0 4-3 6.5-7.5 5.5Z"/></svg>', '今日'],
    ['profile', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3.5" width="14" height="17" rx="3"/><path d="M9 8.5h6M9 12.5h6M9 16.5h3.5"/></svg>', '档案'],
    ['records', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5h16"/><path d="M7 19.5V12M12 19.5V6M17 19.5v-5"/></svg>', '记录'],
    ['mine', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c0-3.6 3.3-6 7.5-6s7.5 2.4 7.5 6"/></svg>', '我的']
  ];
  const tb = $('#tb');
  tb.hidden = !consent;
  tb.innerHTML = consent
    ? tabs.map(([k, icon, label]) =>
      `<button type="button" class="${V === k ? 'on' : ''}" aria-current="${V === k ? 'page' : 'false'}" data-a="tab" data-v="${k}"><span aria-hidden="true">${icon}</span>${label}</button>`
    ).join('')
    : '';

  if (pendingMoveName) {
    $('#ov').innerHTML = Views.feelOverlay(pendingMoveName);
    $('#ov').classList.add('show');
  } else {
    $('#ov').classList.remove('show');
    $('#ov').innerHTML = '';
  }

  scheduleTicks();
  if (scrollTop) {
    $('#m').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function getActiveTimedItems() {
  const day = todayStr();
  const ev = Safety.evaluate(S, day);
  return [...ev.moves, ...ev.mindTasks, ...ev.lifeTasks];
}

function handleTimerAction(action, name) {
  const day = todayStr();
  const ev = Safety.evaluate(S, day);
  if (ev.level !== 'low' && ev.level !== 'rest') return false;
  const item = [...ev.moves, ...ev.mindTasks, ...ev.lifeTasks].find(x => x.n === name);
  if (!item) return false;

  S.timers ??= {};
  let t = S.timers[name];
  if (t && (t.day !== day || t.total !== item.m * 60000)) t = null;

  if (action === 'restart') {
    if (!confirm('把这项任务重新从头开始计时吗？')) return false;
    t = null;
  }
  if (!t) {
    t = S.timers[name] = { day, total: item.m * 60000, used: 0, started: null };
  }
  const left = Timers.remaining(t);
  if (action === 'pause') {
    t.used = t.total - left;
    t.started = null;
    Timers.Voice.stop();
  } else if (t.started == null && left > 0) {
    t.started = Date.now();
    lastSpokenBucket = lastSpokenBucket.startsWith(name + ':') ? '' : lastSpokenBucket;
    if (S.prefs?.speak) {
      Timers.Voice.speak(`开始${item.n}，一共 ${item.m} 分钟，慢慢来不着急。`, true);
    }
  }
  return true;
}

function scheduleTicks() {
  clearTimeout(wakeTimer);
  if (document.hidden || !consent) return;
  const day = todayStr();
  const items = getActiveTimedItems();
  const hasRunningTask = V === 'today' && items.some(m => {
    const t = S.timers?.[m.n];
    return t?.day === day && t.started != null && Timers.remaining(t) > 0;
  });
  const hasPhoneTimer = Boolean(S.phoneEnd && S.phoneEnd > Date.now());
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 50);
  const delay = (hasRunningTask || hasPhoneTimer)
    ? Math.min(1000, midnight - now)
    : Math.max(200, midnight - now);
  wakeTimer = setTimeout(updateClocks, delay);
}

function updateClocks() {
  if (document.hidden) return;
  if (checkDayChange()) return;
  const day = todayStr();
  const items = getActiveTimedItems();

  for (const el of document.querySelectorAll('[data-clock]')) {
    const name = el.dataset.clock;
    const item = items.find(x => x.n === name);
    const t = item && S.timers?.[name];
    if (!t || t.day !== day) continue;
    const left = Timers.remaining(t);
    const clockEl = el.querySelector('.clock');
    const progEl = el.querySelector('progress');
    if (clockEl) {
      clockEl.textContent = left ? Timers.durationText(left) : '✓ 时间到了，歇口气，记得点下面记下来';
    }
    if (progEl) progEl.value = t.total - left;

    // 呼吸节拍同步刷新
    if (item.breath && left > 0) {
      const box = document.querySelector(`[data-breath="${CSS.escape(name)}"]`);
      if (box) {
        const phase = Timers.breathPhase(t.total - left);
        const orb = box.querySelector('.breath-orb');
        const txt = box.querySelector('.breath-text');
        if (orb) {
          orb.className = 'breath-orb ' + phase.cls;
          orb.textContent = phase.label;
        }
        if (txt) txt.textContent = phase.hint;
      }
    }

    // 语音报时（过半、最后10秒、结束）
    if (S.prefs?.speak && t.started != null) {
      const secLeft = Math.ceil(left / 1000);
      const halfSec = Math.round(t.total / 2000);
      if (left === 0 && lastSpokenBucket !== name + ':done') {
        lastSpokenBucket = name + ':done';
        t.used = t.total;
        t.started = null;
        saveState();
        Timers.Voice.speak(`${name}时间到了，歇口气，记得点下面按钮记下来。`, true);
        render();
        return;
      } else if (secLeft === 10 && lastSpokenBucket !== name + ':10') {
        lastSpokenBucket = name + ':10';
        Timers.Voice.speak('还剩最后十秒钟，慢慢收一收。', true);
      } else if (halfSec >= 30 && secLeft === halfSec && lastSpokenBucket !== name + ':half') {
        lastSpokenBucket = name + ':half';
        Timers.Voice.speak('已经过半了，呼吸放平顺。', true);
      }
    } else if (left === 0 && t.started != null) {
      t.used = t.total;
      t.started = null;
      saveState();
      render();
      return;
    }
  }

  if (S.phoneEnd) {
    if (Date.now() >= S.phoneEnd) {
      S.phoneEnd = null;
      saveState();
      showToast('倒计时结束了，歇口气、活动下眼睛和肩膀吧。');
      if (S.prefs?.speak) Timers.Voice.speak('倒计时时间到了，歇一歇眼睛和肩膀吧。', true);
      if (V === 'today') render();
    } else if ($('#gt')) {
      $('#gt').textContent = '距离休息/放空结束 ' + Timers.durationText(S.phoneEnd - Date.now());
    }
  }
  scheduleTicks();
}

function captureProfileTextInputs() {
  if (V !== 'profile' || !S.drafts?.profile?.active) return;
  const a = S.drafts.profile.answers;
  if ($('#p-goal')) a.goal = $('#p-goal').value.trim().slice(0, 80);
  if ($('#p-follow')) a.followDate = $('#p-follow').value.trim();
  if ($('#p-backStage')) a.backStage = $('#p-backStage').value;
  if ($('#p-backNerve')) a.backNerve = $('#p-backNerve').value;
}

function finishProfileWizard() {
  captureProfileTextInputs();
  const a = S.drafts.profile.answers;
  const p = S.profile;
  for (const k of ['stage', 'age', 'mobility', 'fall', 'chronic', 'history', 'meds', 'moodLong', 'goal', 'followDate', 'backStage', 'backNerve']) {
    if (k in a) p[k] = a[k];
  }
  p.stage = Storage.VALID_STAGES.includes(p.stage) ? p.stage : 'midlife';
  p.focuses = Array.isArray(a.focuses) ? [...a.focuses] : [];
  p.familiar = a.familiar === '清楚';
  p.style = (a.style === '天气好愿意慢慢散步' || a.style === '下班或天气好愿意出去走走') ? 'walk' : 'flex';
  const t = Number(a.time);
  p.time = [2, 4, 6, 10, 15].includes(t) ? t : 6;
  p.updatedDay = todayStr();
  delete S.drafts.profile;

  const pRisk = Safety.profileRisk(S);
  if (pRisk === 'urgent') {
    S.check = { day: todayStr(), level: 'urgent', screen: 3 };
    V = 'today';
  } else if (pRisk === 'review') {
    S.check = { day: todayStr(), level: 'review', screen: 3 };
    V = 'today';
  }
  notice = '健康档案已保存好！';
}

function buildUnloadResponse(tagId, mode) {
  const tagObj = (Safety.UNLOAD_TAGS || []).find(x => x.id === tagId);
  if (tagObj) {
    return {
      title: mode === 'tear' ? `已撕掉不留痕 · 关于「${tagObj.label}」` : `已私密存本机 · 关于「${tagObj.label}」`,
      text: tagObj.reply
    };
  }
  return {
    title: mode === 'tear' ? '这句话已经撕掉散掉了' : '已经安静存进你的私密树洞了',
    text: '能把堵在胸口的话写出来，就已经比一个人闷着硬扛好多了。今晚别再替所有人操心，先把这几分钟还给自己。'
  };
}

function saveBloodPressure() {
  const sysStr = ($('#bp-sys')?.value || '').trim();
  const diaStr = ($('#bp-dia')?.value || '').trim();
  if (!/^\d{2,3}$/.test(sysStr) || !/^\d{2,3}$/.test(diaStr)) {
    showToast('请把高压和低压都填成整数，比如 125 和 80。');
    return false;
  }
  const sys = Number(sysStr), dia = Number(diaStr);
  if (sys < 60 || sys > 260 || dia < 30 || dia > 160 || sys <= dia) {
    showToast('高压要比低压高，范围看着不太对，请再核对一下数字。');
    return false;
  }
  S.body.push({ d: todayStr(), sys, dia });
  if (sys >= 180 || dia >= 120) {
    notice = '刚才记的血压偏高很多！先坐稳歇 10 分钟再测一次；如果有头晕、胸闷、视物模糊，或一直这么高，请马上联系医生或打 120。';
  } else if (sys >= 140 || dia >= 90) {
    notice = '血压已记下（略偏高）。别慌，改天安静时多测几次留出趋势，复诊时给医生看。';
  } else {
    notice = '血压已经记下来了。';
  }
  return true;
}

function saveWeightAndHr() {
  const wStr = ($('#bw')?.value || '').trim();
  const hrStr = ($('#bh')?.value || '').trim();
  if (!wStr && !hrStr) {
    showToast('请填体重或者安静时的心跳，填一项就行。');
    return false;
  }
  const entry = { d: todayStr() };
  if (wStr) {
    if (!/^\d{2,3}(\.\d{1,2})?$/.test(wStr) || Number(wStr) < 20 || Number(wStr) > 250) {
      showToast('体重数字看着不对，请填 20 到 250 之间的数字。');
      return false;
    }
    entry.w = Number(wStr);
  }
  if (hrStr) {
    if (!/^\d{2,3}$/.test(hrStr) || Number(hrStr) < 30 || Number(hrStr) > 220) {
      showToast('心跳数字看着不对，请填 30 到 220 之间的整数。');
      return false;
    }
    entry.hr = Number(hrStr);
  }
  S.body.push(entry);
  notice = '体重/心跳数据已经记好了。';
  return true;
}

function saveSleepRecord() {
  const bed = $('#bed')?.value || '';
  const wake = $('#wake')?.value || '';
  const quality = $('#quality')?.value || '一般';
  if (!bed || !wake) {
    showToast('请把昨晚几点睡和今早几点醒都选好。');
    return false;
  }
  const day = todayStr();
  if (S.sleep.some(x => x.d === day) && !confirm('今天已经记过昨晚的睡眠了，要换成新的吗？')) {
    return false;
  }
  S.sleep = S.sleep.filter(x => x.d !== day);
  S.sleep.push({ d: day, bed, wake, quality });
  if (S.daily[day]) S.daily[day].sleep = quality;
  notice = '昨晚睡眠已经记好，今天的安排也会跟着参考。';
  return true;
}

function exportBackup() {
  const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = '慢慢动备份-' + todayStr() + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

document.addEventListener('click', async ev => {
  const btnEl = ev.target.closest('[data-a]');
  if (!btnEl) return;
  if (checkDayChange()) return;

  const { a, v } = btnEl.dataset;
  const oldView = V;
  let dirty = false;
  notice = '';

  if (a === 'speak') {
    Timers.Voice.speak(v, true);
    return;
  }

  if (a === 'cycleTheme') {
    const order = ['auto', 'dark', 'light'];
    const cur = S.prefs?.theme || 'auto';
    const next = order[(order.indexOf(cur) + 1) % order.length];
    S.prefs.theme = next;
    applyThemeAttrs(consent && (V === 'screen1' || V === 'screen2' || (V === 'profile' && S.drafts?.profile?.active)));
    if (consent) saveState();
    showToast(next === 'dark' ? '已切到「夜间沉静」护眼模式' : next === 'light' ? '已切到「白天清朗」模式' : '已切回「跟随系统」光线');
    if (V === 'mine') render(false);
    return;
  }

  if (!consent) {
    if (a === 'pickWelcomeStage' && Storage.VALID_STAGES.includes(v)) {
      welcomeStage = v;
      render(false);
      return;
    }
    if (a === 'remember') startApp(true);
    else if (a === 'session') startApp(false);
    else if (a === 'demoWelcome') enterDemoMode(welcomeStage);
    else return;
    render(true);
    return;
  }

  // 在点击今日页按钮前暂存树洞输入，防止重渲染丢失刚敲的字
  if (V === 'today' && $('#unloadInput')) {
    ui.unloadDraft = $('#unloadInput').value;
  }

  const day = todayStr();
  switch (a) {
    case 'tab':
      Timers.Voice.stop();
      pendingMoveName = '';
      if (V === 'profile' && S.drafts?.profile?.active) {
        captureProfileTextInputs();
        S.drafts.profile.active = false;
        dirty = true;
      }
      if (['today', 'profile', 'records', 'mine'].includes(v)) V = v;
      break;

    case 'ask':
      Timers.Voice.stop();
      V = 'screen1';
      break;

    case 'urgent':
      Timers.Voice.stop();
      S.check = { day, level: 'urgent', screen: 3 };
      S.timers = {};
      S.phoneEnd = null;
      V = 'today';
      dirty = true;
      break;

    case 'reviewRisk':
      Timers.Voice.stop();
      S.check = { day, level: 'review', screen: 3 };
      S.timers = {};
      V = 'today';
      dirty = true;
      break;

    case 'crisis':
      Timers.Voice.stop();
      S.check = { day, level: 'crisis', screen: 3 };
      S.timers = {};
      S.phoneEnd = null;
      V = 'today';
      dirty = true;
      break;

    case 'safeClear':
      syncDailyDraftFromState();
      V = 'screen2';
      break;

    case 'backSafety':
      V = 'screen1';
      break;

    case 'pickDaily': {
      const idx = v.indexOf(':');
      const field = v.slice(0, idx);
      const val = v.slice(idx + 1);
      if (['energy', 'mood', 'ability', 'sleep'].includes(field)) {
        dailyDraft[field] = val;
      }
      break;
    }

    case 'toggleArea':
      if (Object.hasOwn(Safety.AREAS, v)) {
        dailyDraft.areas = dailyDraft.areas.includes(v)
          ? dailyDraft.areas.filter(x => x !== v)
          : [...dailyDraft.areas, v];
      }
      break;

    case 'submitDaily': {
      S.daily ??= {};
      S.daily[day] = { ...dailyDraft, areas: [...dailyDraft.areas] };
      const pRisk = Safety.profileRisk(S);
      if (pRisk === 'urgent' || pRisk === 'review') {
        S.check = { day, level: pRisk, screen: 3 };
      } else if (dailyDraft.ability === '今天想休息') {
        S.check = { day, level: 'rest', screen: 3 };
      } else {
        S.check = { day, level: 'low', screen: 3 };
      }
      S.dd = day;
      ui.activeKitId = null;
      ui.activeGuideId = null;
      V = 'today';
      dirty = true;
      notice = '今天的安排已经算好了！';
      break;
    }

    case 'light':
      if (Safety.level(S, day) !== 'low') return;
      S.mode = {
        day,
        light: !(S.mode?.day === day && S.mode.light),
        breath: Boolean(S.mode?.day === day && S.mode.breath)
      };
      S.timers = {};
      dirty = true;
      break;

    // 卸担树洞操作
    case 'pickUnloadTag':
      ui.unloadTag = ui.unloadTag === v ? '' : v;
      break;

    case 'tearUnload': {
      const text = ($('#unloadInput')?.value || ui.unloadDraft || '').trim();
      if (!text && !ui.unloadTag) {
        showToast('点一个感受标签，或者写两个字再撕掉吧。');
        return;
      }
      ui.unloadReply = buildUnloadResponse(ui.unloadTag, 'tear');
      ui.unloadDraft = '';
      ui.unloadTag = '';
      showToast('已撕掉不留痕，吐出这口气就好。');
      break;
    }

    case 'saveUnload': {
      const text = ($('#unloadInput')?.value || ui.unloadDraft || '').trim().slice(0, 240);
      const tagObj = (Safety.UNLOAD_TAGS || []).find(x => x.id === ui.unloadTag);
      if (!text && !tagObj) {
        showToast('点一个感受标签，或者写两句实话再存本机。');
        return;
      }
      S.journal ??= [];
      S.journal.push({
        id: `${day}-${Date.now()}`,
        d: day,
        tag: tagObj ? tagObj.label : '',
        text
      });
      if (S.journal.length > 60) S.journal = S.journal.slice(-60);
      ui.unloadReply = buildUnloadResponse(ui.unloadTag, 'save');
      ui.unloadDraft = '';
      ui.unloadTag = '';
      dirty = true;
      showToast('已安静存进你的本机私密树洞。');
      break;
    }

    case 'delJournal':
      if (Array.isArray(S.journal)) {
        S.journal = S.journal.filter(x => x.id !== v);
        dirty = true;
        showToast('已删除这条私密随笔。');
      }
      break;

    // 5 分钟微留白
    case 'nextMeTime':
      ui.meTimeOffset++;
      break;

    case 'startMeTimer': {
      const mins = Math.min(45, Math.max(1, Number(v) || 10));
      S.phoneEnd = Date.now() + mins * 60000;
      saveState();
      showToast(`已开启 ${mins} 分钟放空倒计时，这会儿时间只归你自己。`);
      render(false);
      try {
        document.querySelector('#gt')?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      } catch {}
      return;
    }

    case 'doneMeTime': {
      const idea = (Safety.ME_TIME_IDEAS || []).find(x => x.id === v);
      const entryName = idea ? '微留白：' + idea.title : '';
      if (idea && !S.mindLog.some(x => x.d === day && x.name === entryName)) {
        S.mindLog.push({ d: day, name: entryName, kind: 'mind' });
        dirty = true;
        showToast(Report.praise(S.prefs?.voice, 'mind'));
      }
      break;
    }

    case 'pickKit':
      ui.activeKitId = ui.activeKitId === v ? '' : v;
      break;

    case 'doneKit': {
      const kit = (Safety.COMFORT_KITS || []).find(x => x.id === v);
      const entryName = kit ? '宽心锦囊：' + kit.tag : '';
      if (kit && !S.mindLog.some(x => x.d === day && x.name === entryName)) {
        S.mindLog.push({ d: day, name: entryName, kind: 'mind' });
        dirty = true;
        showToast(Report.praise(S.prefs?.voice, 'mind'));
      }
      break;
    }

    case 'startKitBreath': {
      const lv = Safety.level(S, day);
      if (lv !== 'low' && lv !== 'rest') break;
      S.mode = {
        day,
        light: Boolean(S.mode?.day === day && S.mode.light),
        breath: true
      };
      const breathName = Safety.MIND_TASKS[0].n;
      handleTimerAction('timer', breathName);
      dirty = true;
      showToast('已开启 2 分钟慢呼吸，跟着蓝圈慢慢吐气。');
      if (dirty) saveState();
      render(false);
      try {
        document.querySelector('[data-breath]')?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      } catch {}
      return;
    }

    case 'startKitPhone': {
      S.phoneEnd = Date.now() + 20 * 60000;
      saveState();
      showToast('已设好 20 分钟护眼闹钟，到点记得放下手机歇歇眼。');
      render(false);
      try {
        document.querySelector('#gt')?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      } catch {}
      return;
    }

    case 'pickGuide':
      ui.activeGuideId = ui.activeGuideId === v ? '' : v;
      break;

    case 'doneGuide': {
      const allGuides = [...(Safety.HOME_GUIDES || []), ...(Safety.MIDLIFE_GUIDES || [])];
      const guide = allGuides.find(x => x.id === v);
      const isHome = (Safety.HOME_GUIDES || []).some(x => x.id === v);
      const entryName = guide ? (isHome ? '居家安心：' : '实用贴士：') + guide.tag : '';
      if (guide && !S.mindLog.some(x => x.d === day && x.name === entryName)) {
        S.mindLog.push({ d: day, name: entryName, kind: 'life' });
        dirty = true;
        showToast(Report.praise(S.prefs?.voice, 'mind'));
      }
      break;
    }

    case 'timer':
    case 'pause':
    case 'restart':
      dirty = handleTimerAction(a, v);
      break;

    case 'openFeel':
      pendingMoveName = v;
      break;

    case 'closeOverlay':
      pendingMoveName = '';
      break;

    case 'saveMoveFeel': {
      if (!pendingMoveName) break;
      const ev = Safety.evaluate(S, day);
      const item = ev.moves.find(x => x.n === pendingMoveName);
      if (item && !S.log.some(x => x.d === day && x.tasks?.includes(item.n))) {
        S.log.push({ d: day, min: item.m, feel: v, tasks: [item.n] });
        dirty = true;
        showToast(Report.praise(S.prefs?.voice, 'move'));
      }
      pendingMoveName = '';
      break;
    }

    case 'doneMind': {
      const ev = Safety.evaluate(S, day);
      const item = [...ev.mindTasks, ...ev.lifeTasks].find(x => x.n === v);
      if (item && !S.mindLog.some(x => x.d === day && x.name === item.n)) {
        S.mindLog.push({ d: day, name: item.n, kind: item.kind || 'mind' });
        dirty = true;
        showToast(Report.praise(S.prefs?.voice, 'mind'));
      }
      break;
    }

    case 'startPhone': {
      const mins = Number($('#limit')?.value) || 20;
      S.phoneEnd = Date.now() + mins * 60000;
      dirty = true;
      break;
    }

    case 'stopPhone':
      S.phoneEnd = null;
      dirty = true;
      break;

    case 'switchStage':
      if (Storage.VALID_STAGES.includes(v)) {
        S.profile.stage = v;
        if (v === 'midlife' && S.prefs.voice === '温暖') S.prefs.voice = '平实';
        if (v === 'senior' && S.prefs.voice === '平实') S.prefs.voice = '温暖';
        ui.activeKitId = null;
        ui.activeGuideId = null;
        ui.reportTab = '';
        dirty = true;
        showToast(v === 'midlife' ? '已切到「扛家减压」模式' : '已切到「居家慢养」模式');
      }
      break;

    // 档案向导操作
    case 'pStart': {
      S.drafts ??= {};
      if (!S.drafts.profile) {
        S.drafts.profile = {
          step: 0,
          active: true,
          answers: {
            ...S.profile,
            stage: S.profile.stage || 'midlife',
            focuses: [...(S.profile.focuses || [])],
            familiar: S.profile.familiar ? '清楚' : '还不确定',
            style: S.profile.style === 'walk' ? '下班或天气好愿意出去走走' : '坐着拉伸松筋骨',
            time: String(S.profile.time || 6)
          }
        };
      } else {
        S.drafts.profile.active = true;
      }
      dirty = true;
      break;
    }

    case 'pToggleFocus': {
      const aObj = S.drafts?.profile?.answers;
      if (!aObj || !Storage.VALID_FOCUSES.includes(v)) break;
      const cur = Array.isArray(aObj.focuses) ? aObj.focuses : [];
      aObj.focuses = cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v];
      dirty = true;
      break;
    }

    case 'pAnswer': {
      const dObj = S.drafts?.profile;
      if (!dObj) break;
      const list = Views.visibleProfileSteps(dObj.answers);
      const st = list[dObj.step || 0];
      if (st) dObj.answers[st.key] = v;
      const nextList = Views.visibleProfileSteps(dObj.answers);
      if ((dObj.step || 0) + 1 < nextList.length) dObj.step = (dObj.step || 0) + 1;
      dirty = true;
      break;
    }

    case 'pNextBack':
    case 'pNext': {
      const dObj = S.drafts?.profile;
      if (!dObj) break;
      captureProfileTextInputs();
      const list = Views.visibleProfileSteps(dObj.answers);
      if ((dObj.step || 0) + 1 < list.length) dObj.step = (dObj.step || 0) + 1;
      dirty = true;
      break;
    }

    case 'pBack': {
      const dObj = S.drafts?.profile;
      if (!dObj) break;
      captureProfileTextInputs();
      if ((dObj.step || 0) > 0) dObj.step--;
      dirty = true;
      break;
    }

    case 'pPause': {
      if (S.drafts?.profile) {
        captureProfileTextInputs();
        S.drafts.profile.active = false;
        dirty = true;
        notice = '档案进度已经留着了，随时点进来接着选。';
      }
      break;
    }

    case 'pFinish':
      if (S.drafts?.profile) {
        finishProfileWizard();
        dirty = true;
      }
      break;

    // 记录操作
    case 'setReportTab':
      if (v === 'doctor' || v === 'family') ui.reportTab = v;
      break;

    case 'copyFamily': {
      const txt = $('#familyNote')?.value || '';
      try {
        await navigator.clipboard.writeText(txt);
        showToast('✓ 已复制！可直接粘贴保存或发给医生/家人。');
      } catch {
        $('#familyNote')?.select();
        showToast('请长按上面的文本框选「复制」。');
      }
      return;
    }

    case 'saveBp':
      if (!saveBloodPressure()) return;
      dirty = true;
      break;

    case 'saveBody':
      if (!saveWeightAndHr()) return;
      dirty = true;
      break;

    case 'saveSleep':
      if (!saveSleepRecord()) return;
      dirty = true;
      break;

    // 我的偏好与数据
    case 'setTheme':
      if (Storage.VALID_THEMES.includes(v)) {
        S.prefs.theme = v;
        dirty = true;
        showToast(v === 'dark' ? '已切到「夜间沉静」模式' : v === 'light' ? '已切到「白天清朗」模式' : '已切到「跟随系统」');
      }
      break;

    case 'toggleFont':
      S.prefs.largeText = !S.prefs.largeText;
      dirty = true;
      break;

    case 'toggleMotion':
      S.prefs.reduceMotion = !S.prefs.reduceMotion;
      dirty = true;
      showToast(S.prefs.reduceMotion ? '已改为静止图示，看着更省眼。' : '已开启温和慢动作图示。');
      break;

    case 'toggleSpeak':
      S.prefs.speak = !S.prefs.speak;
      if (!S.prefs.speak) Timers.Voice.stop();
      else Timers.Voice.speak('语音报时已经打开。', true);
      dirty = true;
      break;

    case 'enterDemo':
      enterDemoMode(v || 'midlife');
      break;

    case 'exitDemo':
      exitDemoMode();
      break;

    case 'exportData':
      exportBackup();
      return;

    case 'deleteData':
      if (!confirm(persistent ? '确定要删掉这个浏览器里的全部慢慢动记录（包括私密树洞）吗？建议先点上面的导出备份，删了就找不回来了。' : '确定清空这次试用的全部记录吗？')) return;
      if (persistent && !isDemo) {
        try {
          if (rawSnapshot !== null && localStorage.getItem(Storage.STORAGE_KEY) !== rawSnapshot) throw new Error('conflict');
          localStorage.removeItem(Storage.STORAGE_KEY);
        } catch {
          notice = '当前有别的页面也在改数据，为了安全没有删除，请关掉其他页面刷新再试。';
          break;
        }
      }
      Timers.Voice.stop();
      S = Storage.defaults();
      consent = false;
      persistent = false;
      isDemo = false;
      realBackup = null;
      rawSnapshot = null;
      resetUiTransient();
      V = 'today';
      notice = '记录已经清干净了。';
      break;

    default:
      return;
  }

  if (dirty) saveState();
  render(oldView !== V || !!notice);
});

document.addEventListener('change', async ev => {
  if (!consent) return;
  if (ev.target.id === 'prefVoice') {
    S.prefs.voice = ev.target.value;
    saveState();
    showToast('已换成「' + S.prefs.voice + '」语气。');
    return;
  }
  if (ev.target.id === 'importFile') {
    const file = ev.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = Storage.validateImport(text, todayStr());
      if (!res.ok) {
        showToast(res.error);
        ev.target.value = '';
        return;
      }
      if (!confirm('核对无误！确定用这份备份替换当前的记录吗？')) {
        ev.target.value = '';
        return;
      }
      S = res.state;
      isDemo = false;
      realBackup = null;
      resetUiTransient();
      syncDailyDraftFromState();
      saveState();
      V = 'records';
      notice = '备份恢复成功！记录都已经回来了。';
      render(true);
    } catch {
      showToast('读取这个文件失败了，请重新选一次。');
    }
  }
});

window.addEventListener('storage', e => {
  if (persistent && !isDemo && (e.key === Storage.STORAGE_KEY || e.key === null)) {
    Timers.Voice.stop();
    S = Storage.defaults();
    consent = false;
    persistent = false;
    rawSnapshot = null;
    V = 'today';
    notice = '另一个网页窗口改了记录，请重新点一下保存读取最新内容。';
    render(true);
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearTimeout(wakeTimer);
  else updateClocks();
});
window.addEventListener('pagehide', () => {
  clearTimeout(wakeTimer);
  Timers.Voice.stop();
});
window.addEventListener('pageshow', updateClocks);

// 仅在 http/https 托管环境下注册离线缓存，本地双击打开不报错
if ('serviceWorker' in navigator && /^https?:$/i.test(location.protocol)) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

render();
