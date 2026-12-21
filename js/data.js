(function () {
  'use strict';

  const STORAGE_KEY = 'pulseBranchGlass';
  const COMMUNITY_KEY = 'glassCommunity';

  const SPORTS = [
    'Running',
    'Walking',
    'Gym',
    'Cycling',
    'Hiking',
    'Badminton',
    'Swimming',
    'Futsal',
  ];

  const SPORT_META = {
    Running: { hasDistance: true, unit: 'km', label: 'Outdoor / Treadmill' },
    Walking: { hasDistance: true, unit: 'km', label: 'Easy / Active Recovery' },
    Gym: { hasDistance: false, unit: '', label: 'Strength / Resistance' },
    Cycling: { hasDistance: true, unit: 'km', label: 'Road / Stationary' },
    Hiking: { hasDistance: true, unit: 'km', label: 'Trail / Elevation' },
    Badminton: { hasDistance: false, unit: '', label: 'Court / Cardio' },
    Swimming: { hasDistance: true, unit: 'km', label: 'Pool / Endurance' },
    Futsal: { hasDistance: false, unit: '', label: 'Court / Team Sport' },
  };

  const CLUB_FRIENDS = [
    'Aina Rahman',
    'Hakim Azmi',
    'Izz Ahmad',
    'Sara Lim',
  ];

  const SUGGESTED_FRIENDS = [
    'Danial Hakim',
    'Mei Ling',
  ];

  const THEME_MODES = ['Dark', 'Light', 'System'];
  const TIP_CATEGORIES = ['Sleep', 'Recovery', 'Hydration', 'Training Load', 'Mobility', 'Nutrition'];

  const ASSETS = {
    raw: './assets/images/raw.jpg',
    club: './assets/images/club.jpg',
    gallery: [
      './assets/images/post-0.jpg',
      './assets/images/post-1.jpg',
      './assets/images/post-2.jpg',
      './assets/images/post-3.jpg',
      './assets/images/post-4.jpg',
    ],
  };

  // Single-weight 24x24 domain-relevant stroke icons (no sparkle or emoji glyphs)
  const ICONS = {
    home: 'M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5Z',
    pulse: 'M3 12h4l2.5-7 5 14L17 12h4',
    coach: 'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m-6 9l2 2 4-4',
    club: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
    profile: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
    plus: 'M12 5v14M5 12h14',
    back: 'M19 12H5M12 19l-7-7 7-7',
    bell: 'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0',
    heart: 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z',
    comment: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
    more: 'M5 12h.01M12 12h.01M19 12h.01',
    check: 'M20 6L9 17l-5-5',
    trash: 'M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6',
    shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z',
    clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 6v6l4 2',
    moon: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z',
    chevron: 'M9 18l6-6-6-6',
    send: 'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7Z',
    share: 'M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13',
    sliders: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
    flag: 'M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7',
    logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
    info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 16v-4M12 8h.01',
    edit: 'M12 20h9M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5Z',
    refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
    alert: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0ZM12 9v4M12 17h.01',
    tip: 'M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2V17h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2Z',
  };

  const ROUTE_PATHS = [
    'M72 104L99 77L113 81L133 58L163 63L188 35L223 46L242 39L269 75L246 87L221 79L201 99L169 95L151 117L114 108L93 121',
    'M91 102L117 92L125 67L145 72L185 33L196 42L219 37L252 71L240 91L205 88L187 111L133 96L110 112',
    'M69 72L99 62L122 74L164 48L189 61L208 45L243 59L263 85L236 112L203 98L171 108L147 91L104 103L84 89',
    'M71 116L83 88L110 89L152 42L181 51L214 28L261 65L241 85L221 73L180 120L146 108L111 122L93 117',
    'M88 64L135 39L158 58L186 44L226 58L244 82L196 112L161 104L122 119L99 99L128 78L108 69',
  ];

  const DEFAULT_TIPS = [
    {
      id: 'tip-1',
      title: 'Sleep & Repair',
      category: 'Sleep',
      content: 'Aim for 7 to 9 hours after hard sessions to support muscle repair.',
      updatedAt: 'Today',
    },
    {
      id: 'tip-2',
      title: 'Active Recovery',
      category: 'Recovery',
      content: 'Fatigue 4 to 6/10: take a 20-min easy walk. 7+/10: rest fully.',
      updatedAt: 'Yesterday',
    },
    {
      id: 'tip-3',
      title: 'Rehydrate Fast',
      category: 'Hydration',
      content: 'Drink water and electrolytes within 30 min after humid outdoor workouts.',
      updatedAt: 'This week',
    },
    {
      id: 'tip-4',
      title: 'Avoid Overtraining',
      category: 'Load',
      content: 'Heavy legs and poor sleep mean it is time to cut intensity.',
      updatedAt: 'This week',
    },
  ];

  function dayOffsetLabel(daysAgo) {
    if (daysAgo === 0) return 'Today';
    if (daysAgo === 1) return 'Yesterday';
    const d = new Date(Date.now() - daysAgo * 86400000);
    return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  }

  function createSeedData() {
    const now = Date.now();
    const hourMs = 3600000;
    const dayMs = 86400000;

    return {
      name: 'Firdaus Lukman',
      email: 'firdaus@iium.edu.my',
      role: 'user',
      sport: 'Running',
      mode: 'Dark',
      sleep: 7.5,
      sleepTarget: 8,
      weeklyGoalMin: 150,
      seenTipsCount: 0,
      logs: [
        {
          id: 'w-1',
          s: 'Walking',
          d: 3.2,
          m: 38,
          f: 2,
          note: 'Easy evening cool-down around campus lake.',
          date: dayOffsetLabel(0),
          ts: now - 15 * 60000,
          check: now - 15 * 60000,
        },
        {
          id: 'w-2',
          s: 'Gym',
          d: 0,
          m: 50,
          f: 6,
          note: 'Lower-body strength and core stability.',
          date: dayOffsetLabel(1),
          ts: now - 1 * dayMs,
          check: now - 1 * dayMs,
        },
        {
          id: 'w-3',
          s: 'Running',
          d: 5.4,
          m: 34,
          f: 5,
          note: 'Steady morning loop before class.',
          date: dayOffsetLabel(3),
          ts: now - 3 * dayMs,
          check: now - 3 * dayMs,
        },
        {
          id: 'w-4',
          s: 'Badminton',
          d: 0,
          m: 60,
          f: 7,
          note: 'Doubles session at the sports complex.',
          date: dayOffsetLabel(5),
          ts: now - 5 * dayMs,
          check: now - 5 * dayMs,
        },
      ],
      friends: [...CLUB_FRIENDS],
      friendRequests: [
        {
          id: 'req-1',
          name: 'Amirul Hafiz',
          sport: 'Running',
          mutual: 'IIUM Running Club',
          status: 'pending',
        },
        {
          id: 'req-2',
          name: 'Nurul Izzah',
          sport: 'Badminton',
          mutual: '2 mutual friends',
          status: 'pending',
        },
      ],
      posts: [
        {
          id: 'p-0',
          title: 'Sunrise 5K along Titiwangsa',
          name: 'Aina Rahman',
          own: false,
          pic: 0,
          s: 'Running',
          m: 32,
          d: 5.0,
          f: 4,
          likes: 24,
          liked: false,
          comments: [{ author: 'Sara Lim', text: 'Great pacing! Remember to stretch.', when: '14 min ago' }],
          when: '25 min ago',
        },
        {
          id: 'p-1',
          title: 'Cool-down walk with the crew',
          name: 'Firdaus Lukman',
          own: true,
          pic: 1,
          s: 'Walking',
          m: 38,
          d: 3.2,
          f: 2,
          likes: 17,
          liked: false,
          comments: [],
          when: '1 h ago',
        },
        {
          id: 'p-2',
          title: 'Testing new shoes on an easy loop',
          name: 'Hakim Azmi',
          own: false,
          pic: 2,
          s: 'Running',
          m: 26,
          d: 4.0,
          f: 3,
          likes: 13,
          liked: false,
          comments: [],
          when: '2 h ago',
        },
        {
          id: 'p-3',
          title: 'Easy Sunday 10K, keeping heart rate low',
          name: 'Izz Ahmad',
          own: false,
          pic: 3,
          s: 'Running',
          m: 58,
          d: 10.0,
          f: 6,
          likes: 32,
          liked: false,
          comments: [],
          when: 'Yesterday',
        },
        {
          id: 'p-4',
          title: 'Done for the day, rest tomorrow',
          name: 'Sara Lim',
          own: false,
          pic: 4,
          s: 'Running',
          m: 34,
          d: 5.0,
          f: 5,
          likes: 19,
          liked: false,
          comments: [],
          when: 'Sunday',
        },
      ],
      tips: structuredClone(DEFAULT_TIPS),
      reports: [],
      blocked: [],
      chat: [],
    };
  }

  function normalizeTip(tip, index) {
    if (tip && typeof tip === 'object' && tip.content) {
      return {
        id: tip.id || `tip-${index + 1}`,
        title: String(tip.title || 'Recovery Tip').trim(),
        category: String(tip.category || 'Recovery').trim(),
        content: String(tip.content).trim(),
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

  function normalizeComment(comment) {
    if (comment && typeof comment === 'object' && comment.text) {
      return {
        author: String(comment.author || 'Member'),
        text: String(comment.text),
        when: String(comment.when || 'Just now'),
      };
    }
    if (typeof comment === 'string' && comment.trim()) {
      const parts = comment.split(' · ');
      if (parts.length >= 2) {
        return { author: parts[0], text: parts.slice(1).join(' · '), when: 'Recent' };
      }
      return { author: 'Member', text: comment.trim(), when: 'Recent' };
    }
    return null;
  }

  function normalizeUserData(raw) {
    const base = createSeedData();
    if (!raw || typeof raw !== 'object') return base;

    const normalizedLogs = Array.isArray(raw.logs)
      ? raw.logs.filter(Boolean).map((log, i) => {
          const ts = Number.isFinite(Number(log.ts))
            ? Number(log.ts)
            : Number.isFinite(Number(log.check))
              ? Number(log.check)
              : Date.now() - i * 86400000;
          const sport = SPORTS.includes(log.s) ? log.s : 'Running';
          const hasDist = SPORT_META[sport]?.hasDistance ?? true;
          return {
            id: log.id || `w-legacy-${i}`,
            s: sport,
            m: Math.max(1, Number(log.m) || 30),
            d: hasDist ? Math.max(0, Number(log.d) || 0) : 0,
            f: Math.min(10, Math.max(1, Math.round(Number(log.f) || 5))),
            nowFatigue: Number.isFinite(Number(log.nowFatigue)) ? Number(log.nowFatigue) : undefined,
            note: typeof log.note === 'string' ? log.note : '',
            date: typeof log.date === 'string' && log.date ? log.date : 'Today',
            ts,
            check: Number.isFinite(Number(log.check)) ? Number(log.check) : ts,
          };
        })
      : base.logs;

    const normalizedPosts = Array.isArray(raw.posts)
      ? raw.posts.filter(Boolean).map((p, i) => ({
          ...p,
          id: p.id || `p-legacy-${i}`,
          f: Number.isFinite(Number(p.f)) ? Number(p.f) : 4,
          d: Number.isFinite(Number(p.d)) ? Number(p.d) : 0,
          m: Number.isFinite(Number(p.m)) ? Number(p.m) : 30,
          likes: Number.isFinite(Number(p.likes)) ? Number(p.likes) : 0,
          liked: Boolean(p.liked),
          comments: Array.isArray(p.comments) ? p.comments.map(normalizeComment).filter(Boolean) : [],
          when: typeof p.when === 'string' && p.when ? p.when : 'Just now',
        }))
      : base.posts;

    const normalizedTips = Array.isArray(raw.tips)
      ? raw.tips.map(normalizeTip).filter(Boolean)
      : base.tips;

    return {
      ...base,
      ...raw,
      name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : base.name,
      email: typeof raw.email === 'string' && raw.email.trim() ? raw.email.trim() : base.email,
      role: raw.role || 'user',
      sport: SPORTS.includes(raw.sport) ? raw.sport : base.sport,
      mode: THEME_MODES.includes(raw.mode) ? raw.mode : base.mode,
      sleep: Number.isFinite(Number(raw.sleep)) ? Math.min(24, Math.max(0, Number(raw.sleep))) : base.sleep,
      sleepTarget: Number.isFinite(Number(raw.sleepTarget)) ? Math.min(12, Math.max(4, Number(raw.sleepTarget))) : base.sleepTarget,
      weeklyGoalMin: Number.isFinite(Number(raw.weeklyGoalMin)) ? Math.min(1200, Math.max(30, Number(raw.weeklyGoalMin))) : base.weeklyGoalMin,
      seenTipsCount: Number.isFinite(Number(raw.seenTipsCount)) ? Math.max(0, Math.trunc(Number(raw.seenTipsCount))) : 0,
      logs: normalizedLogs,
      friends: Array.isArray(raw.friends) ? raw.friends : base.friends,
      friendRequests: Array.isArray(raw.friendRequests) ? raw.friendRequests : base.friendRequests,
      posts: normalizedPosts,
      tips: normalizedTips.length ? normalizedTips : base.tips,
      reports: Array.isArray(raw.reports) ? raw.reports : base.reports,
      blocked: Array.isArray(raw.blocked) ? raw.blocked : base.blocked,
      chat: Array.isArray(raw.chat) ? raw.chat : base.chat,
    };
  }

  function loadUserData() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return createSeedData();
      return normalizeUserData(JSON.parse(stored));
    } catch {
      return createSeedData();
    }
  }

  function saveUserData(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }

  function clearUserData() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  const Pulse = (window.Pulse = window.Pulse || {});
  Pulse.data = {
    STORAGE_KEY,
    COMMUNITY_KEY,
    SPORTS,
    SPORT_META,
    CLUB_FRIENDS,
    SUGGESTED_FRIENDS,
    THEME_MODES,
    TIP_CATEGORIES,
    DEFAULT_TIPS,
    ASSETS,
    ICONS,
    ROUTE_PATHS,
    createSeedData,
    normalizeTip,
    normalizeComment,
    normalizeUserData,
    loadUserData,
    saveUserData,
    clearUserData,
  };
})();
