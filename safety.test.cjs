const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');

function loadSafety() {
  const ctx = {};
  const storage = runInNewContext(readFileSync(__dirname + '/storage.js', 'utf8') + '\nStorage', ctx);
  ctx.Storage = storage;
  const safety = runInNewContext(readFileSync(__dirname + '/safety.js', 'utf8') + '\nSafety', ctx);
  return { Storage: storage, Safety: safety };
}

const { Storage, Safety } = loadSafety();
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
  const goodJson = JSON.stringify({ ...legacy, check: { day, level: 'low', screen: 3 } });
  const imported = Storage.validateImport(goodJson, day);
  assert.equal(imported.ok, true);
  assert.equal(imported.state.check, null);
});
