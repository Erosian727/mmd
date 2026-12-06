const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');

function createHarness() {
  const store = new Map();
  const elements = {};
  const makeEl = id => {
    if (!elements[id]) {
      elements[id] = {
        id, value: '', innerHTML: '', textContent: '', hidden: false, title: '',
        classList: {
          _set: new Set(),
          add(c) { this._set.add(c); },
          remove(c) { this._set.delete(c); },
          contains(c) { return this._set.has(c); }
        },
        focus() {},
        select() {},
        querySelector() { return null; }
      };
    }
    return elements[id];
  };
  ['m', 'tb', 'ov', 'tt', 'hi', 'dt', 'gt', 'themeQuick', 'unloadInput', 'bp-sys', 'bp-dia', 'bw', 'bh', 'bed', 'wake', 'quality', 'limit', 'familyNote', 'prefVoice'].forEach(makeEl);

  const listeners = {};
  const rootAttrs = new Map();
  const ctx = {
    console, Date, Math, Number, String, Array, Object, Set, Map, JSON, RegExp, Error,
    Blob: class { constructor(parts) { this.parts = parts; } },
    URL: { createObjectURL: () => 'blob:test', revokeObjectURL() {} },
    CSS: { escape: s => s },
    setTimeout: () => 1,
    clearTimeout() {},
    confirm: () => true,
    localStorage: {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: k => store.delete(k)
    },
    navigator: {
      clipboard: { writeText: async () => {} }
    },
    location: { protocol: 'file:' },
    window: {
      scrollTo() {},
      addEventListener(type, fn) { (listeners['win:' + type] ??= []).push(fn); }
    },
    document: {
      hidden: false,
      documentElement: {
        toggleAttribute(k, v) { if (v) rootAttrs.set(k, ''); else rootAttrs.delete(k); },
        setAttribute(k, v) { rootAttrs.set(k, String(v)); },
        removeAttribute(k) { rootAttrs.delete(k); }
      },
      querySelector: sel => {
        if (sel.startsWith('#')) return makeEl(sel.slice(1));
        if (sel === 'meta[name="theme-color"]') return { content: '' };
        return null;
      },
      querySelectorAll: () => [],
      createElement: () => ({ click() {} }),
      addEventListener(type, fn) { (listeners['doc:' + type] ??= []).push(fn); }
    }
  };
  ctx.globalThis = ctx;

  for (const [f, exportName] of [
    ['storage.js', 'Storage'],
    ['illustrations.js', 'Illustrations'],
    ['safety.js', 'Safety'],
    ['timers.js', 'Timers'],
    ['report.js', 'Report'],
    ['views.js', 'Views']
  ]) {
    ctx[exportName] = runInNewContext(readFileSync(__dirname + '/' + f, 'utf8') + '\n' + exportName, ctx);
  }
  runInNewContext(readFileSync(__dirname + '/app.js', 'utf8'), ctx);
  ctx.getState = () => runInNewContext('S', ctx);

  async function clickAction(a, v = '') {
    const fakeEvent = {
      target: {
        closest: sel => (sel === '[data-a]' ? { dataset: { a, v } } : null)
      }
    };
    for (const fn of listeners['doc:click'] || []) {
      await fn(fakeEvent);
    }
  }

  return { ctx, store, makeEl, clickAction, listeners, rootAttrs };
}

