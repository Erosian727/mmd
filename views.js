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

  const speakBtn = text =>
    Timers.Voice.supported()
      ? `<button type="button" class="btn alt small" data-a="speak" data-v="${esc(text)}">🔊 读给我听</button>`
      : '';

  function welcomeView() {
    return card(
      '欢迎来到慢慢动',
      `<p>这里帮您每天安排安全、轻松的居家小活动，顺手记下血压、睡眠和心情，方便发给家人看。</p>
      <p>选<b>「同意并在本机保存」</b>，下次用同一部手机同一个浏览器打开时，记录还在；选<b>「先试用这一次」</b>，关掉页面数据就会清空。</p>
      <p class="mute">本软件用于日常活动与作息陪伴，不能代替医生看病。记录保存在本机浏览器里，共用手机时别人可能看到。</p>
      ${btn('remember', '同意并在本机保存')}
      ${btn('session', '先试用这一次（不留记录）', '', 'alt')}
      ${btn('demoWelcome', '看看示范效果（护腰 + 助眠示例）', '', 'alt')}
      <details><summary>什么时候必须马上停止并打 120？</summary><p>${Safety.URGENT_SIGNS}</p><p>${Safety.URGENT_HELP}</p></details>`
    );
  }

  // 第 1 步：一屏身体红线核对
  function screenSafetyView() {
    return card(
      '开工前，先花 3 秒看一眼安全线',
      `<p class="mute">安全核对 · 第 1 / 2 步</p>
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
      ${btn('safeClear', '✓ 都没有，身体和平常一样')}
      ${speakBtn('开工前先看安全线。如果您现在有胸闷胸痛、喘不上气、突然嘴歪、半边身子麻木，或者腰腿疼伴随大小便异常，请点红色按钮求助。如果有持续疼痛或刚做完手术拿不准，点黄色按钮。都没有请点最下面绿色大按钮。')}`
    );
  }

  // 第 2 步：3 秒今日状态快选（精力 + 心情 + 怎么动 + 可选部位）
  function screenTodayView(state, draft, today) {
    const hasSleepToday = (state.sleep || []).some(x => x.d === today);
    const chipRow = (field, opts) =>
      `<div class="row">${opts.map(o =>
        `<button type="button" class="chip${draft[field] === o ? ' on' : ''}" aria-pressed="${draft[field] === o}" data-a="pickDaily" data-v="${esc(field + ':' + o)}">${esc(o)}</button>`
      ).join('')}</div>`;

    const areaChips = `<div class="row">${Object.entries(Safety.AREAS).map(([k, info]) => {
      const on = (draft.areas || []).includes(k);
      return `<button type="button" class="chip${on ? ' on' : ''}" aria-pressed="${on}" data-a="toggleArea" data-v="${k}">${on ? '✓ ' : ''}${esc(info.label)}</button>`;
    }).join('')}</div>`;

    return card(
      '今天感觉怎么样？点几下就好',
      `<p class="mute">今日状态 · 第 2 / 2 步（不用打字）</p>
      <label>1. 今天有精神吗？</label>
      ${chipRow('energy', ['需要多休息', '一般', '有精神'])}
      <label>2. 今天心情怎么样？</label>
      ${chipRow('mood', ['挺舒心', '有点闷或烦', '心里难受'])}
      <label>3. 今天想怎么活动？</label>
      ${chipRow('ability', ['和平常一样', '只适合坐姿', '今天想休息'])}
      ${hasSleepToday
        ? `<p class="mute" style="margin-top:12px">✓ 昨晚睡眠您已经记过了（${esc(state.sleep.findLast(x => x.d === today)?.quality)}），直接用这个情况帮您安排。</p>`
        : `<label>4. 昨晚睡得踏实吗？</label>${chipRow('sleep', ['睡得好', '一般', '睡不好'])}`}
      <details ${(draft.areas || []).length ? 'open' : ''}>
        <summary>哪儿有点小酸小痛想避开？（没有就不点）</summary>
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
      ? '您的健康档案里记着腰腿还在加重/麻木期，或近期住过院还没和医生确认能怎么动。'
      : '您现在有需要医生先看一看的不适，今天咱先歇着，不硬练。';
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
      '先别一个人扛着，让身边的人陪着您',
      `<p role="alert"><b>${Safety.CRISIS_HELP}</b></p>
      <p class="mute">全国统一心理援助热线：<b>12356</b> · 紧急危险急救：<b>120</b></p>
      <p class="mute">参考资料：中国疾控中心《老年心理健康科普》、世卫组织中文危机支持（${Safety.SOURCE_DATE} 核对）</p>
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
    const illHtml = item.breath
      ? Illustrations.get('breath')
      : item.id ? Illustrations.get(item.id) : '';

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
        ${illHtml ? `<div class="task-ill">${illHtml}</div>` : ''}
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
        <span class="clock">${timer ? (leftMs ? Timers.durationText(leftMs) : '✓ 时间到啦！歇口气，记得点下方「完成了，记下来」') : ''}</span>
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

  function todayView(state, ev, today, phoneEnd) {
    if (ev.level === 'crisis') return crisisCard();
    if (ev.level === 'urgent') return urgentCard();
    if (ev.level === 'review') return reviewCard(state);
    if (ev.level === 'pending') {
      const last = state.daily?.[today];
      return card(
        '先看看今天的身体和心情',
        `<p>开始今天的安排前，先花几秒钟确认一下有没有危险症状和今天的精神头。</p>
        ${btn('ask', last ? '更新今天的安全与状态' : '开始今日 2 步确认')}`
      );
    }

    const blocks = [];
    const isLight = state.mode?.day === today && state.mode.light;

    // 1. 今日安排说明卡（大白话解释为什么这么安排）
    const reasonIntro = ev.level === 'rest'
      ? '今天您选了休息，咱不硬练，把时间留给喘口气和舒舒心。'
      : `今天给您安排了约 ${ev.totalMinutes} 分钟的轻松活动，不求快，舒服最要紧。`;
    const readSummary = reasonIntro + ' ' + ev.reasons.join(' ');
    blocks.push(card(
      '今日安排说明',
      `<p>${reasonIntro}</p>
      <ul class="reasons">${ev.reasons.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
      <div class="row">
        ${speakBtn(readSummary)}
        ${ev.level === 'low' ? `<button type="button" class="btn alt small" data-a="light">${isLight ? '恢复平常节奏' : '今天累了，改得更轻一点'}</button>` : ''}
        <button type="button" class="btn alt small" data-a="ask">身体或心情变了，重选一下</button>
      </div>
      <details>
        <summary>为什么按这个原则安排？（中文权威依据 · ${Safety.SOURCE_DATE} 核对）</summary>
        ${ev.sources.map(s => `<p><b>${esc(s.title)}</b><br><span class="mute">${esc(s.summary)}</span></p>`).join('')}
      </details>`
    ));

    // 2. 心理关怀卡（按情绪等级展示）
    if (ev.moodTier === 'high' || ev.moodTier === 'care') {
      blocks.push(card(
        ev.moodTier === 'high' ? '心里的累，也值得被认真照顾' : '今天心里闷，先让自己松下来',
        `<p>${esc(ev.supportNote)}</p>
        <div class="row">
          ${speakBtn(ev.supportNote)}
          <button type="button" class="btn calm small" data-a="crisis">我现在心里实在撑不住，查看求助电话</button>
        </div>`,
        'card-calm'
      ));
    } else if (ev.supportNote) {
      blocks.push(card('顺便照顾好心情', `<p>${esc(ev.supportNote)}</p>`, 'card-calm'));
    }

    // 3. 动一动区
    if (ev.level === 'low') {
      blocks.push(card(
        '动一动 · 稳当练筋骨',
        ev.moves.length
          ? `<p class="mute">挑一个顺手的点「开始计时」，做完点下面绿按钮记下来就行。</p>${ev.moves.map(m => taskBlock(m, state, today)).join('')}`
          : '<p>按您今天选的部位限制，今天适合的动作很少，歇着就好，不勉强。</p>'
      ));
    }

    // 4. 舒舒心 + 居家小事区
    const careTasks = [...ev.mindTasks, ...ev.lifeTasks];
    if (careTasks.length) {
      blocks.push(card(
        '舒舒心 & 居家小事',
        `<p class="mute">身体和心情一样重要。挑一件顺心的做完，同样点按钮记下来。</p>
        ${careTasks.map(t => taskBlock(t, state, today)).join('')}`,
        'card-calm'
      ));
    }

    // 5. 折叠的看手机休息提醒
    const phoneBody = phoneEnd
      ? `<p id="gt" class="clock">距离休息提醒 ${Timers.durationText(phoneEnd - Date.now())}</p>${btn('stopPhone', '先停掉提醒', '', 'alt')}`
      : `${select('limit', '看手机多久提醒我歇歇眼（留在当前页面生效）', ['20', '30', '45'], '30')}${btn('startPhone', '开始看手机倒计时', '', 'alt')}`;
    blocks.push(card('护眼小闹钟', `<details ${phoneEnd ? 'open' : ''}><summary>设定看手机休息提醒</summary>${phoneBody}</details>`));

    // 6. 常驻温和求助页脚
    blocks.push(`<div class="footer-help">
      <p class="mute" style="margin:0 0 8px">练习时有任何头晕胸闷，或心情难受需要人陪：</p>
      <div class="row" style="margin-top:0">
        <button type="button" class="btn alt small" data-a="crisis">查看心理援助 12356</button>
        <button type="button" class="btn alt small" data-a="urgent">查看急救 120 说明</button>
      </div>
    </div>`);

    return blocks.join('');
  }

  // 档案问答向导
  const PROFILE_STEPS = [
    { key: 'age', title: '您在哪个年龄段？', opts: ['50岁以下', '50至64岁', '65至79岁', '80岁及以上'] },
    { key: 'focuses', title: '平时最想重点照顾哪几块？（可多选）', multi: true },
    { key: 'mobility', title: '平时在家里走路稳当吗？', opts: ['独立行走', '需要扶持或坐姿活动'] },
    { key: 'fall', title: '过去一年，有没有摔倒过？', opts: ['没有', '有跌倒'] },
    { key: 'chronic', title: '医生跟您说过有血压高、血糖高这类慢性病吗？', opts: ['无已知相关疾病', '有稳定慢性病'] },
    { key: 'history', title: '最近半年有没有住过院或做过手术？', opts: ['无近期变化', '近期住院或手术'] },
    { key: 'meds', title: '医生提醒过您，吃的药会让人头晕或影响血糖吗？', opts: ['未被告知有影响', '可能影响平衡或血糖'] },
    { key: 'familiar', title: '关于自己现在能做哪些活动，您心里有数吗？', opts: ['清楚', '还不确定'] },
    { key: 'backCheck', title: '既然重点护腰，确认一下现在的腰腿情况', backSpecial: true },
    { key: 'style', title: '您更喜欢哪种动法？', opts: ['坐着动一动更舒服', '天气好愿意慢慢散步'] },
    { key: 'time', title: '状态好时，每天愿意留出几分钟？', opts: ['2', '4', '6', '10'], suffix: ' 分钟' },
    { key: 'moodLong', title: '最近这段时间，心情低落会不会持续影响生活？', opts: ['偶尔', '持续两周或明显影响生活'] },
    { key: 'goalAndFollow', title: '最后留一句小目标（不用填也行）', textSpecial: true }
  ];

  function visibleProfileSteps(draftAnswers) {
    return PROFILE_STEPS.filter(st => {
      if (st.key === 'backCheck') return (draftAnswers.focuses || []).includes('back');
      return true;
    });
  }

  function profileWizardView(state) {
    const d = state.drafts?.profile || { step: 0, answers: { ...state.profile, focuses: [...(state.profile.focuses || [])], familiar: state.profile.familiar ? '清楚' : '还不确定', style: state.profile.style === 'walk' ? '天气好愿意慢慢散步' : '坐着动一动更舒服', time: String(state.profile.time || 6) } };
    const steps = visibleProfileSteps(d.answers);
    const idx = Math.min(Math.max(0, d.step || 0), steps.length - 1);
    const st = steps[idx];
    const a = d.answers;

    let body = `<p class="mute">完善健康档案 · 第 ${idx + 1} / ${steps.length} 题</p>`;
    if (st.multi) {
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
      body += `<label for="p-goal">本月最想做成的一件小事（选填）</label><input id="p-goal" maxlength="80" placeholder="例如：睡前少看手机、每天晒太阳" value="${esc(a.goal || '')}">`;
      body += `<label for="p-follow">如果医生约了下次复查，哪天？（选填）</label><input id="p-follow" type="date" value="${esc(a.followDate || '')}">`;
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
    const focusBadges = (p.focuses || []).map(id => {
      const f = Safety.FOCUSES.find(x => x.id === id);
      return f ? `<span class="badge">${esc(f.label)}</span>` : '';
    }).join('');
    const due = !p.updatedDay || (new Date(today + 'T12:00:00') - new Date(p.updatedDay + 'T12:00:00')) / 86400000 >= 30;
    const followHint = p.followDate
      ? `<p>医生约的复查日期：<b>${esc(p.followDate)}</b>${p.followDate <= today ? '（日子到了或已过，记得联系复查）' : ''}</p>`
      : '';

    return card(
      '我的健康档案（一套档案管全部）',
      `<p>${p.updatedDay ? `上次更新：${esc(p.updatedDay)}` : '还没完善档案，点下面 1 分钟点选就好，不用打字。'}</p>
      <div>${focusBadges || '<span class="badge">暂未选重点照顾部位</span>'}</div>
      <p><b>平时偏好：</b>${p.style === 'walk' ? '天气好愿意慢慢散步' : '坐着动一动更舒服'} · 每天约 ${esc(p.time || 6)} 分钟</p>
      <p><b>安全底细：</b>${esc(p.mobility)} · ${p.fall === '有跌倒' ? '近一年有跌倒史' : '近一年未跌倒'} · ${esc(p.chronic)}</p>
      ${p.goal ? `<p><b>我的小目标：</b>${esc(p.goal)}</p>` : ''}
      ${followHint}
      ${btn('pStart', state.drafts?.profile ? '继续没填完的档案' : due ? '填写 / 更新我的档案' : '修改关注重点或档案')}
      ${btn('ask', '去更新今天的身体与心情', '', 'alt')}`
    );
  }

  function recordsView(state, today) {
    const sum = Report.weekSummary(state, today);
    const noteText = Report.buildFamilyNote(state, today);

    const weekCard = card(
      '近 7 天照顾自己',
      `<div class="stat">
        <div><span>照顾自己</span><b>${sum.activeDays} 天</b></div>
        <div><span>连续坚持</span><b>${sum.streak} 天</b></div>
        <div><span>一共动了</span><b>${sum.totalMinutes} 分</b></div>
      </div>
      <div class="cols">${sum.days.map(d => `<div>${d.min}<span style="height:${Math.round(84 * d.min / sum.maxMin)}px"></span>${d.weekLabel}</div>`).join('')}</div>
      <p class="mute">这周还完成了 ${sum.mindCount} 件舒心或居家小事。</p>`
    );

    const familyCard = card(
      '发给子女的「本周健康小报」',
      `<p class="mute">帮您把这周的活动、血压、睡眠和心情整理成了大白话，点一下复制就能直接发微信给孩子报平安。</p>
      <textarea id="familyNote" readonly>${esc(noteText)}</textarea>
      ${btn('copyFamily', '📋 一键复制发给子女')}`,
      'card-calm'
    );

    const bpRows = (state.body || []).filter(x => Number.isFinite(x.sys)).slice(-5).reverse();
    const bpCard = card(
      '记一次血压',
      `<p class="mute">安静坐着歇 5 分钟再量。例如高压 125，低压 80。</p>
      <div class="bp-row">
        <div><label for="bp-sys">高压（收缩压）</label><input id="bp-sys" inputmode="numeric" placeholder="例如 125"></div>
        <div><label for="bp-dia">低压（舒张压）</label><input id="bp-dia" inputmode="numeric" placeholder="例如 80"></div>
      </div>
      ${btn('saveBp', '记下这次血压')}
      ${bpRows.length ? bpRows.map(x => `<p>${esc(x.d.slice(5))} · 高压 ${x.sys} / 低压 ${x.dia}${x.sys >= 180 || x.dia >= 120 ? '（偏高，留意复测就医）' : ''}</p>`).join('') : '<p class="mute">还没有血压记录。</p>'}`
    );

    const whRows = (state.body || []).filter(x => Number.isFinite(x.w) || Number.isFinite(x.hr)).slice(-5).reverse();
    const whCard = card(
      '体重和安静时的心跳',
      `<label for="bw">体重（公斤）</label><input id="bw" inputmode="decimal" placeholder="例如 62.5">
      <label for="bh">安静时的心跳（次/分，坐着歇5分钟再数）</label><input id="bh" inputmode="numeric" placeholder="例如 72">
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
      ${sleepRows.length ? sleepRows.map(x => `<p>${esc(x.d.slice(5))} 醒 · ${esc(x.bed)} 至 ${esc(x.wake)} · ${esc(x.quality)}</p>`).join('') : '<p class="mute">还没记过睡眠。</p>'}`
    );

    const recentMoves = (state.log || []).slice(-6).reverse();
    const recentMinds = (state.mindLog || []).slice(-6).reverse();
    const historyCard = card(
      '最近动过和舒心记录',
      `<h3>运动记录</h3>${recentMoves.length ? recentMoves.map(x => `<p>${esc(x.d.slice(5))} · ${esc(x.min)} 分钟 · ${esc(x.feel)}${x.tasks?.length ? '（' + esc(x.tasks.join('、')) + '）' : ''}</p>`).join('') : '<p class="mute">还没有运动记录。</p>'}
      <h3 style="margin-top:12px">舒心与居家小事</h3>${recentMinds.length ? recentMinds.map(x => `<p>${esc(x.d.slice(5))} · ${esc(x.name)}</p>`).join('') : '<p class="mute">还没有完成记录。</p>'}
      <h3 style="margin-top:12px">最近心情</h3>${sum.moodHistory.length ? sum.moodHistory.slice().reverse().map(x => `<p>${esc(x.d.slice(5))} · ${esc(x.mood)}</p>`).join('') : '<p class="mute">每日确认后会留在这里。</p>'}`
    );

    return weekCard + familyCard + bpCard + whCard + sleepCard + historyCard;
  }

  function mineView(state, persistent, isDemo) {
    const p = state.prefs || {};
    const voiceCard = card(
      '字号、说话语气与语音',
      `${btn('toggleFont', p.largeText ? '✓ 已放大文字（点此恢复）' : '把字放得更大一些', '', 'alt')}
      ${select('prefVoice', '提示说话的语气', ['温暖', '轻松幽默', '普通'], p.voice || '温暖')}
      ${Timers.Voice.supported()
        ? btn('toggleSpeak', p.speak ? '✓ 计时会自动语音报时（点此关闭）' : '开启计时自动语音报时', '', 'alt')
        : '<p class="mute">当前浏览器不支持语音播报，文字大字功能正常使用。</p>'}`
    );

    const demoCard = card(
      '示范体验与作品集演示',
      `<p class="mute">一键装入完整的示范数据（含近几天血压、睡眠、心情和护腰护眠安排），不影响您自己的真实记录。</p>
      ${isDemo ? btn('exitDemo', '退出示范，恢复我的真实记录') : btn('enterDemo', '开启示范模式看看效果', '', 'alt')}`
    );

    const dataCard = card(
      '备份、恢复与清空数据',
      `<p>${persistent ? '您的数据稳稳保存在当前浏览器里。换手机或清理浏览器前，建议先导出一份备份。' : '当前为「先试用这一次」模式，关闭网页记录会清空。'}</p>
      ${btn('exportData', '导出健康备份（保存到手机/电脑）', '', 'alt')}
      <label for="importFile">从以前的 .json 备份文件恢复记录</label>
      <input type="file" id="importFile" accept=".json,application/json">
      ${btn('deleteData', '删除全部记录', '', 'alt')}`
    );

    const refCard = card(
      '关于慢慢动与科学参考',
      `<p>慢慢动是 100% 离线运行的居家身心健康伴侣，不需要联网也能使用全部功能。所有动作建议与提醒均为日常保健参考，不能替代医生诊断。</p>
      <details><summary>查看中文权威资料来源（${Safety.SOURCE_DATE} 核对）</summary>
      ${Safety.SOURCES.map(s => `<p><b>${esc(s.title)}</b><br><span class="mute">${esc(s.summary)}</span></p>`).join('')}
      </details>`
    );

    return voiceCard + demoCard + dataCard + refCard;
  }

  function feelOverlay(taskName) {
    return `<section class="card">
      <h2>做得真好！刚才练得怎么样？</h2>
      <p class="mute">已完成：${esc(taskName)}</p>
      ${btn('saveMoveFeel', '轻松得很', '轻松')}
      ${btn('saveMoveFeel', '刚刚好，挺舒服', '刚好', 'alt')}
      ${btn('saveMoveFeel', '稍微有点累', '有点累', 'alt')}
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
