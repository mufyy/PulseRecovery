(function () {
  'use strict';

  const {
    COMMUNITY_KEY,
    loadUserData,
    saveUserData,
    clearUserData,
    createSeedData,
  } = window.Pulse.data;

  const {
    isDistanceSport,
    formatTime,
    fatigueLevel,
    calculatePace,
    generateCoachResponse,
  } = window.Pulse.recovery;

  const { createSyncClient } = window.Pulse.sync;
  const { renderView } = window.Pulse.views;

  const app = document.querySelector('#app');
  const isCloud = location.protocol !== 'file:' && Boolean(document.querySelector('meta[name="shared"]'));
  const systemDarkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  let userData = loadUserData();
  let adminSecret = '';
  let trackTimer = 0;
  let walkTimer = 0;
  let toastTimer = 0;
  let coachTimer = 0;

  const state = {
    page: 'today',
    idx: 0,
    post: 0,
    tip: 0,
    period: 7,
    chartIdx: null,
    tab: 0,
    historyFilter: 'All',
    modal: null,
    stack: [],
    draft: null,
    admin: false,
    night: true,
    mode: 'Running',
    seconds: 0,
    trackingActive: false,
    remain: 900,
    walkActive: false,
    coachThinking: false,
    syncError: '',
    search: { club: '' },
  };

  function getTrackDistance() {
    return +(state.seconds / (state.mode === 'Running' ? 330 : 720)).toFixed(2);
  }

  function applyTheme() {
    state.night = userData.mode === 'System' ? systemDarkQuery.matches : userData.mode !== 'Light';
    app.classList.toggle('dark', state.night);
  }

  function persist() {
    if (state.admin || state.page === 'welcome' || state.page === 'staff') return;
    saveUserData(userData);
  }

  function showToast(message) {
    const toast = document.querySelector('#toast');
    if (!toast) return;
    toast.textContent = message;
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      const current = document.querySelector('#toast');
      if (current) current.textContent = '';
    }, 3000);
  }

  function setFieldError(input, errId, message) {
    const errEl = document.getElementById(errId);
    if (input) {
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
    }
    if (errEl) {
      errEl.textContent = message || '';
      errEl.hidden = !message;
    }
  }

  function clearFieldError(input) {
    if (!input) return;
    input.removeAttribute('aria-invalid');
    const describedBy = input.getAttribute('aria-describedby') || '';
    describedBy
      .split(/\s+/)
      .filter((id) => id.startsWith('err-'))
      .forEach((id) => {
        const el = document.getElementById(id);
        if (el) {
          el.textContent = '';
          el.hidden = true;
        }
      });
  }

  function stopTrackTimer() {
    if (trackTimer) {
      clearInterval(trackTimer);
      trackTimer = 0;
    }
    state.trackingActive = false;
  }

  function startTrackTimer() {
    if (trackTimer) return;
    state.trackingActive = true;
    trackTimer = window.setInterval(() => {
      state.seconds++;
      if (state.page === 'track') {
        const elapsedEl = document.querySelector('#elapsed');
        const distEl = document.querySelector('#distance');
        if (elapsedEl) elapsedEl.textContent = formatTime(state.seconds);
        if (distEl) distEl.textContent = getTrackDistance().toFixed(2);
      }
    }, 1000);
  }

  function stopWalkTimer() {
    if (walkTimer) {
      clearInterval(walkTimer);
      walkTimer = 0;
    }
    state.walkActive = false;
  }

  function startWalkTimer() {
    if (walkTimer) return;
    if (!state.remain) state.remain = 900;
    state.walkActive = true;
    walkTimer = window.setInterval(() => {
      state.remain = Math.max(0, state.remain - 1);
      if (!state.remain) {
        stopWalkTimer();
        if (state.page === 'walk') render();
      } else {
        const clockEl = document.querySelector('#clock');
        if (clockEl) clockEl.textContent = formatTime(state.remain);
      }
    }, 1000);
  }

  function stopAllTimers() {
    stopTrackTimer();
    stopWalkTimer();
    if (coachTimer) {
      clearTimeout(coachTimer);
      coachTimer = 0;
      state.coachThinking = false;
    }
  }

  const syncClient = createSyncClient({
    isCloud,
    communityKey: COMMUNITY_KEY,
    getUserData: () => userData,
    getAdminSecret: () => adminSecret,
    getPage: () => state.page,
    isAdmin: () => state.admin,
    onApplied: (page) => {
      state.syncError = '';
      if (['today', 'club', 'users', 'queue', 'desk', 'tips', 'alerts', 'friends', 'coach'].includes(page)) {
        const main = app.querySelector('main');
        const scrollTop = main?.scrollTop || 0;
        render();
        const nextMain = app.querySelector('main');
        if (nextMain) nextMain.scrollTop = scrollTop;
      }
    },
    onSuspended: () => {
      go('welcome', 'Account suspended');
    },
    onError: (message) => {
      if (state.page === 'staff') adminSecret = '';
      state.syncError = message || 'Could not reach sync service.';
      showToast(state.syncError);
    },
  });

  function render(focusMain = false) {
    applyTheme();
    const { html, showNav } = renderView({
      data: userData,
      state,
      db: syncClient.getDb(),
      isCloud,
      isHiddenAuthor: syncClient.isHiddenAuthor,
      isAdmin: state.admin,
    });

    app.className = [
      state.night ? 'dark' : '',
      state.admin ? 'admin' : '',
      showNav ? '' : 'no-nav',
    ]
      .filter(Boolean)
      .join(' ');
    app.dataset.view = state.page;
    app.innerHTML = html;

    const bars = app.querySelector('.bars');
    if (bars) {
      bars.scrollLeft = bars.scrollWidth;
    }

    if (state.page === 'coach' && (userData.chat.length > 0 || state.coachThinking)) {
      const main = app.querySelector('main');
      if (main) main.scrollTop = main.scrollHeight;
    }

    if (focusMain) {
      const main = document.getElementById('main-content');
      if (main) main.focus({ preventScroll: true });
    }
  }

  function go(target, message, focusMain = false) {
    if (target === 'back') {
      state.page = state.stack.pop() || 'today';
    } else {
      if (['welcome', 'desk', 'today', 'progress', 'coach', 'club', 'me'].includes(target)) {
        state.stack = [];
      } else if (state.page !== target) {
        state.stack.push(state.page);
      }
      state.page = target;
    }

    if (state.page === 'alerts') {
      userData.seenTipsCount = (userData.tips || []).length;
    }

    if (state.page === 'welcome') {
      if (state.admin) {
        userData = loadUserData();
      }
      stopAllTimers();
      adminSecret = '';
      state.admin = false;
      state.stack = [];
      state.draft = null;
      state.tab = 0;
    }

    persist();
    render(focusMain);
    if (message) showToast(message);
  }

  function askCoach(question) {
    const q = String(question || '').trim();
    if (!q || state.coachThinking) return;

    state.coachThinking = true;
    if (state.page !== 'coach') {
      state.page = 'coach';
      state.stack = [];
    }
    render();

    coachTimer = window.setTimeout(() => {
      coachTimer = 0;
      state.coachThinking = false;
      const reply = generateCoachResponse(q, userData);
      userData.chat.push([q, reply]);
      persist();
      render();
    }, 260);
  }

  function confirmAction(label, onConfirm) {
    state.modal = { label, fn: onConfirm };
    go('confirm', undefined, true);
  }

  function updateRunFormPace(form) {
    if (!form) return;
    const { s, m, d: km } = form.elements;
    const paceHint = form.querySelector('#pace-hint');
    if (!paceHint || !s || !m || !km) return;

    if (!isDistanceSport(s.value)) {
      paceHint.textContent = '';
      return;
    }
    if (+km.value > 0 && +m.value > 0) {
      const pace = calculatePace(m.value, km.value);
      paceHint.textContent = pace != null ? `Estimated pace: ${formatTime(pace)} /km` : '';
    } else {
      paceHint.textContent = '';
    }
  }

  function filterClubSearch(query) {
    const lower = query.trim().toLowerCase();
    const isFriendsTab = state.tab === 2 || state.page === 'friends';
    const selector = isFriendsTab ? '[data-friend-row]' : 'article.post-card';
    const items = [...app.querySelectorAll(selector)];
    let visible = 0;

    for (const el of items) {
      const match = !lower || el.textContent.toLowerCase().includes(lower);
      el.hidden = !match;
      if (match) visible++;
    }

    const emptyEl = app.querySelector('[data-search-empty]');
    if (emptyEl) {
      emptyEl.hidden = visible > 0;
    }
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (state.page === 'confirm') {
        state.modal = null;
        go('back', undefined, true);
      } else if (state.stack.length > 0) {
        go('back', undefined, true);
      }
    }
  });

  app.addEventListener('click', (e) => {
    const sportPick = e.target.closest('[data-sport-pick]');
    if (sportPick) {
      const form = app.querySelector('form[data-form="run"]');
      if (!form) return;
      const sport = sportPick.dataset.sportPick;
      form.elements.s.value = sport;
      form.querySelectorAll('[data-sport-pick]').forEach((b) => {
        const active = b.dataset.sportPick === sport;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      const distGroup = form.querySelector('#distance-group');
      const hasDist = isDistanceSport(sport);
      if (distGroup) distGroup.hidden = !hasDist;
      if (!hasDist && form.elements.d) {
        form.elements.d.value = '0';
        clearFieldError(form.elements.d);
      } else if (hasDist && form.elements.d && Number(form.elements.d.value) === 0) {
        form.elements.d.value = '5';
      }
      updateRunFormPace(form);
      return;
    }

    const durPick = e.target.closest('[data-duration-pick]');
    if (durPick) {
      const form = app.querySelector('form[data-form="run"]');
      if (!form) return;
      const val = durPick.dataset.durationPick;
      form.elements.m.value = val;
      clearFieldError(form.elements.m);
      form.querySelectorAll('[data-duration-pick]').forEach((b) => {
        b.classList.toggle('active', b.dataset.durationPick === val);
      });
      updateRunFormPace(form);
      return;
    }

    const fatiguePick = e.target.closest('[data-fatigue-pick]');
    if (fatiguePick) {
      const form = fatiguePick.closest('form');
      if (!form) return;
      const val = Number(fatiguePick.dataset.fatiguePick);
      const targetInput = form.elements.f || form.elements.rating;
      if (targetInput) targetInput.value = String(val);
      form.querySelectorAll('[data-fatigue-pick]').forEach((b) => {
        const active = Number(b.dataset.fatiguePick) === val;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      const labelEl = form.querySelector('#rate-label');
      if (labelEl) {
        labelEl.textContent = `${val}/10 (${fatigueLevel(val)})`;
      }
      return;
    }

    const barBtn = e.target.closest('[data-bar-label]');
    if (barBtn) {
      barBtn.parentNode.querySelectorAll('.bar-col').forEach((c) => c.classList.remove('selected'));
      barBtn.classList.add('selected');
      const readout = barBtn.parentNode.nextElementSibling;
      if (readout && readout.classList.contains('chart-readout')) {
        readout.textContent = barBtn.dataset.barLabel;
      }
      return;
    }

    const actionEl = e.target.closest('[data-act]');
    if (!actionEl) return;

    const fullAct = actionEl.dataset.act;
    const colonIdx = fullAct.indexOf(':');
    const action = colonIdx === -1 ? fullAct : fullAct.slice(0, colonIdx);
    const arg = colonIdx === -1 ? '' : fullAct.slice(colonIdx + 1);
    const index = Number(arg);

    switch (action) {
      case 'retrySync':
        state.syncError = '';
        syncClient.sync('read');
        return;

      case 'modeUI':
        userData.mode = arg;
        applyTheme();
        persist();
        render();
        return;

      case 'theme':
        userData.mode = state.night ? 'Light' : 'Dark';
        applyTheme();
        persist();
        render();
        return;

      case 'quickAdmin':
        if (isCloud) {
          go('staff', undefined, true);
          return;
        }
        adminSecret = '1234';
        syncClient.sync('read', {}, () => {
          state.admin = true;
          go('desk', 'Admin preview mode', true);
        });
        return;

      case 'logout':
        confirmAction('Sign out of PulseRecovery?', () => go('welcome', undefined, true));
        return;

      case 'mode':
        state.mode = arg;
        render();
        return;

      case 'toggle':
        if (state.trackingActive) stopTrackTimer();
        else startTrackTimer();
        render();
        return;

      case 'finish':
        stopTrackTimer();
        state.draft = {
          s: state.mode,
          m: Math.max(1, Math.round(state.seconds / 60)),
          d: getTrackDistance(),
          f: 4,
          note: '',
        };
        state.seconds = 0;
        go('run', undefined, true);
        return;

      case 'period':
        state.period = state.period === 7 ? 30 : 7;
        state.chartIdx = null;
        render();
        return;

      case 'setPeriod':
        state.period = Number(arg) === 30 ? 30 : 7;
        state.chartIdx = null;
        render();
        return;

      case 'pickDay':
        state.chartIdx = Number(arg);
        render();
        return;

      case 'filterHistory':
        state.historyFilter = arg || 'All';
        render();
        return;

      case 'save':
        if (!state.draft) return go('run');
        {
          const now = Date.now();
          state.draft.id = `w-${now}`;
          state.draft.ts = now;
          state.draft.check = now;
          state.draft.date = 'Today';
          userData.logs.unshift(state.draft);
          state.draft = null;
          state.idx = 0;
          state.stack = ['progress'];
          go('detail', 'Workout saved', true);
        }
        return;

      case 'deleteLog':
        if (!userData.logs[index]) return;
        confirmAction('Delete this workout from your history?', () => {
          userData.logs.splice(index, 1);
          state.idx = 0;
          go('progress', 'Workout deleted', true);
        });
        return;

      case 'detail':
        state.idx = index;
        break;

      case 'tick':
        if (state.walkActive) stopWalkTimer();
        else startWalkTimer();
        render();
        return;

      case 'timerReset':
        stopWalkTimer();
        state.remain = 900;
        render();
        return;

      case 'prompt':
        askCoach(arg);
        return;

      case 'clubTab':
        state.tab = Number(arg) || 0;
        state.page = 'club';
        render();
        return;

      case 'acceptReq': {
        const req = (userData.friendRequests || []).find((r) => r.id === arg);
        if (!req) return;
        req.status = 'accepted';
        if (!userData.friends.includes(req.name)) {
          userData.friends.push(req.name);
        }
        persist();
        render();
        showToast(`${req.name} added to friends`);
        return;
      }

      case 'declineReq': {
        const req = (userData.friendRequests || []).find((r) => r.id === arg);
        if (!req) return;
        req.status = 'rejected';
        persist();
        render();
        showToast('Request ignored');
        return;
      }

      case 'toggleFriend': {
        const name = arg;
        if (!name) return;
        const exists = userData.friends.includes(name);
        userData.friends = exists
          ? userData.friends.filter((f) => f !== name)
          : [...userData.friends, name];
        persist();
        render();
        showToast(exists ? 'Friend removed' : 'Friend added');
        return;
      }

      case 'like': {
        const post = userData.posts[index];
        if (!post) return;
        const main = app.querySelector('main');
        const scrollTop = main?.scrollTop || 0;
        post.liked = !post.liked;
        persist();
        render();
        const nextMain = app.querySelector('main');
        if (nextMain) nextMain.scrollTop = scrollTop;
        return;
      }

      case 'quickComment': {
        const post = userData.posts[state.post];
        if (!post) return;
        post.comments.push({ author: userData.name, text: arg, when: 'Just now' });
        persist();
        render();
        showToast('Encouragement posted');
        return;
      }

      case 'comments':
      case 'report':
        state.post = index;
        break;

      case 'tip':
        state.tip = index;
        break;

      case 'yes': {
        const fn = state.modal?.fn;
        state.modal = null;
        state.stack.pop();
        if (fn) fn();
        return;
      }

      case 'reset':
        if (isCloud) {
          showToast('Shared data cannot be reset here.');
          return;
        }
        confirmAction('Reset all local changes back to the sample FYP1 prototype data?', () => {
          stopAllTimers();
          clearUserData();
          syncClient.resetState();
          userData = createSeedData();
          state.tab = 0;
          state.idx = 0;
          state.historyFilter = 'All';
          state.search = { club: '' };
          go('today', 'Prototype data reset', true);
        });
        return;

      case 'block': {
        const member = syncClient.getDb().members[index];
        if (!member) return;
        confirmAction(`Change access for ${member.name}?`, () => {
          syncClient.sync('block', { id: member.id }, () => go('users', 'Member updated'));
        });
        return;
      }

      case 'remove':
      case 'dismiss':
        confirmAction(action === 'remove' ? 'Remove this post from Club?' : 'Dismiss this report?', () => {
          syncClient.sync(action, { i: index }, () => go('queue', 'Report resolved'));
        });
        return;

      case 'delete':
        confirmAction('Delete this recovery tip?', () => {
          syncClient.sync('delete', { i: index }, () => go('tips', 'Tip deleted'));
        });
        return;
    }

    go(action, undefined, e.detail === 0);
  });

  app.addEventListener('input', (e) => {
    if (e.target.hasAttribute('aria-invalid')) {
      clearFieldError(e.target);
    }

    if (e.target.matches('[data-search]')) {
      state.search.club = e.target.value;
      filterClubSearch(e.target.value);
      return;
    }

    if (e.target.closest('form[data-form="run"]')) {
      const form = e.target.closest('form[data-form="run"]');
      if (e.target.name === 'm') {
        form.querySelectorAll('[data-duration-pick]').forEach((b) => {
          b.classList.toggle('active', b.dataset.durationPick === e.target.value);
        });
      }
      updateRunFormPace(form);
    }
  });

  app.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    const formKind = form.dataset.form || state.page;
    const values = Object.fromEntries(new FormData(form));
    for (const k in values) {
      values[k] = String(values[k]).trim();
    }

    switch (formKind) {
      case 'auth': {
        if (state.page === 'register' && !values.name) {
          setFieldError(form.elements.name, 'err-auth-name', 'Enter your full name.');
          form.elements.name.focus();
          return;
        }
        if (!values.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
          setFieldError(form.elements.email, 'err-auth-email', 'Enter a valid email address.');
          form.elements.email.focus();
          return;
        }
        if (!values.code) {
          setFieldError(form.elements.code, 'err-auth-code', 'Enter the demo code (1234).');
          form.elements.code.focus();
          return;
        }
        if (state.page !== 'staff' && values.code !== '1234') {
          setFieldError(form.elements.code, 'err-auth-code', 'Incorrect demo code. Use 1234.');
          form.elements.code.focus();
          return;
        }
        if (state.page === 'staff') {
          if (values.email !== 'admin@example.com') {
            setFieldError(form.elements.email, 'err-auth-email', 'Use admin@example.com for prototype admin login.');
            form.elements.email.focus();
            return;
          }
          if (!isCloud && values.code !== '1234') {
            setFieldError(form.elements.code, 'err-auth-code', 'Incorrect code. Use 1234.');
            form.elements.code.focus();
            return;
          }
          adminSecret = values.code;
          syncClient.sync('read', {}, () => {
            state.admin = true;
            go('desk', undefined, true);
          });
          return;
        }
        if (state.page === 'register') {
          if ([userData.email, 'admin@example.com', 'firdaus@iium.edu.my', 'firdaus@example.com'].includes(values.email)) {
            setFieldError(form.elements.email, 'err-auth-email', 'Email already in use. Enter another address.');
            form.elements.email.focus();
            return;
          }
          const device = crypto.randomUUID();
          syncClient.sync('register', { device, name: values.name }, () => {
            userData.device = device;
            syncClient.setSelfId(device);
            userData.blocked = userData.blocked.filter((i) => i !== 0);
            userData.name = values.name;
            userData.email = values.email;
            userData.logs = [];
            userData.posts = userData.posts.filter((p) => !p.own);
            userData.chat = [];
            state.idx = 0;
            state.tab = 0;
            go('today', 'Account created', true);
          });
          return;
        }
        if (
          ![userData.email, 'firdaus@iium.edu.my', 'firdaus@example.com'].includes(values.email) ||
          userData.blocked.includes(0)
        ) {
          setFieldError(form.elements.email, 'err-auth-email', 'Check your email or account access.');
          form.elements.email.focus();
          return;
        }
        go('today', `Welcome back, ${userData.name.split(' ')[0]}`, true);
        return;
      }

      case 'run': {
        const sport = values.s || userData.sport;
        const hasDist = isDistanceSport(sport);
        const minutes = Number(values.m);
        if (!values.m || !Number.isFinite(minutes) || minutes < 1 || minutes > 1440) {
          setFieldError(form.elements.m, 'err-run-m', 'Enter a duration from 1 to 1440 minutes.');
          form.elements.m.focus();
          return;
        }
        if (hasDist && values.d !== '') {
          const dist = Number(values.d);
          if (!Number.isFinite(dist) || dist < 0 || dist > 500) {
            setFieldError(form.elements.d, 'err-run-d', 'Enter a distance from 0 to 500 km.');
            form.elements.d.focus();
            return;
          }
        }
        state.draft = {
          s: sport,
          m: Math.round(minutes),
          d: hasDist ? Math.max(0, Number(values.d) || 0) : 0,
          f: Math.min(10, Math.max(1, Math.round(Number(values.f) || 4))),
          note: values.note || '',
          date: 'Today',
        };
        go('review', undefined, true);
        return;
      }

      case 'checkin':
        if (!userData.logs[0]) return go('run');
        userData.logs[0].nowFatigue = Math.min(10, Math.max(1, Number(values.rating) || 4));
        userData.logs[0].check = Date.now();
        go('today', 'Readiness updated', true);
        return;

      case 'sleep': {
        const hours = Number(values.hours);
        const target = Number(values.target);
        if (values.hours === '' || !Number.isFinite(hours) || hours < 0 || hours > 24) {
          setFieldError(form.elements.hours, 'err-sleep-hours', 'Enter sleep hours between 0 and 24.');
          form.elements.hours.focus();
          return;
        }
        if (values.target === '' || !Number.isFinite(target) || target < 4 || target > 12) {
          setFieldError(form.elements.target, 'err-sleep-target', 'Enter a target between 4 and 12 hours.');
          form.elements.target.focus();
          return;
        }
        userData.sleep = hours;
        userData.sleepTarget = target;
        go('today', 'Sleep saved', true);
        return;
      }

      case 'coach':
        if (!values.q) {
          setFieldError(form.elements.q, 'err-coach-q', 'Enter a question about recovery, sleep, or training.');
          form.elements.q.focus();
          return;
        }
        askCoach(values.q);
        return;

      case 'edit': {
        if (!values.name) {
          setFieldError(form.elements.name, 'err-edit-name', 'Enter a display name.');
          form.elements.name.focus();
          return;
        }
        const goal = Number(values.weeklyGoalMin);
        const target = Number(values.sleepTarget);
        if (!Number.isFinite(goal) || goal < 30 || goal > 1200) {
          setFieldError(form.elements.weeklyGoalMin, 'err-edit-goal', 'Enter a weekly goal from 30 to 1200 minutes.');
          form.elements.weeklyGoalMin.focus();
          return;
        }
        if (!Number.isFinite(target) || target < 4 || target > 12) {
          setFieldError(form.elements.sleepTarget, 'err-edit-sleep', 'Enter a sleep target from 4 to 12 hours.');
          form.elements.sleepTarget.focus();
          return;
        }
        const device = userData.device || crypto.randomUUID();
        const action = userData.device ? 'rename' : 'register';
        syncClient.sync(action, { device, name: values.name }, () => {
          userData.device = device;
          syncClient.setSelfId(device);
          userData.name = values.name;
          userData.sport = values.sport;
          userData.weeklyGoalMin = goal;
          userData.sleepTarget = target;
          go('me', 'Profile updated', true);
        });
        return;
      }

      case 'comments': {
        const post = userData.posts[state.post];
        if (!post) return;
        if (!values.comment) {
          setFieldError(form.elements.comment, 'err-comment', 'Write a short comment before posting.');
          form.elements.comment.focus();
          return;
        }
        post.comments.push({ author: userData.name, text: values.comment, when: 'Just now' });
        persist();
        render();
        showToast('Comment posted');
        return;
      }

      case 'share': {
        const entry = userData.logs[state.idx];
        if (!entry) return;
        if (!values.caption) {
          setFieldError(form.elements.caption, 'err-share-caption', 'Add a caption for your post.');
          form.elements.caption.focus();
          return;
        }
        userData.posts.unshift({
          ...entry,
          id: `p-${Date.now()}`,
          title: values.caption,
          name: userData.name,
          own: true,
          pic: null,
          likes: 0,
          liked: false,
          comments: [],
          when: 'Just now',
        });
        state.tab = 1;
        state.stack = [];
        go('club', 'Workout shared to Club', true);
        return;
      }

      case 'report': {
        const post = userData.posts[state.post];
        if (!post) return go('club');
        const reportKey = post.pic != null ? `photo${post.pic}` : `post_${post.id}`;
        syncClient.sync(
          'report',
          { key: reportKey, title: post.title, name: post.name, reason: values.reason },
          () => go('club', 'Report sent for moderation', true)
        );
        return;
      }

      case 'tip':
        if (!values.title) {
          setFieldError(form.elements.title, 'err-tip-title', 'Enter a short title for this tip.');
          form.elements.title.focus();
          return;
        }
        if (!values.content) {
          setFieldError(form.elements.content, 'err-tip-content', 'Write the recovery guidance content.');
          form.elements.content.focus();
          return;
        }
        syncClient.sync(
          'tip',
          { i: state.tip, title: values.title, category: values.category, content: values.content },
          () => go('tips', 'Recovery tip saved', true)
        );
        return;
    }
  });

  systemDarkQuery.addEventListener('change', () => {
    if (userData.mode === 'System') {
      applyTheme();
    }
  });

  syncClient.startListeners();
  render();
  syncClient.sync();
})();