test('midlife full user flow: welcome -> 1-click safety -> stress unload (tear & save) -> me-time -> bp trend & 30d doctor card -> demo isolation -> dark theme', async () => {
  const { ctx, store, makeEl, clickAction, rootAttrs } = createHarness();

  // 1. 欢迎页默认扛家减压，一步直达安全确认
  assert.ok(makeEl('m').innerHTML.includes('欢迎来到慢慢动'));
  assert.ok(makeEl('m').innerHTML.includes('扛家减压'));
  await clickAction('remember');
  assert.ok(makeEl('m').innerHTML.includes('第 1 / 2 步'));

  // 2. 第 1 步安全线 -> 第 2 步选「累了或压力大」+「睡不好」
  await clickAction('safeClear');
  assert.ok(makeEl('m').innerHTML.includes('第 2 / 2 步'));
  await clickAction('pickDaily', 'mood:累了或压力大');
  await clickAction('pickDaily', 'sleep:睡不好');
  await clickAction('submitDaily');

  // 3. 验证卸担树洞、5分钟微留白、中年护身贴士与2分钟慢呼吸
  const todayHtml = makeEl('m').innerHTML;
  assert.ok(todayHtml.includes('卸担树洞'));
  assert.ok(todayHtml.includes('今日 5 分钟微留白'));
  assert.ok(todayHtml.includes('中年护身底线'));
  assert.ok(todayHtml.includes('2 分钟慢呼吸放松'));

  // 4. 树洞：写完就撕掉（不留痕）+ 悄悄存本机 + 删除
  await clickAction('pickUnloadTag', 'provider');
  makeEl('unloadInput').value = '今天在公司憋了一肚子火';
  await clickAction('tearUnload');
  assert.equal(ctx.getState().journal.length, 0);
  assert.ok(makeEl('m').innerHTML.includes('已撕掉不留痕'));

  await clickAction('pickUnloadTag', 'silent');
  makeEl('unloadInput').value = '在楼下车里坐了十分钟才上楼';
  await clickAction('saveUnload');
  assert.equal(ctx.getState().journal.length, 1);
  assert.equal(ctx.getState().journal[0].tag, '家里没法说');

  // 5. 微留白：换一件 + 完成打卡 + 开启放空倒计时
  await clickAction('nextMeTime');
  const firstIdeaId = ctx.Safety.ME_TIME_IDEAS[0].id;
  await clickAction('doneMeTime', firstIdeaId);
  assert.ok(ctx.getState().mindLog.some(x => x.name.startsWith('微留白：')));
  await clickAction('startMeTimer', '10');
  assert.ok(ctx.getState().phoneEnd > Date.now() + 8 * 60000);

  // 6. 完成运动记录（点完成 -> 选感受 -> 入账）
  const firstMove = ctx.Safety.evaluate(ctx.getState(), ctx.Storage.ymd()).moves[0].n;
  await clickAction('openFeel', firstMove);
  assert.ok(makeEl('ov').innerHTML.includes('刚才感觉怎么样'));
  await clickAction('saveMoveFeel', '刚好');
  assert.equal(ctx.getState().log.length, 1);

  // 7. 血压连续记录 2 次生成趋势图 + 非法拦截 + 30 天复诊医生卡（不含私密树洞）
  await clickAction('tab', 'records');
  makeEl('bp-sys').value = '138';
  makeEl('bp-dia').value = '86';
  await clickAction('saveBp');
  makeEl('bp-sys').value = '128';
  makeEl('bp-dia').value = '82';
  await clickAction('saveBp');
  assert.equal(ctx.getState().body.length, 2);
  assert.ok(makeEl('m').innerHTML.includes('bp-chart'), 'should render SVG bp trend chart when >=2 entries');
  assert.ok(makeEl('m').innerHTML.includes('近 30 天居家自测汇总'));
  assert.ok(!makeEl('m').innerHTML.includes('在楼下车里坐了十分钟'), 'private journal must never leak to records report');

  // 非法血压拦截
  makeEl('bp-sys').value = '70';
  makeEl('bp-dia').value = '90';
  await clickAction('saveBp');
  assert.equal(ctx.getState().body.length, 2);

  // 切到本周小结 Tab
  await clickAction('setReportTab', 'family');
  assert.ok(makeEl('m').innerHTML.includes('本周状态小结'));

  // 8. 档案：阶段一键切换 + 档案向导续填
  await clickAction('tab', 'profile');
  await clickAction('switchStage', 'senior');
  assert.equal(ctx.getState().profile.stage, 'senior');
  await clickAction('pStart');
  assert.ok(makeEl('m').innerHTML.includes('第 1 /'));
  await clickAction('pAnswer', 'senior');
  await clickAction('pAnswer', '65至79岁');
  await clickAction('pToggleFocus', 'back');
  await clickAction('pNext');
  await clickAction('pPause');
  assert.ok(makeEl('m').innerHTML.includes('继续没填完的档案'));

  // 9. 示范隔离 + 夜间沉静手动主题切换 + 静止图示
  const beforeRaw = store.get('mmd1');
  await clickAction('tab', 'mine');
  await clickAction('enterDemo', 'midlife');
  assert.ok(makeEl('m').innerHTML.includes('正在体验示范档案'));
  assert.equal(store.get('mmd1'), beforeRaw);
  await clickAction('exitDemo');
  assert.equal(ctx.getState().body.length, 2);

  await clickAction('tab', 'mine');
  await clickAction('setTheme', 'dark');
  assert.equal(ctx.getState().prefs.theme, 'dark');
  assert.equal(rootAttrs.get('data-theme'), 'dark');
  await clickAction('cycleTheme');
  assert.equal(ctx.getState().prefs.theme, 'light');
  await clickAction('toggleMotion');
  assert.equal(ctx.getState().prefs.reduceMotion, true);

  // 10. 宽心锦囊与护身/居家贴士展开、打卡、慢呼吸与 20 分钟护眼闹钟
  await clickAction('tab', 'today');
  await clickAction('pickKit', 'providerPressure');
  assert.ok(makeEl('m').innerHTML.includes('稳住自己就是稳住家'));
  const beforeMind = ctx.getState().mindLog.length;
  await clickAction('doneKit', 'providerPressure');
  await clickAction('doneKit', 'providerPressure');
  assert.equal(ctx.getState().mindLog.length, beforeMind + 1);

  await clickAction('pickKit', 'shortVideo');
  await clickAction('startKitPhone');
  assert.ok(ctx.getState().phoneEnd > Date.now() + 15 * 60000);

  await clickAction('pickGuide', 'checkupArrows');
  assert.ok(makeEl('m').innerHTML.includes('轻度脂肪肝'));
  await clickAction('doneGuide', 'checkupArrows');
  assert.equal(ctx.getState().mindLog.length, beforeMind + 2);

  await clickAction('pickGuide', 'leftovers');
  assert.ok(makeEl('m').innerHTML.includes('绿叶青菜'));

  await clickAction('startKitBreath');
  const breathTimer = ctx.getState().timers['2 分钟慢呼吸放松'];
  assert.ok(breathTimer && breathTimer.started != null);
});

