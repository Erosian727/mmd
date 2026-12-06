'use strict';
const Views = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const card = (title, body, cls = '') =>
    `<section class="card${cls ? ' ' + cls : ''}"><h2>${title}</h2>${body}</section>`;

  const btn = (a, title, v = '', extraCls = '') =>
    `<button type="button" class="btn full${extraCls ? ' ' + extraCls : ''}" data-a="${a}" data-v="${esc(v)}">${title}</button>`;

  const select = (id, label, options, current) =>
    `<label for="${id}">${label}</label><select id="${id}">${options.map(x => `<option ${x === current ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`;

  const ICON = {
    speak: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4Z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    copy: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5.5 15H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v.5"/></svg>'
  };

  const speakBtn = text =>
    Timers.Voice.supported()
      ? `<button type="button" class="btn alt small" data-a="speak" data-v="${esc(text)}">${ICON.speak}读给我听</button>`
      : '';

  function welcomeView(selectedStage = 'midlife') {
    const isMid = selectedStage !== 'senior';
    return card(
      '欢迎来到慢慢动',
      `<p>每天给自己留 5 到 10 分钟：松一松发僵的肩颈腰背，把没处说的累吐口气，顺手记下血压和睡眠。</p>
      <label>先挑一个更贴近你现在状态的模式（随时可切换）：</label>
      <div class="stage-grid">
        <button type="button" class="stage-opt${isMid ? ' on' : ''}" aria-pressed="${isMid}" data-a="pickWelcomeStage" data-v="midlife">
          <b>扛家减压（45-60 岁）</b>
          <small>顶压力养家、肩颈腰沉、睡不踏实、想给自己留口喘息时间</small>
        </button>
        <button type="button" class="stage-opt${!isMid ? ' on' : ''}" aria-pressed="${!isMid}" data-a="pickWelcomeStage" data-v="senior">
          <b>居家慢养（60 岁以上）</b>
          <small>稳筋骨防跌倒、稳血压调作息、拉家常式宽心陪伴</small>
        </button>
      </div>
      <p class="mute">100% 离线运行，所有记录和私密树洞只存在你的手机里，不上传云端。本工具为日常保健与减压陪伴，不能代替医生看病。</p>
      ${btn('remember', '开始使用（记录保存在本机）')}
      ${btn('session', '先试用这一次（关掉网页不留记录）', '', 'alt')}
      ${btn('demoWelcome', isMid ? '先看示范效果（53 岁扛家减压示例）' : '先看示范效果（68 岁居家慢养示例）', '', 'alt')}
      <details><summary>什么时候必须马上停止并打 120？</summary><p>${Safety.URGENT_SIGNS}</p><p>${Safety.URGENT_HELP}</p></details>`
    );
  }

  // 第 1 步：一屏身体红线核对
  function screenSafetyView(stage = 'midlife') {
    const isMid = stage === 'midlife';
    return card(
      '开始前，花 3 秒确认身体底线',
      `<p class="mute">安全确认 · 第 1 / 2 步${isMid ? '（扛家辛苦，更不能硬扛危险信号）' : ''}</p>
      <div class="card card-danger">
        <h3>有没有立刻需要急救的情况？</h3>
        <p>${Safety.URGENT_SIGNS}</p>
        ${btn('urgent', '有上面任何一条（查看 120 求助提示）', '', 'danger')}
      </div>
      <div class="card card-warn">
        <h3>有没有需要先问医生的情况？</h3>
        <p>${Safety.REVIEW_SIGNS}</p>
        ${btn('reviewRisk', '有，或者拿不准（今天先歇着）', '', 'alt')}
      </div>
      ${btn('safeClear', '✓ 都没事，身体和平常一样')}
      ${speakBtn('开始前先确认安全线。如果现在有胸闷胸痛、喘不上气、突然嘴歪、半边身子麻木，或者腰腿疼伴随大小便异常，请点红色按钮求助。如果有持续疼痛或刚做完手术拿不准，点黄色按钮。都没事请点最下面绿色按钮。')}`
    );
  }

  // 第 2 步：3 秒今日状态快选
  function screenTodayView(state, draft, today) {
    const hasSleepToday = (state.sleep || []).some(x => x.d === today);
    const isMid = (state.profile?.stage || 'midlife') === 'midlife';
    const chipRow = (field, opts) =>
      `<div class="row">${opts.map(o =>
        `<button type="button" class="chip${draft[field] === o ? ' on' : ''}" aria-pressed="${draft[field] === o}" data-a="pickDaily" data-v="${esc(field + ':' + o)}">${esc(o)}</button>`
      ).join('')}</div>`;

    const areaChips = `<div class="row">${Object.entries(Safety.AREAS).map(([k, info]) => {
      const on = (draft.areas || []).includes(k);
      return `<button type="button" class="chip${on ? ' on' : ''}" aria-pressed="${on}" data-a="toggleArea" data-v="${k}">${on ? '✓ ' : ''}${esc(info.label)}</button>`;
    }).join('')}</div>`;

    const moodOpts = isMid
      ? ['挺舒心', '累了或压力大', '有点闷或烦', '心里难受']
      : ['挺舒心', '有点闷或烦', '累了或压力大', '心里难受'];

    return card(
      '今天感觉怎么样？点几下就好',
      `<p class="mute">今日状态 · 第 2 / 2 步（不用打字）</p>
      <label>1. 今天精力怎么样？</label>
      ${chipRow('energy', ['需要多休息', '一般', '有精神'])}
      <label>2. 现在心里什么感觉？</label>
      ${chipRow('mood', moodOpts)}
      <label>3. 今天打算怎么活动？</label>
      ${chipRow('ability', ['和平常一样', '只适合坐姿', '今天想休息'])}
      ${hasSleepToday
        ? `<p class="mute" style="margin-top:12px">✓ 昨晚睡眠已经记过了（${esc(state.sleep.findLast(x => x.d === today)?.quality)}），直接按这个帮你安排。</p>`
        : `<label>4. 昨晚睡得踏实吗？</label>${chipRow('sleep', ['睡得好', '一般', '睡不好'])}`}
      <details ${(draft.areas || []).length ? 'open' : ''}>
        <summary>哪儿发僵酸痛想避开？（没有就不点）</summary>
        ${areaChips}
      </details>
      ${btn('submitDaily', '好了，看看今天的安排')}
      ${btn('backSafety', '返回上一步看安全线', '', 'alt')}`
    );
  }

  function urgentCard() {
    return card(
      '先停下！请立刻寻求急救帮助',
      `<p role="alert"><b>${Safety.URGENT_HELP}</b></p>
      <p>您提到的警示症状：${Safety.URGENT_SIGNS}</p>
      ${speakBtn(Safety.URGENT_HELP)}
      ${btn('ask', '症状看错了，重新核对', '', 'alt')}`,
      'card-danger'
    );
  }

  function reviewCard(state) {
    const pRisk = Safety.profileRisk(state);
    const reasonText = pRisk === 'review'
      ? '健康档案里记着腰腿还在加重/麻木期，或近期住过院还没和医生确认能怎么动。'
      : '现在有需要先让医生看一看的不适，今天先歇着，绝不硬扛。';
    return card(
      '今天先暂停锻炼，稳妥最要紧',
      `<p>${reasonText}</p>
      <p>联系医生确认安全活动范围后，再点下面按钮重新评估。如果突然出现以下情况，请立刻打 120：${Safety.URGENT_SIGNS}</p>
      ${speakBtn(reasonText + '今天先暂停锻炼，联系医生确认安全后再活动。')}
      ${btn('ask', '已找医生确认，重新评估', '', 'alt')}
      ${btn('tab', '去更新我的健康档案', 'profile', 'alt')}`,
      'card-warn'
    );
  }

  function crisisCard() {
    return card(
      '先别一个人硬扛，找个可靠的人陪着你',
      `<p role="alert"><b>${Safety.CRISIS_HELP}</b></p>
      <p class="mute">全国统一心理援助热线（免费保密）：<b>12356</b> · 紧急危险急救：<b>120</b></p>
      <p class="mute">参考资料：中国疾控中心心理健康科普、世卫组织中文危机支持（${Safety.SOURCE_DATE} 核对）</p>
      ${speakBtn(Safety.CRISIS_HELP)}
      ${btn('ask', '我现在安全了，重新看今日状态', '', 'alt')}`,
      'card-calm'
    );
  }

  function taskBlock(item, state, today) {
    const isMove = !item.kind;
    const done = isMove
      ? (state.log || []).some(x => x.d === today && x.tasks?.includes(item.n))
      : (state.mindLog || []).some(x => x.d === today && x.name === item.n);

    const timer = state.timers?.[item.n]?.day === today && state.timers[item.n].total === item.m * 60000
      ? state.timers[item.n]
      : null;
    const totalMs = item.m * 60000;
    const leftMs = timer ? Timers.remaining(timer) : totalMs;
    const elapsedMs = totalMs - leftMs;
    const isRunning = Boolean(timer && timer.started != null && leftMs > 0);
    const isPaused = Boolean(timer && timer.started == null && leftMs > 0);
    const illHtml = item.breath
      ? Illustrations.get('breath')
      : item.id ? Illustrations.get(item.id) : '';
    const cueText = item.breath
      ? Illustrations.cue('breath')
      : item.id ? Illustrations.cue(item.id) : '';

    let breathHtml = '';
    if (item.breath && timer && leftMs > 0) {
      const phase = Timers.breathPhase(elapsedMs);
      breathHtml = `<div class="breath-box" data-breath="${esc(item.n)}">
        <div class="breath-orb ${phase.cls}">${phase.label}</div>
        <p class="breath-text">${phase.hint}</p>
      </div>`;
    }

    const readText = `${item.n}，大约 ${item.m} 分钟。${(item.how || []).join(' ')}做到${item.feel}。如果${item.stop}`;

    return `<article class="task">
      <div class="task-head">
        ${illHtml ? `<div class="task-ill${isRunning ? ' is-running' : isPaused ? ' is-paused' : ''}">${illHtml}${cueText ? `<span class="ill-cue">${esc(cueText)}</span>` : ''}</div>` : ''}
        <div class="task-info">
          <h3>${esc(item.n)} · ${item.m} 分钟</h3>
          <ul class="task-steps">
            ${(item.how || []).map((step, idx) => `<li><b>第${idx + 1}步：</b>${esc(step)}</li>`).join('')}
            <li><b>舒服度：</b>${esc(item.feel)}</li>
            <li><b>什么时候停：</b>${esc(item.stop)}</li>
          </ul>
        </div>
      </div>
      ${breathHtml}
      <div data-clock="${esc(item.n)}">
        <span class="clock">${timer ? (leftMs ? Timers.durationText(leftMs) : '✓ 时间到了，歇口气，记得点下面记下来') : ''}</span>
        <progress max="${totalMs}" value="${elapsedMs}" aria-label="${esc(item.n)}计时进度"></progress>
      </div>
      <div class="row">
        ${leftMs ? btn(timer?.started != null ? 'pause' : 'timer', timer?.started != null ? '暂停计时' : timer ? '继续计时' : '开始计时', item.n, 'alt') : ''}
        ${timer ? btn('restart', '重头再计', item.n, 'alt') : ''}
        ${speakBtn(readText)}
      </div>
      ${done
        ? `<button type="button" class="item done" disabled>✓ 今天已完成并记入记录</button>`
        : `<button type="button" class="btn full" data-a="${isMove ? 'openFeel' : 'doneMind'}" data-v="${esc(item.n)}">✓ 完成了，记下来</button>`}
    </article>`;
  }

  // 卸担树洞：解决“回家没人谈心、心里话无处放”
  function unloadCard(state, ui) {
    const tags = Safety.UNLOAD_TAGS || [];
    const activeTag = ui.unloadTag || '';
    const replyObj = ui.unloadReply || null;
    const journal = Array.isArray(state.journal) ? state.journal.slice(-5).reverse() : [];

    const tagButtons = tags.map(t => {
      const on = activeTag === t.id;
      return `<button type="button" class="chip${on ? ' on' : ''}" aria-pressed="${on}" data-a="pickUnloadTag" data-v="${t.id}">${esc(t.label)}</button>`;
    }).join('');

    let replyHtml = '';
    if (replyObj) {
      replyHtml = `<div class="unload-reply">
        <p style="margin-top:0"><b>${esc(replyObj.title)}</b></p>
        <p>${esc(replyObj.text)}</p>
        <div class="row">
          <button type="button" class="btn calm small" data-a="startKitBreath">做 2 分钟放气呼吸</button>
          <button type="button" class="btn alt small" data-a="startMeTimer" data-v="10">给自己 10 分钟静一静</button>
        </div>
      </div>`;
    }

    const historyHtml = journal.length
      ? `<details><summary>我的私密随笔（共 ${state.journal.length} 条 · 仅存本机，绝不进任何报告）</summary>
          ${journal.map(j => `<div class="journal-item">
            <div class="journal-head">
              <span>${esc(j.d)}${j.tag ? ' · ' + esc(j.tag) : ''}</span>
              <button type="button" class="link-del" data-a="delJournal" data-v="${esc(j.id)}">删掉</button>
            </div>
            ${j.text ? `<p style="margin:0">${esc(j.text)}</p>` : ''}
          </div>`).join('')}
        </details>`
      : '';

    return card(
      '卸担树洞 · 说句没法跟家里说的话',
      `<p class="mute">不用装坚强，也不必打长字。点一个此刻的感受，或者敲两句实话——只存在你本机，想撕就撕。</p>
      <div class="row">${tagButtons}</div>
      <label for="unloadInput">想写点什么就写两句（不写也能直接点下面吐口气）</label>
      <textarea id="unloadInput" maxlength="200" placeholder="这里绝不上传、绝不进家人或医生报告。写两个字“真累”也行…">${esc(ui.unloadDraft || '')}</textarea>
      <div class="row">
        <button type="button" class="btn calm" data-a="tearUnload">写完就撕掉（不留痕）</button>
        <button type="button" class="btn alt" data-a="saveUnload">悄悄存本机</button>
      </div>
      ${replyHtml}
      ${historyHtml}`,
      'card-calm'
    );
  }

  // 今日 5 分钟微留白：解决“没有自己的时间、兴趣都快没了”
  function meTimeCard(state, today, ui) {
    const ideas = Safety.ME_TIME_IDEAS || [];
    const daySeed = Number(today.slice(-2)) || 1;
    const idx = ((daySeed + (ui.meTimeOffset || 0)) % ideas.length + ideas.length) % ideas.length;
    const idea = ideas[idx];
    const entryName = '微留白：' + idea.title;
    const done = (state.mindLog || []).some(x => x.d === today && x.name === entryName);

    return card(
      '今日 5 分钟微留白（只归你自己）',
      `<p class="mute">长期扛压时“没兴趣”不是冷漠，是精力耗干了。先每天抢回几分钟不为家也不为工作的小空隙，慢慢把生活气捂热。</p>
      <div class="metime-box">
        <h3>${esc(idea.title)} · 约 ${idea.mins} 分钟</h3>
        <p style="margin:4px 0 0">${esc(idea.desc)}</p>
        <div class="row">
          <button type="button" class="btn alt small" data-a="nextMeTime">换一件</button>
          <button type="button" class="btn alt small" data-a="startMeTimer" data-v="${idea.mins}">开启 ${idea.mins} 分钟放空倒计时</button>
        </div>
      </div>
      ${done
        ? '<button type="button" class="item done" disabled>✓ 今天已经给自己留出这几分钟了</button>'
        : `<button type="button" class="btn full" data-a="doneMeTime" data-v="${esc(idea.id)}">✓ 这几分钟留给自己了，记一下</button>`}`,
      'card-quiet'
    );
  }

  function comfortKitCard(state, ev, today, activeKitId) {
    const allKits = Safety.COMFORT_KITS || [];
    const isMid = ev.stage === 'midlife';
    const primaryKits = allKits.filter(k => k.stage === 'both' || k.stage === (isMid ? 'midlife' : 'senior'));
    const secondaryKits = allKits.filter(k => !primaryKits.includes(k));

    const lastSleep = Array.isArray(state.sleep) ? state.sleep.findLast(x => x.d === today) : null;
    const sleepBad = (lastSleep?.quality || state.daily?.[today]?.sleep) === '睡不好';
    const hasCareSignal = ev.moodTier === 'high' || ev.moodTier === 'care' || sleepBad || ev.recommendedKitId === 'overwork' || ev.recommendedKitId === 'providerPressure';
    const selectedId = activeKitId !== null
      ? activeKitId
      : ((ev.moodTier === 'high' || ev.moodTier === 'care') ? ev.recommendedKitId : '');

    const renderBtns = list => list.map(kit => {
      const on = selectedId === kit.id;
      const done = (state.mindLog || []).some(x => x.d === today && x.name === '宽心锦囊：' + kit.tag);
      const isRec = hasCareSignal && kit.id === ev.recommendedKitId;
      return `<button type="button" class="kit-btn${on ? ' on' : ''}" aria-pressed="${on}" data-a="pickKit" data-v="${kit.id}">
        <span>${done ? '✓ ' : ''}${esc(kit.tag)}</span>
        ${isRec ? '<small>贴合此刻</small>' : ''}
      </button>`;
    }).join('');

    const activeKit = allKits.find(x => x.id === selectedId);
    let panelHtml = '<p class="mute" style="margin-top:10px">点上面任意一条，不讲大道理，给你实在能落地的 3 个小办法。</p>';
    if (activeKit) {
      const done = (state.mindLog || []).some(x => x.d === today && x.name === '宽心锦囊：' + activeKit.tag);
      const readKit = `${activeKit.title}。先听懂你：${activeKit.listen} 换个角度聊两句：${activeKit.reframe} 现在就能试的三个小办法：${activeKit.steps.join(' ')} 心里默念：${activeKit.mantra} ${activeKit.whenHelp}`;
      panelHtml = `<div class="kit-panel">
        <h3>${esc(activeKit.title)}</h3>
        <div class="kit-quote"><b>先听懂您：</b>${esc(activeKit.listen)}</div>
        <p><b>换个角度聊两句：</b>${esc(activeKit.reframe)}</p>
        <p><b>现在就能试的 3 个小办法：</b></p>
        <ol class="kit-steps">${activeKit.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
        <div class="kit-mantra">心里默念：${esc(activeKit.mantra)}</div>
        <div class="kit-help"><b>什么时候要找医生或求助：</b>${esc(activeKit.whenHelp)}</div>
        <p class="kit-source">${esc(activeKit.sourceTag)}</p>
        <div class="row">
          ${speakBtn(readKit)}
          ${activeKit.suggestBreath ? '<button type="button" class="btn calm small" data-a="startKitBreath">先做 2 分钟慢呼吸</button>' : ''}
          ${activeKit.suggestPhoneTimer ? '<button type="button" class="btn calm small" data-a="startKitPhone">设个 20 分钟护眼闹钟</button>' : ''}
        </div>
        ${done
          ? '<button type="button" class="item done" disabled>✓ 今天已用过这个宽心锦囊</button>'
          : `<button type="button" class="btn full" data-a="doneKit" data-v="${activeKit.id}">✓ 心里松了些，记下来</button>`}
      </div>`;
    }

    const otherOpen = secondaryKits.some(k => k.id === selectedId);
    const extraHtml = secondaryKits.length
      ? `<details ${otherOpen ? 'open' : ''}><summary>更多话题（${isMid ? '银发居家类' : '中年扛压类'}）</summary><div class="kit-grid">${renderBtns(secondaryKits)}</div></details>`
      : '';

    return card(
      '心里有事？打开宽心锦囊',
      `<p class="mute">${isMid
        ? '参照世卫组织与英国健康指引：扛家压力、回家没人聊、提不起劲、失眠或体检发慌，点开看看实在办法。'
        : '参照世卫组织与英国健康指引整理的暖心问答：睡不着、闲不住怕没用、刷手机停不下这些烦心事，点开聊聊怎么办。'}</p>
      <div class="kit-grid">${renderBtns(primaryKits)}</div>
      ${extraHtml}
      ${panelHtml}`,
      'card-calm'
    );
  }

  function guidesCard(state, ev, today, activeGuideId) {
    const isMid = ev.stage === 'midlife';
    const primary = isMid ? (Safety.MIDLIFE_GUIDES || []) : (Safety.HOME_GUIDES || []);
    const secondary = isMid ? (Safety.HOME_GUIDES || []) : (Safety.MIDLIFE_GUIDES || []);
    const allGuides = [...primary, ...secondary];
    const selectedId = activeGuideId || '';

    const renderBtns = list => list.map(g => {
      const on = selectedId === g.id;
      const done = (state.mindLog || []).some(x => x.d === today && (x.name === '实用贴士：' + g.tag || x.name === '居家安心：' + g.tag));
      return `<button type="button" class="guide-btn${on ? ' on' : ''}" aria-pressed="${on}" data-a="pickGuide" data-v="${g.id}">${done ? '✓ ' : ''}${esc(g.tag)}</button>`;
    }).join('');

    const activeGuide = allGuides.find(x => x.id === selectedId);
    let panelHtml = `<p class="mute" style="margin-top:10px">${isMid
      ? '体检箭头怎么看、久坐熬夜怎么低成本护底盘、胸背痛保命底线，点一条看看。'
      : '剩饭菜怎么放、摸完小猫咋洗手、窗台杂物怎么收，点一条看看顺手就能做的习惯。'}</p>`;

    if (activeGuide) {
      const done = (state.mindLog || []).some(x => x.d === today && (x.name === '居家安心：' + activeGuide.tag || x.name === '实用贴士：' + activeGuide.tag));
      const groupText = activeGuide.groups.map(([k, v]) => `${k}，${v}`).join(' ');
      const readGuide = `${activeGuide.title}。${activeGuide.listen} ${groupText} 顺手三个小习惯：${activeGuide.steps.join(' ')} ${activeGuide.mantra} ${activeGuide.whenHelp}`;
      panelHtml = `<div class="guide-panel">
        <h3>${esc(activeGuide.title)}</h3>
        <div class="guide-quote"><b>先说实话：</b>${esc(activeGuide.listen)}</div>
        <ul class="guide-groups">${activeGuide.groups.map(([k, v]) => `<li><b>${esc(k)}：</b>${esc(v)}</li>`).join('')}</ul>
        <p><b>顺手就能做的 3 件事：</b></p>
        <ol class="kit-steps">${activeGuide.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
        <div class="kit-mantra">记在心里：${esc(activeGuide.mantra)}</div>
        <div class="kit-help"><b>特别提醒：</b>${esc(activeGuide.whenHelp)}</div>
        <p class="kit-source">${esc(activeGuide.sourceTag)}</p>
        <div class="row">${speakBtn(readGuide)}</div>
        ${done
          ? '<button type="button" class="item done" disabled>✓ 今天已记下这条贴士</button>'
          : `<button type="button" class="btn full" data-a="doneGuide" data-v="${activeGuide.id}">✓ 记在心里了</button>`}
      </div>`;
    }

    const otherOpen = secondary.some(g => g.id === selectedId);
    const extraHtml = secondary.length
      ? `<details ${otherOpen ? 'open' : ''}><summary>${isMid ? '查看居家安全贴士（剩菜 / 宠物 / 窗台）' : '查看中年护身贴士（体检 / 久坐 / 心梗信号）'}</summary><div class="guide-grid">${renderBtns(secondary)}</div></details>`
      : '';

    return card(
      isMid ? '中年护身底线（少走弯路、守住本钱）' : '居家安心小贴士（吃得稳、住得安）',
      `<div class="guide-grid">${renderBtns(primary)}</div>${extraHtml}${panelHtml}`
    );
  }

  function todayView(state, ev, today, phoneEnd, ui) {
    if (ev.level === 'crisis') return crisisCard();
    if (ev.level === 'urgent') return urgentCard();
    if (ev.level === 'review') return reviewCard(state);
    if (ev.level === 'pending') {
      const last = state.daily?.[today];
      return card(
        '先看看今天的身体和状态',
        `<p>花 3 秒确认今天的安全底线和精神头，给你挑最不费劲的一两件小事。</p>
        ${btn('ask', last ? '更新今天的安全与状态' : '开始今日 2 步确认')}`
      );
    }

    const blocks = [];
    const isMid = ev.stage === 'midlife';
    const isLight = state.mode?.day === today && state.mode.light;
    const moodPriority = ev.moodTier === 'high' || ev.moodTier === 'care';

    // 1. 今日节奏说明卡（精简不啰嗦）
    const reasonIntro = ev.level === 'rest'
      ? (isMid ? '今天选了休息，不催你锻炼，把这几分钟留给喘口气和放空。' : '今天您选了休息，咱不硬练，把时间留给喘口气和舒舒心。')
      : (isMid
        ? `今天安排了约 ${ev.totalMinutes} 分钟实用拉伸或步行，解乏为主，绝不硬撑。`
        : `今天给您安排了约 ${ev.totalMinutes} 分钟的轻松活动，不求快，舒服最要紧。`);
    const readSummary = reasonIntro + ' ' + ev.reasons.join(' ');
    blocks.push(card(
      '今日安排说明',
      `<p>${reasonIntro}</p>
      <ul class="reasons">${ev.reasons.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
      <div class="row">
        ${speakBtn(readSummary)}
        ${ev.level === 'low' ? `<button type="button" class="btn alt small" data-a="light">${isLight ? '恢复平常节奏' : '今天太累，改得更轻'}</button>` : ''}
        <button type="button" class="btn alt small" data-a="ask">状态变了，重选一下</button>
      </div>
      <details>
        <summary>为什么按这个原则安排？（国内外权威健康依据 · ${Safety.SOURCE_DATE} 核对）</summary>
        ${ev.sources.map(s => `<p><b>${esc(s.title)}</b><br><span class="mute">${esc(s.summary)}</span></p>`).join('')}
      </details>`
    ));

    // 2. 情绪关怀 + 卸担树洞（压力大/心情低或中年模式优先置顶）
    if (moodPriority) {
      blocks.push(card(
        ev.moodTier === 'high' ? '心里的累，也值得被认真对待' : '今天累了或心里堵，先把肩放下来',
        `<p>${esc(ev.supportNote)}</p>
        <div class="row">
          ${speakBtn(ev.supportNote)}
          <button type="button" class="btn calm small" data-a="crisis">实在撑不住，查看免费援助 12356</button>
        </div>`,
        'card-calm'
      ));
      blocks.push(unloadCard(state, ui));
    } else if (isMid) {
      blocks.push(unloadCard(state, ui));
    } else if (ev.supportNote) {
      blocks.push(card('顺便照顾好心情', `<p>${esc(ev.supportNote)}</p>`, 'card-calm'));
    }

    // 3. 中年专属「今日 5 分钟微留白」（找回自己的时间和生活气）
    if (isMid) {
      blocks.push(meTimeCard(state, today, ui));
    }

    // 4. 动一动区
    if (ev.level === 'low') {
      blocks.push(card(
        isMid ? '动一动 · 解乏松筋骨' : '动一动 · 稳当练筋骨',
        ev.moves.length
          ? `<p class="mute">挑一个顺手的点「开始计时」，做完点下面绿按钮记下来就行。</p>${ev.moves.map(m => taskBlock(m, state, today)).join('')}`
          : '<p>按今天避开的部位，适合的动作很少，歇着就好，不勉强。</p>'
      ));
    }

    // 5. 慢呼吸 + 顺手小事区
    const careTasks = [...ev.mindTasks, ...ev.lifeTasks];
    if (careTasks.length) {
      blocks.push(card(
        isMid ? '放气呼吸 & 护身小习惯' : '舒舒心 & 居家小事',
        `<p class="mute">${isMid ? '不花钱不费劲，挑一件顺手做完，替自己把节奏稳住。' : '身体和心情一样重要。挑一件顺心的做完，同样点按钮记下来。'}</p>
        ${careTasks.map(t => taskBlock(t, state, today)).join('')}`,
        'card-calm'
      ));
    }

    // 6. 宽心锦囊
    blocks.push(comfortKitCard(state, ev, today, ui.activeKitId));

    // 7. 若银发模式且未在顶部展示树洞，放在这里方便随时倾诉
    if (!isMid && !moodPriority) {
      blocks.push(unloadCard(state, ui));
    }

    // 8. 护身 / 居家安心贴士
    blocks.push(guidesCard(state, ev, today, ui.activeGuideId));

    // 9. 放空 / 护眼倒计时
    const phoneBody = phoneEnd
      ? `<p id="gt" class="clock">距离休息/放空结束 ${Timers.durationText(phoneEnd - Date.now())}</p>${btn('stopPhone', '先停掉倒计时', '', 'alt')}`
      : `${select('limit', '倒计时多久后提醒我（留在当前页面生效）', ['5', '10', '20', '30', '45'], isMid ? '10' : '30')}${btn('startPhone', '开始放空 / 护眼倒计时', '', 'alt')}`;
    blocks.push(card(
      isMid ? '放空 / 护眼小闹钟' : '护眼小闹钟',
      `<details ${phoneEnd ? 'open' : ''}><summary>设定给自己留白或看手机休息提醒</summary>${phoneBody}</details>`
    ));

    // 10. 常驻温和求助页脚
    blocks.push(`<div class="footer-help">
      <p class="mute" style="margin:0 0 8px">有任何胸闷头晕，或心里实在压得喘不过气：</p>
      <div class="row" style="margin-top:0">
        <button type="button" class="btn alt small" data-a="crisis">心理援助 12356</button>
        <button type="button" class="btn alt small" data-a="urgent">急救 120 说明</button>
      </div>
    </div>`);

    return blocks.join('');
  }

  // 档案问答向导（按阶段智能分支，中年跳过高龄防跌倒题）
  const PROFILE_STEPS = [
    { key: 'stage', title: '哪种使用模式更贴近你现在的状态？', stageSpecial: true },
    { key: 'age', title: '你在哪个年龄段？', opts: ['50岁以下', '50至64岁', '65至79岁', '80岁及以上'] },
    { key: 'focuses', title: '平时最想重点照顾哪几块？（可多选）', multi: true },
    { key: 'mobility', title: '平时在家里走路稳当吗？', opts: ['独立行走', '需要扶持或坐姿活动'], seniorOnly: true },
    { key: 'fall', title: '过去一年，有没有摔倒过？', opts: ['没有', '有跌倒'], seniorOnly: true },
    { key: 'chronic', title: '体检或医生说过有血压高、血脂/血糖高这类慢性病吗？', opts: ['无已知相关疾病', '有稳定慢性病'] },
    { key: 'history', title: '最近半年有没有住过院或做过手术？', opts: ['无近期变化', '近期住院或手术'] },
    { key: 'meds', title: '医生提醒过吃的药会让人头晕或影响血糖吗？', opts: ['未被告知有影响', '可能影响平衡或血糖'] },
    { key: 'familiar', title: '关于自己现在能做哪些活动，心里有数吗？', opts: ['清楚', '还不确定'] },
    { key: 'backCheck', title: '既然重点护腰，确认一下现在的腰腿情况', backSpecial: true },
    { key: 'style', title: '更习惯哪种放松或动法？', opts: ['坐着拉伸松筋骨', '下班或天气好愿意出去走走'] },
    { key: 'time', title: '状态还行时，每天愿意给自己留几分钟？', opts: ['2', '4', '6', '10', '15'], suffix: ' 分钟' },
    { key: 'moodLong', title: '最近这段时间，情绪低落或提不起劲会不会持续影响生活？', opts: ['偶尔', '持续两周或明显影响生活'] },
    { key: 'goalAndFollow', title: '最后留一句给自己的小目标（不用填也行）', textSpecial: true }
  ];

  function visibleProfileSteps(draftAnswers) {
    const isMid = (draftAnswers.stage || 'midlife') === 'midlife';
    return PROFILE_STEPS.filter(st => {
      if (st.seniorOnly && isMid) return false;
      if (st.key === 'backCheck') return (draftAnswers.focuses || []).includes('back');
      return true;
    });
  }

  function profileWizardView(state) {
    const d = state.drafts?.profile || {
      step: 0,
      answers: {
        ...state.profile,
        stage: state.profile.stage || 'midlife',
        focuses: [...(state.profile.focuses || [])],
        familiar: state.profile.familiar ? '清楚' : '还不确定',
        style: state.profile.style === 'walk' ? '下班或天气好愿意出去走走' : '坐着拉伸松筋骨',
        time: String(state.profile.time || 6)
      }
    };
    const steps = visibleProfileSteps(d.answers);
    const idx = Math.min(Math.max(0, d.step || 0), steps.length - 1);
    const st = steps[idx];
    const a = d.answers;

    let body = `<p class="mute">完善健康档案 · 第 ${idx + 1} / ${steps.length} 题</p>`;
    if (st.stageSpecial) {
      const isMid = (a.stage || 'midlife') === 'midlife';
      body += `<div class="stage-grid">
        <button type="button" class="stage-opt${isMid ? ' on' : ''}" aria-pressed="${isMid}" data-a="pAnswer" data-v="midlife">
          <b>扛家减压（45-60 岁）</b>
          <small>侧重减压卸担、松颈肩护腰、体检慢病追踪</small>
        </button>
        <button type="button" class="stage-opt${!isMid ? ' on' : ''}" aria-pressed="${!isMid}" data-a="pAnswer" data-v="senior">
          <b>居家慢养（60 岁以上）</b>
          <small>侧重稳步防跌倒、居家安全、给子女报平安</small>
        </button>
      </div>`;
      body += btn('pNext', '沿用当前模式，继续', '', 'alt');
    } else if (st.multi) {
      body += Safety.FOCUSES.map(f => {
        const on = (a.focuses || []).includes(f.id);
        return `<button type="button" class="item answer" aria-pressed="${on}" data-a="pToggleFocus" data-v="${f.id}"><span>${on ? '☑' : '□'} <b>${esc(f.label)}</b><br><small class="mute">${esc(f.desc)}</small></span></button>`;
      }).join('');
      body += btn('pNext', '选好了，下一题');
    } else if (st.backSpecial) {
      body += select('p-backStage', '目前腰背状态', ['稳定且已明确可活动范围', '尚未明确', '新发、加重或医生要求暂停'], a.backStage || '稳定且已明确可活动范围');
      body += select('p-backNerve', '现在有下面这些感受吗？', [
        '均无',
        '新发放射痛、麻木或肌力下降',
        '会阴麻木、排尿排便失控或困难、双腿迅速无力'
      ], a.backNerve || '均无');
      body += `<p class="mute">提示：“放射痛”指腰痛顺着屁股往腿上串着疼；“会阴麻木”指大腿根和屁股发麻或突然憋不住尿。</p>`;
      body += btn('pNextBack', '保存这一步，继续');
    } else if (st.textSpecial) {
      body += `<label for="p-goal">本月想给自己做成的一件小事（选填）</label><input id="p-goal" maxlength="80" placeholder="例如：每晚留 10 分钟不看消息、饭后慢走一圈" value="${esc(a.goal || '')}">`;
      body += `<label for="p-follow">如果约了体检或复查，哪天？（选填）</label><input id="p-follow" type="date" value="${esc(a.followDate || '')}">`;
      body += btn('pFinish', '✓ 保存我的健康档案');
    } else {
      const val = String(a[st.key] ?? '');
      body += st.opts.map(opt =>
        `<button type="button" class="item answer" aria-pressed="${val === opt}" data-a="pAnswer" data-v="${esc(opt)}">${val === opt ? '✓　' : ''}${esc(opt)}${st.suffix || ''}</button>`
      ).join('');
      body += btn('pNext', val ? '沿用已选，继续' : '先跳过这一题', '', 'alt');
    }

    if (idx > 0) body += btn('pBack', '返回上一题', '', 'alt');
    body += btn('pPause', '先歇一会，保存进度', '', 'alt');
    return card(st.title, body);
  }

  function profileView(state, today) {
    if (state.drafts?.profile && state.drafts.profile.active) {
      return profileWizardView(state);
    }
    const p = state.profile || {};
    const isMid = (p.stage || 'midlife') === 'midlife';
    const focusBadges = (p.focuses || []).map(id => {
      const f = Safety.FOCUSES.find(x => x.id === id);
      return f ? `<span class="badge">${esc(f.label)}</span>` : '';
    }).join('');
    const due = !p.updatedDay || (new Date(today + 'T12:00:00') - new Date(p.updatedDay + 'T12:00:00')) / 86400000 >= 30;
    const followHint = p.followDate
      ? `<p>预约复查/体检日期：<b>${esc(p.followDate)}</b>${p.followDate <= today ? '（日子到了或已过，记得去查一下）' : ''}</p>`
      : '';

    return card(
      '我的健康档案（一套档案管全部）',
      `<label style="margin-top:4px">当前模式（点一下立刻切换风格与内容）</label>
      <div class="stage-grid">
        <button type="button" class="stage-opt${isMid ? ' on' : ''}" aria-pressed="${isMid}" data-a="switchStage" data-v="midlife">
          <b>扛家减压</b>
          <small>减压树洞 · 5 分钟留白 · 松颈护腰 · 复诊汇总</small>
        </button>
        <button type="button" class="stage-opt${!isMid ? ' on' : ''}" aria-pressed="${!isMid}" data-a="switchStage" data-v="senior">
          <b>居家慢养</b>
          <small>防跌倒 · 居家安全 · 暖心陪伴 · 子女小报</small>
        </button>
      </div>
      <p>${p.updatedDay ? `上次更新：${esc(p.updatedDay)}` : '还没完善档案，点下面 1 分钟点选就好，不用打字。'}</p>
      <div>${focusBadges || '<span class="badge">暂未选重点照顾方向</span>'}</div>
      <p><b>平时偏好：</b>${p.style === 'walk' ? '天气好愿意出去走走' : '坐着拉伸更顺手'} · 每天约 ${esc(p.time || 6)} 分钟</p>
      <p><b>身体底细：</b>${esc(p.chronic)}${!isMid ? ` · ${esc(p.mobility)} · ${p.fall === '有跌倒' ? '近一年有跌倒史' : '近一年未跌倒'}` : ''}</p>
      ${p.goal ? `<p><b>我的小目标：</b>${esc(p.goal)}</p>` : ''}
      ${followHint}
      ${btn('pStart', state.drafts?.profile ? '继续没填完的档案' : due ? '填写 / 更新我的档案' : '修改关注重点或档案')}
      ${btn('ask', '去更新今天的身体与状态', '', 'alt')}`
    );
  }

  // 纯内联 SVG 血压趋势图（近 10 次）
  function bpTrendSvg(bpList) {
    if (!Array.isArray(bpList) || bpList.length < 2) return '';
    const W = 360, H = 152, padL = 34, padR = 16, padT = 18, padB = 26;
    const allVals = bpList.flatMap(x => [x.sys, x.dia]).concat([140, 90]);
    const minV = Math.max(40, Math.floor((Math.min(...allVals) - 10) / 10) * 10);
    const maxV = Math.min(240, Math.ceil((Math.max(...allVals) + 10) / 10) * 10);
    const span = Math.max(20, maxV - minV);
    const xAt = i => padL + (bpList.length === 1 ? 0 : (i * (W - padL - padR) / (bpList.length - 1)));
    const yAt = v => padT + (maxV - v) * (H - padT - padB) / span;

    const sysPts = bpList.map((x, i) => `${xAt(i).toFixed(1)},${yAt(x.sys).toFixed(1)}`).join(' ');
    const diaPts = bpList.map((x, i) => `${xAt(i).toFixed(1)},${yAt(x.dia).toFixed(1)}`).join(' ');
    const y140 = yAt(140).toFixed(1);
    const y90 = yAt(90).toFixed(1);

    const dots = bpList.map((x, i) => {
      const cx = xAt(i).toFixed(1);
      const high = x.sys >= 140 || x.dia >= 90;
      const showLabel = i === 0 || i === bpList.length - 1 || bpList.length <= 5;
      return `<circle cx="${cx}" cy="${yAt(x.sys).toFixed(1)}" r="4" fill="${high ? 'var(--danger)' : 'var(--brand)'}"/>
        <circle cx="${cx}" cy="${yAt(x.dia).toFixed(1)}" r="3.5" fill="var(--calm)"/>
        ${showLabel ? `<text x="${cx}" y="${H - 6}" text-anchor="middle" font-size="10" fill="var(--mute)">${esc(x.d.slice(5))}</text>` : ''}`;
    }).join('');

    return `<div class="bp-chart">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="近期血压高低压趋势图">
        <line x1="${padL}" y1="${y140}" x2="${W - padR}" y2="${y140}" stroke="var(--danger)" stroke-opacity=".45" stroke-dasharray="4 3"/>
        <text x="${padL - 4}" y="${Number(y140) + 3}" text-anchor="end" font-size="9.5" fill="var(--danger)">140</text>
        <line x1="${padL}" y1="${y90}" x2="${W - padR}" y2="${y90}" stroke="var(--calm)" stroke-opacity=".45" stroke-dasharray="4 3"/>
        <text x="${padL - 4}" y="${Number(y90) + 3}" text-anchor="end" font-size="9.5" fill="var(--calm)">90</text>
        <polyline fill="none" stroke="var(--brand)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${sysPts}"/>
        <polyline fill="none" stroke="var(--calm)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${diaPts}"/>
        ${dots}
      </svg>
      <div class="bp-legend">
        <span><i class="bp-dot" style="background:var(--brand)"></i>高压（收缩压）</span>
        <span><i class="bp-dot" style="background:var(--calm)"></i>低压（舒张压）</span>
        <span><i class="bp-dot" style="background:var(--danger)"></i>虚线 140/90 参考线</span>
      </div>
    </div>`;
  }

  function recordsView(state, today, ui) {
    const sum = Report.weekSummary(state, today);
    const isMid = (state.profile?.stage || 'midlife') === 'midlife';
    const reportTab = ui.reportTab || (isMid ? 'doctor' : 'family');
    const noteText = reportTab === 'doctor'
      ? Report.buildDoctorSummary(state, today)
      : Report.buildFamilyNote(state, today);

    const moodPills = sum.moodHistory.length
      ? `<div class="mood-pills">${sum.moodHistory.map(x => {
        const isLow = x.mood === '累了或压力大' || x.mood === '有点闷或烦' || x.mood === '心里难受';
        return `<span class="mood-pill${isLow ? ' low' : ''}">${esc(x.d.slice(5))} ${esc(x.mood)}</span>`;
      }).join('')}</div>`
      : '';

    const weekCard = card(
      '近 7 天照顾自己',
      `<div class="stat">
        <div><span>照顾自己</span><b>${sum.activeDays} 天</b></div>
        <div><span>连续坚持</span><b>${sum.streak} 天</b></div>
        <div><span>一共动了</span><b>${sum.totalMinutes} 分</b></div>
      </div>
      <div class="cols">${sum.days.map(d => `<div>${d.min}<span style="height:${Math.round(84 * d.min / sum.maxMin)}px"></span>${d.weekLabel}</div>`).join('')}</div>
      <p class="mute">这周还完成了 ${sum.mindCount} 件放松、微留白或护身小事。</p>
      ${moodPills}`
    );

    const summaryCard = card(
      '复诊汇总 & 近况小结',
      `<div class="seg" role="tablist">
        <button type="button" class="${reportTab === 'doctor' ? 'on' : ''}" aria-selected="${reportTab === 'doctor'}" data-a="setReportTab" data-v="doctor">复诊给医生看（30 天）</button>
        <button type="button" class="${reportTab === 'family' ? 'on' : ''}" aria-selected="${reportTab === 'family'}" data-a="setReportTab" data-v="family">${isMid ? '本周状态小结' : '发给子女的小报'}</button>
      </div>
      <p class="mute">${reportTab === 'doctor'
        ? '自动汇总近 30 天血压均值、心率、体重、睡眠与常酸痛部位，去医院复诊直接给大夫看或复制备用。'
        : (isMid ? '这周的活动、血压、睡眠和节奏整理好了，可自己留档或按需发给家人。' : '帮您把这周的活动、血压、睡眠和心情整理成了大白话，点一下复制就能发微信给孩子报平安。')}（绝不含私密树洞随笔）</p>
      <textarea id="familyNote" readonly>${esc(noteText)}</textarea>
      ${btn('copyFamily', ICON.copy + (reportTab === 'doctor' ? '一键复制 30 天复诊汇总' : (isMid ? '一键复制本周状态小结' : '一键复制发给子女')))}`,
      'card-calm'
    );

    const bpRows = (state.body || []).filter(x => Number.isFinite(x.sys)).slice(-6).reverse();
    const bpCard = card(
      '记一次血压与趋势',
      `<p class="mute">安静坐着歇 5 分钟再量，袖带和心脏齐平。例如高压 125，低压 80。</p>
      <div class="bp-row">
        <div><label for="bp-sys">高压（收缩压）</label><input id="bp-sys" inputmode="numeric" placeholder="例如 125"></div>
        <div><label for="bp-dia">低压（舒张压）</label><input id="bp-dia" inputmode="numeric" placeholder="例如 80"></div>
      </div>
      ${btn('saveBp', '记下这次血压')}
      ${bpTrendSvg(sum.bpRecent)}
      ${bpRows.length ? bpRows.map(x => `<p>${esc(x.d.slice(5))} · 高压 ${x.sys} / 低压 ${x.dia} · <span class="mute">${esc(Report.bpLevelText(x.sys, x.dia))}</span></p>`).join('') : '<p class="mute">还没有血压记录，记满 2 次自动画出趋势线。</p>'}`
    );

    const whRows = (state.body || []).filter(x => Number.isFinite(x.w) || Number.isFinite(x.hr)).slice(-5).reverse();
    const whCard = card(
      '体重和安静时的心跳',
      `<label for="bw">体重（公斤）</label><input id="bw" inputmode="decimal" placeholder="例如 74.5">
      <label for="bh">安静时的心跳（次/分，坐着歇 5 分钟再测）</label><input id="bh" inputmode="numeric" placeholder="例如 72">
      ${btn('saveBody', '记下体重或心跳', '', 'alt')}
      ${whRows.length ? whRows.map(x => `<p>${esc(x.d.slice(5))}${x.w ? ' · 体重 ' + x.w + ' 公斤' : ''}${x.hr ? ' · 心跳 ' + x.hr + ' 次/分' : ''}</p>`).join('') : '<p class="mute">可只填其中一项。</p>'}`
    );

    const sleepRows = (state.sleep || []).slice(-6).reverse();
    const sleepCard = card(
      '昨晚睡得怎么样？',
      `<div class="bp-row">
        <div><label for="bed">昨晚几点睡的</label><input type="time" id="bed"></div>
        <div><label for="wake">今早几点醒的</label><input type="time" id="wake"></div>
      </div>
      ${select('quality', '睡醒感觉怎么样？', ['一般', '睡得好', '睡不好'], '一般')}
      ${btn('saveSleep', '记下昨晚睡眠', '', 'alt')}
      ${sleepRows.length ? sleepRows.map(x => {
        const dur = Report.sleepDurationText(x.bed, x.wake);
        return `<p>${esc(x.d.slice(5))} 醒 · ${esc(x.bed)} 至 ${esc(x.wake)}${dur ? `（约 ${esc(dur)}）` : ''} · ${esc(x.quality)}</p>`;
      }).join('') : '<p class="mute">还没记过睡眠。</p>'}`
    );

    const recentMoves = (state.log || []).slice(-6).reverse();
    const recentMinds = (state.mindLog || []).slice(-6).reverse();
    const historyCard = card(
      '最近活动与放松记录',
      `<h3>运动与拉伸</h3>${recentMoves.length ? recentMoves.map(x => `<p>${esc(x.d.slice(5))} · ${esc(x.min)} 分钟 · ${esc(x.feel)}${x.tasks?.length ? '（' + esc(x.tasks.join('、')) + '）' : ''}</p>`).join('') : '<p class="mute">还没有活动记录。</p>'}
      <h3 style="margin-top:12px">放松、微留白与小事</h3>${recentMinds.length ? recentMinds.map(x => `<p>${esc(x.d.slice(5))} · ${esc(x.name)}</p>`).join('') : '<p class="mute">还没有完成记录。</p>'}`
    );

    return weekCard + summaryCard + bpCard + whCard + sleepCard + historyCard;
  }

  function mineView(state, persistent, isDemo) {
    const p = state.prefs || {};
    const themeVal = p.theme || 'auto';
    const voiceCard = card(
      '光线、字号、动画与语气',
      `<label style="margin-top:4px">界面光线（晚上关灯打开推荐「夜间沉静」）</label>
      <div class="row">
        <button type="button" class="chip${themeVal === 'auto' ? ' on' : ''}" aria-pressed="${themeVal === 'auto'}" data-a="setTheme" data-v="auto">跟随系统</button>
        <button type="button" class="chip${themeVal === 'light' ? ' on' : ''}" aria-pressed="${themeVal === 'light'}" data-a="setTheme" data-v="light">白天清朗</button>
        <button type="button" class="chip${themeVal === 'dark' ? ' on' : ''}" aria-pressed="${themeVal === 'dark'}" data-a="setTheme" data-v="dark">夜间沉静</button>
      </div>
      ${btn('toggleFont', p.largeText ? '✓ 已放大文字（点此恢复）' : '把字放得更大一些', '', 'alt')}
      ${btn('toggleMotion', p.reduceMotion ? '已改为静止图示（点此恢复动画）' : '✓ 动作图示温和慢动中（点此改为静止）', '', 'alt')}
      ${select('prefVoice', '提示说话的语气', ['平实', '温暖', '轻松幽默', '普通'], p.voice || '平实')}
      ${Timers.Voice.supported()
        ? btn('toggleSpeak', p.speak ? '✓ 计时会自动语音报时（点此关闭）' : '开启计时自动语音报时', '', 'alt')
        : '<p class="mute">当前浏览器不支持语音播报，文字大字功能正常使用。</p>'}`
    );

    const demoCard = card(
      '示范体验与场景演示',
      `<p class="mute">一键装入完整示范数据（含近几天血压趋势、睡眠、树洞与安排），完全不影响你自己的真实记录。</p>
      ${isDemo
        ? btn('exitDemo', '退出示范，恢复我的真实记录')
        : `${btn('enterDemo', '体验：53 岁扛家减压示范', 'midlife', 'alt')}${btn('enterDemo', '体验：68 岁居家慢养示范', 'senior', 'alt')}`}`
    );

    const dataCard = card(
      '备份、恢复与清空数据',
      `<p>${persistent ? '你的记录和私密树洞稳稳保存在当前手机浏览器里，不上传任何服务器。换手机前建议导出一份备份。' : '当前为「先试用这一次」模式，关闭网页记录会清空。'}</p>
      ${btn('exportData', '导出健康备份（保存到手机/电脑）', '', 'alt')}
      <label for="importFile">从以前的 .json 备份文件恢复记录</label>
      <input type="file" id="importFile" accept=".json,application/json">
      ${btn('deleteData', '删除全部记录', '', 'alt')}`
    );

    const refCard = card(
      '关于慢慢动与科学参考',
      `<p>慢慢动是 100% 离线运行的身心减压与健康伴侣，不需要联网也能使用全部功能。所有动作建议与提醒均为日常保健参考，不能替代医生诊断。</p>
      <details><summary>查看国内外权威资料来源（${Safety.SOURCE_DATE} 核对）</summary>
      ${Safety.SOURCES.map(s => `<p><b>${esc(s.title)}</b><br><span class="mute">${esc(s.summary)}</span></p>`).join('')}
      </details>`
    );

    return voiceCard + demoCard + dataCard + refCard;
  }

  function feelOverlay(taskName) {
    return `<section class="card">
      <h2>练完了，刚才感觉怎么样？</h2>
      <p class="mute">已完成：${esc(taskName)}</p>
      ${btn('saveMoveFeel', '挺轻松', '轻松')}
      ${btn('saveMoveFeel', '刚刚好，松快不少', '刚好', 'alt')}
      ${btn('saveMoveFeel', '稍微有点累（下次自动减量）', '有点累', 'alt')}
      ${btn('closeOverlay', '先不记了', '', 'alt')}
    </section>`;
  }

  return {
    esc,
    visibleProfileSteps,
    welcomeView,
    screenSafetyView,
    screenTodayView,
    todayView,
    profileView,
    recordsView,
    mineView,
    feelOverlay
  };
})();
