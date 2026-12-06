const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');

function loadModules() {
  const ctx = {};
  const storage = runInNewContext(readFileSync(__dirname + '/storage.js', 'utf8') + '\nStorage', ctx);
  ctx.Storage = storage;
  const safety = runInNewContext(readFileSync(__dirname + '/safety.js', 'utf8') + '\nSafety', ctx);
  ctx.Safety = safety;
  const report = runInNewContext(readFileSync(__dirname + '/report.js', 'utf8') + '\nReport', ctx);
  return { Storage: storage, Safety: safety, Report: report };
}

const { Storage, Safety, Report } = loadModules();
const day = '2026-12-04';

test('safety level priority: crisis and urgent block all moves; old check is pending', () => {
  const base = Storage.defaults();
  assert.equal(Safety.level(base, day), 'pending');

  const urgent = { ...base, check: { day, level: 'urgent', screen: 3 } };
  assert.equal(Safety.evaluate(urgent, day).level, 'urgent');
  assert.equal(Safety.evaluate(urgent, day).moves.length, 0);

  const crisis = { ...base, check: { day, level: 'crisis', screen: 3 } };
  assert.equal(Safety.evaluate(crisis, day).level, 'crisis');
  assert.equal(Safety.evaluate(crisis, day).moves.length, 0);

  const yesterday = { ...base, check: { day: '2026-12-03', level: 'low', screen: 3 } };
  assert.equal(Safety.level(yesterday, day), 'pending');
});

test('back nerve red flag overrides low check immediately', () => {
  const s = Storage.defaults();
  s.check = { day, level: 'low', screen: 3 };
  s.profile.focuses = ['back'];
  s.profile.backNerve = '会阴麻木、排尿排便失控或困难、双腿迅速无力';
  assert.equal(Safety.level(s, day), 'urgent');

  s.profile.backNerve = '新发放射痛、麻木或肌力下降';
  assert.equal(Safety.level(s, day), 'review');
});

test('explainable reasons & seated enforcement for fall/meds/knee focus', () => {
  const s = Storage.defaults();
  s.check = { day, level: 'low', screen: 3 };
  s.profile.fall = '有跌倒';
  s.profile.time = 10;
  s.daily[day] = { energy: '有精神', mood: '挺舒心', ability: '和平常一样', sleep: '睡得好', areas: [] };

  const ev = Safety.evaluate(s, day);
  assert.equal(ev.level, 'low');
  assert.ok(ev.moves.length > 0);
  assert.ok(ev.moves.every(m => m.seated), 'fall history enforces seated moves');
  assert.ok(ev.reasons.some(r => r.includes('摔倒')), 'reason explains seated safety');
});

test('sleep bad and mood low reduce volume and prioritize 2-min slow breath', () => {
  const s = Storage.defaults();
  s.check = { day, level: 'low', screen: 3 };
  s.profile.time = 10;
  s.daily[day] = { energy: '一般', mood: '心里难受', ability: '和平常一样', sleep: '睡不好', areas: [] };

  const ev = Safety.evaluate(s, day);
  assert.ok(ev.totalMinutes <= 4, 'capped at 4 min');
  assert.equal(ev.moodTier, 'high');
  assert.equal(ev.mindTasks[0].id, 'breath', 'prioritizes slow breath');
  assert.equal(ev.moves[0].id, 'chest', 'prioritizes chest breathing move');
  assert.ok(ev.supportNote.includes('12356'));
  assert.ok(ev.reasons.some(r => r.includes('睡踏实')));
  assert.ok(ev.reasons.some(r => r.includes('心情')));
});

test('area exclusion removes matching moves and reports reason', () => {
  const s = Storage.defaults();
  s.check = { day, level: 'low', screen: 3 };
  s.daily[day] = { energy: '有精神', mood: '挺舒心', ability: '和平常一样', sleep: '睡得好', areas: ['hand', 'knee'] };

  const ev = Safety.evaluate(s, day);
  assert.ok(!ev.moves.some(m => m.excludeOn.includes('hand') || m.excludeOn.includes('knee')));
  assert.ok(ev.reasons.some(r => r.includes('手或手腕')));
});

