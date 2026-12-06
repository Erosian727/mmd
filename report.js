'use strict';
const Report = (() => {
  function shiftDay(baseDay, delta) {
    const d = new Date(baseDay + 'T12:00:00');
    d.setDate(d.getDate() + delta);
    return Storage.ymd(d);
  }

  function sleepDurationMinutes(bed, wake) {
    if (!bed || !wake || !bed.includes(':') || !wake.includes(':')) return null;
    const [bh, bm] = bed.split(':').map(Number);
    const [wh, wm] = wake.split(':').map(Number);
    if (![bh, bm, wh, wm].every(Number.isFinite)) return null;
    let diff = (wh * 60 + wm) - (bh * 60 + bm);
    if (diff <= 0) diff += 24 * 60;
    return diff;
  }

  function sleepDurationText(bed, wake) {
    const mins = sleepDurationMinutes(bed, wake);
    if (mins == null) return '';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m ? `${h} 小时 ${m} 分` : `${h} 小时`;
  }

  function bpLevelText(sys, dia) {
    if (!Number.isFinite(sys) || !Number.isFinite(dia)) return '';
    if (sys >= 180 || dia >= 120) return '极高（建议静坐复测并尽快就医）';
    if (sys >= 140 || dia >= 90) return '偏高（留意规律复测，复诊给医生看）';
    if (sys >= 130 || dia >= 85) return '正常高值（少盐早睡，多留意趋势）';
    return '平稳';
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
      if (m === '有点闷或烦' || m === '心里难受' || m === '累了或压力大') lowMoodDays++;
    }

    return {
      days,
      maxMin: Math.max(20, ...days.map(x => x.min)),
      moveCount: logs.length,
      totalMinutes,
      mindCount: mindLogs.length,
      activeDays,
      streak,
      bpRecent: bpList.slice(-10),
      bpLatest: bpList.at(-1) || null,
      bpHighFlag: bpList.at(-1) ? (bpList.at(-1).sys >= 140 || bpList.at(-1).dia >= 90) : false,
      weightLatest: weightList.at(-1) || null,
      hrLatest: hrList.at(-1) || null,
      sleepWeek,
      lowMoodDays,
      moodHistory
    };
  }

  // 复诊给医生看的近 30 天客观汇总（绝不含任何私密树洞内容）
  function buildDoctorSummary(state, today = Storage.ymd()) {
    const start30 = shiftDay(today, -29);
    const in30 = d => d >= start30 && d <= today;
    const p = state.profile || {};
    const bp30 = (state.body || []).filter(x => in30(x.d) && Number.isFinite(x.sys) && Number.isFinite(x.dia));
    const w30 = (state.body || []).filter(x => in30(x.d) && Number.isFinite(x.w));
    const hr30 = (state.body || []).filter(x => in30(x.d) && Number.isFinite(x.hr));
    const sleep30 = (state.sleep || []).filter(x => in30(x.d));
    const log30 = (state.log || []).filter(x => in30(x.d));

    const areaCount = {};
    for (const [d, val] of Object.entries(state.daily || {})) {
      if (!in30(d)) continue;
      for (const a of (val.areas || [])) {
        areaCount[a] = (areaCount[a] || 0) + 1;
      }
    }

    const lines = [
      `【慢慢动 · 近 30 天居家自测汇总（供复诊参考，${start30} 至 ${today}）】`,
      `基本信息：${p.age || '未填年龄段'}｜慢性病自述：${p.chronic || '未填'}｜用药平衡/血糖提示：${p.meds || '未填'}`
    ];

    if (bp30.length) {
      const avgSys = Math.round(bp30.reduce((n, x) => n + x.sys, 0) / bp30.length);
      const avgDia = Math.round(bp30.reduce((n, x) => n + x.dia, 0) / bp30.length);
      const maxSys = Math.max(...bp30.map(x => x.sys));
      const minSys = Math.min(...bp30.map(x => x.sys));
      const maxDia = Math.max(...bp30.map(x => x.dia));
      const minDia = Math.min(...bp30.map(x => x.dia));
      const highCnt = bp30.filter(x => x.sys >= 140 || x.dia >= 90).length;
      const latest = bp30.at(-1);
      lines.push(`1. 家庭自测血压（共 ${bp30.length} 次）：均值 ${avgSys}/${avgDia} mmHg，范围高压 ${minSys}-${maxSys} / 低压 ${minDia}-${maxDia}；≥140/90 共 ${highCnt} 次；最近一次 ${latest.d.slice(5)} 为 ${latest.sys}/${latest.dia}。`);
    } else {
      lines.push('1. 家庭自测血压：近 30 天暂无记录。');
    }

    const bodyBits = [];
    if (w30.length) {
      const firstW = w30[0].w, lastW = w30.at(-1).w;
      const delta = Math.round((lastW - firstW) * 10) / 10;
      bodyBits.push(`体重最新 ${lastW} kg${w30.length >= 2 ? `（30 天变化 ${delta > 0 ? '+' : ''}${delta} kg）` : ''}`);
    }
    if (hr30.length) {
      const avgHr = Math.round(hr30.reduce((n, x) => n + x.hr, 0) / hr30.length);
      bodyBits.push(`静息心率均值 ${avgHr} 次/分（最近 ${hr30.at(-1).hr} 次/分）`);
    }
    lines.push(`2. 体重与心率：${bodyBits.length ? bodyBits.join('；') : '近 30 天暂无记录'}。`);

    if (sleep30.length) {
      const bad = sleep30.filter(x => x.quality === '睡不好').length;
      const durs = sleep30.map(x => sleepDurationMinutes(x.bed, x.wake)).filter(x => x != null);
      const avgDur = durs.length ? Math.round(durs.reduce((a, b) => a + b, 0) / durs.length) : null;
      const avgText = avgDur != null ? `，平均约 ${Math.floor(avgDur / 60)} 小时 ${avgDur % 60} 分` : '';
      lines.push(`3. 睡眠记录（共 ${sleep30.length} 晚）：自评睡不好 ${bad} 晚${avgText}。`);
    } else {
      lines.push('3. 睡眠记录：近 30 天暂无记录。');
    }

    const activeDays30 = new Set(log30.map(x => x.d)).size;
    const totalMin30 = log30.reduce((n, x) => n + (Number(x.min) || 0), 0);
    const areaMap = { hand: '手腕', shoulder: '颈肩', knee: '膝踝', back: '腰背' };
    const topAreas = Object.entries(areaCount)
      .sort((a, b) => b[1] - a[1])
      .map(([k, c]) => `${areaMap[k] || k}(${c}天)`);
    lines.push(`4. 活动与酸痛部位：近 30 天活动 ${activeDays30} 天（共 ${totalMin30} 分钟）${topAreas.length ? '；自述酸痛部位：' + topAreas.join('、') : ''}。`);
    if (p.followDate) {
      lines.push(`5. 约定复查日期：${p.followDate}。`);
    }
    lines.push('（注：本汇总仅含自测健康记录，不含任何私密随笔；仅供就诊沟通参考。）');
    return lines.join('\n');
  }

  function buildFamilyNote(state, today = Storage.ymd()) {
    const s = weekSummary(state, today);
    const mid = (state.profile?.stage || 'senior') === 'midlife';
    const lines = [
      mid ? `【慢慢动 · 本周状态小结（${today}）】` : `【慢慢动 · 本周健康小报（${today}）】`,
      `1. 活动与放松：这周照顾自己 ${s.activeDays} 天，动了 ${s.moveCount} 次（共 ${s.totalMinutes} 分钟），做了 ${s.mindCount} 件放松/生活小事。`
    ];

    if (s.bpLatest) {
      lines.push(`2. 血压记录：最近一次 ${s.bpLatest.d.slice(5)} 量的是高压 ${s.bpLatest.sys} / 低压 ${s.bpLatest.dia}${s.bpHighFlag ? '（略偏高，按时再量一量）' : '（看着挺平稳）'}。`);
    } else {
      lines.push('2. 血压记录：这周还没记血压，方便时可以静坐 5 分钟量一次。');
    }

    if (s.sleepWeek.length) {
      const bad = s.sleepWeek.filter(x => x.quality === '睡不好').length;
      const latest = s.sleepWeek.at(-1);
      const dur = sleepDurationText(latest.bed, latest.wake);
      lines.push(`3. 睡眠情况：这周记了 ${s.sleepWeek.length} 晚，最近一晚 ${latest.bed} 睡、${latest.wake} 起${dur ? `（约 ${dur}）` : ''}，感觉${latest.quality}${bad >= 2 ? '，有几晚没睡太踏实' : ''}。`);
    } else {
      lines.push('3. 睡眠情况：最近还没记睡眠时间。');
    }

    if (mid) {
      if (s.lowMoodDays >= 2) {
        lines.push(`4. 精力与压力：这周有 ${s.lowMoodDays} 天偏累或压力偏大，周末尽量留点整块时间睡够觉、松一松。`);
      } else if (s.moodHistory.length) {
        lines.push('4. 精力与压力：这周整体节奏还算稳，继续每天给自己留几分钟放空和活动。');
      } else {
        lines.push('4. 精力与压力：每天点一下状态，方便看清自己的恢复节奏。');
      }
    } else {
      if (s.lowMoodDays >= 2) {
        lines.push(`4. 给家人的心情小贴士：这周有 ${s.lowMoodDays} 天长辈觉得心里有点闷或难受，周末有空多打个视频或语音陪聊几句呀。`);
      } else if (s.moodHistory.length) {
        lines.push('4. 心情近况：这周心情总体挺平稳，继续保持每天晒晒太阳、舒舒心。');
      } else {
        lines.push('4. 心情近况：记得天天去“今日”里点一点今天的心情。');
      }
    }

    return lines.join('\n');
  }

  function praise(voice = '平实', kind = 'move') {
    const bank = {
      平实: {
        move: '记下来了。今天肯花几分钟松松筋骨，就是替自己保底盘。',
        mind: '记好了。这几分钟算给自己留的空，歇口气接着走。'
      },
      普通: {
        move: '已记下这次活动。今天照顾好自己的身体了。',
        mind: '已记下这件舒心小事。'
      },
      温暖: {
        move: '太棒了！哪怕只动了几分钟，身体也在悄悄感谢您。歇口气喝口温水吧。',
        mind: '真好，今天好好顺了顺心、照顾了自己，这就是最了不起的事。'
      },
      轻松幽默: {
        move: '漂亮！今天的筋骨活动指标圆满完成，可以安心喝口热茶啦。',
        mind: '放松小事打卡成功，精力账户又充进一格电！'
      }
    };
    const pack = bank[voice] || bank['平实'];
    return pack[kind === 'mind' ? 'mind' : 'move'];
  }

  return {
    sleepDurationMinutes,
    sleepDurationText,
    bpLevelText,
    weekSummary,
    buildDoctorSummary,
    buildFamilyNote,
    praise
  };
})();
