(function () {
  'use strict';

  const {
    SPORTS,
    CLUB_FRIENDS,
    SUGGESTED_FRIENDS,
    THEME_MODES,
    TIP_CATEGORIES,
    ASSETS,
    ICONS,
    ROUTE_PATHS,
  } = window.Pulse.data;

  const {
    esc,
    isDistanceSport,
    getInitials,
    formatTime,
    formatToday,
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
    buildRouteSvg,
  } = window.Pulse.recovery;

  const NAV_ITEMS = [
    { key: 'today', label: 'Summary', icon: 'home' },
    { key: 'progress', label: 'Recovery', icon: 'pulse' },
    { key: 'coach', label: 'Coach', icon: 'coach' },
    { key: 'club', label: 'Sharing', icon: 'club' },
    { key: 'me', label: 'Profile', icon: 'profile' },
  ];

  const ADMIN_NAV = [
    { key: 'desk', label: 'Overview' },
    { key: 'users', label: 'Members' },
    { key: 'queue', label: 'Reports' },
    { key: 'tips', label: 'Tips' },
    { key: 'theme', label: 'Theme' },
    { key: 'welcome', label: 'Exit' },
  ];

  const DURATION_CHIPS = [20, 30, 45, 60];
  const COACH_PROMPTS = ['Next workout?', 'Sleep impact?', 'Sore legs', 'Hydration'];
  const QUICK_ENCOURAGEMENTS = ['Great work.', 'Rest well.', 'Nice pacing.', 'Keep going.'];

  function icon(name, size = 20, filled = false) {
    const path = ICONS[name] || ICONS.info;
    return (
      `<svg width="${size}" height="${size}" viewBox="0 0 24 24" ` +
      `fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" ` +
      'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      `<path d="${path}"/></svg>`
    );
  }

  function brandLogo(showProto = false) {
    return (
      '<span class="brand">' +
      '<span class="brand-word"><strong>Pulse</strong><span>Recovery</span></span>' +
      (showProto ? '<span class="proto-pill">Beta</span>' : '') +
      '</span>'
    );
  }

  function btn(label, action, className = 'btn-secondary', attrs = '') {
    return `<button type="button" class="${className}" data-act="${action}"${attrs ? ` ${attrs}` : ''}>${label}</button>`;
  }

  function statusPill(status, label) {
    const cls = status === 'rest' ? 'rest' : status === 'moderate' ? 'warn' : 'ok';
    return `<span class="status-pill ${cls}">${esc(label)}</span>`;
  }

  function subHeader(title, backAction = 'back', rightHtml = '') {
    return (
      '<header class="page-head">' +
      `<div class="sub-head">${btn(icon('back', 22), backAction, 'icon-btn plain', 'aria-label="Go back"')}<h1>${esc(title)}</h1></div>` +
      (rightHtml ? `<div class="head-actions">${rightHtml}</div>` : '') +
      '</header>'
    );
  }

  function listItem({ iconName = 'info', iconTone = '', title, sub = '', end = '', action, danger = false }) {
    return (
      `<button type="button" class="list-item" data-act="${action}">` +
      '<span class="list-item-main">' +
      `<span class="ios-icon ${danger ? 'rest' : iconTone}">${icon(iconName, 16)}</span>` +
      '<span class="list-item-text">' +
      `<span class="list-item-title${danger ? ' danger' : ''}">${esc(title)}</span>` +
      (sub ? `<span class="list-item-sub">${esc(sub)}</span>` : '') +
      '</span></span>' +
      `<span class="list-item-end">${end ? esc(end) : ''}${icon('chevron', 16)}</span>` +
      '</button>'
    );
  }

  function telemetryRow(items, solo = false) {
    return (
      `<div class="telemetry-row${solo ? ' solo' : ''}">` +
      items.map(([val, label]) => `<div class="telemetry-cell"><strong>${val}</strong><span>${label}</span></div>`).join('') +
      '</div>'
    );
  }

  function workoutMetrics(entry, solo = false) {
    const hasDist = isDistanceSport(entry.s) && Number(entry.d) > 0;
    const pace = hasDist ? calculatePace(entry.m, entry.d) : null;
    const tone = fatigueTone(entry.f);
    return telemetryRow(
      [
        [`${entry.m}m`, 'Time'],
        hasDist ? [`${Number(entry.d).toFixed(1)} km`, 'Distance'] : [fatigueLevel(entry.f), 'Effort'],
        pace != null ? [`${formatTime(pace)}`, 'Pace /km'] : [`<span class="badge ${tone}">${entry.f}/10</span>`, 'Fatigue'],
      ],
      solo
    );
  }

  function renderRingsHero(latest, data, { showActions = false } = {}) {
    const p = calculatePlan(latest, Date.now(), data.sleep, data.sleepTarget);
    const weekly = computeWeeklySummary(data.logs, data.weeklyGoalMin);
    const statusCls = p.status === 'rest' ? 'rest' : p.status === 'moderate' ? 'warn' : 'ok';
    const progressPct = Math.max(0, Math.min(100, (p.left / (60 * p.hours)) * 100));

    return (
      `<section class="card readiness-hero" data-status="${p.status}" aria-label="Readiness summary">` +
      '<div class="hero-main">' +
      buildActivityRingsSvg(latest, data) +
      '<div class="ring-legend">' +
      `<div>${statusPill(p.status, p.headline)}</div>` +
      `<div class="ring-metric"><span class="lbl"><span class="ring-dot ${statusCls}"></span>Ready</span><span>${p.score}%</span></div>` +
      `<div class="ring-metric"><span class="lbl"><span class="ring-dot indigo"></span>Sleep</span><span>${Number(data.sleep).toFixed(1)}/${data.sleepTarget}h</span></div>` +
      `<div class="ring-metric"><span class="lbl"><span class="ring-dot cyan"></span>Weekly</span><span>${weekly.totalMinutes}/${weekly.goalMinutes}m</span></div>` +
      '</div></div>' +
      `<p class="muted" style="font-size:0.875rem;font-weight:700">${esc(p.why)}</p>` +
      '<div class="countdown-bar">' +
      `<div class="countdown-row"><span>Rest ${p.hours}h (${esc(p.remaining)})</span><span>Check in ${esc(p.next)}</span></div>` +
      `<div class="progress-track"><div class="progress-fill ${statusCls}" style="width:${progressPct}%"></div></div>` +
      '</div>' +
      (showActions
        ? '<div class="btn-row">' +
          btn('Check In', 'checkin', 'btn-secondary') +
          btn(`${icon('coach', 16)} Coach`, 'coach', 'btn-tint') +
          '</div>'
        : '') +
      '</section>'
    );
  }

  function renderPostCard(post, index, userName, { isPreview = false, isFirst = false } = {}) {
    const author = post.own ? userName : post.name;
    const initials = getInitials(author);
    const hasPhoto = post.pic != null && ASSETS.gallery[post.pic];
    const showRoute = !hasPhoto && isDistanceSport(post.s) && Number(post.d) > 0;
    const likeCount = (Number(post.likes) || 0) + (post.liked ? 1 : 0);
    const commentsCount = Array.isArray(post.comments) ? post.comments.length : 0;
    const fVal = Number(post.f) || 4;
    const badge = `<span class="badge ${fatigueTone(fVal)}">${esc(post.s)}</span>`;
    const imgAttrs = isFirst ? 'width="860" height="1140" fetchpriority="high"' : 'width="860" height="1140" loading="lazy"';

    return (
      '<article class="post-card">' +
      '<div class="post-head">' +
      '<div class="row-start">' +
      `<span class="avatar" aria-hidden="true">${esc(initials)}</span>` +
      `<div><div class="post-author">${esc(author)}</div><div class="post-meta">${esc(post.when || 'Now')}</div></div>` +
      '</div>' +
      (post.own
        ? badge
        : `<div class="row-start">${badge}${btn(icon('more', 18), `report:${index}`, 'icon-btn plain', 'aria-label="Report post"')}</div>`) +
      '</div>' +
      `<h3 class="post-title">${esc(post.title)}</h3>` +
      (hasPhoto ? `<img class="post-photo" src="${ASSETS.gallery[post.pic]}" alt="${esc(post.title)}" ${imgAttrs}>` : '') +
      (showRoute ? buildRouteSvg(post, ROUTE_PATHS) : '') +
      workoutMetrics(post) +
      (isPreview
        ? ''
        : '<div class="post-actions">' +
          btn(
            `${icon('heart', 16, Boolean(post.liked))} <span class="tabular">${likeCount}</span>`,
            `like:${index}`,
            `react-btn${post.liked ? ' active' : ''}`,
            `aria-pressed="${Boolean(post.liked)}" aria-label="Like (${likeCount})"`
          ) +
          btn(
            `${icon('comment', 16)} <span class="tabular">${commentsCount}</span>`,
            `comments:${index}`,
            'react-btn',
            `aria-label="Comments (${commentsCount})"`
          ) +
          '</div>') +
      '</article>'
    );
  }

  function renderNav(activePage) {
    return (
      '<nav class="tabbar" aria-label="Main navigation">' +
      `<div class="rail-brand">${brandLogo(true)}</div>` +
      NAV_ITEMS.map(({ key, label, icon: iconName }) => {
        const isActive = activePage === key || (key === 'club' && activePage === 'friends');
        const aria = `aria-label="${label}"${isActive ? ' aria-current="page"' : ''}`;
        return btn(`${icon(iconName, 21)}<span>${label}</span>`, key, isActive ? 'active' : '', aria);
      }).join('') +
      '</nav>'
    );
  }

  function renderMissing(message, label, action) {
    return `${subHeader('Unavailable')}<div class="empty-state">${esc(message)}</div>${btn(label, action, 'btn-primary')}`;
  }

  function renderSyncError(syncError) {
    if (!syncError) return '';
    return (
      '<div class="error-banner" role="alert">' +
      `<span>Sync error: ${esc(syncError)}</span>` +
      btn('Retry', 'retrySync', 'btn-secondary btn-sm') +
      '</div>'
    );
  }

  function renderView(ctx) {
    const { data, state, db, isCloud, isHiddenAuthor, isAdmin } = ctx;
    const latest = data.logs[0];
    const plan = latest ? calculatePlan(latest, Date.now(), data.sleep, data.sleepTarget) : null;
    const weekly = computeWeeklySummary(data.logs, data.weeklyGoalMin);
    const selectedLog = data.logs[state.idx] || latest;
    const selectedPost = data.posts[state.post];
    const pendingReqCount = (data.friendRequests || []).filter((r) => r.status === 'pending').length;
    const hasUnreadTips = (data.tips || []).length > (data.seenTipsCount || 0);

    let html = '';

    switch (state.page) {
      case 'today': {
        const sleepPct = Math.min(100, Math.round(((Number(data.sleep) || 0) / (Number(data.sleepTarget) || 8)) * 100));
        const preview = data.posts
          .map((p, i) => ({ p, i }))
          .filter(({ p }) => !p.removed && (p.own || (data.friends.includes(p.name) && !isHiddenAuthor(p))))
          .slice(0, 1);

        html =
          '<header class="page-head">' +
          `<div><div class="date-kicker">${formatToday()}</div><h1>Summary</h1></div>` +
          '<div class="head-actions">' +
          btn(`${icon('plus', 16)} Log`, 'run', 'btn-pill', 'aria-label="Log workout"') +
          btn(
            `${icon('bell', 19)}${hasUnreadTips ? '<span class="dot" aria-hidden="true"></span>' : ''}`,
            'alerts',
            'icon-btn',
            `aria-label="${hasUnreadTips ? 'Tips (unread)' : 'Tips'}"`
          ) +
          '</div></header>' +
          renderSyncError(state.syncError) +
          (latest
            ? renderRingsHero(latest, data, { showActions: true })
            : '<div class="empty-state">No workouts yet. Log your first session.</div>' +
              btn('Log Workout', 'run', 'btn-primary')) +
          '<div class="two-col-grid">' +
          '<div class="vitals-grid">' +
          btn(
            `<span class="cat-label indigo">${icon('moon', 15)} Sleep</span>` +
              `<span class="vital-big">${Number(data.sleep).toFixed(1)}<small>hr</small></span>` +
              `<div class="progress-track"><div class="progress-fill indigo" style="width:${sleepPct}%"></div></div>`,
            'sleep',
            'vital-card',
            'aria-label="Edit sleep"'
          ) +
          btn(
            `<span class="cat-label ${plan ? fatigueTone(plan.f) : 'blue'}">${icon('pulse', 15)} Fatigue</span>` +
              `<span class="vital-big">${plan ? `${plan.f}` : '0'}<small>/10</small></span>` +
              buildFatigueMeterHtml(plan ? plan.f : 0),
            latest ? 'checkin' : 'run',
            'vital-card',
            'aria-label="Check in fatigue"'
          ) +
          '</div>' +
          '<section class="card">' +
          '<div class="row">' +
          `<span class="cat-label warn">${icon('pulse', 15)} Weekly Load</span>` +
          `<span class="badge warn tabular">${weekly.totalMinutes} / ${weekly.goalMinutes}m</span>` +
          '</div>' +
          buildWeeklyLoadBarsSvg(weekly) +
          '</section>' +
          '</div>' +
          (latest
            ? '<div class="section-head"><h2>Latest</h2>' +
              btn('History', 'progress', 'btn-link') +
              '</div>' +
              '<button type="button" class="card card-tight" style="text-align:left;width:100%" data-act="detail:0">' +
              `<div class="row" style="margin-bottom:8px"><strong>${esc(latest.s)} <span class="muted-xs" style="font-weight:400">${esc(latest.date)}</span></strong>` +
              `<span class="badge ${fatigueTone(latest.f)}">${fatigueLevel(latest.f)}</span></div>` +
              workoutMetrics(latest) +
              '</button>'
            : '') +
          '<div class="section-head"><h2>Sharing</h2>' +
          btn('See All', 'club', 'btn-link') +
          '</div>' +
          (preview.length
            ? preview.map(({ p, i }) => renderPostCard(p, i, data.name, { isPreview: true, isFirst: true })).join('')
            : '<div class="empty-state">Connect with friends in Sharing.</div>');
        break;
      }

      case 'progress': {
        const filter = state.historyFilter || 'All';
        const filteredLogs = data.logs
          .map((log, i) => ({ log, i }))
          .filter(({ log }) => filter === 'All' || log.s === filter);
        const loggedSports = ['All', ...new Set(data.logs.map((l) => l.s))];
        const series = buildReadinessSeries(data.logs, state.period, plan?.score ?? 80, data);
        const selIdx = Number.isInteger(state.chartIdx) ? Math.min(series.length - 1, state.chartIdx) : series.length - 1;
        const selPt = series[selIdx];
        const donut = buildSportDonutSvg(data.logs);

        html =
          '<header class="page-head">' +
          '<h1>Recovery</h1>' +
          btn(`${icon('plus', 16)} Log`, 'run', 'btn-pill') +
          '</header>' +
          (latest && plan
            ? renderRingsHero(latest, data) +
              '<div class="two-col-grid">' +
              '<section class="card">' +
              '<div class="row">' +
              `<span class="cat-label blue">${icon('pulse', 15)} Readiness Trend</span>` +
              '<div class="seg" style="width:116px;padding:2px">' +
              btn('7D', 'setPeriod:7', state.period === 7 ? 'active' : '', 'style="min-height:44px;padding:0;font-size:0.75rem"') +
              btn('30D', 'setPeriod:30', state.period === 30 ? 'active' : '', 'style="min-height:44px;padding:0;font-size:0.75rem"') +
              '</div></div>' +
              '<div class="chart-callout">' +
              `<strong id="trend-val">${selPt.score} <small class="muted-xs">pts</small></strong>` +
              `<span class="muted-xs" id="trend-date">${esc(selPt.dateLabel)}</span>` +
              '</div>' +
              `<div id="trend-svg">${buildTrendAreaChartSvg(series, selIdx)}</div>` +
              (state.period === 7
                ? '<div class="chip-row" style="margin-top:8px;justify-content:space-between" role="group" aria-label="Select day">' +
                  series
                    .map((pt) =>
                      btn(pt.label, `pickDay:${pt.idx}`, `chip${pt.idx === selIdx ? ' active' : ''}`, 'style="padding:0 10px;font-size:0.75rem"')
                    )
                    .join('') +
                  '</div>'
                : '') +
              '</section>' +
              '<section class="card">' +
              `<span class="cat-label ok">${icon('clock', 15)} Training Mix</span>` +
              '<div class="donut-layout">' +
              donut.svg +
              '<div class="donut-legend">' +
              (donut.breakdown.length
                ? donut.breakdown
                    .map(
                      (b) =>
                        '<div class="donut-row">' +
                        `<span class="donut-name"><span class="donut-swatch" style="background:${b.color}"></span>${esc(b.sport)}</span>` +
                        `<span class="muted-xs"><strong>${b.pct}%</strong> (${b.minutes}m)</span></div>`
                    )
                    .join('')
                : '<span class="muted-xs">No sessions yet.</span>') +
              '</div></div>' +
              '<details style="margin-top:10px"><summary>Score formula</summary>' +
              '<p class="muted-xs" style="margin-top:4px">100 - 5*fatigue - duration/10. Sleep &lt;6h deducts points; hitting target adds +3.</p>' +
              '</details></section>' +
              '</div>' +
              '<div class="list-group">' +
              listItem({ iconName: 'sliders', iconTone: 'warn', title: 'Fatigue Check-In', end: `${plan.f}/10`, action: 'checkin' }) +
              listItem({ iconName: 'clock', iconTone: 'ok', title: 'Recovery Walk', end: '15m', action: 'walk' }) +
              listItem({ iconName: 'moon', iconTone: 'indigo', title: 'Sleep Hours', end: `${data.sleep}h`, action: 'sleep' }) +
              '</div>'
            : '<div class="empty-state">Add a workout to see charts.</div>' +
              btn('Log Workout', 'run', 'btn-primary')) +
          `<div class="section-head"><h2>Workouts</h2><span class="muted-xs">${data.logs.length}</span></div>` +
          (loggedSports.length > 2
            ? '<div class="chip-row" role="group" aria-label="Filter workouts">' +
              loggedSports
                .map((s) => btn(esc(s), `filterHistory:${s}`, `chip${filter === s ? ' active' : ''}`, `aria-pressed="${filter === s}"`))
                .join('') +
              '</div>'
            : '') +
          (filteredLogs.length
            ? '<div class="list-group">' +
              filteredLogs
                .map(({ log, i }) => {
                  const sub = `${log.date}, ${log.m}m${isDistanceSport(log.s) && log.d ? `, ${Number(log.d).toFixed(1)} km` : ''}`;
                  return listItem({
                    iconName: 'pulse',
                    iconTone: fatigueTone(log.f),
                    title: log.s,
                    sub,
                    end: `${log.f}/10`,
                    action: `detail:${i}`,
                  });
                })
                .join('') +
              '</div>'
            : '<div class="empty-state">No matches.</div>');
        break;
      }

      case 'coach': {
        const latestTips = data.tips || [];
        html =
          '<header class="page-head">' +
          '<h1>Coach</h1>' +
          '<span class="proto-pill">Offline AI Sim</span>' +
          '</header>' +
          (latest && plan
            ? '<div class="rx-grid">' +
              `<div class="rx-tile ${plan.status === 'rest' ? 'rest' : plan.status === 'moderate' ? 'warn' : 'ok'}"><span>Status</span><strong>${esc(plan.statusLabel)}</strong></div>` +
              `<div class="rx-tile"><span>Rest Window</span><strong>${plan.hours}h (${esc(plan.remaining)})</strong></div>` +
              `<div class="rx-tile"><span>Next</span><strong>${esc(plan.nextSession)}</strong></div>` +
              '</div>'
            : '<div class="empty-state">Log a workout for tailored advice.</div>') +
          '<div class="section-head"><h2>Tips</h2>' +
          btn('All', 'alerts', 'btn-link') +
          '</div>' +
          '<div class="tips-scroll">' +
          latestTips
            .map(
              (t) =>
                '<article class="tip-card">' +
                `<span class="badge blue" style="width:fit-content">${esc(t.category)}</span>` +
                `<h3>${esc(t.title)}</h3>` +
                `<p>${esc(t.content)}</p>` +
                '</article>'
            )
            .join('') +
          '</div>' +
          '<div class="section-head"><h2>Ask</h2></div>' +
          '<div class="chip-row" role="group" aria-label="Quick prompts">' +
          COACH_PROMPTS.map((q) => btn(esc(q), `prompt:${esc(q)}`, 'chip')).join('') +
          '</div>' +
          '<div class="chat-thread" id="coach-thread" aria-live="polite">' +
          (data.chat.length
            ? data.chat
                .map(([q, a]) => `<div class="bubble mine">${esc(q)}</div><div class="bubble">${esc(a)}</div>`)
                .join('')
            : '<div class="bubble">Ask about soreness, sleep, or your next session.</div>') +
          (state.coachThinking ? '<div class="bubble thinking">Thinking...</div>' : '') +
          '</div>' +
          '<form class="composer" data-form="coach" novalidate>' +
          '<label class="sr-only" for="coach-q">Ask Coach</label>' +
          '<input id="coach-q" name="q" required maxlength="200" placeholder="Ask Coach..." aria-describedby="err-coach-q">' +
          `<button type="submit" aria-label="Send">${icon('send', 18)}</button>` +
          '</form>' +
          '<div class="field-error" id="err-coach-q" role="alert" hidden></div>' +
          `<div class="safety-note">${icon('info', 15)}<span>General wellness only, not medical advice.</span></div>`;
        break;
      }

      case 'run': {
        const selectedSport = state.draft?.s || data.sport;
        const hasDist = isDistanceSport(selectedSport);
        const duration = state.draft?.m ?? 30;
        const km = hasDist ? (state.draft?.d ?? 5) : 0;
        const fatigue = state.draft?.f ?? 4;
        const note = state.draft?.note || '';
        const pace = hasDist ? calculatePace(duration, km) : null;

        html =
          subHeader('Log Workout') +
          '<div class="seg" role="tablist" aria-label="Logging method">' +
          btn('Manual', 'run', 'active', 'role="tab" aria-selected="true"') +
          btn('Live Timer', 'track', '', 'role="tab" aria-selected="false"') +
          '</div>' +
          '<form class="card" data-form="run" novalidate>' +
          '<fieldset class="control-group"><legend>Sport</legend>' +
          `<input type="hidden" name="s" value="${esc(selectedSport)}">` +
          '<div class="sport-grid">' +
          SPORTS.map((s) =>
            `<button type="button" class="sport-chip${s === selectedSport ? ' active' : ''}" data-sport-pick="${esc(s)}" aria-pressed="${s === selectedSport}">${esc(s)}</button>`
          ).join('') +
          '</div></fieldset>' +
          '<div class="field">' +
          '<label for="run-duration">Duration</label>' +
          `<div class="input-unit"><input id="run-duration" required name="m" type="number" inputmode="numeric" min="1" max="1440" value="${esc(duration)}" aria-describedby="err-run-m"><span>min</span></div>` +
          '<div class="field-error" id="err-run-m" role="alert" hidden></div>' +
          '</div>' +
          '<div class="chip-row" style="margin:-4px 0 14px">' +
          DURATION_CHIPS.map((m) =>
            `<button type="button" class="chip${Number(duration) === m ? ' active' : ''}" data-duration-pick="${m}">${m}m</button>`
          ).join('') +
          '</div>' +
          `<div class="field" id="distance-group"${hasDist ? '' : ' hidden'}>` +
          '<label for="run-distance">Distance</label>' +
          `<div class="input-unit"><input id="run-distance" name="d" type="number" inputmode="decimal" min="0" max="500" step="0.01" value="${esc(km)}" aria-describedby="pace-hint err-run-d"><span>km</span></div>` +
          `<div class="field-hint" id="pace-hint">${pace != null ? `Pace: ${formatTime(pace)} /km` : ''}</div>` +
          '<div class="field-error" id="err-run-d" role="alert" hidden></div>' +
          '</div>' +
          `<fieldset class="control-group"><legend>Fatigue: <strong id="rate-label">${fatigue}/10 (${fatigueLevel(fatigue)})</strong></legend>` +
          `<input type="hidden" name="f" value="${fatigue}">` +
          '<div class="fatigue-grid">' +
          Array.from({ length: 10 }, (_, idx) => {
            const v = idx + 1;
            return `<button type="button" class="fatigue-btn${Number(fatigue) === v ? ' active' : ''}" data-fatigue-pick="${v}" data-tone="${fatigueTone(v)}" aria-pressed="${Number(fatigue) === v}">${v}</button>`;
          }).join('') +
          '</div>' +
          '<div class="range-scale"><span>Fresh</span><span>Moderate</span><span>Exhausted</span></div>' +
          '</fieldset>' +
          '<div class="field">' +
          '<label for="run-note">Note (optional)</label>' +
          `<textarea id="run-note" name="note" maxlength="200" placeholder="Quick note...">${esc(note)}</textarea>` +
          '</div>' +
          '<button type="submit" class="btn-primary">Review</button>' +
          '</form>';
        break;
      }

      case 'track': {
        const isRun = state.mode === 'Running';
        const distanceVal = +(state.seconds / (isRun ? 330 : 720)).toFixed(2);
        html =
          subHeader('Live Simulator') +
          '<div class="seg" role="tablist">' +
          btn('Manual', 'run', '', 'role="tab" aria-selected="false"') +
          btn('Live Timer', 'track', 'active', 'role="tab" aria-selected="true"') +
          '</div>' +
          '<section class="card stack">' +
          buildRouteSvg({ d: distanceVal, pic: isRun ? 0 : 1 }, ROUTE_PATHS) +
          '<div class="seg">' +
          btn('Running', 'mode:Running', isRun ? 'active' : '', `aria-pressed="${isRun}"`) +
          btn('Walking', 'mode:Walking', !isRun ? 'active' : '', `aria-pressed="${!isRun}"`) +
          '</div>' +
          '<div class="timer-display">' +
          `<div class="timer-value" id="elapsed">${formatTime(state.seconds)}</div>` +
          `<div class="muted"><strong class="tabular" id="distance">${distanceVal.toFixed(2)}</strong> km (sim)</div>` +
          '</div>' +
          btn(state.trackingActive ? 'Pause' : 'Start', 'toggle', 'btn-primary') +
          btn('Finish', 'finish', 'btn-secondary') +
          '</section>';
        break;
      }

      case 'review':
      case 'detail': {
        const entry = state.page === 'review' ? state.draft : selectedLog;
        if (!entry) {
          html = renderMissing('No workout selected.', 'Log Workout', 'run');
        } else {
          const isReview = state.page === 'review';
          html =
            subHeader(isReview ? 'Review' : 'Workout') +
            `<img class="detail-photo" src="${ASSETS.raw}" alt="Runners outdoors" width="880" height="495" fetchpriority="high">` +
            '<section class="card stack">' +
            `<div class="row"><div><h2 style="font-size:1.25rem">${esc(entry.s)}</h2><div class="muted-xs">${esc(entry.date || 'Today')}</div></div>` +
            `<span class="badge ${fatigueTone(entry.f)}">${entry.f}/10 ${fatigueLevel(entry.f)}</span></div>` +
            workoutMetrics(entry) +
            (entry.note ? `<p class="muted" style="border-top:1px solid var(--border);padding-top:10px">${esc(entry.note)}</p>` : '') +
            '</section>' +
            (isReview
              ? btn('Save Workout', 'save', 'btn-primary') + btn('Edit', 'back', 'btn-secondary')
              : btn(`${icon('share', 16)} Share`, 'share', 'btn-primary') +
                btn('Delete', `deleteLog:${state.idx}`, 'btn-danger'));
        }
        break;
      }

      case 'history':
        html =
          subHeader('Workouts') +
          (data.logs.length
            ? '<div class="list-group">' +
              data.logs
                .map((log, i) =>
                  listItem({
                    iconName: 'pulse',
                    iconTone: fatigueTone(log.f),
                    title: log.s,
                    sub: `${log.date}, ${log.m}m${isDistanceSport(log.s) && log.d ? `, ${Number(log.d).toFixed(1)} km` : ''}`,
                    end: `${log.f}/10`,
                    action: `detail:${i}`,
                  })
                )
                .join('') +
              '</div>'
            : '<div class="empty-state">No workouts yet.</div>') +
          btn('Log Workout', 'run', 'btn-primary');
        break;

      case 'checkin':
        if (!latest) {
          html = renderMissing('Log a workout first.', 'Log Workout', 'run');
        } else {
          const curF = calculatePlan(latest, Date.now(), data.sleep, data.sleepTarget).f;
          html =
            subHeader('Fatigue Check-In') +
            '<form class="card" data-form="checkin" novalidate>' +
            `<fieldset class="control-group"><legend>How tired now? <strong id="rate-label">${curF}/10 (${fatigueLevel(curF)})</strong></legend>` +
            `<input type="hidden" name="rating" value="${curF}">` +
            '<div class="fatigue-grid">' +
            Array.from({ length: 10 }, (_, idx) => {
              const v = idx + 1;
              return `<button type="button" class="fatigue-btn${curF === v ? ' active' : ''}" data-fatigue-pick="${v}" data-tone="${fatigueTone(v)}" aria-pressed="${curF === v}">${v}</button>`;
            }).join('') +
            '</div>' +
            '<div class="range-scale"><span>Fresh</span><span>Moderate</span><span>Exhausted</span></div>' +
            '</fieldset>' +
            '<button type="submit" class="btn-primary">Update</button>' +
            '</form>';
        }
        break;

      case 'sleep':
        html =
          subHeader('Sleep') +
          '<form class="card" data-form="sleep" novalidate>' +
          '<div class="field"><label for="sleep-hours">Last night</label>' +
          `<div class="input-unit"><input id="sleep-hours" required name="hours" type="number" inputmode="decimal" min="0" max="24" step="0.1" value="${esc(data.sleep)}" aria-describedby="err-sleep-hours"><span>hr</span></div>` +
          '<div class="field-error" id="err-sleep-hours" role="alert" hidden></div></div>' +
          '<div class="field"><label for="sleep-target">Goal</label>' +
          `<div class="input-unit"><input id="sleep-target" required name="target" type="number" inputmode="decimal" min="4" max="12" step="0.5" value="${esc(data.sleepTarget)}" aria-describedby="err-sleep-target"><span>hr</span></div>` +
          '<div class="field-error" id="err-sleep-target" role="alert" hidden></div></div>' +
          '<button type="submit" class="btn-primary">Save</button>' +
          '</form>';
        break;

      case 'walk':
        html =
          subHeader('Recovery Walk') +
          '<section class="card stack">' +
          '<div class="timer-display">' +
          `<div class="timer-value" id="clock">${formatTime(state.remain)}</div>` +
          '<div class="muted-xs">Easy pace cooldown</div>' +
          '</div>' +
          btn(state.walkActive ? 'Pause' : 'Start', 'tick', 'btn-primary') +
          btn('Reset 15:00', 'timerReset', 'btn-secondary') +
          '</section>';
        break;

      case 'club':
      case 'friends': {
        const activeTab = state.page === 'friends' ? 2 : state.tab;
        const searchQuery = state.search.club || '';
        const q = searchQuery.trim().toLowerCase();

        let bodyHtml = '';
        if (activeTab === 2) {
          const pending = (data.friendRequests || []).filter((r) => r.status === 'pending');
          bodyHtml =
            (pending.length
              ? `<h2 class="eyebrow">Requests (${pending.length})</h2><div class="stack-sm">` +
                pending
                  .map(
                    (req) =>
                      '<div class="card card-tight row">' +
                      `<div class="row-start"><span class="avatar" aria-hidden="true">${esc(getInitials(req.name))}</span>` +
                      `<div><div class="post-author">${esc(req.name)}</div><div class="post-meta">${esc(req.sport)}</div></div></div>` +
                      '<div class="row-start" style="gap:6px">' +
                      btn('Accept', `acceptReq:${req.id}`, 'btn-primary btn-sm') +
                      btn('Skip', `declineReq:${req.id}`, 'btn-secondary btn-sm') +
                      '</div></div>'
                  )
                  .join('') +
                '</div>'
              : '') +
            `<h2 class="eyebrow">Friends (${data.friends.length})</h2>` +
            '<div class="list-group">' +
            data.friends
              .map((name) => {
                const hidden = q && !name.toLowerCase().includes(q) ? ' hidden' : '';
                return (
                  `<div class="list-item" data-friend-row${hidden}>` +
                  `<div class="list-item-main"><span class="avatar" aria-hidden="true">${esc(getInitials(name))}</span>` +
                  `<span class="list-item-title">${esc(name)}</span></div>` +
                  btn('Remove', `toggleFriend:${esc(name)}`, 'btn-secondary btn-sm') +
                  '</div>'
                );
              })
              .join('') +
            '</div>' +
            '<h2 class="eyebrow">Suggested</h2>' +
            '<div class="list-group">' +
            SUGGESTED_FRIENDS.filter((n) => !data.friends.includes(n))
              .concat(CLUB_FRIENDS.filter((n) => !data.friends.includes(n)))
              .map(
                (name) =>
                  '<div class="list-item" data-friend-row>' +
                  `<div class="list-item-main"><span class="avatar" aria-hidden="true">${esc(getInitials(name))}</span>` +
                  `<span class="list-item-title">${esc(name)}</span></div>` +
                  btn('Add', `toggleFriend:${esc(name)}`, 'btn-tint btn-sm') +
                  '</div>'
              )
              .join('') +
            '</div>';
        } else {
          let first = true;
          const cards = data.posts
            .map((p, i) => {
              if (p.removed || (!p.own && (!data.friends.includes(p.name) || isHiddenAuthor(p))) || Boolean(p.own) !== Boolean(activeTab === 1)) {
                return '';
              }
              const card = renderPostCard(p, i, data.name, { isFirst: first });
              first = false;
              if (q) {
                const hay = `${p.own ? data.name : p.name} ${p.title} ${p.s}`.toLowerCase();
                if (!hay.includes(q)) return card.replace('<article class="post-card">', '<article class="post-card" hidden>');
              }
              return card;
            })
            .filter(Boolean);
          const anyVisible = cards.some((c) => !c.startsWith('<article class="post-card" hidden>'));

          bodyHtml =
            `<div class="empty-state" data-search-empty${anyVisible ? ' hidden' : ''}>${activeTab === 1 ? 'No shared workouts yet.' : 'No matches.'}</div>` +
            cards.join('') +
            (activeTab === 1 ? btn('Share from History', 'history', 'btn-secondary') : '');
        }

        html =
          '<header class="page-head"><h1>Sharing</h1></header>' +
          '<div class="seg" role="tablist">' +
          btn('Feed', 'clubTab:0', activeTab === 0 ? 'active' : '', `role="tab" aria-selected="${activeTab === 0}"`) +
          btn('Yours', 'clubTab:1', activeTab === 1 ? 'active' : '', `role="tab" aria-selected="${activeTab === 1}"`) +
          btn(
            `Friends${pendingReqCount ? ` <span class="badge blue">${pendingReqCount}</span>` : ''}`,
            'clubTab:2',
            activeTab === 2 ? 'active' : '',
            `role="tab" aria-selected="${activeTab === 2}"`
          ) +
          '</div>' +
          '<label class="sr-only" for="club-search">Search</label>' +
          `<input id="club-search" type="search" data-search placeholder="Search..." value="${esc(searchQuery)}">` +
          bodyHtml;
        break;
      }

      case 'comments':
        if (!selectedPost) {
          html = renderMissing('Post not found.', 'Back', 'club');
        } else {
          html =
            subHeader('Comments') +
            `<div class="card card-tight"><h2 style="font-size:1rem">${esc(selectedPost.title)}</h2><div class="post-meta">${esc(selectedPost.own ? data.name : selectedPost.name)}</div></div>` +
            '<div class="chip-row">' +
            QUICK_ENCOURAGEMENTS.map((txt) => btn(esc(txt), `quickComment:${esc(txt)}`, 'chip')).join('') +
            '</div>' +
            '<div class="stack-sm">' +
            (selectedPost.comments.length
              ? selectedPost.comments
                  .map(
                    (c) =>
                      '<div class="card card-tight">' +
                      `<div class="row"><strong style="font-size:0.875rem">${esc(c.author)}</strong><span class="muted-xs">${esc(c.when || '')}</span></div>` +
                      `<div style="font-size:0.9375rem;margin-top:3px">${esc(c.text)}</div></div>`
                  )
                  .join('')
              : '<div class="empty-state">No comments yet.</div>') +
            '</div>' +
            '<form class="composer" data-form="comments" novalidate>' +
            '<label class="sr-only" for="comment-input">Comment</label>' +
            '<input id="comment-input" name="comment" required maxlength="200" placeholder="Add comment..." aria-describedby="err-comment">' +
            `<button type="submit" aria-label="Post">${icon('send', 18)}</button>` +
            '</form>' +
            '<div class="field-error" id="err-comment" role="alert" hidden></div>';
        }
        break;

      case 'share':
        if (!selectedLog) {
          html = renderMissing('No workout selected.', 'Log Workout', 'run');
        } else {
          html =
            subHeader('Share') +
            '<form class="card stack" data-form="share" novalidate>' +
            workoutMetrics(selectedLog, true) +
            '<div class="field" style="margin-bottom:0"><label for="share-caption">Caption</label>' +
            `<input id="share-caption" name="caption" required maxlength="80" value="${esc(`${selectedLog.s} complete`)}" aria-describedby="err-share-caption">` +
            '<div class="field-error" id="err-share-caption" role="alert" hidden></div></div>' +
            '<button type="submit" class="btn-primary">Post</button>' +
            '</form>';
        }
        break;

      case 'report':
        if (!selectedPost) {
          html = renderMissing('Post not found.', 'Back', 'club');
        } else {
          html =
            subHeader('Report') +
            '<form class="card stack" data-form="report" novalidate>' +
            `<strong>${esc(selectedPost.title)}</strong>` +
            '<div class="field" style="margin-bottom:0"><label for="report-reason">Reason</label>' +
            '<select id="report-reason" name="reason"><option>Spam</option><option>Harassment</option><option>Inappropriate</option><option>Unsafe advice</option></select></div>' +
            '<button type="submit" class="btn-danger">Submit Report</button>' +
            '</form>';
        }
        break;

      case 'me':
        html =
          '<header class="page-head"><h1>Profile</h1></header>' +
          '<section class="card stack">' +
          '<div class="row-start" style="gap:14px">' +
          `<span class="avatar lg" aria-hidden="true">${esc(getInitials(data.name, 1))}</span>` +
          `<div><h2 style="font-size:1.25rem">${esc(data.name)}</h2><div class="muted-xs">${esc(data.email)}</div></div></div>` +
          telemetryRow([
            [data.logs.length, 'Workouts'],
            [data.friends.length, 'Friends'],
            [`${data.sleepTarget}h`, 'Sleep Goal'],
          ]) +
          '</section>' +
          '<div class="list-group">' +
          listItem({ iconName: 'edit', iconTone: 'blue', title: 'Goals & Profile', end: data.sport, action: 'edit' }) +
          listItem({ iconName: 'moon', iconTone: 'indigo', title: 'Sleep Goal', end: `${data.sleepTarget}h`, action: 'sleep' }) +
          listItem({ iconName: 'sliders', iconTone: 'cyan', title: 'Appearance', end: data.mode || 'Dark', action: 'appearance' }) +
          listItem({ iconName: 'tip', iconTone: 'ok', title: 'Recovery Tips', end: String(data.tips.length), action: 'alerts' }) +
          '</div>' +
          '<div class="eyebrow">Prototype</div>' +
          '<div class="list-group">' +
          listItem({ iconName: 'shield', iconTone: 'warn', title: 'Admin Centre', action: 'quickAdmin' }) +
          listItem({ iconName: 'refresh', iconTone: 'blue', title: 'Reset Demo Data', action: 'reset' }) +
          listItem({ iconName: 'logout', iconTone: 'rest', title: 'Sign Out', action: 'logout', danger: true }) +
          '</div>';
        break;

      case 'edit':
        html =
          subHeader('Goals & Profile') +
          '<form class="card" data-form="edit" novalidate>' +
          '<div class="field"><label for="edit-name">Name</label>' +
          `<input id="edit-name" required name="name" maxlength="64" value="${esc(data.name)}" aria-describedby="err-edit-name">` +
          '<div class="field-error" id="err-edit-name" role="alert" hidden></div></div>' +
          '<div class="field"><label for="edit-sport">Primary Sport</label>' +
          `<select id="edit-sport" name="sport">${SPORTS.map((s) => `<option${s === data.sport ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></div>` +
          '<div class="field"><label for="edit-goal">Weekly Goal</label>' +
          `<div class="input-unit"><input id="edit-goal" required name="weeklyGoalMin" type="number" min="30" max="1200" step="10" value="${esc(data.weeklyGoalMin)}" aria-describedby="err-edit-goal"><span>min</span></div>` +
          '<div class="field-error" id="err-edit-goal" role="alert" hidden></div></div>' +
          '<div class="field"><label for="edit-sleep">Sleep Target</label>' +
          `<div class="input-unit"><input id="edit-sleep" required name="sleepTarget" type="number" min="4" max="12" step="0.5" value="${esc(data.sleepTarget)}" aria-describedby="err-edit-sleep"><span>hr</span></div>` +
          '<div class="field-error" id="err-edit-sleep" role="alert" hidden></div></div>' +
          '<button type="submit" class="btn-primary">Save</button>' +
          '</form>';
        break;

      case 'appearance': {
        const curMode = data.mode || 'Dark';
        html =
          subHeader('Appearance') +
          '<section class="card">' +
          '<div class="seg" role="group" aria-label="Theme">' +
          THEME_MODES.map((m) =>
            btn(m, `modeUI:${m}`, curMode === m ? 'active' : '', `aria-pressed="${curMode === m}"`)
          ).join('') +
          '</div></section>';
        break;
      }

      case 'alerts':
        html =
          subHeader('Tips') +
          '<div class="stack">' +
          (data.tips.length
            ? data.tips
                .map(
                  (t) =>
                    '<article class="card stack-sm">' +
                    `<div class="row"><span class="badge blue">${esc(t.category)}</span><span class="muted-xs">${esc(t.updatedAt || '')}</span></div>` +
                    `<h2 style="font-size:1.0625rem">${esc(t.title)}</h2>` +
                    `<p class="muted">${esc(t.content)}</p></article>`
                )
                .join('')
            : '<div class="empty-state">No tips yet.</div>') +
          '</div>';
        break;

      case 'welcome':
        html =
          '<section class="welcome-hero">' +
          `<img class="welcome-hero-img" src="${ASSETS.raw}" alt="Runners outdoors at dusk" width="880" height="495" fetchpriority="high">` +
          `<div>${brandLogo(true)}</div>` +
          '<div class="welcome-copy"><h1>Train Smart.<br>Recover Better.</h1><p>Readiness, rest windows, and coach guidance.</p></div>' +
          '</section>' +
          '<div class="stack">' +
          btn('Sign In', 'login', 'btn-primary') +
          btn('Create Account', 'register', 'btn-secondary') +
          btn(`${icon('shield', 16)} Admin Centre`, 'quickAdmin', 'btn-tint') +
          '</div>' +
          '<p class="muted-xs" style="text-align:center">Demo code: <strong>1234</strong></p>';
        break;

      case 'login':
      case 'register':
      case 'staff': {
        const isReg = state.page === 'register';
        const isStaff = state.page === 'staff';
        const title = isReg ? 'Create Account' : isStaff ? 'Admin' : 'Sign In';
        const emailDefault = isStaff ? 'admin@example.com' : isReg ? '' : data.email;
        const codeDefault = isStaff && isCloud ? '' : '1234';

        html =
          subHeader(title, 'welcome') +
          '<form class="card" data-form="auth" novalidate>' +
          (isReg
            ? '<div class="field"><label for="auth-name">Name</label>' +
              '<input id="auth-name" required name="name" maxlength="64" autocomplete="name" placeholder="Your full name" aria-describedby="err-auth-name">' +
              '<div class="field-error" id="err-auth-name" role="alert" hidden></div></div>'
            : '') +
          '<div class="field"><label for="auth-email">Email</label>' +
          `<input id="auth-email" required name="email" type="email" maxlength="64" autocomplete="email" value="${esc(emailDefault)}" placeholder="you@domain.com" aria-describedby="err-auth-email">` +
          '<div class="field-error" id="err-auth-email" role="alert" hidden></div></div>' +
          `<div class="field"><label for="auth-code">${isStaff && isCloud ? 'Admin Key' : 'Code (1234)'}</label>` +
          `<input id="auth-code" required name="code" type="password" maxlength="64" autocomplete="current-password" value="${esc(codeDefault)}" aria-describedby="err-auth-code">` +
          '<div class="field-error" id="err-auth-code" role="alert" hidden></div></div>' +
          `<button type="submit" class="btn-primary">${isReg ? 'Create Account' : 'Sign In'}</button>` +
          '</form>';
        break;
      }

      case 'desk':
        html =
          '<header class="page-head"><div><h1>Admin</h1></div><span class="proto-pill">FR13-FR15</span></header>' +
          renderSyncError(state.syncError) +
          '<div class="admin-kpi-grid">' +
          `<div class="admin-kpi warn"><strong>${data.reports.filter((v) => !v.status).length}</strong><span>Pending</span></div>` +
          `<div class="admin-kpi ok"><strong>${db.members.filter((m) => !m.blocked).length}</strong><span>Active</span></div>` +
          `<div class="admin-kpi blue"><strong>${data.tips.length}</strong><span>Tips</span></div>` +
          '</div>' +
          '<div class="list-group">' +
          listItem({ iconName: 'flag', iconTone: 'warn', title: 'Reports', action: 'queue' }) +
          listItem({ iconName: 'club', iconTone: 'ok', title: 'Members', action: 'users' }) +
          listItem({ iconName: 'tip', iconTone: 'blue', title: 'Recovery Tips', action: 'tips' }) +
          '</div>';
        break;

      case 'users':
        html =
          `<header class="page-head"><h1>Members</h1><span class="badge blue">${db.members.length}</span></header>` +
          '<div class="list-group">' +
          db.members
            .map(
              (m, i) =>
                '<div class="list-item">' +
                `<div class="list-item-main"><span class="avatar" aria-hidden="true">${esc(getInitials(m.name))}</span>` +
                `<div class="list-item-text"><span class="list-item-title">${esc(m.name)}</span>` +
                `<span class="list-item-sub">${m.blocked ? 'Suspended' : 'Active'}</span></div></div>` +
                btn(m.blocked ? 'Restore' : 'Suspend', `block:${i}`, m.blocked ? 'btn-primary btn-sm' : 'btn-secondary btn-sm') +
                '</div>'
            )
            .join('') +
          '</div>';
        break;

      case 'queue':
        html =
          '<header class="page-head"><h1>Reports</h1></header>' +
          (data.reports.length
            ? '<div class="stack">' +
              data.reports
                .map(
                  (r, i) =>
                    '<section class="card stack-sm">' +
                    `<div class="row"><h2 style="font-size:1rem">${esc(r.title)}</h2>` +
                    (r.status ? `<span class="badge ${r.status === 'Removed' ? 'rest' : 'ok'}">${esc(r.status)}</span>` : '<span class="badge warn">Pending</span>') +
                    '</div>' +
                    `<div class="muted-xs">${esc(r.reason)}, ${esc(r.name)}</div>` +
                    (r.status
                      ? ''
                      : '<div class="btn-row">' +
                        btn('Dismiss', `dismiss:${i}`, 'btn-secondary') +
                        btn('Remove', `remove:${i}`, 'btn-danger') +
                        '</div>') +
                    '</section>'
                )
                .join('') +
              '</div>'
            : '<div class="empty-state">No reports.</div>');
        break;

      case 'tips':
        html =
          '<header class="page-head"><h1>Tips</h1>' +
          btn(`${icon('plus', 16)} Add`, 'tip:-1', 'btn-pill') +
          '</header>' +
          (data.tips.length
            ? '<div class="stack">' +
              data.tips
                .map(
                  (t, i) =>
                    '<section class="card stack-sm">' +
                    `<div class="row"><span class="badge blue">${esc(t.category)}</span><span class="muted-xs">${esc(t.updatedAt || '')}</span></div>` +
                    `<h2 style="font-size:1rem">${esc(t.title)}</h2>` +
                    `<p class="muted">${esc(t.content)}</p>` +
                    '<div class="btn-row">' +
                    btn('Edit', `tip:${i}`, 'btn-secondary') +
                    btn('Delete', `delete:${i}`, 'btn-danger') +
                    '</div></section>'
                )
                .join('') +
              '</div>'
            : '<div class="empty-state">No tips yet.</div>');
        break;

      case 'tip': {
        const cur = state.tip >= 0 ? data.tips[state.tip] : null;
        const curCat = cur?.category || 'Recovery';
        html =
          subHeader(cur ? 'Edit Tip' : 'New Tip', 'tips') +
          '<form class="card" data-form="tip" novalidate>' +
          '<div class="field"><label for="tip-title">Title</label>' +
          `<input id="tip-title" required name="title" maxlength="80" value="${esc(cur?.title || '')}" aria-describedby="err-tip-title">` +
          '<div class="field-error" id="err-tip-title" role="alert" hidden></div></div>' +
          '<div class="field"><label for="tip-category">Category</label>' +
          `<select id="tip-category" name="category">${TIP_CATEGORIES.map((c) => `<option${c === curCat ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></div>` +
          '<div class="field"><label for="tip-content">Tip</label>' +
          `<textarea id="tip-content" required name="content" maxlength="500" aria-describedby="err-tip-content">${esc(cur?.content || '')}</textarea>` +
          '<div class="field-error" id="err-tip-content" role="alert" hidden></div></div>' +
          '<button type="submit" class="btn-primary">Save</button>' +
          '</form>';
        break;
      }

      case 'confirm':
        html =
          subHeader('Confirm') +
          '<section class="card stack" role="dialog" aria-modal="true">' +
          `<p>${esc(state.modal?.label || 'Continue?')}</p>` +
          '<div class="btn-row">' +
          btn('Cancel', 'back', 'btn-secondary') +
          btn('Confirm', 'yes', 'btn-primary') +
          '</div></section>';
        break;

      default:
        html = renderMissing('Page not found.', 'Summary', 'today');
    }

    const isAuth = ['welcome', 'login', 'register', 'staff'].includes(state.page);
    const showNav = !isAuth && !isAdmin && state.page !== 'confirm';
    const aside = isAdmin
      ? `<aside class="admin-aside">${brandLogo(true)}<nav class="admin-nav" aria-label="Admin">` +
        ADMIN_NAV.map((item) =>
          btn(item.label, item.key, state.page === item.key ? 'active' : '', state.page === item.key ? 'aria-current="page"' : '')
        ).join('') +
        '</nav></aside>'
      : '';

    return {
      html: `${aside}<main id="main-content" tabindex="-1">${html}</main>${showNav ? renderNav(state.page) : ''}<div id="toast" role="status" aria-live="polite"></div>`,
      showNav,
    };
  }

  const Pulse = (window.Pulse = window.Pulse || {});
  Pulse.views = {
    renderView,
  };
})();
