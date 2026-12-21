(function () {
  'use strict';

  const DEFAULT_COMMUNITY_KEY = 'glassCommunity';
  const DEMO_MEMBER_NAMES = ['Firdaus Lukman', 'Aina Rahman', 'Hakim Azmi', 'Izz Ahmad', 'Sara Lim'];
  const FALLBACK_DEVICE_ID = '00000000-0000-0000-0000-000000000000';

  const INITIAL_TIPS = [
    {
      id: 'tip-1',
      title: 'Sleep & Muscle Repair',
      category: 'Sleep',
      content: 'Aim for 7–9 hours of sleep after intense sessions. Most tissue repair and hormone recovery happen during deep sleep.',
      updatedAt: 'Today',
    },
    {
      id: 'tip-2',
      title: 'Active Recovery vs. Full Rest',
      category: 'Recovery',
      content: 'When fatigue feels moderate (4–6/10), a 15–25 minute easy walk improves circulation without adding strain. Reserve full rest days for fatigue of 7/10 or higher.',
      updatedAt: 'Yesterday',
    },
    {
      id: 'tip-3',
      title: 'Hydration in Tropical Heat',
      category: 'Hydration',
      content: 'Replace fluids and electrolytes within 30 minutes after humid outdoor runs or court sessions to support faster heart-rate recovery.',
      updatedAt: 'This week',
    },
    {
      id: 'tip-4',
      title: 'Spotting Early Overtraining',
      category: 'Training Load',
      content: 'Persistent heaviness, poor sleep, or declining motivation over several days are signs to cut intensity before soreness becomes injury.',
      updatedAt: 'This week',
    },
  ];

  function createInitialCommunity() {
    return {
      version: 0,
      members: DEMO_MEMBER_NAMES.map((name, i) => ({
        name,
        id: `demo${i}`,
        blocked: false,
      })),
      tips: structuredClone(INITIAL_TIPS),
      reports: [],
      removed: [],
    };
  }

  function cleanText(value, maxLen = 280) {
    if (typeof value !== 'string' || !value.trim() || value.length > maxLen) {
      throw new Error('Invalid input');
    }
    return value.trim();
  }

  function normalizeCommunityTip(tip, index) {
    if (tip && typeof tip === 'object' && typeof tip.content === 'string') {
      return {
        id: tip.id || `tip-${index + 1}`,
        title: String(tip.title || 'Recovery Tip').trim(),
        category: String(tip.category || 'Recovery').trim(),
        content: tip.content.trim(),
        updatedAt: tip.updatedAt || 'Recent',
      };
    }
    if (typeof tip === 'string' && tip.trim()) {
      return {
        id: `tip-${index + 1}`,
        title: 'Recovery Tip',
        category: 'Recovery',
        content: tip.trim(),
        updatedAt: 'Recent',
      };
    }
    return null;
  }

  function applyCommunityChange(db, query, actorId, isAdmin) {
    const action = query.action;
    const user = db.members.find((m) => m.id === actorId);

    if (action === 'register') {
      if (!user) {
        db.members.push({ name: cleanText(query.name, 128), id: actorId, blocked: false });
      }
    } else if (action === 'rename') {
      if (!user || user.blocked || (actorId.startsWith('demo') && !isAdmin)) {
        throw new Error('Access denied');
      }
      user.name = cleanText(query.name, 128);
    } else if (action === 'report') {
      if (user?.blocked || (db.members[0]?.blocked && !user)) {
        throw new Error('Access denied');
      }
      const key = String(query.key || '');
      if (!/^(photo[0-4]|post_[a-zA-Z0-9_-]+)$/.test(key)) {
        throw new Error('Unknown post');
      }
      db.reports.unshift({
        id: `rep-${Date.now()}`,
        key,
        title: cleanText(query.title, 128),
        name: cleanText(query.name, 128),
        reason: cleanText(query.reason, 128),
        createdAt: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
      });
    } else if (action !== 'read') {
      if (!isAdmin) {
        throw new Error('Access denied');
      }
      if (query.version !== db.version) {
        throw new Error('Data changed. Refresh and try again.');
      }

      if (action === 'block') {
        const member = db.members.find((x) => x.id === query.id);
        if (!member) throw new Error('Member not found');
        member.blocked = !member.blocked;
      } else if (action === 'tip') {
        const idx = Number(query.i);
        const content = cleanText(query.content ?? query.text, 500);
        const title = query.title ? cleanText(query.title, 80) : 'Recovery Tip';
        const category = query.category ? cleanText(query.category, 40) : 'Recovery';
        const tipObj = {
          id: idx < 0 ? `tip-${Date.now()}` : db.tips[idx]?.id || `tip-${idx + 1}`,
          title,
          category,
          content,
          updatedAt: 'Just now',
        };
        if (idx < 0) {
          db.tips.unshift(tipObj);
        } else {
          if (!Number.isInteger(idx) || idx >= db.tips.length) {
            throw new Error('Tip not found');
          }
          db.tips[idx] = tipObj;
        }
      } else if (action === 'delete') {
        const idx = Number(query.i);
        if (!Number.isInteger(idx) || idx < 0 || idx >= db.tips.length) {
          throw new Error('Tip not found');
        }
        db.tips.splice(idx, 1);
      } else if (action === 'remove' || action === 'dismiss') {
        const idx = Number(query.i);
        const report = Number.isInteger(idx) && idx >= 0 && idx < db.reports.length ? db.reports[idx] : null;
        if (!report) throw new Error('Report not found');
        report.status = action === 'remove' ? 'Removed' : 'Dismissed';
        if (action === 'remove' && !db.removed.includes(report.key)) {
          db.removed.push(report.key);
        }
      } else {
        throw new Error('Unknown action');
      }
    }

    if (action !== 'read') {
      db.version++;
    }

    return isAdmin
      ? db
      : {
          version: db.version,
          tips: db.tips,
          removed: db.removed,
          members: db.members.filter((m) => m.id === actorId || m.id.startsWith('demo')),
          reports: [],
        };
  }

  function readLocalCommunity(key = DEFAULT_COMMUNITY_KEY) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return createInitialCommunity();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.members)) return createInitialCommunity();
      parsed.tips = Array.isArray(parsed.tips) ? parsed.tips.map(normalizeCommunityTip).filter(Boolean) : structuredClone(INITIAL_TIPS);
      parsed.reports = Array.isArray(parsed.reports) ? parsed.reports : [];
      parsed.removed = Array.isArray(parsed.removed) ? parsed.removed : [];
      return parsed;
    } catch {
      return createInitialCommunity();
    }
  }

  function writeLocalCommunity(data, key = DEFAULT_COMMUNITY_KEY) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }

  function resetLocalCommunity(key = DEFAULT_COMMUNITY_KEY) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
  }

  function createSyncClient(options) {
    const {
      isCloud,
      communityKey = DEFAULT_COMMUNITY_KEY,
      getUserData,
      getAdminSecret,
      getPage,
      isAdmin,
      onApplied,
      onSuspended,
      onError,
    } = options;

    let db = createInitialCommunity();
    let selfId = 'demo0';
    let busy = false;
    let online = false;
    let pollTimer = 0;

    function getIdentity() {
      return getUserData().device || FALLBACK_DEVICE_ID;
    }

    function applyView(view) {
      const userData = getUserData();
      db = view;
      selfId = userData.device ? view.self : 'demo0';
      userData.reports = db.reports;
      userData.tips = Array.isArray(db.tips) ? db.tips.map(normalizeCommunityTip).filter(Boolean) : [];
      userData.blocked = [selfId, 'demo1', 'demo2', 'demo3', 'demo4'].flatMap((id, i) =>
        db.members.some((m) => m.id === id && m.blocked) ? [i] : []
      );
      userData.posts.forEach((post) => {
        if (post.pic != null && db.removed.includes(`photo${post.pic}`)) {
          post.removed = true;
        } else if (post.id && db.removed.includes(`post_${post.id}`)) {
          post.removed = true;
        } else {
          post.removed = false;
        }
      });
    }

    function isHiddenAuthor(post) {
      return db.members.some((m) => m.blocked && m.name === post.name);
    }

    async function sync(action = 'read', payload = {}, done) {
      if (action === 'read' && busy && !done) return;
      busy = true;

      const userData = getUserData();
      const secret = getAdminSecret();
      const query = {
        action,
        version: db.version,
        device: getIdentity(),
        admin: secret,
        ...payload,
      };

      try {
        let view;
        if (isCloud) {
          const res = await fetch('/.netlify/functions/community', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(query),
          });
          if (res.status === 404) {
            throw new Error('Deploy the Netlify function to connect.');
          }
          view = await res.json();
          if (!res.ok) {
            throw new Error(view.error || 'Sync failed');
          }
        } else {
          const localDb = readLocalCommunity(communityKey);
          const actorId = payload.device || userData.device || 'demo0';
          const canAdmin = secret === '1234' || (action === 'rename' && actorId === 'demo0');
          view = applyCommunityChange(localDb, query, actorId, canAdmin);
          view.self = actorId;
          if (action !== 'read') {
            writeLocalCommunity(localDb, communityKey);
          }
        }

        const redraw = !online || db.version !== view.version;
        online = true;
        applyView(view);

        const page = getPage();
        if (
          !isAdmin() &&
          action !== 'register' &&
          userData.blocked.includes(0) &&
          !['welcome', 'staff', 'login', 'register'].includes(page)
        ) {
          onSuspended();
          return;
        }

        if (done) {
          done();
        } else if (redraw) {
          onApplied(page);
        }
      } catch (err) {
        online = false;
        onError(err?.message || 'Sync failed');
      } finally {
        busy = false;
      }
    }

    function startListeners() {
      window.addEventListener('storage', (e) => {
        if (e.key === communityKey) sync();
      });

      if (isCloud && !pollTimer) {
        pollTimer = window.setInterval(() => {
          const page = getPage();
          if (!document.hidden && page !== 'confirm' && page !== 'tip') {
            sync();
          }
        }, 10000);
      }
    }

    function resetState() {
      db = createInitialCommunity();
      selfId = 'demo0';
      online = false;
      if (!isCloud) {
        resetLocalCommunity(communityKey);
      }
    }

    return {
      sync,
      getDb: () => db,
      getSelfId: () => selfId,
      setSelfId: (id) => {
        selfId = id;
      },
      isHiddenAuthor,
      startListeners,
      resetState,
    };
  }

  const syncModule = {
    DEFAULT_COMMUNITY_KEY,
    createInitialCommunity,
    applyCommunityChange,
    readLocalCommunity,
    writeLocalCommunity,
    resetLocalCommunity,
    createSyncClient,
  };

  if (typeof window !== 'undefined') {
    const Pulse = (window.Pulse = window.Pulse || {});
    Pulse.sync = syncModule;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = syncModule;
  }
})();
