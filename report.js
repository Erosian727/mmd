'use strict';
const Report = (() => {
  function shiftDay(baseDay, delta) {
    const d = new Date(baseDay + 'T12:00:00');
    d.setDate(d.getDate() + delta);
    return Storage.ymd(d);
  }

  function weekSummary(state, today = Storage.ymd()) {
    const startDay = shiftDay(today, -6);
    const days = Array.from({ length: 7 }, (_, i) => {
      const dayStr = shiftDay(today, -6 + i);
      const dt = new Date(dayStr + 'T12:00:00');
      const min = (state.log || [])
        .filter(x => x.d === dayStr)
        .reduce((sum, x) => sum + (Number(x.min) || 0), 0);
      return {
        dayStr,
        weekLabel: '日一二三四五六'[dt.getDay()],
        min
      };
    });

    const inWeek = d => d >= startDay && d <= today;
    const logs = (state.log || []).filter(x => inWeek(x.d));
    const mindLogs = (state.mindLog || []).filter(x => inWeek(x.d));
    const activeDays = new Set([
      ...logs.map(x => x.d),
      ...mindLogs.map(x => x.d)
    ]).size;

    // 计算温和连续打卡天数（今天或昨天算起）
    const activeSet = new Set([
      ...(state.log || []).map(x => x.d),
      ...(state.mindLog || []).map(x => x.d)
    ]);
    let streak = 0;
    let cursor = activeSet.has(today) ? today : shiftDay(today, -1);
    while (activeSet.has(cursor)) {
      streak++;
      cursor = shiftDay(cursor, -1);
    }

    const totalMinutes = logs.reduce((n, x) => n + (Number(x.min) || 0), 0);

    // 血压 / 体重 / 心率最新对比
    const bpList = (state.body || []).filter(x => Number.isFinite(x.sys) && Number.isFinite(x.dia));
    const weightList = (state.body || []).filter(x => Number.isFinite(x.w));
    const hrList = (state.body || []).filter(x => Number.isFinite(x.hr));
    const sleepWeek = (state.sleep || []).filter(x => inWeek(x.d));

    let lowMoodDays = 0;
    const moodHistory = [];
    for (const d of days) {
      const m = state.daily?.[d.dayStr]?.mood;
      if (m) moodHistory.push({ d: d.dayStr, mood: m });
      if (m === '有点闷或烦' || m === '心里难受') lowMoodDays++;
    }

    return {
      days,
      maxMin: Math.max(20, ...days.map(x => x.min)),
      moveCount: logs.length,
      totalMinutes,
      mindCount: mindLogs.length,
      activeDays,
      streak,
      bpLatest: bpList.at(-1) || null,
      bpHighFlag: bpList.at(-1) ? (bpList.at(-1).sys >= 140 || bpList.at(-1).dia >= 90) : false,
      weightLatest: weightList.at(-1) || null,
      hrLatest: hrList.at(-1) || null,
      sleepWeek,
      lowMoodDays,
      moodHistory
    };
  }

  function buildFamilyNote(state, today = Storage.ymd()) {
    const s = weekSummary(state, today);
    const lines = [
      `【慢慢动 · 本周健康小报（${today}）】`,
      `1. 活动与小事：这周一共照顾自己 ${s.activeDays} 天，练了 ${s.moveCount} 次（共 ${s.totalMinutes} 分钟），做了 ${s.mindCount} 件舒心/生活小事。`
    ];

    if (s.bpLatest) {
      lines.push(`2. 血压记录：最近一次 ${s.bpLatest.d.slice(5)} 量的是高压 ${s.bpLatest.sys} / 低压 ${s.bpLatest.dia}${s.bpHighFlag ? '（略偏高，按时再量一量）' : '（看着挺平稳）'}。`);
    } else {
      lines.push('2. 血压记录：这周还没记血压，方便时可以静坐 5 分钟量一次。');
    }

    if (s.sleepWeek.length) {
      const bad = s.sleepWeek.filter(x => x.quality === '睡不好').length;
      const latest = s.sleepWeek.at(-1);
      lines.push(`3. 睡眠情况：这周记了 ${s.sleepWeek.length} 晚，昨晚 ${latest.bed} 睡、${latest.wake} 起（感觉${latest.quality}）${bad >= 2 ? '，有几晚没睡太踏实' : ''}。`);
    } else {
      lines.push('3. 睡眠情况：最近还没记睡眠时间。');
    }

    if (s.lowMoodDays >= 2) {
      lines.push(`4. 给家人的心情小贴士：这周有 ${s.lowMoodDays} 天长辈觉得心里有点闷或难受，周末有空多打个视频或语音陪聊几句呀。`);
    } else if (s.moodHistory.length) {
      lines.push('4. 心情近况：这周心情总体挺平稳，继续保持每天晒晒太阳、舒舒心。');
    } else {
      lines.push('4. 心情近况：记得天天去“今日”里点一点今天的心情。');
    }

    return lines.join('\n');
  }

  function praise(voice = '温暖', kind = 'move') {
    const bank = {
      普通: {
        move: '已记下这次活动。今天照顾好自己的身体了。',
        mind: '已记下这件舒心小事。'
      },
      温暖: {
        move: '太棒了！哪怕只动了几分钟，身体也在悄悄感谢您。歇口气喝口温水吧。',
        mind: '真好，今天好好顺了顺心、照顾了自己，这就是最了不起的事。'
      },
      轻松幽默: {
        move: '漂亮！今天的筋骨活动指标圆满完成，可以安心翘脚喝茶啦。',
        mind: '舒心小事打卡成功，心情账户又存进一笔阳光！'
      }
    };
    const pack = bank[voice] || bank['温暖'];
    return pack[kind === 'mind' ? 'mind' : 'move'];
  }

  return { weekSummary, buildFamilyNote, praise };
})();