test('all 14 moves and breath have themed animated SVG and cue text', () => {
  const { ctx } = createHarness();
  assert.equal(ctx.Safety.MOVES.length, 14);
  const ids = [...ctx.Safety.MOVES.map(m => m.id), 'breath'];
  for (const id of ids) {
    const svg = ctx.Illustrations.get(id);
    const cue = ctx.Illustrations.cue(id);
    assert.ok(svg.includes(`ill-${id}`), `${id} svg should have class ill-${id}`);
    assert.ok(svg.includes('anim-'), `${id} svg should have animation class`);
    assert.ok(!/#[0-9a-fA-F]{3,6}/.test(svg), `${id} svg should use CSS variables without hardcoded hex colors`);
    assert.ok(cue.length >= 4, `${id} should have non-empty cue`);
  }
});

test('all rendered data-a actions in views.js and mmd.html are handled by app.js', () => {
  const viewsCode = readFileSync(__dirname + '/views.js', 'utf8');
  const htmlCode = readFileSync(__dirname + '/mmd.html', 'utf8');
  const appCode = readFileSync(__dirname + '/app.js', 'utf8');
  const actions = [
    ...[...viewsCode.matchAll(/data-a="([a-zA-Z0-9_]+)"/g)].map(m => m[1]),
    ...[...htmlCode.matchAll(/data-a="([a-zA-Z0-9_]+)"/g)].map(m => m[1])
  ];
  const uniqueActions = [...new Set(actions)];
  for (const a of uniqueActions) {
    assert.ok(
      appCode.includes(`case '${a}':`) || appCode.includes(`a === '${a}'`),
      `Action "${a}" must have a handler in app.js`
    );
  }
});