test('storage migrates legacy v1 mmd1 data losslessly and validates imports strictly', () => {
  const legacy = {
    log: [{ d: '2026-11-20', min: 6, feel: '刚好', tasks: ['手指关节操', '慢步走'] }],
    lifeLog: [{ d: '2026-11-21', n: '久坐后的小休息', scene: 'back' }],
    body: [{ d: '2026-11-21', w: 64.2, hr: 74 }],
    sleep: [{ d: '2026-11-21', bed: '22:30', wake: '06:30', quality: '睡得好' }],
    scene: { id: 'back', values: { nerve: '均无', stage: '稳定且已明确可活动范围', goal: '护腰目标' } },
    profile: { fall: '没有', chronic: '有稳定慢性病', familiar: true },
    time: 6,
    largeText: true,
    voice: '轻松幽默'
  };

  const migrated = Storage.migrate(legacy, day);
  assert.equal(migrated.version, 2);
  assert.equal(migrated.log[0].tasks[0], '十指张开握拳操');
  assert.equal(migrated.mindLog[0].name, '久坐后的小休息');
  assert.equal(migrated.body[0].w, 64.2);
  assert.ok(migrated.profile.focuses.includes('back'));
  assert.ok(migrated.profile.focuses.includes('chronic'));
  assert.equal(migrated.prefs.largeText, true);
  assert.equal(migrated.prefs.voice, '轻松幽默');

  // 非法导入必须拦截
  assert.equal(Storage.validateImport('not json', day).ok, false);
  assert.equal(Storage.validateImport('{"__proto__":{"polluted":1},"log":[]}', day).ok, false);
  assert.equal(Storage.validateImport('{"body":[{"d":"2026-12-04","sys":80,"dia":120}]}', day).ok, false);

  // 合法导入支持且重置当天 check
  const goodJson = JSON.stringify({
    ...legacy,
    check: { day, level: 'low', screen: 3 },
    mode: { day, light: true, breath: true },
    prefs: { reduceMotion: true }
  });
  const imported = Storage.validateImport(goodJson, day);
  assert.equal(imported.ok, true);
  assert.equal(imported.state.check, null);
  assert.equal(imported.state.prefs.reduceMotion, true);
  assert.equal(imported.state.mode.breath, true);
});

