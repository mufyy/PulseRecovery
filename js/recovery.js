(function () {
  'use strict';

  const NON_DISTANCE_SPORTS = new Set(['Gym', 'Badminton', 'Futsal']);

  const SPORT_COLORS = [
    '#30d158',
    '#0a84ff',
    '#ff9f0a',
    '#5e5ce6',
    '#ff375f',
    '#32ade6',
  ];

  const DEFAULT_ROUTES = [
    'M72 104L99 77L113 81L133 58L163 63L188 35L223 46L242 39L269 75L246 87L221 79L201 99L169 95L151 117L114 108L93 121',
    'M91 102L117 92L125 67L145 72L185 33L196 42L219 37L252 71L240 91L205 88L187 111L133 96L110 112',
    'M69 72L99 62L122 74L164 48L189 61L208 45L243 59L263 85L236 112L203 98L171 108L147 91L104 103L84 89',
    'M71 116L83 88L110 89L152 42L181 51L214 28L261 65L241 85L221 73L180 120L146 108L111 122L93 117',
    'M88 64L135 39L158 58L186 44L226 58L244 82L196 112L161 104L122 119L99 99L128 78L108 69',
  ];

  function esc(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function isDistanceSport(sport) {
    return !NON_DISTANCE_SPORTS.has(String(sport || ''));
  }

  function getInitials(name, maxLen = 2) {
    const cleaned = String(name ?? '').trim();
    if (!cleaned) return '?';
    return cleaned
      .split(/\s+/)
      .map((part) => part[0] || '')
      .join('')
      .slice(0, maxLen)
      .toUpperCase();
  }

  function formatTime(totalSeconds) {
    const safe = Number.isFinite(Number(totalSeconds)) ? Math.max(0, Math.round(Number(totalSeconds))) : 0;
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }

  function formatToday(date = new Date()) {
    return date.toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
    });
  }

  function formatWeekday(date = new Date()) {
    return date.toLocaleDateString('en', { weekday: 'long' });
  }

  function fatigueLevel(f) {
    const val = Number(f) || 0;
    if (val <= 3) return 'Easy';
    if (val <= 6) return 'Moderate';
    if (val <= 8) return 'Hard';
    return 'Exhausted';
  }

  function fatigueTone(f) {
    const val = Number(f) || 0;
    if (val <= 3) return 'ok';
    if (val <= 6) return 'warn';
    return 'rest';
  }

  function calculatePace(minutes, km) {
    const m = Number(minutes);
    const d = Number(km);
    if (!Number.isFinite(m) || !Number.isFinite(d) || m <= 0 || d <= 0) {
      return null;
    }
    return Math.round((m * 60) / d);
  }

  function calculatePlan(workout, now = Date.now(), sleepHours = 7.5, sleepTarget = 8) {
    const w = workout || {};
    const rawFatigue = w.nowFatigue ?? w.f;
    const f = Number.isFinite(Number(rawFatigue)) ? Math.min(10, Math.max(0, Number(rawFatigue))) : 0;
    const minutes = Number.isFinite(Number(w.m)) ? Math.max(0, Number(w.m)) : 0;
    const check = Number.isFinite(Number(w.check)) ? Number(w.check) : now;
    const sleep = Number.isFinite(Number(sleepHours)) ? Math.min(24, Math.max(0, Number(sleepHours))) : 7.5;
    const target = Number.isFinite(Number(sleepTarget)) ? Math.max(4, Number(sleepTarget)) : 8;

    const fatiguePenalty = 5 * f;
    const durationPenalty = Math.round(minutes / 10);
    const sleepPenalty = sleep < 6 ? Math.round((6 - sleep) * 4) : 0;
    const sleepBonus = sleep >= target ? 3 : 0;

    const score = Math.min(100, Math.max(0, 100 - fatiguePenalty - durationPenalty - sleepPenalty + sleepBonus));

    let status = 'optimal';
    let statusLabel = 'Ready';
    let hours = 4;

    if (f >= 7 || score < 45) {
      status = 'rest';
      statusLabel = 'Rest Day';
      hours = f >= 9 || score < 30 ? 24 : 18;
    } else if (f >= 4 || score < 75) {
      status = 'moderate';
      statusLabel = 'Light Only';
      hours = f >= 6 || score < 60 ? 12 : 8;
    } else {
      status = 'optimal';
      statusLabel = 'Ready';
      hours = score >= 85 ? 2 : 6;
    }

    const rest = status === 'rest';
    const strainScore = Math.max(10, Math.min(100, Math.round(100 - Math.min(90, minutes * 1.1))));
    const fatigueScore = Math.max(5, Math.min(100, Math.round((11 - Math.max(1, f)) * 10)));
    const sleepScore = Math.max(10, Math.min(100, Math.round((sleep / target) * 100)));

    const windowEndMs = check + hours * 3600000;
    const end = new Date(windowEndMs);
    const today = new Date(now);
    const tomorrow = new Date(now);
    tomorrow.setDate(today.getDate() + 1);

    if (end.getHours() < 7) {
      end.setHours(7, 0, 0, 0);
    }

    const day =
      end.toDateString() === today.toDateString()
        ? 'Today'
        : end.toDateString() === tomorrow.toDateString()
          ? 'Tomorrow'
          : end.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

    const left = Math.ceil((windowEndMs - now) / 60000);
    const next =
      end <= today
        ? 'Now'
        : `${day} ${end.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;

    const remaining =
      left <= 0
        ? 'Ready now'
        : `${left >= 60 ? `${Math.floor(left / 60)}h ` : ''}${left % 60 ? `${left % 60}m` : ''}`.trim() + ' left';

    const headline = rest ? 'Rest Day' : status === 'moderate' ? 'Keep It Light' : 'Ready to Train';
    const why = rest
      ? `High fatigue (${f}/10). Skip hard sessions.`
      : status === 'moderate'
        ? `Moderate fatigue (${f}/10). Stick to easy pace.`
        : `Low fatigue and ${sleep}h sleep. Warm up well.`;
    const nextSession = rest
      ? 'Full rest & 10m mobility'
      : status === 'moderate'
        ? '15 to 25m easy walk'
        : `30 to 45m ${w.s && w.s !== 'Walking' ? w.s.toLowerCase() : 'steady session'}`;

    return {
      score,
      status,
      statusLabel,
      rest,
      f,
      strainScore,
      sleepScore,
      fatigueScore,
      headline,
      why,
      nextSession,
      hours,
      next,
      remaining,
      left,
    };
  }

  function computeWeeklySummary(logs, weeklyGoalMin = 150, now = Date.now()) {
    const safeLogs = Array.isArray(logs) ? logs : [];
    const goal = Number.isFinite(Number(weeklyGoalMin)) && Number(weeklyGoalMin) > 0 ? Number(weeklyGoalMin) : 150;

    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    const dayOfWeek = (today.getDay() + 6) % 7;
    const monday = new Date(today);
    monday.setDate(today.getDate() - dayOfWeek);

    const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const days = dayLabels.map((dayLabel, i) => {
      const dt = new Date(monday);
      dt.setDate(monday.getDate() + i);
      return {
        dayLabel,
        dateStr: dt.toDateString(),
        minutes: 0,
        km: 0,
        sport: '',
        active: false,
        restDay: false,
        isToday: i === dayOfWeek,
        isFuture: i > dayOfWeek,
      };
    });

    let totalMinutes = 0;
    let totalKm = 0;
    let fatigueSum = 0;
    let sessionsCount = 0;

    for (const log of safeLogs) {
      const ts = Number(log.ts ?? log.check);
      if (!Number.isFinite(ts)) continue;
      const logDate = new Date(ts);
      logDate.setHours(0, 0, 0, 0);
      const slot = days.find((d) => d.dateStr === logDate.toDateString());
      if (slot) {
        slot.active = true;
        slot.minutes += Number(log.m) || 0;
        slot.km += Number(log.d) || 0;
        if (!slot.sport) slot.sport = log.s || 'Workout';
        totalMinutes += Number(log.m) || 0;
        totalKm += Number(log.d) || 0;
        fatigueSum += Number(log.f) || 0;
        sessionsCount++;
      }
    }

    let restDaysCount = 0;
    for (const day of days) {
      if (!day.active && !day.isFuture) {
        day.restDay = true;
        restDaysCount++;
      }
    }

    return {
      days,
      totalMinutes,
      totalKm: Number(totalKm.toFixed(1)),
      sessionsCount,
      avgFatigue: sessionsCount ? Number((fatigueSum / sessionsCount).toFixed(1)) : 0,
      restDaysCount,
      goalMinutes: goal,
      goalPct: Math.min(100, Math.round((totalMinutes / goal) * 100)),
    };
  }

  function buildReadinessSeries(logs, period = 7, latestScore = 80, data = {}) {
    const safeLogs = Array.isArray(logs) ? logs : [];
    const len = Math.max(2, Number(period) || 7);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return Array.from({ length: len }, (_, idx) => {
      const daysAgo = len - 1 - idx;
      const dt = new Date(today);
      dt.setDate(today.getDate() - daysAgo);
      const dayStr = dt.toDateString();

      let score;
      let isSample = false;
      if (daysAgo === 0) {
        score = Number.isFinite(Number(latestScore)) ? Math.round(latestScore) : 80;
      } else {
        const match = safeLogs.find((l) => new Date(l.ts ?? l.check).toDateString() === dayStr);
        if (match) {
          score = calculatePlan(match, dt.getTime(), data.sleep, data.sleepTarget).score;
        } else {
          isSample = true;
          score = Math.min(95, Math.max(58, Math.round(78 + 10 * Math.sin(idx * 1.35))));
        }
      }

      return {
        idx,
        daysAgo,
        label: daysAgo === 0 ? 'Today' : dt.toLocaleDateString('en', { weekday: 'short' }).slice(0, 3),
        dateLabel: dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
        score: Math.min(100, Math.max(0, score)),
        isSample,
      };
    });
  }

  // Apple Fitness concentric 3-ring SVG: Readiness (outer), Sleep (middle), Weekly goal (inner)
  function buildActivityRingsSvg(workout, userData) {
    const data = userData || {};
    const p = calculatePlan(workout, Date.now(), data.sleep, data.sleepTarget);
    const weekly = computeWeeklySummary(data.logs, data.weeklyGoalMin);
    const sleepPct = Math.min(100, Math.max(0, Math.round(((Number(data.sleep) || 0) / (Number(data.sleepTarget) || 8)) * 100)));
    const readyColor = p.status === 'rest' ? 'var(--rest)' : p.status === 'moderate' ? 'var(--warn)' : 'var(--ok)';

    const rings = [
      { r: 64, pct: p.score, color: readyColor },
      { r: 49, pct: sleepPct, color: 'var(--indigo)' },
      { r: 34, pct: weekly.goalPct, color: 'var(--cyan)' },
    ];

    const paths = rings
      .map(
        ({ r, pct, color }) =>
          `<circle cx="78" cy="78" r="${r}" fill="none" stroke="${color}" stroke-opacity="0.2" stroke-width="12"/>` +
          `<circle cx="78" cy="78" r="${r}" transform="rotate(-90 78 78)" fill="none" stroke="${color}" ` +
          `stroke-width="12" stroke-linecap="round" pathLength="100" stroke-dasharray="${Math.max(2, pct)} 100"/>`
      )
      .join('');

    return (
      `<div class="rings-wrap" role="img" aria-label="Readiness ${p.score}%, Sleep ${sleepPct}%, Weekly goal ${weekly.goalPct}%">` +
      `<svg viewBox="0 0 156 156" aria-hidden="true">${paths}</svg>` +
      `<div class="rings-center"><strong>${p.score}</strong><span>SCORE</span></div>` +
      '</div>'
    );
  }

  // Smooth SVG area and line chart with 75-point Ready threshold reference line
  function buildTrendAreaChartSvg(points, selectedIdx) {
    const pts = Array.isArray(points) && points.length >= 2 ? points : [{ idx: 0, score: 80, label: 'Start' }, { idx: 1, score: 80, label: 'Today' }];
    const active = Number.isInteger(selectedIdx) ? Math.min(pts.length - 1, Math.max(0, selectedIdx)) : pts.length - 1;
    const W = 340;
    const H = 136;
    const padL = 26;
    const padR = 10;
    const padT = 12;
    const padB = 22;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;

    const toX = (i) => padL + (i / (pts.length - 1)) * innerW;
    const toY = (val) => padT + innerH - (Math.min(100, Math.max(0, val)) / 100) * innerH;

    const coords = pts.map((pt, i) => ({ x: toX(i), y: toY(pt.score), pt }));
    let lineD = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
    for (let i = 1; i < coords.length; i++) {
      const prev = coords[i - 1];
      const cur = coords[i];
      const cx = ((prev.x + cur.x) / 2).toFixed(1);
      lineD += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${cur.y.toFixed(1)}, ${cur.x.toFixed(1)} ${cur.y.toFixed(1)}`;
    }
    const areaD = `${lineD} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + innerH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`;

    const gridLines = [25, 50, 75, 100]
      .map((val) => {
        const y = toY(val).toFixed(1);
        const isTarget = val === 75;
        return (
          `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" ` +
          `stroke="${isTarget ? 'var(--ok)' : 'var(--border)'}" stroke-width="1"${isTarget ? ' stroke-dasharray="4 3"' : ''}/>` +
          `<text x="${padL - 5}" y="${(Number(y) + 3.5).toFixed(1)}" text-anchor="end" font-size="9.5" fill="${isTarget ? 'var(--ok-ink)' : 'var(--ink-3)'}" font-weight="700">${val}</text>`
        );
      })
      .join('');

    const showAllDots = pts.length <= 10;
    const dots = coords
      .map((c, i) => {
        if (!showAllDots && i !== active && i !== coords.length - 1) return '';
        const isAct = i === active;
        const color = c.pt.score >= 75 ? 'var(--ok)' : c.pt.score >= 45 ? 'var(--warn)' : 'var(--rest)';
        return (
          `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${isAct ? 6 : 3.5}" ` +
          `fill="${color}" stroke="var(--surface)" stroke-width="2"/>`
        );
      })
      .join('');

    const xLabels = coords
      .map((c, i) => {
        const step = pts.length > 10 ? Math.ceil(pts.length / 5) : 1;
        if (i % step !== 0 && i !== coords.length - 1) return '';
        return (
          `<text x="${c.x.toFixed(1)}" y="${H - 5}" text-anchor="middle" font-size="9.5" ` +
          `fill="${i === active ? 'var(--ink)' : 'var(--ink-3)'}" font-weight="700">${esc(c.pt.label || '')}</text>`
        );
      })
      .join('');

    const actCoord = coords[active];
    return (
      `<svg class="area-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Readiness trend chart">` +
      '<defs><linearGradient id="readinessGrad" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="var(--blue)" stop-opacity="0.34"/>' +
      '<stop offset="100%" stop-color="var(--blue)" stop-opacity="0.02"/>' +
      '</linearGradient></defs>' +
      gridLines +
      `<line x1="${actCoord.x.toFixed(1)}" y1="${padT}" x2="${actCoord.x.toFixed(1)}" y2="${(padT + innerH).toFixed(1)}" stroke="var(--control-border)" stroke-width="1" stroke-dasharray="2 2"/>` +
      `<path d="${areaD}" fill="url(#readinessGrad)"/>` +
      `<path d="${lineD}" fill="none" stroke="var(--blue)" stroke-width="2.6" stroke-linecap="round"/>` +
      dots +
      xLabels +
      '</svg>'
    );
  }

  // Sorted part-to-whole sport mix donut starting at 12 o'clock
  function buildSportDonutSvg(logs) {
    const safeLogs = Array.isArray(logs) ? logs : [];
    const totals = new Map();
    let grandTotal = 0;

    for (const log of safeLogs) {
      const m = Math.max(0, Number(log.m) || 0);
      if (!m) continue;
      const sport = log.s || 'Other';
      totals.set(sport, (totals.get(sport) || 0) + m);
      grandTotal += m;
    }

    if (!grandTotal) {
      return {
        svg: '<svg class="donut-svg" viewBox="0 0 132 132" role="img" aria-label="No workouts logged"><circle cx="66" cy="66" r="48" fill="none" stroke="var(--surface-2)" stroke-width="18"/></svg>',
        totalMinutes: 0,
        breakdown: [],
      };
    }

    const sorted = [...totals.entries()].sort((a, b) => b[1] - a[1]);
    let offset = 0;
    const breakdown = sorted.map(([sport, minutes], idx) => {
      const pct = Math.round((minutes / grandTotal) * 100);
      const frac = (minutes / grandTotal) * 100;
      const color = SPORT_COLORS[idx % SPORT_COLORS.length];
      const seg = { sport, minutes, pct, frac, offset, color };
      offset += frac;
      return seg;
    });

    const circles = breakdown
      .map(
        (b) =>
          `<circle cx="66" cy="66" r="48" fill="none" stroke="${b.color}" stroke-width="18" ` +
          `pathLength="100" stroke-dasharray="${Math.max(1, b.frac - 0.8)} 100" ` +
          `stroke-dashoffset="-${b.offset}" transform="rotate(-90 66 66)"/>`
      )
      .join('');

    const svg =
      `<div class="donut-wrap" role="img" aria-label="Training mix across ${breakdown.length} sports">` +
      `<svg class="donut-svg" viewBox="0 0 132 132" aria-hidden="true">${circles}</svg>` +
      `<div class="donut-center"><strong>${grandTotal}</strong><span>MIN</span></div></div>`;

    return { svg, totalMinutes: grandTotal, breakdown };
  }

  // Mon-Sun vertical column chart showing daily active minutes vs rest days
  function buildWeeklyLoadBarsSvg(weekly) {
    const days = Array.isArray(weekly?.days) ? weekly.days : [];
    const maxMin = Math.max(45, ...days.map((d) => Number(d.minutes) || 0));

    return (
      '<div class="load-bars">' +
      days
        .map((day) => {
          const pct = day.active ? Math.max(18, Math.round((day.minutes / maxMin) * 100)) : 0;
          const title = day.active ? `${day.sport}: ${day.minutes} min` : day.restDay ? 'Rest day' : 'Upcoming';
          const barInner = day.active
            ? `<span class="load-bar-fill" style="height:${pct}%"></span>`
            : day.restDay
              ? '<span class="load-rest-tag">R</span>'
              : '';
          return (
            `<div class="load-col${day.isToday ? ' today' : ''}" title="${esc(title)}">` +
            `<span class="load-val">${day.active ? `${day.minutes}m` : ''}</span>` +
            `<span class="load-well">${barInner}</span>` +
            `<span class="load-day">${day.dayLabel}</span></div>`
          );
        })
        .join('') +
      '</div>'
    );
  }

  function buildFatigueMeterHtml(f) {
    const val = Math.min(10, Math.max(0, Math.round(Number(f) || 0)));
    return (
      `<div class="heat-meter" aria-hidden="true">` +
      Array.from({ length: 10 }, (_, idx) => {
        const step = idx + 1;
        const on = step <= val;
        const tone = step <= 3 ? 'ok' : step <= 6 ? 'warn' : 'rest';
        return `<span class="heat-seg${on ? ` ${tone}` : ''}"></span>`;
      }).join('') +
      '</div>'
    );
  }

  function resolveRouteIndex(workout, totalRoutes) {
    const count = totalRoutes > 0 ? totalRoutes : DEFAULT_ROUTES.length;
    if (workout && workout.pic != null && Number.isFinite(Number(workout.pic))) {
      const idx = Math.trunc(Number(workout.pic));
      return ((idx % count) + count) % count;
    }
    const km = Number(workout?.d) || 0;
    return ((Math.round(km * 10) % count) + count) % count;
  }

  function buildRouteSvg(workout, routePaths) {
    const paths = Array.isArray(routePaths) && routePaths.length ? routePaths : DEFAULT_ROUTES;
    const n = resolveRouteIndex(workout, paths.length);
    const km = Number(workout?.d) || 0;

    let grid = '';
    for (let x = 20; x < 340; x += 36) {
      grid += `<line x1="${x}" y1="0" x2="${x}" y2="140" stroke="currentColor" stroke-opacity="0.06"/>`;
    }
    for (let y = 18; y < 140; y += 30) {
      grid += `<line x1="0" y1="${y}" x2="340" y2="${y}" stroke="currentColor" stroke-opacity="0.06"/>`;
    }

    const pathD = paths[n];
    const coords = pathD.match(/\d+/g) || ['0', '0'];
    const end = coords.slice(-2);

    return (
      `<svg class="route-map" viewBox="0 0 340 140" role="img" aria-label="Simulated route preview for ${esc(km)} kilometres">` +
      `<g>${grid}</g>` +
      `<path d="${pathD}" fill="none" stroke="var(--blue)" stroke-opacity="0.24" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="${pathD}" fill="none" stroke="var(--blue)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<circle cx="${coords[0]}" cy="${coords[1]}" r="5" fill="var(--ok)" stroke="var(--surface)" stroke-width="2"/>` +
      `<circle cx="${end[0]}" cy="${end[1]}" r="5" fill="var(--rest)" stroke="var(--surface)" stroke-width="2"/>` +
      '<text x="12" y="128" fill="var(--ink-3)" font-size="10" font-weight="700">Simulated route</text>' +
      '</svg>'
    );
  }

  function generateCoachResponse(question, userData) {
    const logs = Array.isArray(userData?.logs) ? userData.logs : [];
    const latest = logs[0];
    if (!latest) {
      return 'Log a workout first to unlock tailored recovery guidance.';
    }

    const q = String(question || '').toLowerCase();
    const sleep = Number(userData?.sleep ?? 7.5);
    const sleepTarget = Number(userData?.sleepTarget ?? 8);
    const sport = userData?.sport || latest.s || 'workout';
    const p = calculatePlan(latest, Date.now(), sleep, sleepTarget);
    const weekly = computeWeeklySummary(logs, userData?.weeklyGoalMin || 150);

    // NFR7 safety gate: direct users with sharp pain or injury symptoms to medical care
    if (/(sharp|severe|injur|swoll|swell|dizzy|chest|hurt|pain)/.test(q)) {
      return `Stop training if you feel sharp pain, swelling, or dizziness. This prototype cannot diagnose injuries. See a doctor or physiotherapist before resuming ${sport.toLowerCase()}.`;
    }

    if (/(sleep|tired|insomnia|exhausted|nap|rest)/.test(q)) {
      const gap = sleepTarget - sleep;
      return gap > 0.4
        ? `You slept ${sleep}h (${gap.toFixed(1)}h short of ${sleepTarget}h). Aim for an earlier bedtime tonight and keep effort light.`
        : `${sleep}h sleep hits your target. Fatigue is ${p.f}/10, so ${p.rest ? 'rest today' : 'easy training is fine'}.`;
    }

    if (/(hydrate|water|food|eat|fuel|protein|nutrition)/.test(q)) {
      return `Rehydrate with water and electrolytes, then eat carbs plus protein within 1 to 2 hours of your ${latest.s.toLowerCase()}.`;
    }

    if (/(sore|doms|stretch|mobility|walk)/.test(q)) {
      return `Try 10 to 15 min easy walking and light stretching. Stop if anything feels sharp.`;
    }

    if (/(overtrain|streak|pressure|guilt|burnout)/.test(q)) {
      return `You have ${weekly.restDaysCount} rest day(s) this week. Recovery days build strength faster than unbroken streaks.`;
    }

    return `${p.headline} (${p.score}/100). Next: ${p.nextSession}. Check in ${p.next}.`;
  }

  function buildCoachReply(logs, userData) {
    return generateCoachResponse('plan my next workout', userData || { logs });
  }

  const recovery = {
    esc,
    isDistanceSport,
    getInitials,
    formatTime,
    formatToday,
    formatWeekday,
    fatigueLevel,
    fatigueTone,
    calculatePace,
    calculatePlan,
    computeWeeklySummary,
    buildReadinessSeries,
    buildActivityRingsSvg,
    buildTrendAreaChartSvg,
    buildSportDonutSvg,
    buildWeeklyLoadBarsSvg,
    buildFatigueMeterHtml,
    resolveRouteIndex,
    buildRouteSvg,
    generateCoachResponse,
    buildCoachReply,
  };

  if (typeof window !== 'undefined') {
    const Pulse = (window.Pulse = window.Pulse || {});
    Pulse.recovery = recovery;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = recovery;
  }
})();
