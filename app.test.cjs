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
        id, value: '', innerHTML: '', textContent: '', hidden: false,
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
  ['m', 'tb', 'ov', 'tt', 'hi', 'dt', 'gt', 'bp-sys', 'bp-dia', 'bw', 'bh', 'bed', 'wake', 'quality', 'limit', 'familyNote', 'prefVoice'].forEach(makeEl);

  const listeners = {};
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
        toggleAttribute() {},
        setAttribute() {}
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

  return { ctx, store, makeEl, clickAction, listeners };
}

test('full user flow: welcome -> 2-step screening -> move & mind logging -> blood pressure -> family report -> demo isolation', async () => {
  const { ctx, store, makeEl, clickAction } = createHarness();

  // 1. 欢迎页同意保存
  assert.ok(makeEl('m').innerHTML.includes('欢迎来到慢慢动'));
  await clickAction('remember');
  assert.ok(makeEl('m').innerHTML.includes('开始今日 2 步确认'));

  // 2. 第 1 步安全红线 -> 都没有 -> 第 2 步今日状态快选
  await clickAction('ask');
  assert.ok(makeEl('m').innerHTML.includes('第 1 / 2 步'));
  await clickAction('safeClear');
  assert.ok(makeEl('m').innerHTML.includes('第 2 / 2 步'));

  await clickAction('pickDaily', 'mood:有点闷或烦');
  await clickAction('pickDaily', 'sleep:睡不好');
  await clickAction('submitDaily');

  // 3. 验证可解释减量理由 + 2分钟慢呼吸优先
  const todayHtml = makeEl('m').innerHTML;
  assert.ok(todayHtml.includes('今日安排说明'));
  assert.ok(todayHtml.includes('睡踏实'));
  assert.ok(todayHtml.includes('2 分钟慢呼吸放松'));

  // 4. 完成运动记录（点完成 -> 选感受 -> 统一入账）
  const firstMove = ctx.Safety.evaluate(ctx.getState(), ctx.Storage.ymd()).moves[0].n;
  await clickAction('openFeel', firstMove);
  assert.ok(makeEl('ov').innerHTML.includes('刚才练得怎么样'));
  await clickAction('saveMoveFeel', '刚好');
  assert.equal(ctx.getState().log.length, 1);
  assert.equal(ctx.getState().log[0].tasks[0], firstMove);

  // 4b. 档案向导流程：点开 -> 选重点 -> 单选自动前进 -> 暂停保留进度 -> 续填并完成
  await clickAction('tab', 'profile');
  await clickAction('pStart');
  assert.ok(makeEl('m').innerHTML.includes('第 1 /'));
  await clickAction('pAnswer', '65至79岁');
  await clickAction('pToggleFocus', 'back');
  await clickAction('pNext');
  await clickAction('pPause');
  assert.ok(makeEl('m').innerHTML.includes('继续没填完的档案'));
  await clickAction('pStart');
  assert.ok(makeEl('m').innerHTML.includes('第 3 /'));
  await clickAction('tab', 'today');

  // 5. 完成舒心小事记录
  await clickAction('doneMind', '2 分钟慢呼吸放松');
  assert.equal(ctx.getState().mindLog.length, 1);

  // 6. 血压录入与拦截校验
  await clickAction('tab', 'records');
  makeEl('bp-sys').value = '128';
  makeEl('bp-dia').value = '82';
  await clickAction('saveBp');
  assert.equal(ctx.getState().body.at(-1).sys, 128);

  // 非法血压（高压<=低压）不入库
  makeEl('bp-sys').value = '70';
  makeEl('bp-dia').value = '90';
  await clickAction('saveBp');
  assert.equal(ctx.getState().body.length, 1);

  // 7. 生成发给子女的本周健康小报
  const note = ctx.Report.buildFamilyNote(ctx.getState(), ctx.Storage.ymd());
  assert.ok(note.includes('高压 128 / 低压 82'));
  assert.ok(note.includes('舒心/生活小事'));

  // 8. 示范模式隔离：进入后不污染真实 localStorage，退出后完整还原
  const beforeRaw = store.get('mmd1');
  await clickAction('tab', 'mine');
  await clickAction('enterDemo');
  assert.ok(makeEl('m').innerHTML.includes('正在体验示范档案'));
  assert.equal(store.get('mmd1'), beforeRaw);

  await clickAction('exitDemo');
  assert.equal(ctx.getState().body.at(-1).sys, 128);
  assert.equal(ctx.getState().log.length, 1);
});

test('all rendered data-a actions in views are handled by app.js', () => {
  const viewsCode = readFileSync(__dirname + '/views.js', 'utf8');
  const appCode = readFileSync(__dirname + '/app.js', 'utf8');
  const actions = [...viewsCode.matchAll(/data-a="([a-zA-Z0-9_]+)"/g)].map(m => m[1]);
  const uniqueActions = [...new Set(actions)];
  for (const a of uniqueActions) {
    assert.ok(
      appCode.includes(`case '${a}':`) || appCode.includes(`a === '${a}'`),
      `Action "${a}" in views.js must have a handler in app.js`
    );
  }
});