test('comfort kits, midlife/senior guides, deterministic recommendation, and rest mode slow breath', () => {
  assert.equal(Safety.COMFORT_KITS.length, 10);
  const kitIds = new Set(Safety.COMFORT_KITS.map(k => k.id));
  assert.ok(kitIds.has('providerPressure') && kitIds.has('noOneToTalk') && kitIds.has('lostInterest'));
  assert.ok(kitIds.has('overwork') && kitIds.has('shortVideo'));
  for (const kit of Safety.COMFORT_KITS) {
    assert.ok(kit.id && kit.tag && kit.title && kit.listen && kit.reframe && kit.mantra && kit.whenHelp && kit.sourceTag);
    assert.equal(kit.steps.length, 3);
  }

  assert.equal(Safety.HOME_GUIDES.length, 3);
  assert.equal(Safety.MIDLIFE_GUIDES.length, 3);
  assert.equal(Safety.UNLOAD_TAGS.length, 6);
  assert.equal(Safety.ME_TIME_IDEAS.length, 6);
  for (const g of [...Safety.HOME_GUIDES, ...Safety.MIDLIFE_GUIDES]) {
    assert.ok(g.id && g.tag && g.title && g.listen && g.mantra && g.whenHelp && g.sourceTag);
    assert.ok(Array.isArray(g.groups) && g.groups.length >= 2);
    assert.equal(g.steps.length, 3);
  }
  assert.ok(Safety.SOURCES.length >= 10);

  // 睡不好推荐 sleepless
  const sSleep = Storage.defaults();
  sSleep.check = { day, level: 'low', screen: 3 };
  sSleep.daily[day] = { energy: '一般', mood: '挺舒心', ability: '和平常一样', sleep: '睡不好', areas: [] };
  assert.equal(Safety.evaluate(sSleep, day).recommendedKitId, 'sleepless');

  // 血压偏高推荐 bpWorry
  const sBp = Storage.defaults();
  sBp.check = { day, level: 'low', screen: 3 };
  sBp.daily[day] = { energy: '一般', mood: '挺舒心', ability: '和平常一样', sleep: '睡得好', areas: [] };
  sBp.body.push({ d: day, sys: 148, dia: 92 });
  assert.equal(Safety.evaluate(sBp, day).recommendedKitId, 'bpWorry');

  // 中年压力大推荐 providerPressure，心里难受推荐 noOneToTalk，优先解乏动作
  const sMidStress = Storage.defaults();
  sMidStress.profile.stage = 'midlife';
  sMidStress.check = { day, level: 'low', screen: 3 };
  sMidStress.daily[day] = { energy: '一般', mood: '累了或压力大', ability: '和平常一样', sleep: '睡得好', areas: [] };
  const evMid = Safety.evaluate(sMidStress, day);
  assert.equal(evMid.recommendedKitId, 'providerPressure');
  assert.equal(evMid.moodTier, 'care');
  assert.ok(evMid.totalMinutes <= 4);

  sMidStress.daily[day].mood = '心里难受';
  assert.equal(Safety.evaluate(sMidStress, day).recommendedKitId, 'noOneToTalk');

  // 银发模式：上次觉得累推荐 overwork，心里难受推荐 irritable
  const sTired = Storage.defaults();
  sTired.profile.stage = 'senior';
  sTired.check = { day, level: 'low', screen: 3 };
  sTired.daily[day] = { energy: '一般', mood: '挺舒心', ability: '和平常一样', sleep: '睡得好', areas: [] };
  sTired.log.push({ d: day, min: 4, feel: '有点累', tasks: ['十指张开握拳操'] });
  assert.equal(Safety.evaluate(sTired, day).recommendedKitId, 'overwork');

  const sSleepFocus = Storage.defaults();
  sSleepFocus.profile.stage = 'senior';
  sSleepFocus.check = { day, level: 'low', screen: 3 };
  sSleepFocus.profile.focuses = ['sleep'];
  sSleepFocus.daily[day] = { energy: '有精神', mood: '挺舒心', ability: '和平常一样', sleep: '睡得好', areas: [] };
  assert.equal(Safety.evaluate(sSleepFocus, day).recommendedKitId, 'shortVideo');

  const sMood = Storage.defaults();
  sMood.profile.stage = 'senior';
  sMood.check = { day, level: 'low', screen: 3 };
  sMood.daily[day] = { energy: '一般', mood: '心里难受', ability: '和平常一样', sleep: '睡得好', areas: [] };
  assert.equal(Safety.evaluate(sMood, day).recommendedKitId, 'irritable');

  // rest 模式不安排运动，但保留 2 分钟慢呼吸
  const sRest = Storage.defaults();
  sRest.check = { day, level: 'rest', screen: 3 };
  const evRest = Safety.evaluate(sRest, day);
  assert.equal(evRest.moves.length, 0);
  assert.equal(evRest.mindTasks.length, 1);
  assert.equal(evRest.mindTasks[0].id, 'breath');
  assert.ok(evRest.recommendedKitId);
});

test('doctor 30-day summary and family note never leak private journal, and sleep duration handles overnight', () => {
  const s = Storage.demoState(day, 'midlife');
  s.journal.push({ id: 'secret-1', d: day, tag: '家里没法说', text: '绝密树洞内容不应出现在任何外发报告里' });

  const docSummary = Report.buildDoctorSummary(s, day);
  const famSummary = Report.buildFamilyNote(s, day);
  assert.ok(docSummary.includes('近 30 天居家自测汇总'));
  assert.ok(docSummary.includes('均值'));
  assert.ok(!docSummary.includes('绝密树洞内容'));
  assert.ok(!famSummary.includes('绝密树洞内容'));
  assert.ok(!famSummary.includes('长辈'), 'midlife summary should not call user 长辈');

  assert.equal(Report.sleepDurationText('23:30', '06:15'), '6 小时 45 分');
  assert.equal(Report.sleepDurationText('00:10', '06:10'), '6 小时');
});
