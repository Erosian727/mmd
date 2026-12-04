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

function startApp(remember) {
  if (remember) {
    try {
      rawSnapshot = localStorage.getItem(Storage.STORAGE_KEY);
      const parsed = rawSnapshot ? JSON.parse(rawSnapshot) : null;
      S = parsed ? Storage.migrate(parsed, todayStr()) : Storage.defaults();
    } catch {
      notice = '本机旧记录读取出了点小问题，原数据没有动。您可以先点「先试用这一次」。';
      return false;
    }
  } else {
    S = Storage.defaults();
  }
  consent = true;
  persistent = remember;
  isDemo = false;
  S.dd = todayStr();
  syncDailyDraftFromState();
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

function enterDemoMode() {
  if (!isDemo) {
    realBackup = {
      S: JSON.parse(JSON.stringify(S)),
      consent,
      persistent,
      V
    };
  }
  S = Storage.demoState(todayStr());
  consent = true;
  isDemo = true;
  V = 'today';
  syncDailyDraftFromState();
  notice = '已进入示范模式：您可以随意点点看，不会影响自己的真实记录。';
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
  syncDailyDraftFromState();
  notice = '已退出示范，恢复到您的真实状态。';
}

function checkDayChange() {
  const nowDay = todayStr();
  if (seenDay === nowDay) return false;
  seenDay = nowDay;
  S.dd = nowDay;
  S.timers = {};
  S.phoneEnd = null;
  S.mode = null;
  V = 'today';
  syncDailyDraftFromState();
  $('#ov')?.classList.remove('show');
  Timers.Voice.stop();
  notice = '新的一天开始啦，请花几秒钟确认今天的状态。';
  render(true);
  return true;
}

function render(scrollTop = false) {
  const day = todayStr();
  const survey = consent && (V === 'screen1' || V === 'screen2' || (V === 'profile' && S.drafts?.profile?.active));
  document.documentElement.toggleAttribute('data-survey', survey);
  document.documentElement.setAttribute('data-large', consent && S.prefs?.largeText ? 'true' : 'false');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.content = survey ? '#1A3D66' : '#2F7A58';

  const demoBanner = isDemo
    ? `<div class="demo-bar"><p>正在体验示范档案（不影响真实记录）</p><button type="button" class="btn small" data-a="exitDemo">退出示范</button></div>`
    : '';
  const noticeHtml = notice ? `<p role="status" class="card card-warn">${Views.esc(notice)}</p>` : '';

  let mainHtml = '';
  if (!consent) {
    mainHtml = Views.welcomeView();
  } else if (V === 'screen1') {
    mainHtml = Views.screenSafetyView();
  } else if (V === 'screen2') {
    mainHtml = Views.screenTodayView(S, dailyDraft, day);
  } else if (V === 'profile') {
    mainHtml = Views.profileView(S, day);
  } else if (V === 'records') {
    mainHtml = Views.recordsView(S, day);
  } else if (V === 'mine') {
    mainHtml = Views.mineView(S, persistent, isDemo);
  } else {
    const ev = Safety.evaluate(S, day);
    mainHtml = Views.todayView(S, ev, day, S.phoneEnd);
  }

  $('#m').innerHTML = demoBanner + noticeHtml + mainHtml;

  const tabs = [
    ['today', '🌿', '今日'],
    ['profile', '📋', '档案'],
    ['records', '📈', '记录'],
    ['mine', '👤', '我的']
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
      clockEl.textContent = left ? Timers.durationText(left) : '✓ 时间到啦！歇口气，记得点下方「完成了，记下来」';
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
        Timers.Voice.speak(`${name}时间到啦，做得真好！记得点下面的绿色按钮记下来。`, true);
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
      showToast('护眼时间到了，放下手机歇一会儿眼睛吧。');
      if (S.prefs?.speak) Timers.Voice.speak('看手机时间到了，放下手机歇歇眼睛吧。', true);
      if (V === 'today') render();
    } else if ($('#gt')) {
      $('#gt').textContent = '距离休息提醒 ' + Timers.durationText(S.phoneEnd - Date.now());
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
  for (const k of ['age', 'mobility', 'fall', 'chronic', 'history', 'meds', 'moodLong', 'goal', 'followDate', 'backStage', 'backNerve']) {
    if (k in a) p[k] = a[k];
  }
  p.focuses = Array.isArray(a.focuses) ? [...a.focuses] : [];
  p.familiar = a.familiar === '清楚';
  p.style = a.style === '天气好愿意慢慢散步' ? 'walk' : 'flex';
  const t = Number(a.time);
  p.time = [2, 4, 6, 10].includes(t) ? t : 6;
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
  notice = '您的健康档案已保存好啦！';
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
  } else {
    notice = '血压已经记下来啦。';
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
  notice = '体重/心跳数据已经记好啦。';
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
  notice = '昨晚睡眠已经记好啦，今天的安排也会跟着参考。';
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

  if (!consent) {
    if (a === 'remember') startApp(true);
    else if (a === 'session') startApp(false);
    else if (a === 'demoWelcome') enterDemoMode();
    render(true);
    return;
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
      V = 'today';
      dirty = true;
      notice = '今天的安排已经帮您算好了！';
      break;
    }

    case 'light':
      if (Safety.level(S, day) !== 'low') return;
      S.mode = { day, light: !(S.mode?.day === day && S.mode.light) };
      S.timers = {};
      dirty = true;
      break;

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
      const mins = Number($('#limit')?.value) || 30;
      S.phoneEnd = Date.now() + mins * 60000;
      dirty = true;
      break;
    }

    case 'stopPhone':
      S.phoneEnd = null;
      dirty = true;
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
            focuses: [...(S.profile.focuses || [])],
            familiar: S.profile.familiar ? '清楚' : '还不确定',
            style: S.profile.style === 'walk' ? '天气好愿意慢慢散步' : '坐着动一动更舒服',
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
      if ((dObj.step || 0) + 1 < list.length) dObj.step = (dObj.step || 0) + 1;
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
        notice = '档案进度已经帮您留着了，随时点进来接着选。';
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
    case 'copyFamily': {
      const txt = $('#familyNote')?.value || '';
      try {
        await navigator.clipboard.writeText(txt);
        showToast('✓ 已复制！现在打开微信粘贴发给子女就行。');
      } catch {
        $('#familyNote')?.select();
        showToast('请长按上面的文本框选「复制」，再发到微信。');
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
    case 'toggleFont':
      S.prefs.largeText = !S.prefs.largeText;
      dirty = true;
      break;

    case 'toggleSpeak':
      S.prefs.speak = !S.prefs.speak;
      if (!S.prefs.speak) Timers.Voice.stop();
      else Timers.Voice.speak('语音报时已经打开啦。', true);
      dirty = true;
      break;

    case 'enterDemo':
      enterDemoMode();
      break;

    case 'exitDemo':
      exitDemoMode();
      break;

    case 'exportData':
      exportBackup();
      return;

    case 'deleteData':
      if (!confirm(persistent ? '确定要删掉这个浏览器里的全部慢慢动记录吗？建议先点上面的导出备份，删了就找不回来了。' : '确定清空这次试用的全部记录吗？')) return;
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
      V = 'today';
      notice = '记录已经清干净啦。';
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

// 顶部暖心问候与日期
const nowInit = new Date();
const hourInit = nowInit.getHours();
$('#hi').textContent = (hourInit < 11 ? '早上好' : hourInit < 14 ? '中午好' : hourInit < 18 ? '下午好' : '晚上好') + '，慢慢动';
$('#dt').textContent = (nowInit.getMonth() + 1) + '月' + nowInit.getDate() + '日 星期' + '日一二三四五六'[nowInit.getDay()] + ' · 中老年身心健康伴侣';

render();
