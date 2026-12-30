/**
 * TaskFlow — Full Application Core Logic
 * Tasks, Dynamic Urgency Engine, Daily & Weekly Recurrence,
 * Feature Suggestions, Support Help Center, and Auth Profiles
 */

(function () {
  'use strict';

  // --- Storage Constants ---
  const STORAGE_TASKS_KEY = 'taskflow_pro_tasks_v3';
  const STORAGE_SETTINGS_KEY = 'taskflow_pro_settings_v3';
  const STORAGE_ACCOUNTS_KEY = 'taskflow_registered_accounts_v1';
  const STORAGE_SESSION_KEY = 'taskflow_active_session_v1';
  const STORAGE_SUGGESTIONS_KEY = 'taskflow_user_suggestions_v2';
  const STORAGE_PROBLEMS_KEY = 'taskflow_support_problems_v1';

  // --- Initial Sample Tasks ---
  function getSampleTasks() {
    const today = getTodayDateString();
    const dayAfter = getOffsetDateString(2);

    return [
      {
        id: 'task_sample_urgent_1',
        title: 'Review Client Contract & Sign NDA',
        description: 'Urgent legal sign-off required before product deployment.',
        category: 'Work',
        priority: 'urgent',
        isDaily: false,
        dailyTime: '',
        isWeekly: false,
        weeklyDays: [],
        weeklyTime: '',
        dueDate: today,
        dueTime: '17:00',
        completedDates: [],
        schedules: [
          { id: 'sch_1_1', date: today, time: '17:00', completed: false, completedAt: null }
        ],
        subtasks: [
          { id: 'sub_1_1', title: 'Check indemnity clause', done: true },
          { id: 'sub_1_2', title: 'Consult with legal counsel', done: false },
          { id: 'sub_1_3', title: 'Electronically sign PDF', done: false }
        ],
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString()
      },
      {
        id: 'task_sample_daily_1',
        title: 'Morning Focus & Deep Work Session',
        description: '90-minute uninterrupted deep work block for top priority items.',
        category: 'Routine',
        priority: 'high',
        isDaily: true,
        dailyTime: '10:00',
        isWeekly: false,
        weeklyDays: [],
        weeklyTime: '',
        dueDate: today,
        dueTime: '10:00',
        completedDates: [],
        schedules: [],
        subtasks: [
          { id: 'sub_d1_1', title: 'Close Slack and email notifications', done: false },
          { id: 'sub_d1_2', title: 'Focus on primary code deliverable', done: false }
        ],
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString()
      },
      {
        id: 'task_sample_multi_1',
        title: 'Bi-Weekly Executive Stakeholder Sync',
        description: 'Scheduled on multiple dates with distinct agenda times.',
        category: 'Work',
        priority: 'high',
        isDaily: false,
        dailyTime: '',
        isWeekly: false,
        weeklyDays: [],
        weeklyTime: '',
        dueDate: today,
        dueTime: '14:30',
        completedDates: [],
        schedules: [
          { id: 'sch_m_1', date: today, time: '14:30', completed: false, completedAt: null },
          { id: 'sch_m_2', date: dayAfter, time: '11:00', completed: false, completedAt: null }
        ],
        subtasks: [
          { id: 'sub_m_1', title: 'Prepare slide deck numbers', done: true },
          { id: 'sub_m_2', title: 'Send invitation link', done: true }
        ],
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString()
      },
      {
        id: 'task_sample_completed_1',
        title: 'Sprint Planning & Goal Alignment',
        description: 'Finalized user stories and milestones for current cycle.',
        category: 'Work',
        priority: 'medium',
        isDaily: false,
        dailyTime: '',
        isWeekly: false,
        weeklyDays: [],
        weeklyTime: '',
        dueDate: today,
        dueTime: '11:00',
        completedDates: [],
        schedules: [
          { id: 'sch_c_1', date: today, time: '11:00', completed: true, completedAt: new Date().toISOString() }
        ],
        subtasks: [
          { id: 'sub_c_1', title: 'Estimate story points', done: true },
          { id: 'sub_c_2', title: 'Assign team leads', done: true }
        ],
        completed: true,
        completedAt: new Date().toISOString(),
        createdAt: new Date().toISOString()
      },
      {
        id: 'task_sample_weekly_1',
        title: 'Weekly Thursday Review & Planning',
        description: 'Review progress and plan upcoming deliverables every Thursday.',
        category: 'Routine',
        priority: 'medium',
        isDaily: false,
        dailyTime: '',
        isWeekly: true,
        weeklyDays: [4],
        weeklyTime: '18:00',
        dueDate: getNextWeeklyDate([4], today),
        dueTime: '18:00',
        completedDates: [],
        schedules: [],
        subtasks: [
          { id: 'sub_w1_1', title: 'Check completed goals', done: false },
          { id: 'sub_w1_2', title: 'Set priorities for next week', done: false }
        ],
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString()
      }
    ];
  }

  // --- Global Application State ---
  let state = {
    currentPage: 'tasks', // 'tasks' | 'improve' | 'support' | 'privacy'
    tasks: [],
    activeTab: 'urgency', // 'urgency' | 'today' | 'daily' | 'weekly' | 'all'
    selectedDate: getTodayDateString(),
    selectedWeeklyDay: 'ALL', // 'ALL' | '0'..'6'
    searchQuery: '',
    filterCategory: 'ALL',
    completedSectionCollapsed: false,
    soundEnabled: true,
    currentUser: null, // { email, createdAt }
    accounts: [], // [{ email, passwordHash, passwordSalt, hashAlgo, createdAt }]
    editingTaskId: null,
    modalRepeatMode: 'none', // 'none' | 'daily' | 'weekly'
    modalWeeklyDays: [],
    modalSubtasks: [],
    modalSchedules: [],
    needsSkeleton: false
  };

  // --- Web Audio Synthesizer ---
  const soundSynth = {
    ctx: null,
    init() {
      if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
      }
    },
    playComplete() {
      if (!state.soundEnabled) return;
      try {
        this.init();
        if (!this.ctx) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();

        const now = this.ctx.currentTime;
        const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 -> E5 -> G5 -> C6
        notes.forEach((freq, idx) => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + idx * 0.05);

          gain.gain.setValueAtTime(0.12, now + idx * 0.05);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.28);

          osc.connect(gain);
          gain.connect(this.ctx.destination);

          osc.start(now + idx * 0.05);
          osc.stop(now + idx * 0.05 + 0.3);
        });
      } catch (e) {}
    },
    playUncheck() {
      if (!state.soundEnabled) return;
      try {
        this.init();
        if (!this.ctx) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.15);

        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.16);
      } catch (e) {}
    },
    playSubtask() {
      if (!state.soundEnabled) return;
      try {
        this.init();
        if (!this.ctx) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(750, now);
        osc.frequency.setValueAtTime(950, now + 0.04);

        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.1);
      } catch (e) {}
    }
  };

  // --- Confetti Particle System ---
  const particleCelebration = {
    canvas: null,
    ctx: null,
    particles: [],
    isRunning: false,

    init() {
      this.canvas = document.getElementById('celebrationCanvas');
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext('2d');
      this.resize();
      window.addEventListener('resize', () => this.resize());
    },

    resize() {
      if (!this.canvas) return;
      this.canvas.width = window.innerWidth;
      this.canvas.height = window.innerHeight;
    },

    burst(x, y) {
      this.init();
      if (!this.ctx) return;

      const colors = ['#355E4B', '#1D2420', '#8F6A30', '#5C655F', '#B6CCBE', '#F2F1EC'];
      const total = 40;

      for (let i = 0; i < total; i++) {
        const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5);
        const speed = Math.random() * 7 + 3;
        this.particles.push({
          x: x || window.innerWidth / 2,
          y: y || window.innerHeight / 2,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.5,
          size: Math.random() * 6 + 3,
          color: colors[Math.floor(Math.random() * colors.length)],
          rotation: Math.random() * 360,
          rotationSpeed: (Math.random() - 0.5) * 10,
          alpha: 1,
          decay: Math.random() * 0.02 + 0.015
        });
      }

      if (!this.isRunning) {
        this.isRunning = true;
        this.loop();
      }
    },

    loop() {
      if (!this.isRunning) return;
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.22;
        p.rotation += p.rotationSpeed;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          this.particles.splice(i, 1);
          continue;
        }

        this.ctx.save();
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate((p.rotation * Math.PI) / 180);
        this.ctx.globalAlpha = p.alpha;
        this.ctx.fillStyle = p.color;
        this.ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        this.ctx.restore();
      }

      if (this.particles.length > 0) {
        requestAnimationFrame(() => this.loop());
      } else {
        this.isRunning = false;
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      }
    }
  };

  // --- Date Utility Helpers ---
  function getTodayDateString() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getOffsetDateString(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatTime(timeStr) {
    if (!timeStr) return '';
    const [h, m] = timeStr.split(':');
    if (h === undefined || m === undefined) return timeStr;
    const hour = parseInt(h, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${m} ${ampm}`;
  }

  function formatDateFriendly(dateStr) {
    if (!dateStr) return '';
    const today = getTodayDateString();
    const tomorrow = getOffsetDateString(1);
    const yesterday = getOffsetDateString(-1);

    if (dateStr === today) return 'Today';
    if (dateStr === tomorrow) return 'Tomorrow';
    if (dateStr === yesterday) return 'Yesterday';

    const [y, m, d] = dateStr.split('-');
    if (!y || !m || !d) return dateStr;
    const obj = new Date(y, m - 1, d);
    return obj.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  }

  // --- Weekly Recurrence Helpers ---
  const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const WEEKDAY_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function parseLocalDate(dateStr) {
    const [y, m, d] = (dateStr || getTodayDateString()).split('-').map(Number);
    return new Date(y, m - 1, d, 0, 0, 0, 0);
  }

  function formatDateKey(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getDayOfWeek(dateStr) {
    return parseLocalDate(dateStr).getDay();
  }

  function normalizeWeeklyDays(days) {
    if (!Array.isArray(days)) return [];
    const valid = days
      .map(Number)
      .filter(n => Number.isInteger(n) && n >= 0 && n <= 6);
    return Array.from(new Set(valid)).sort((a, b) => a - b);
  }

  function getNextWeeklyDate(weeklyDays, fromDateStr = null) {
    const normalized = normalizeWeeklyDays(weeklyDays);
    const start = parseLocalDate(fromDateStr || getTodayDateString());
    if (normalized.length === 0) return formatDateKey(start);

    for (let offset = 0; offset < 7; offset++) {
      const candidate = new Date(start);
      candidate.setDate(start.getDate() + offset);
      if (normalized.includes(candidate.getDay())) {
        return formatDateKey(candidate);
      }
    }
    return formatDateKey(start);
  }

  function formatWeeklyDaysLabel(weeklyDays) {
    const normalized = normalizeWeeklyDays(weeklyDays);
    if (normalized.length === 0) return 'Weekly';
    if (normalized.length === 7) return 'Every day';
    const key = normalized.join(',');
    if (key === '1,2,3,4,5') return 'Weekdays (Mon–Fri)';
    if (key === '0,6') return 'Weekends (Sat–Sun)';
    if (normalized.length === 1) return `Every ${WEEKDAY_FULL[normalized[0]]}`;
    return `Every ${normalized.map(d => WEEKDAY_SHORT[d]).join(', ')}`;
  }

  function addDaysToDateKey(dateStr, days) {
    const d = parseLocalDate(dateStr);
    d.setDate(d.getDate() + days);
    return formatDateKey(d);
  }

  function getNextOpenRecurringDate(task, fromDateStr = null, allowedDaysOverride = null) {
    const startStr = fromDateStr || getTodayDateString();
    const completedSet = new Set(Array.isArray(task.completedDates) ? task.completedDates : []);
    const skippedSet = new Set(Array.isArray(task.skippedDates) ? task.skippedDates : []);

    if (task.isDaily) {
      const start = parseLocalDate(startStr);
      for (let offset = 0; offset < 366; offset++) {
        const candidate = new Date(start);
        candidate.setDate(start.getDate() + offset);
        const key = formatDateKey(candidate);
        if (!completedSet.has(key) && !skippedSet.has(key)) {
          return key;
        }
      }
      return addDaysToDateKey(startStr, 1);
    }

    if (task.isWeekly) {
      const days = normalizeWeeklyDays(allowedDaysOverride || task.weeklyDays);
      if (days.length === 0) return startStr;
      const start = parseLocalDate(startStr);
      for (let offset = 0; offset < 366; offset++) {
        const candidate = new Date(start);
        candidate.setDate(start.getDate() + offset);
        if (days.includes(candidate.getDay())) {
          const key = formatDateKey(candidate);
          if (!completedSet.has(key) && !skippedSet.has(key)) {
            return key;
          }
        }
      }
      return getNextWeeklyDate(days, addDaysToDateKey(startStr, 1));
    }

    return startStr;
  }

  function getNextDeferredDate(task, currentTargetDate) {
    const dayAfter = addDaysToDateKey(currentTargetDate, 1);
    if (task.isDaily) return dayAfter;
    if (task.isWeekly) return getNextWeeklyDate(task.weeklyDays, dayAfter);
    return dayAfter;
  }

  // --- Dynamic Urgency Calculation Engine ---
  function calculateTaskUrgency(task, targetDateStr = null, targetTimeStr = null) {
    const now = new Date();
    let dueDateStr = targetDateStr;
    let dueTimeStr = targetTimeStr;

    if (!dueDateStr) {
      if (task.isDaily) {
        dueDateStr = getNextOpenRecurringDate(task, getTodayDateString());
        dueTimeStr = task.dailyTime || '23:59';
      } else if (task.isWeekly) {
        dueDateStr = getNextOpenRecurringDate(task, getTodayDateString());
        dueTimeStr = task.weeklyTime || '23:59';
      } else if (task.schedules && task.schedules.length > 0) {
        const upcoming = task.schedules
          .filter(s => !s.completed)
          .sort((a, b) => (a.date + ' ' + (a.time || '23:59')).localeCompare(b.date + ' ' + (b.time || '23:59')))[0];

        if (upcoming) {
          dueDateStr = upcoming.date;
          dueTimeStr = upcoming.time || '23:59';
        } else {
          dueDateStr = task.schedules[0].date;
          dueTimeStr = task.schedules[0].time || '23:59';
        }
      } else {
        dueDateStr = task.dueDate || (task.createdAt ? task.createdAt.split('T')[0] : getTodayDateString());
        dueTimeStr = task.dueTime || '23:59';
      }
    }

    if (!dueTimeStr) {
      dueTimeStr = '23:59';
    }

    const [y, mo, d] = dueDateStr.split('-').map(Number);
    const [rawH, rawMi] = dueTimeStr.split(':').map(Number);
    const targetH = Number.isFinite(rawH) ? rawH : 23;
    const targetM = Number.isFinite(rawMi) ? rawMi : 59;
    const targetDateObj = new Date(y, mo - 1, d, targetH, targetM, 0, 0);

    const diffMs = targetDateObj.getTime() - now.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);

    const basePriorityWeight = {
      urgent: 80,
      high: 50,
      medium: 20,
      low: 0
    }[task.priority || 'medium'] || 20;

    let urgencyLevel = 'normal';
    let urgencyBadgeText = '';
    let urgencyScore = 0;
    let borderClass = 'urgency-border-normal';

    if (diffHours < 0) {
      const overdueHours = Math.abs(diffHours);
      urgencyLevel = 'overdue';
      borderClass = 'urgency-border-overdue';

      if (overdueHours < 1) {
        urgencyBadgeText = `Overdue ${Math.max(1, Math.round(overdueHours * 60))}m`;
      } else if (overdueHours < 24) {
        urgencyBadgeText = `Overdue ${Math.round(overdueHours)}h`;
      } else {
        const days = Math.round(overdueHours / 24);
        urgencyBadgeText = `Overdue ${days} day${days > 1 ? 's' : ''}`;
      }

      urgencyScore = 10000 + Math.min(overdueHours * 20, 2000) + basePriorityWeight;
    } else if (diffHours <= 6) {
      urgencyLevel = 'critical';
      borderClass = 'urgency-border-critical';
      const mins = Math.max(1, Math.round(diffHours * 60));
      urgencyBadgeText = mins < 60 ? `Due in ${mins}m` : `Due in ${Math.round(diffHours)}h (${formatTime(dueTimeStr)})`;
      urgencyScore = 6000 + (6 - diffHours) * 200 + basePriorityWeight;
    } else if (diffHours <= 24) {
      urgencyLevel = 'high';
      borderClass = 'urgency-border-high';
      urgencyBadgeText = `Due today (${formatTime(dueTimeStr)})`;
      urgencyScore = 3000 + (24 - diffHours) * 50 + basePriorityWeight;
    } else if (diffHours <= 48) {
      urgencyLevel = 'medium';
      borderClass = 'urgency-border-medium';
      urgencyBadgeText = `Due tomorrow (${formatTime(dueTimeStr)})`;
      urgencyScore = 1500 + (48 - diffHours) * 20 + basePriorityWeight;
    } else if (diffHours <= 168) {
      urgencyLevel = 'normal';
      borderClass = 'urgency-border-normal';
      const daysLeft = Math.ceil(diffHours / 24);
      urgencyBadgeText = `In ${daysLeft} days`;
      urgencyScore = 500 + (168 - diffHours) * 2 + basePriorityWeight;
    } else {
      urgencyLevel = 'normal';
      borderClass = 'urgency-border-normal';
      urgencyBadgeText = `${formatDateFriendly(dueDateStr)}`;
      urgencyScore = 100 + basePriorityWeight;
    }

    return {
      urgencyLevel,
      urgencyScore,
      urgencyBadgeText,
      borderClass,
      dueDateStr,
      dueTimeStr,
      diffHours
    };
  }

  // --- Streak Calculator for Daily Tasks ---
  function calculateStreak(task) {
    if (!task.isDaily || !Array.isArray(task.completedDates) || task.completedDates.length === 0) return 0;
    const completedSet = new Set(task.completedDates);
    let streak = 0;
    const d = new Date();
    const today = getTodayDateString();

    if (!completedSet.has(today)) {
      d.setDate(d.getDate() - 1);
    }

    while (true) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const key = `${y}-${m}-${day}`;

      if (completedSet.has(key)) {
        streak++;
        d.setDate(d.getDate() - 1);
      } else {
        break;
      }
    }

    return streak;
  }

  // --- Streak Calculator for Weekly Recurring Tasks ---
  function calculateWeeklyStreak(task) {
    const days = normalizeWeeklyDays(task.weeklyDays);
    if (!task.isWeekly || days.length === 0 || !Array.isArray(task.completedDates) || task.completedDates.length === 0) {
      return 0;
    }

    const completedSet = new Set(task.completedDates);
    const todayStr = getTodayDateString();
    const d = parseLocalDate(todayStr);

    // If today is a scheduled day and not completed yet, start checking from yesterday
    if (days.includes(d.getDay()) && !completedSet.has(todayStr)) {
      d.setDate(d.getDate() - 1);
    }

    let streak = 0;
    for (let i = 0; i < 366; i++) {
      if (days.includes(d.getDay())) {
        const key = formatDateKey(d);
        if (completedSet.has(key)) {
          streak++;
        } else {
          break;
        }
      }
      d.setDate(d.getDate() - 1);
    }

    return streak;
  }

  // --- Data Loading & Storage (Per-User Isolation) ---
  function loadData() {
    try {
      const storedSettings = localStorage.getItem(STORAGE_SETTINGS_KEY);
      if (storedSettings) {
        const parsed = JSON.parse(storedSettings);
        state.soundEnabled = parsed.soundEnabled ?? true;
      }
      // Guarantee clean light mode
      document.documentElement.classList.remove('dark');
      document.documentElement.style.colorScheme = 'light';

      const storedAccounts = localStorage.getItem(STORAGE_ACCOUNTS_KEY);
      state.accounts = storedAccounts ? JSON.parse(storedAccounts) : [];

      // Check sessionStorage (standard session) then localStorage (if "Remember Me" was enabled)
      const storedSession = sessionStorage.getItem(STORAGE_SESSION_KEY) || localStorage.getItem(STORAGE_SESSION_KEY);
      state.currentUser = storedSession ? JSON.parse(storedSession) : null;

      // Only load tasks if a user is authenticated
      if (state.currentUser && state.currentUser.email) {
        const userEmailKey = 'taskflow_tasks_' + state.currentUser.email.toLowerCase();
        const storedTasks = localStorage.getItem(userEmailKey);
        state.tasks = storedTasks ? JSON.parse(storedTasks) : [];
      } else {
        state.tasks = [];
      }
    } catch (err) {
      state.tasks = [];
      state.accounts = [];
      state.currentUser = null;
    }
  }

  function saveData() {
    try {
      if (state.currentUser && state.currentUser.email) {
        const userEmailKey = 'taskflow_tasks_' + state.currentUser.email.toLowerCase();
        localStorage.setItem(userEmailKey, JSON.stringify(state.tasks));

        // Preserve session in whichever storage it was saved into
        if (localStorage.getItem(STORAGE_SESSION_KEY)) {
          localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(state.currentUser));
        } else if (sessionStorage.getItem(STORAGE_SESSION_KEY)) {
          sessionStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(state.currentUser));
        }
      } else {
        localStorage.removeItem(STORAGE_SESSION_KEY);
        sessionStorage.removeItem(STORAGE_SESSION_KEY);
      }
      localStorage.setItem(STORAGE_ACCOUNTS_KEY, JSON.stringify(state.accounts));
      localStorage.setItem(
        STORAGE_SETTINGS_KEY,
        JSON.stringify({
          soundEnabled: state.soundEnabled
        })
      );
    } catch (err) {}
  }

  // --- Toast Notifications ---
  function showToast(msg, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    const colorClass =
      type === 'success'
        ? 'bg-[#355E4B] text-[#FAF9F5] border-[#28493A]'
        : type === 'warning'
        ? 'bg-[#1D2420] text-[#FAF9F5] border-[#8F6A30]'
        : 'bg-[#1D2420] text-[#FAF9F5] border-[#313B35]';

    toast.className = `toast-item px-4 py-3 rounded-xl shadow-lg border text-xs font-medium flex items-center gap-2 transition-all ${colorClass}`;
    toast.innerHTML = `
      ${type === 'success'
        ? '<svg class="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>'
        : '<svg class="w-3.5 h-3.5 flex-shrink-0 opacity-80" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>'}
      <span>${escapeHtml(msg)}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      setTimeout(() => toast.remove(), 250);
    }, 2800);
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // --- Security Hardening Helpers (Hashing, Rate Limiting, Schema Sanitization) ---
  const ALLOWED_CATEGORIES = new Set(['Work', 'Personal', 'Finance', 'Health', 'Study', 'Routine', 'General']);
  const ALLOWED_PRIORITIES = new Set(['urgent', 'high', 'medium', 'low']);
  const DATE_FORMAT_RE = /^\d{4}-\d{2}-\d{2}$/;
  const TIME_FORMAT_RE = /^\d{2}:\d{2}$/;
  const STORAGE_AUTH_LIMIT_KEY = 'taskflow_auth_rate_limit_v1';
  const AUTH_MAX_FAILS = 5;
  const AUTH_LOCKOUT_MS = 30000;
  const FORM_COOLDOWN_MS = 15000;
  const formCooldownState = { support: 0, improve: 0 };

  function sanitizeText(value, maxLen = 200) {
    if (typeof value !== 'string') return '';
    return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
  }

  function sanitizeDateArray(arr) {
    if (!Array.isArray(arr)) return [];
    return Array.from(new Set(arr.filter(d => typeof d === 'string' && DATE_FORMAT_RE.test(d)))).slice(-1000);
  }

  function sanitizeImportedTask(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const title = sanitizeText(raw.title, 160);
    if (!title) return null;

    const category = ALLOWED_CATEGORIES.has(raw.category) ? raw.category : 'General';
    const priority = ALLOWED_PRIORITIES.has(raw.priority) ? raw.priority : 'medium';
    const isDaily = !!raw.isDaily;
    const isWeekly = !isDaily && !!raw.isWeekly;
    const weeklyDays = isWeekly ? normalizeWeeklyDays(raw.weeklyDays) : [];
    const dailyTime = typeof raw.dailyTime === 'string' && TIME_FORMAT_RE.test(raw.dailyTime) ? raw.dailyTime : '';
    const weeklyTime = typeof raw.weeklyTime === 'string' && TIME_FORMAT_RE.test(raw.weeklyTime) ? raw.weeklyTime : '';
    const dueDate = typeof raw.dueDate === 'string' && DATE_FORMAT_RE.test(raw.dueDate) ? raw.dueDate : getTodayDateString();
    const dueTime = typeof raw.dueTime === 'string' && TIME_FORMAT_RE.test(raw.dueTime) ? raw.dueTime : '';

    const schedules = Array.isArray(raw.schedules)
      ? raw.schedules.slice(0, 100).map(s => {
          if (!s || typeof s !== 'object') return null;
          return {
            id: sanitizeText(String(s.id || ('sch_' + Math.random().toString(36).slice(2, 8))), 64),
            date: typeof s.date === 'string' && DATE_FORMAT_RE.test(s.date) ? s.date : getTodayDateString(),
            time: typeof s.time === 'string' && TIME_FORMAT_RE.test(s.time) ? s.time : '',
            completed: !!s.completed,
            completedAt: typeof s.completedAt === 'string' ? s.completedAt.slice(0, 40) : null
          };
        }).filter(Boolean)
      : [];

    const subtasks = Array.isArray(raw.subtasks)
      ? raw.subtasks.slice(0, 100).map(st => {
          if (!st || typeof st !== 'object') return null;
          const stTitle = sanitizeText(st.title, 200);
          if (!stTitle) return null;
          return {
            id: sanitizeText(String(st.id || ('sub_' + Math.random().toString(36).slice(2, 8))), 64),
            title: stTitle,
            done: !!st.done
          };
        }).filter(Boolean)
      : [];

    return {
      id: sanitizeText(String(raw.id || ('task_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6))), 64),
      title,
      description: sanitizeText(raw.description || '', 1000),
      category,
      priority,
      isDaily,
      dailyTime,
      isWeekly,
      weeklyDays,
      weeklyTime,
      dueDate,
      dueTime,
      isFavorite: !!raw.isFavorite,
      completedDates: sanitizeDateArray(raw.completedDates),
      skippedDates: sanitizeDateArray(raw.skippedDates),
      hiddenCompletedDates: sanitizeDateArray(raw.hiddenCompletedDates),
      schedules,
      subtasks,
      completed: !!raw.completed,
      completedAt: typeof raw.completedAt === 'string' ? raw.completedAt.slice(0, 40) : null,
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt.slice(0, 40) : new Date().toISOString()
    };
  }

  function bytesToHex(bytes) {
    return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  function hexToBytes(hex) {
    const out = new Uint8Array(hex.length / 2);
    for (let i = 0; i < out.length; i++) {
      out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
  }

  function timingSafeEqualHex(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) {
      diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
  }

  function fallbackSaltedHash(password, saltHex) {
    let h1 = 0xdeadbeef ^ saltHex.length;
    let h2 = 0x41c6ce57 ^ saltHex.length;
    const input = saltHex + ':' + password;
    for (let round = 0; round < 5000; round++) {
      for (let i = 0; i < input.length; i++) {
        const ch = input.charCodeAt(i);
        h1 = Math.imul(h1 ^ ch, 2654435761);
        h2 = Math.imul(h2 ^ ch, 1597334677);
      }
      h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
      h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    }
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  }

  function generateSaltHex() {
    const salt = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(salt);
    } else {
      for (let i = 0; i < salt.length; i++) salt[i] = Math.floor(Math.random() * 256);
    }
    return bytesToHex(salt);
  }

  async function hashPassword(password, saltHex = null) {
    const salt = saltHex || generateSaltHex();
    if (window.crypto && window.crypto.subtle) {
      try {
        const enc = new TextEncoder();
        const keyMaterial = await window.crypto.subtle.importKey(
          'raw',
          enc.encode(password),
          { name: 'PBKDF2' },
          false,
          ['deriveBits']
        );
        const derived = await window.crypto.subtle.deriveBits(
          {
            name: 'PBKDF2',
            salt: hexToBytes(salt),
            iterations: 100000,
            hash: 'SHA-256'
          },
          keyMaterial,
          256
        );
        return {
          passwordHash: bytesToHex(new Uint8Array(derived)),
          passwordSalt: salt,
          hashAlgo: 'pbkdf2-sha256-100k'
        };
      } catch (e) {}
    }
    return {
      passwordHash: fallbackSaltedHash(password, salt),
      passwordSalt: salt,
      hashAlgo: 'salted-iter-fallback'
    };
  }

  async function verifyAccountPassword(account, password) {
    if (account.passwordHash && account.passwordSalt) {
      if (account.hashAlgo === 'pbkdf2-sha256-100k') {
        const computed = await hashPassword(password, account.passwordSalt);
        return timingSafeEqualHex(account.passwordHash, computed.passwordHash);
      }
      const computed = fallbackSaltedHash(password, account.passwordSalt);
      return timingSafeEqualHex(account.passwordHash, computed);
    }
    // Legacy plaintext match (immediately migrates to salted hash on success)
    if (typeof account.password === 'string' && timingSafeEqualHex(account.password, password)) {
      const migrated = await hashPassword(password);
      account.passwordHash = migrated.passwordHash;
      account.passwordSalt = migrated.passwordSalt;
      account.hashAlgo = migrated.hashAlgo;
      delete account.password;
      saveData();
      return true;
    }
    return false;
  }

  function getAuthRateState() {
    try {
      const raw = JSON.parse(sessionStorage.getItem(STORAGE_AUTH_LIMIT_KEY) || '{}');
      return {
        fails: Number(raw.fails) || 0,
        lockUntil: Number(raw.lockUntil) || 0
      };
    } catch (e) {
      return { fails: 0, lockUntil: 0 };
    }
  }

  function saveAuthRateState(data) {
    try {
      sessionStorage.setItem(STORAGE_AUTH_LIMIT_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  function checkAuthRateLimit() {
    const info = getAuthRateState();
    const now = Date.now();
    if (info.lockUntil > now) {
      const secs = Math.ceil((info.lockUntil - now) / 1000);
      showToast(`Too many attempts. Please wait ${secs}s before trying again.`, 'warning');
      return false;
    }
    return true;
  }

  function recordAuthFailure() {
    const info = getAuthRateState();
    const fails = info.fails + 1;
    if (fails >= AUTH_MAX_FAILS) {
      saveAuthRateState({ fails: 0, lockUntil: Date.now() + AUTH_LOCKOUT_MS });
      showToast('Too many failed attempts. Locked for 30 seconds.', 'warning');
    } else {
      saveAuthRateState({ fails, lockUntil: 0 });
    }
  }

  function clearAuthRateLimit() {
    try {
      sessionStorage.removeItem(STORAGE_AUTH_LIMIT_KEY);
    } catch (e) {}
  }

  function checkFormCooldown(formKey) {
    const now = Date.now();
    const last = formCooldownState[formKey] || 0;
    if (now - last < FORM_COOLDOWN_MS) {
      const secs = Math.ceil((FORM_COOLDOWN_MS - (now - last)) / 1000);
      showToast(`Please wait ${secs}s before sending again.`, 'warning');
      return false;
    }
    formCooldownState[formKey] = now;
    return true;
  }

  // --- Micro-Interaction Motion Helpers ---
  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function moveSlidingPill(trackId, pillSelector, activeBtn, squashClass = 'is-gliding') {
    const track = document.getElementById(trackId);
    if (!track || !activeBtn) return;
    const pill = track.querySelector(pillSelector);
    if (!pill) return;

    const applyPos = () => {
      if (activeBtn.offsetWidth === 0) return;
      track.classList.add('has-pill');
      pill.style.opacity = '1';
      pill.style.left = `${activeBtn.offsetLeft}px`;
      pill.style.width = `${activeBtn.offsetWidth}px`;
      if (!prefersReducedMotion()) {
        pill.classList.remove(squashClass);
        void pill.offsetWidth;
        pill.classList.add(squashClass);
        setTimeout(() => pill.classList.remove(squashClass), 260);
      }
    };

    applyPos();
    requestAnimationFrame(applyPos);
  }

  function bindMagneticButtons() {
    if (prefersReducedMotion()) return;
    if (window.matchMedia && window.matchMedia('(hover: none)').matches) return;

    document.querySelectorAll('[data-magnetic]').forEach(btn => {
      if (btn.dataset.magneticBound === '1') return;
      btn.dataset.magneticBound = '1';
      const label = btn.querySelector('.magnetic-label');

      btn.addEventListener('pointermove', (e) => {
        if (btn.disabled) return;
        const rect = btn.getBoundingClientRect();
        const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        const clampedX = Math.max(-1, Math.min(1, relX));
        const clampedY = Math.max(-1, Math.min(1, relY));
        btn.style.transform = `translate(${clampedX * 4.5}px, ${clampedY * 3.5}px)`;
        if (label) {
          label.style.transform = `translate(${clampedX * 3.5}px, ${clampedY * 2.5}px)`;
        }
      });

      btn.addEventListener('pointerleave', () => {
        btn.style.transform = '';
        if (label) label.style.transform = '';
      });
    });
  }

  function bindHoldToDelete(btn, onConfirm, holdMs = 680) {
    if (!btn || btn.dataset.holdBound === '1') return;
    btn.dataset.holdBound = '1';

    let timer = null;
    let fired = false;

    const startHold = (e) => {
      if (e.type === 'pointerdown' && e.button !== 0) return;
      e.stopPropagation();
      fired = false;
      btn.classList.add('is-holding');
      clearTimeout(timer);
      timer = setTimeout(() => {
        fired = true;
        btn.classList.remove('is-holding');
        onConfirm();
      }, holdMs);
    };

    const cancelHold = (notifyShort = false) => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      const wasHolding = btn.classList.contains('is-holding');
      btn.classList.remove('is-holding');
      if (notifyShort && wasHolding && !fired) {
        showToast('Hold briefly to confirm delete.', 'info');
      }
    };

    btn.addEventListener('pointerdown', startHold);
    btn.addEventListener('pointerup', () => cancelHold(true));
    btn.addEventListener('pointerleave', () => cancelHold(false));
    btn.addEventListener('pointercancel', () => cancelHold(false));
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    btn.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
        startHold(e);
      }
    });
    btn.addEventListener('keyup', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        cancelHold(true);
      }
    });
  }

  function bindVelocityTilt(card) {
    if (!card || prefersReducedMotion()) return;
    let lastX = null;
    let lastT = null;
    let settleTimer = null;

    card.classList.add('velocity-tilt-card');

    card.addEventListener('pointermove', (e) => {
      if (e.buttons === 0 && e.pointerType === 'mouse') {
        const now = performance.now();
        if (lastX !== null && lastT !== null && now - lastT > 8) {
          const vx = (e.clientX - lastX) / (now - lastT);
          const tiltZ = Math.max(-3.2, Math.min(3.2, vx * 1.4));
          const tiltY = Math.max(-4.5, Math.min(4.5, vx * 2.2));
          if (Math.abs(vx) > 0.12) {
            card.classList.add('is-tilting');
            card.style.transform = `perspective(900px) rotateZ(${tiltZ}deg) rotateY(${tiltY}deg)`;
            clearTimeout(settleTimer);
            settleTimer = setTimeout(() => {
              card.classList.remove('is-tilting');
              card.style.transform = '';
            }, 95);
          }
        }
        lastX = e.clientX;
        lastT = now;
      }
    });

    card.addEventListener('pointerleave', () => {
      lastX = null;
      lastT = null;
      clearTimeout(settleTimer);
      card.classList.remove('is-tilting');
      card.style.transform = '';
    });
  }

  function renderSkeletonHandoff(container, count = 3) {
    if (!container) return;
    const html = Array.from({ length: count }).map(() => `
      <div class="task-skeleton-card" aria-hidden="true">
        <div class="flex items-start gap-3.5">
          <div class="skeleton-bar w-5 h-5 rounded-md flex-shrink-0"></div>
          <div class="flex-1 space-y-2.5">
            <div class="flex items-center gap-2">
              <div class="skeleton-bar h-4 w-24 rounded-full"></div>
              <div class="skeleton-bar h-4 w-16 rounded-full"></div>
            </div>
            <div class="skeleton-bar h-4 w-2/3"></div>
            <div class="skeleton-bar h-3 w-1/2"></div>
          </div>
        </div>
      </div>
    `).join('');
    container.innerHTML = html;
  }

  function morphButtonStart(btn) {
    if (!btn) return;
    btn.disabled = true;
    btn.classList.remove('is-complete');
    btn.classList.add('is-progressing');
  }

  function morphButtonDone(btn, success = true) {
    if (!btn) return;
    if (success) {
      btn.classList.add('is-complete');
    }
    setTimeout(() => {
      btn.classList.remove('is-progressing', 'is-complete');
      btn.disabled = false;
    }, success ? 650 : 250);
  }

  // --- SPA Page Router ---
  function navigateToPage(pageName) {
    state.currentPage = pageName;

    const pages = {
      tasks: document.getElementById('viewPageTasks'),
      improve: document.getElementById('viewPageImprove'),
      support: document.getElementById('viewPageSupport'),
      privacy: document.getElementById('viewPagePrivacy')
    };

    Object.keys(pages).forEach(key => {
      if (pages[key]) {
        pages[key].classList.toggle('hidden', key !== pageName);
      }
    });

    // Update active nav links & drive Tab Pill Glide
    let activeNavBtn = null;
    document.querySelectorAll('.nav-page-btn').forEach(btn => {
      const match =
        (btn.id === 'navLinkTasks' && pageName === 'tasks') ||
        (btn.id === 'navLinkImprove' && pageName === 'improve') ||
        (btn.id === 'navLinkSupport' && pageName === 'support') ||
        (btn.id === 'navLinkPrivacy' && pageName === 'privacy') ||
        btn.dataset.page === pageName;

      btn.classList.toggle('active', match);
      if (match && btn.closest('#mainNavTrack')) activeNavBtn = btn;
    });
    if (activeNavBtn) {
      moveSlidingPill('mainNavTrack', '.nav-glide-pill', activeNavBtn, 'is-gliding');
    }

    if (pageName === 'tasks') {
      renderAll();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // --- Light Theme & Header Controls ---
  function applyTheme() {
    // Enforce crisp light mode
    document.documentElement.classList.remove('dark');
    document.documentElement.style.colorScheme = 'light';

    const soundOn = document.getElementById('iconSoundOn');
    const soundOff = document.getElementById('iconSoundOff');
    if (state.soundEnabled) {
      soundOn?.classList.remove('hidden');
      soundOff?.classList.add('hidden');
    } else {
      soundOn?.classList.add('hidden');
      soundOff?.classList.remove('hidden');
    }

    // Update user avatar & name
    const userAvatar = document.getElementById('headerUserAvatar');
    const userName = document.getElementById('headerUserName');
    if (state.currentUser && state.currentUser.email) {
      const namePart = state.currentUser.email.split('@')[0];
      if (userAvatar) userAvatar.textContent = namePart.charAt(0).toUpperCase();
      if (userName) userName.textContent = namePart;
    } else {
      if (userAvatar) userAvatar.textContent = 'U';
      if (userName) userName.textContent = 'Log In / Sign Up';
    }
  }

  function updateAuthUI() {
    const lockScreen = document.getElementById('authLockScreen');
    const dashboard = document.getElementById('authTasksDashboard');
    const userAvatar = document.getElementById('headerUserAvatar');
    const userName = document.getElementById('headerUserName');

    if (state.currentUser && state.currentUser.email) {
      lockScreen?.classList.add('hidden');
      dashboard?.classList.remove('hidden');

      const namePart = state.currentUser.email.split('@')[0];
      if (userAvatar) userAvatar.textContent = namePart.charAt(0).toUpperCase();
      if (userName) userName.textContent = namePart;
    } else {
      lockScreen?.classList.remove('hidden');
      dashboard?.classList.add('hidden');

      if (userAvatar) userAvatar.textContent = 'U';
      if (userName) userName.textContent = 'Log In / Sign Up';
    }
  }

  function updateLiveClock() {
    const el = document.getElementById('headerLiveClock');
    if (!el) return;
    const now = new Date();
    el.textContent = now.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  // --- PAGE 1: TASK DASHBOARD RENDERING ---
  function renderAll() {
    updateLiveClock();
    updateAuthUI();
    applyTheme();

    if (state.currentPage !== 'tasks') return;

    // If not logged in, block all task rendering
    if (!state.currentUser) {
      return;
    }

    // Update view mode tabs
    const todayStr = getTodayDateString();
    const todayDow = getDayOfWeek(todayStr);

    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    let activeTabBtn = null;
    if (state.activeTab === 'urgency') activeTabBtn = document.getElementById('tabUrgency');
    else if (state.activeTab === 'today') activeTabBtn = document.getElementById('tabToday');
    else if (state.activeTab === 'daily') activeTabBtn = document.getElementById('tabDailyRoutines');
    else if (state.activeTab === 'weekly') activeTabBtn = document.getElementById('tabWeekly');
    else if (state.activeTab === 'all') activeTabBtn = document.getElementById('tabAllTasks');
    if (activeTabBtn) {
      activeTabBtn.classList.add('active');
      moveSlidingPill('viewTabsTrack', '.tab-glide-pill', activeTabBtn, 'is-gliding');
    }

    const weeklyFilterBar = document.getElementById('weeklyFilterBar');
    if (weeklyFilterBar) {
      weeklyFilterBar.classList.toggle('hidden', state.activeTab !== 'weekly');
    }
    document.querySelectorAll('.weekly-filter-pill').forEach(pill => {
      pill.classList.toggle('active', pill.dataset.weeklyDay === String(state.selectedWeeklyDay));
    });

    const pendingContainer = document.getElementById('pendingTasksContainer');
    const completedContainer = document.getElementById('completedTasksContainer');
    const emptyPending = document.getElementById('emptyPendingState');
    const emptyCompleted = document.getElementById('emptyCompletedState');
    const badgePending = document.getElementById('badgePendingCount');
    const badgeCompleted = document.getElementById('badgeCompletedCount');
    const clearCompletedBtn = document.getElementById('btnClearCompleted');

    const metricOverdue = document.getElementById('metricOverdueCount');
    const metricDueToday = document.getElementById('metricDueTodayCount');
    const metricTotalPending = document.getElementById('metricTotalPendingCount');
    const metricCompleted = document.getElementById('metricCompletedCount');
    const metricCompletionRatio = document.getElementById('metricCompletionRatio');
    const metricProgressBar = document.getElementById('metricProgressBar');

    let pendingList = [];
    let completedList = [];
    let overdueCount = 0;
    let dueTodayCount = 0;

    state.tasks.forEach(task => {
      // 1. Search filter
      if (state.searchQuery) {
        const q = state.searchQuery.toLowerCase();
        const matchTitle = task.title.toLowerCase().includes(q);
        const matchDesc = task.description && task.description.toLowerCase().includes(q);
        const matchSub = task.subtasks && task.subtasks.some(st => st.title.toLowerCase().includes(q));
        if (!matchTitle && !matchDesc && !matchSub) return;
      }

      // 2. Category filter
      if (state.filterCategory !== 'ALL' && task.category !== state.filterCategory) {
        return;
      }

      // 3. Tab filter
      if (task.isDaily) {
        if (state.activeTab === 'weekly') return;
        const completedArr = Array.isArray(task.completedDates) ? task.completedDates : [];
        const skippedArr = Array.isArray(task.skippedDates) ? task.skippedDates : [];
        const hiddenDoneArr = Array.isArray(task.hiddenCompletedDates) ? task.hiddenCompletedDates : [];
        const isDoneToday = completedArr.includes(todayStr);
        const isSkippedToday = skippedArr.includes(todayStr);

        if (isDoneToday && !hiddenDoneArr.includes(todayStr)) {
          const doneUrgency = calculateTaskUrgency(task, todayStr, task.dailyTime);
          completedList.push({
            task,
            scheduleId: null,
            targetDate: todayStr,
            targetTime: task.dailyTime || '',
            isCompleted: true,
            urgency: doneUrgency
          });
        }

        if (!isDoneToday && !isSkippedToday) {
          const urgency = calculateTaskUrgency(task, todayStr, task.dailyTime);
          pendingList.push({
            task,
            scheduleId: null,
            targetDate: todayStr,
            targetTime: task.dailyTime || '',
            isCompleted: false,
            urgency
          });
          if (urgency.urgencyLevel === 'overdue') overdueCount++;
          dueTodayCount++;
        }
      } else if (task.isWeekly) {
        if (state.activeTab === 'daily') return;
        const weeklyDays = normalizeWeeklyDays(task.weeklyDays);
        if (weeklyDays.length === 0) return;

        const isDayFiltered = state.activeTab === 'weekly' && state.selectedWeeklyDay !== 'ALL';
        const allowedDays = isDayFiltered ? [Number(state.selectedWeeklyDay)] : weeklyDays;
        if (isDayFiltered && !weeklyDays.includes(Number(state.selectedWeeklyDay))) {
          return;
        }
        if ((state.activeTab === 'today' || state.activeTab === 'urgency') && !weeklyDays.includes(todayDow)) return;

        const completedArr = Array.isArray(task.completedDates) ? task.completedDates : [];
        const skippedArr = Array.isArray(task.skippedDates) ? task.skippedDates : [];
        const hiddenDoneArr = Array.isArray(task.hiddenCompletedDates) ? task.hiddenCompletedDates : [];
        const scheduledToday = allowedDays.includes(todayDow);
        const isDoneToday = scheduledToday && completedArr.includes(todayStr);
        const isSkippedToday = scheduledToday && skippedArr.includes(todayStr);

        if (isDoneToday && !hiddenDoneArr.includes(todayStr)) {
          const doneUrgency = calculateTaskUrgency(task, todayStr, task.weeklyTime);
          completedList.push({
            task,
            scheduleId: null,
            targetDate: todayStr,
            targetTime: task.weeklyTime || '',
            isCompleted: true,
            urgency: doneUrgency
          });
        }

        if (state.activeTab === 'today' || state.activeTab === 'urgency') {
          if (!isDoneToday && !isSkippedToday) {
            const urgency = calculateTaskUrgency(task, todayStr, task.weeklyTime);
            pendingList.push({
              task,
              scheduleId: null,
              targetDate: todayStr,
              targetTime: task.weeklyTime || '',
              isCompleted: false,
              urgency
            });
            if (urgency.urgencyLevel === 'overdue') overdueCount++;
            dueTodayCount++;
          }
        } else {
          // Weekly / All Backlog tabs show the task's next scheduled matching weekday
          const nextOccDate = getNextOpenRecurringDate(task, todayStr, allowedDays);
          const urgency = calculateTaskUrgency(task, nextOccDate, task.weeklyTime);
          pendingList.push({
            task,
            scheduleId: null,
            targetDate: nextOccDate,
            targetTime: task.weeklyTime || '',
            isCompleted: false,
            urgency
          });
          if (urgency.urgencyLevel === 'overdue') overdueCount++;
          if (nextOccDate === todayStr) dueTodayCount++;
        }
      } else if (task.schedules && task.schedules.length > 0) {
        if (state.activeTab === 'daily' || state.activeTab === 'weekly') return;

        task.schedules.forEach(sch => {
          if (state.activeTab === 'today' && sch.date !== todayStr) return;
          if (state.activeTab === 'urgency' && sch.date > todayStr) return;

          const urgency = calculateTaskUrgency(task, sch.date, sch.time);
          const item = {
            task,
            scheduleId: sch.id,
            targetDate: sch.date,
            targetTime: sch.time || '',
            isCompleted: !!sch.completed,
            urgency
          };

          if (sch.completed) {
            completedList.push(item);
          } else {
            pendingList.push(item);
            if (urgency.urgencyLevel === 'overdue') overdueCount++;
            if (sch.date === todayStr) dueTodayCount++;
          }
        });
      } else {
        if (state.activeTab === 'daily' || state.activeTab === 'weekly') return;
        if (state.activeTab === 'today' && task.dueDate !== todayStr) return;
        if (state.activeTab === 'urgency' && (task.dueDate || todayStr) > todayStr) return;

        const urgency = calculateTaskUrgency(task, task.dueDate, task.dueTime);
        const item = {
          task,
          scheduleId: null,
          targetDate: task.dueDate || todayStr,
          targetTime: task.dueTime || '',
          isCompleted: !!task.completed,
          urgency
        };

        if (task.completed) {
          completedList.push(item);
        } else {
          pendingList.push(item);
          if (urgency.urgencyLevel === 'overdue') overdueCount++;
          if (item.targetDate === todayStr) dueTodayCount++;
        }
      }
    });

    // 4. SORT STRICTLY BY DYNAMIC URGENCY
    pendingList.sort((a, b) => b.urgency.urgencyScore - a.urgency.urgencyScore);

    // Update KPI Metrics
    const totalCount = pendingList.length + completedList.length;
    const completedCount = completedList.length;
    const percent = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

    if (metricOverdue) {
      metricOverdue.textContent = overdueCount;
      metricOverdue.classList.toggle('text-[#9B4035]', overdueCount > 0);
      metricOverdue.classList.toggle('text-[#1D2420]', overdueCount === 0);
    }
    const metricOverduePingDot = document.getElementById('metricOverduePingDot');
    if (metricOverduePingDot) {
      metricOverduePingDot.classList.toggle('hidden', overdueCount === 0);
    }
    if (metricDueToday) metricDueToday.textContent = dueTodayCount;
    if (metricTotalPending) metricTotalPending.textContent = pendingList.length;
    if (metricCompleted) metricCompleted.textContent = completedCount;
    if (metricCompletionRatio) metricCompletionRatio.textContent = `${percent}%`;
    if (metricProgressBar) metricProgressBar.style.width = `${percent}%`;

    if (badgePending) badgePending.textContent = pendingList.length;
    if (badgeCompleted) badgeCompleted.textContent = completedList.length;

    const weeklyFilterSummary = document.getElementById('weeklyFilterSummary');
    if (weeklyFilterSummary && state.activeTab === 'weekly') {
      const dayLabel = state.selectedWeeklyDay === 'ALL'
        ? 'weekly'
        : `on ${WEEKDAY_FULL[Number(state.selectedWeeklyDay)]}`;
      weeklyFilterSummary.textContent = `${totalCount} task${totalCount === 1 ? '' : 's'} ${dayLabel}`;
    }

    if (clearCompletedBtn) {
      clearCompletedBtn.classList.toggle('hidden', completedList.length === 0);
    }

    // Render Cards (with brief Skeleton Handoff on tab switch / login)
    const doRenderCards = () => {
      pendingContainer.innerHTML = '';
      if (pendingList.length === 0) {
        emptyPending.classList.remove('hidden');
      } else {
        emptyPending.classList.add('hidden');
        pendingList.forEach((item, idx) => {
          const card = createTaskCard(item, false);
          card.classList.add('task-card-reveal');
          card.style.animationDelay = `${Math.min(idx * 35, 210)}ms`;
          pendingContainer.appendChild(card);
        });
      }

      completedContainer.innerHTML = '';
      if (completedList.length === 0) {
        emptyCompleted.classList.remove('hidden');
      } else {
        emptyCompleted.classList.add('hidden');
        completedList.forEach((item, idx) => {
          const card = createTaskCard(item, true);
          card.classList.add('task-card-reveal');
          card.style.animationDelay = `${Math.min(idx * 30, 180)}ms`;
          completedContainer.appendChild(card);
        });
      }
    };

    if (state.needsSkeleton && !prefersReducedMotion()) {
      state.needsSkeleton = false;
      emptyPending.classList.add('hidden');
      renderSkeletonHandoff(pendingContainer, Math.min(Math.max(pendingList.length, 2), 3));
      clearTimeout(window.__tfSkeletonTimer);
      window.__tfSkeletonTimer = setTimeout(doRenderCards, 180);
    } else {
      state.needsSkeleton = false;
      doRenderCards();
    }

    completedContainer.classList.toggle('hidden', state.completedSectionCollapsed);
    const chevron = document.getElementById('iconCompletedChevron');
    if (chevron) {
      chevron.style.transform = state.completedSectionCollapsed ? 'rotate(0deg)' : 'rotate(90deg)';
    }
  }

  function createTaskCard(item, isCompleted) {
    const { task, scheduleId, targetDate, targetTime, urgency } = item;
    const card = document.createElement('div');

    card.className = `task-card bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm transition-all ${
      isCompleted ? 'opacity-70 bg-slate-50/50' : urgency.borderClass
    }`;

    const categoryDots = {
      Work: '#355E4B',
      Personal: '#6C736B',
      Finance: '#8F6A30',
      Health: '#4F7762',
      Study: '#455A6B',
      Routine: '#5C655F',
      General: '#8A8D86'
    };

    const subtasks = task.subtasks || [];
    const totalSub = subtasks.length;
    const doneSub = subtasks.filter(s => s.done).length;
    const subPercent = totalSub === 0 ? 0 : Math.round((doneSub / totalSub) * 100);
    const streak = task.isDaily ? calculateStreak(task) : 0;
    const weeklyStreak = task.isWeekly ? calculateWeeklyStreak(task) : 0;
    const weeklyLabel = task.isWeekly ? formatWeeklyDaysLabel(task.weeklyDays) : '';
    const isMultiSchedule = !task.isDaily && !task.isWeekly && task.schedules && task.schedules.length > 1;

    const badgeColor = {
      overdue: 'bg-rose-100 text-rose-700 border-rose-200 pulse-overdue',
      critical: 'bg-orange-100 text-orange-700 border-orange-200',
      high: 'bg-amber-100 text-amber-800 border-amber-200',
      medium: 'bg-blue-100 text-blue-700 border-blue-200',
      normal: 'bg-slate-100 text-slate-600 border-slate-200'
    }[urgency.urgencyLevel];

    const safeCat = escapeHtml(task.category || 'General');
    const safeUrgencyText = escapeHtml(urgency.urgencyBadgeText);
    const safeTargetDateText = escapeHtml(formatDateFriendly(targetDate));
    const safeTargetTimeText = escapeHtml(formatTime(targetTime));
    const safeTaskIdAttr = escapeHtml(task.id).replace(/[^a-zA-Z0-9_-]/g, '');
    const heartClipId = `heartClip_${safeTaskIdAttr}_${scheduleId ? escapeHtml(scheduleId).replace(/[^a-zA-Z0-9_-]/g, '') : (isCompleted ? 'd' : 'p')}`;
    const isFav = !!task.isFavorite;

    card.innerHTML = `
      <div class="flex items-start gap-3.5">
        <div class="pt-0.5">
          <input type="checkbox" ${isCompleted ? 'checked' : ''} 
            title="${isCompleted ? 'Mark as pending' : 'Click to tick as done and move to completed'}" 
            class="task-checkbox card-main-checkbox">
        </div>

        <div class="flex-1 min-w-0">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5">
              ${!isCompleted ? `
                <span class="text-[11px] font-bold px-2 py-0.5 rounded-full border ${badgeColor}">
                  ${safeUrgencyText}
                </span>
              ` : `
                <span class="text-[11px] font-medium px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1">
                  <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
                  Done
                </span>
              `}

              <span class="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 inline-flex items-center gap-1.5">
                <span class="w-1.5 h-1.5 rounded-full" style="background:${categoryDots[task.category] || '#8A8D86'}"></span>
                ${safeCat}
              </span>

              ${task.isDaily ? `
                <span title="Repeats every day" class="text-[11px] font-medium px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 border border-violet-200 inline-flex items-center gap-1">
                  <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                  Daily
                </span>
                ${streak > 0 ? `<span title="${streak} day streak" class="text-[11px] font-medium tabular-nums px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">Streak ${streak}d</span>` : ''}
              ` : ''}

              ${task.isWeekly ? `
                <span title="Repeats ${escapeHtml(weeklyLabel)}" class="text-[11px] font-medium px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 inline-flex items-center gap-1">
                  <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                  ${escapeHtml(weeklyLabel)}
                </span>
                ${weeklyStreak > 0 ? `<span title="${weeklyStreak} scheduled occurrence${weeklyStreak > 1 ? 's' : ''} in a row" class="text-[11px] font-medium tabular-nums px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">Streak ${weeklyStreak}w</span>` : ''}
              ` : ''}

              ${isMultiSchedule ? `
                <span class="text-[11px] font-medium px-2 py-0.5 rounded-md bg-sky-100 text-sky-700 border border-sky-200">
                  ${task.schedules.length} dates
                </span>
              ` : ''}

              ${targetTime || targetDate ? `
                <span class="text-[11px] font-medium tabular-nums text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                  <svg class="w-3 h-3 text-slate-500" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                  <span>${safeTargetDateText} ${targetTime ? '&middot; ' + safeTargetTimeText : ''}</span>
                </span>
              ` : ''}
            </div>

            <div class="flex items-center gap-1">
              ${!isCompleted && (task.isDaily || task.isWeekly) ? (() => {
                const deferDate = getNextDeferredDate(task, targetDate);
                return `
                  <button type="button" data-defer-date="${escapeHtml(deferDate)}" title="Skip for today" class="btn-card-defer px-2.5 py-1 text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition whitespace-nowrap">
                    Skip
                  </button>
                `;
              })() : ''}
              <button type="button" title="${isFav ? 'Remove from focus favorites' : 'Pin as focus task'}" aria-pressed="${isFav ? 'true' : 'false'}" class="liquid-heart-btn btn-card-heart p-1.5 text-slate-400 hover:text-[#355E4B] rounded-lg hover:bg-slate-100 ${isFav ? 'is-favorite' : ''}">
                <svg class="liquid-heart-svg w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <defs>
                    <clipPath id="${heartClipId}">
                      <path d="M12 20.6l-1.45-1.32C5.4 14.62 2 11.53 2 7.75 2 4.66 4.42 2.25 7.5 2.25c1.74 0 3.41.81 4.5 2.09a5.98 5.98 0 014.5-2.09C19.58 2.25 22 4.66 22 7.75c0 3.78-3.4 6.87-8.55 11.54L12 20.6z"/>
                    </clipPath>
                  </defs>
                  <g clip-path="url(#${heartClipId})">
                    <rect class="liquid-heart-fill-rect" x="-8" y="${isFav ? '0' : '24'}" width="40" height="26" fill="#355E4B"/>
                    <path class="liquid-heart-wave" d="M-12 ${isFav ? '2' : '25'} Q -6 ${isFav ? '0' : '23'}, 0 ${isFav ? '2' : '25'} T 12 ${isFav ? '2' : '25'} T 24 ${isFav ? '2' : '25'} T 36 ${isFav ? '2' : '25'} V 30 H -12 Z" fill="#355E4B"/>
                  </g>
                  <path stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" d="M12 20.6l-1.45-1.32C5.4 14.62 2 11.53 2 7.75 2 4.66 4.42 2.25 7.5 2.25c1.74 0 3.41.81 4.5 2.09a5.98 5.98 0 014.5-2.09C19.58 2.25 22 4.66 22 7.75c0 3.78-3.4 6.87-8.55 11.54L12 20.6z"/>
                </svg>
              </button>
              <button title="Edit Task" class="btn-card-edit p-1.5 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-slate-100 transition">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
              </button>
              <button type="button" title="Hold to delete task" aria-label="Hold to delete task" class="hold-delete-btn btn-card-delete p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 border border-transparent transition">
                <span class="hold-delete-fill" aria-hidden="true"></span>
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
              </button>
            </div>
          </div>

          <h3 class="font-bold text-base mt-2 text-slate-900 leading-snug ${isCompleted ? 'completed-title' : ''}">
            ${escapeHtml(task.title)}
          </h3>

          ${task.description ? `
            <p class="text-xs text-slate-500 mt-1 leading-relaxed ${isCompleted ? 'line-through opacity-70' : ''}">
              ${escapeHtml(task.description)}
            </p>
          ` : ''}

          <div class="mt-3 pt-3 border-t border-slate-100">
            <div class="flex items-center justify-between text-xs cursor-pointer trigger-subtask-toggle select-none">
              <div class="flex items-center gap-1.5 font-semibold text-slate-600">
                <svg class="w-3.5 h-3.5 text-slate-400 transition-transform transform subtask-chevron ${totalSub > 0 ? 'rotate-90' : ''}" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
                <span>Subtasks (${doneSub}/${totalSub})</span>
              </div>

              ${totalSub > 0 ? `
                <div class="flex items-center gap-2">
                  <div class="w-24 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div class="h-full bg-emerald-500 rounded-full transition-all duration-300" style="width: ${subPercent}%"></div>
                  </div>
                  <span class="text-[11px] font-bold text-slate-500">${subPercent}%</span>
                </div>
              ` : `
                <span class="text-[11px] font-bold text-blue-600 hover:underline">+ Add step</span>
              `}
            </div>

            <div class="subtask-body mt-2.5 space-y-2 ${totalSub === 0 ? 'hidden' : ''}">
              <div class="space-y-1.5">
                ${subtasks.map(st => `
                  <div class="flex items-center justify-between gap-2 p-1.5 rounded-lg hover:bg-slate-50 group/item text-xs">
                    <label class="flex items-center gap-2 flex-1 min-w-0 cursor-pointer">
                      <input type="checkbox" data-subtask-id="${escapeHtml(st.id)}" ${st.done ? 'checked' : ''} class="subtask-checkbox w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 accent-emerald-600 cursor-pointer">
                      <span class="${st.done ? 'line-through text-slate-400' : 'text-slate-700'} break-words">
                        ${escapeHtml(st.title)}
                      </span>
                    </label>
                    <button data-subtask-id="${escapeHtml(st.id)}" title="Remove subtask" class="btn-remove-subtask opacity-0 group-hover/item:opacity-100 text-slate-400 hover:text-rose-500 p-1 transition">
                      <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                    </button>
                  </div>
                `).join('')}
              </div>

              <div class="flex items-center gap-1.5 pt-1">
                <input type="text" maxlength="200" placeholder="Add next subtask step..." class="inline-subtask-text flex-1 text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500">
                <button class="btn-inline-add-subtask px-3 py-1.5 text-xs font-bold bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg transition">
                  Add
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    // Event listeners (with squash-pop checkbox, liquid heart, hold-delete, velocity tilt)
    card.querySelector('.card-main-checkbox').addEventListener('change', (e) => {
      const box = e.target;
      if (box.checked) {
        box.classList.add('just-checked');
        setTimeout(() => box.classList.remove('just-checked'), 360);
      }
      handleToggleTask(task.id, scheduleId, targetDate, box.checked, e);
    });

    const triggerToggle = card.querySelector('.trigger-subtask-toggle');
    const subBody = card.querySelector('.subtask-body');
    const chevron = card.querySelector('.subtask-chevron');
    triggerToggle.addEventListener('click', (e) => {
      if (e.target.closest('input') || e.target.closest('button')) return;
      const isHidden = subBody.classList.toggle('hidden');
      if (chevron) {
        chevron.style.transform = isHidden ? 'rotate(0deg)' : 'rotate(90deg)';
      }
    });

    card.querySelectorAll('.subtask-checkbox').forEach(box => {
      box.addEventListener('change', (e) => {
        handleToggleSubtask(task.id, e.target.dataset.subtaskId, e.target.checked);
      });
    });

    card.querySelectorAll('.btn-remove-subtask').forEach(btn => {
      btn.addEventListener('click', () => {
        handleDeleteSubtask(task.id, btn.dataset.subtaskId);
      });
    });

    const inlineInput = card.querySelector('.inline-subtask-text');
    const inlineBtn = card.querySelector('.btn-inline-add-subtask');
    const submitSubtask = () => {
      const val = inlineInput.value.trim();
      if (!val) return;
      handleInlineAddSubtask(task.id, val);
      inlineInput.value = '';
    };

    inlineBtn.addEventListener('click', submitSubtask);
    inlineInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitSubtask();
      }
    });

    const deferBtn = card.querySelector('.btn-card-defer');
    if (deferBtn) {
      deferBtn.addEventListener('click', () => {
        handleDeferRecurringTask(task.id, targetDate);
      });
    }

    const heartBtn = card.querySelector('.btn-card-heart');
    if (heartBtn) {
      heartBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        handleToggleFavorite(task.id, heartBtn);
      });
    }

    card.querySelector('.btn-card-edit').addEventListener('click', () => {
      openTaskModal(task);
    });

    bindHoldToDelete(card.querySelector('.btn-card-delete'), () => {
      handleDeleteTask(task.id);
    }, 680);

    bindVelocityTilt(card);

    return card;
  }

  function handleToggleFavorite(taskId, btnEl) {
    if (!state.currentUser) return;
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;
    task.isFavorite = !task.isFavorite;
    const rect = btnEl?.querySelector('.liquid-heart-fill-rect');
    const wave = btnEl?.querySelector('.liquid-heart-wave');
    if (btnEl) {
      btnEl.classList.toggle('is-favorite', task.isFavorite);
      btnEl.setAttribute('aria-pressed', task.isFavorite ? 'true' : 'false');
      btnEl.classList.remove('just-sloshed');
      void btnEl.offsetWidth;
      btnEl.classList.add('just-sloshed');
      if (rect) rect.setAttribute('y', task.isFavorite ? '0' : '24');
      if (wave) {
        wave.setAttribute(
          'd',
          task.isFavorite
            ? 'M-12 2 Q -6 0, 0 2 T 12 2 T 24 2 T 36 2 V 30 H -12 Z'
            : 'M-12 25 Q -6 23, 0 25 T 12 25 T 24 25 T 36 25 V 30 H -12 Z'
        );
      }
      setTimeout(() => btnEl.classList.remove('just-sloshed'), 740);
    }
    if (task.isFavorite) soundSynth.playSubtask();
    saveData();
  }

  function handleDeferRecurringTask(taskId, currentTargetDate) {
    if (!state.currentUser) return;
    const task = state.tasks.find(t => t.id === taskId);
    if (!task || (!task.isDaily && !task.isWeekly)) return;

    if (!Array.isArray(task.skippedDates)) task.skippedDates = [];
    if (!task.skippedDates.includes(currentTargetDate)) {
      task.skippedDates.push(currentTargetDate);
    }

    const nextDate = getNextOpenRecurringDate(task, getTodayDateString());
    task.dueDate = nextDate;

    soundSynth.playSubtask();
    saveData();
    renderAll();
    showToast(`Skipped "${task.title}" for today.`, 'info');
  }

  function handleToggleTask(taskId, scheduleId, targetDate, isDone, event) {
    if (!state.currentUser) return;
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    if (task.isDaily || task.isWeekly) {
      if (!Array.isArray(task.completedDates)) task.completedDates = [];
      if (!Array.isArray(task.hiddenCompletedDates)) task.hiddenCompletedDates = [];
      if (isDone) {
        if (!task.completedDates.includes(targetDate)) task.completedDates.push(targetDate);
        task.hiddenCompletedDates = task.hiddenCompletedDates.filter(d => d !== targetDate);
        if (Array.isArray(task.skippedDates)) {
          task.skippedDates = task.skippedDates.filter(d => d !== targetDate);
        }
        const nextDate = getNextOpenRecurringDate(task, getTodayDateString());
        task.dueDate = nextDate;

        soundSynth.playComplete();
        const rect = event?.target?.getBoundingClientRect();
        const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
        const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
        particleCelebration.burst(x, y);
        showToast(`Completed "${task.title}"`, 'success');
      } else {
        task.completedDates = task.completedDates.filter(d => d !== targetDate);
        task.hiddenCompletedDates = task.hiddenCompletedDates.filter(d => d !== targetDate);
        task.dueDate = getNextOpenRecurringDate(task, getTodayDateString());

        soundSynth.playUncheck();
        showToast(`Moved "${task.title}" back to Pending.`, 'info');
      }

      saveData();
      renderAll();
      return;
    }

    if (isDone) {
      soundSynth.playComplete();
      const rect = event?.target?.getBoundingClientRect();
      const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
      const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
      particleCelebration.burst(x, y);
      showToast(`Completed "${task.title}"`, 'success');
    } else {
      soundSynth.playUncheck();
      showToast(`Moved "${task.title}" back to Pending.`, 'info');
    }

    if (scheduleId && task.schedules) {
      const sch = task.schedules.find(s => s.id === scheduleId);
      if (sch) {
        sch.completed = isDone;
        sch.completedAt = isDone ? new Date().toISOString() : null;
      }
    } else {
      task.completed = isDone;
      task.completedAt = isDone ? new Date().toISOString() : null;
    }

    saveData();
    renderAll();
  }

  function handleToggleSubtask(taskId, subId, isDone) {
    if (!state.currentUser) return;
    const task = state.tasks.find(t => t.id === taskId);
    if (!task || !task.subtasks) return;
    const st = task.subtasks.find(s => s.id === subId);
    if (st) {
      st.done = isDone;
      if (isDone) soundSynth.playSubtask();
      saveData();
      renderAll();
    }
  }

  function handleDeleteSubtask(taskId, subId) {
    if (!state.currentUser) return;
    const task = state.tasks.find(t => t.id === taskId);
    if (!task || !task.subtasks) return;
    task.subtasks = task.subtasks.filter(s => s.id !== subId);
    saveData();
    renderAll();
  }

  function handleInlineAddSubtask(taskId, title) {
    if (!state.currentUser) return;
    const cleanTitle = sanitizeText(title, 200);
    if (!cleanTitle) return;
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;
    if (!task.subtasks) task.subtasks = [];
    task.subtasks.push({
      id: 'sub_' + Date.now() + Math.random().toString(36).substring(2, 6),
      title: cleanTitle,
      done: false
    });
    saveData();
    renderAll();
    showToast(`Added subtask to "${task.title}"`, 'info');
  }

  function handleDeleteTask(taskId) {
    if (!state.currentUser) return;
    state.tasks = state.tasks.filter(t => t.id !== taskId);
    saveData();
    renderAll();
    showToast('Task removed.', 'info');
  }

  // --- PAGE 2: HOW TO IMPROVE TASKFLOW (SIMPLE SUGGESTION BAR) ---
  async function handleSubmitSuggestionSimple() {
    const suggestionInput = document.getElementById('inputUserSuggestion');
    const formCard = document.getElementById('cardSuggestionForm');
    const thankYouCard = document.getElementById('cardSuggestionThankYou');
    const submitBtn = document.getElementById('btnSubmitSuggestionSimple');

    const suggestion = sanitizeText(suggestionInput ? suggestionInput.value : '', 2000);
    if (!suggestion) {
      showToast('Please write your ideas or suggestions before sending.', 'warning');
      suggestionInput?.focus();
      return;
    }
    if (!checkFormCooldown('improve')) return;

    const userEmail = state.currentUser ? state.currentUser.email : 'Guest';

    // Save suggestion locally
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_SUGGESTIONS_KEY) || '[]');
      stored.unshift({
        suggestion,
        user: userEmail,
        createdAt: new Date().toISOString()
      });
      localStorage.setItem(STORAGE_SUGGESTIONS_KEY, JSON.stringify(stored.slice(0, 100)));
    } catch (e) {}

    // Button-to-progress morph animation while dispatching
    morphButtonStart(submitBtn);
    try {
      await fetch('https://formsubmit.co/ajax/harshjhahjh2008@gmail.com', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          name: 'TaskFlow Idea Submission',
          email: userEmail !== 'Guest' ? userEmail : 'suggestion@taskflow.local',
          _subject: `[TaskFlow Suggestion] ${suggestion.slice(0, 40)}...`,
          'Idea / Suggestion': suggestion,
          'Submitted By': userEmail,
          'Date': new Date().toLocaleString(),
          _template: 'table',
          _captcha: 'false'
        })
      });
    } catch (e) {}
    morphButtonDone(submitBtn, true);

    // Show only "Thank you for the suggestion"
    setTimeout(() => {
      formCard?.classList.add('hidden');
      thankYouCard?.classList.remove('hidden');
      if (suggestionInput) suggestionInput.value = '';
    }, 320);

    soundSynth.playComplete();
    showToast('Thank you for the suggestion!', 'success');
  }

  function handleWriteAnotherSuggestion() {
    const formCard = document.getElementById('cardSuggestionForm');
    const thankYouCard = document.getElementById('cardSuggestionThankYou');
    const suggestionInput = document.getElementById('inputUserSuggestion');

    thankYouCard?.classList.add('hidden');
    formCard?.classList.remove('hidden');
    suggestionInput?.focus();
  }

  // --- PAGE 3: SUPPORT & HELP (WHAT IS YOUR PROBLEM?) ---
  async function handleSendSupportProblem() {
    const problemInput = document.getElementById('textareaSupportProblem');
    const banner = document.getElementById('supportSuccessBanner');
    const sendBtn = document.getElementById('btnSendSupportProblem');

    const problem = sanitizeText(problemInput ? problemInput.value : '', 4000);
    if (!problem) {
      showToast('Please describe what problem you are facing before sending.', 'warning');
      problemInput?.focus();
      return;
    }
    if (!checkFormCooldown('support')) return;

    const senderEmail = state.currentUser ? state.currentUser.email : 'Support User';
    const targetEmail = 'harshjhahjh2008@gmail.com';

    // Record problem locally as backup
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_PROBLEMS_KEY) || '[]');
      stored.unshift({
        problem,
        senderEmail,
        createdAt: new Date().toISOString()
      });
      localStorage.setItem(STORAGE_PROBLEMS_KEY, JSON.stringify(stored.slice(0, 100)));
    } catch (e) {}

    // Button-to-progress morph animation
    morphButtonStart(sendBtn);

    let sentDirectly = false;

    // Send directly to harshjhahjh2008@gmail.com via FormSubmit AJAX API
    try {
      const response = await fetch(`https://formsubmit.co/ajax/${targetEmail}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          name: 'TaskFlow Problem Report',
          email: senderEmail !== 'Support User' ? senderEmail : 'user@taskflow.local',
          _subject: `[TaskFlow Problem Report] ${problem.slice(0, 45)}...`,
          'What is your problem?': problem,
          'Reported By': senderEmail,
          'Timestamp': new Date().toLocaleString(),
          'App': 'TaskFlow Productivity Platform',
          _template: 'table',
          _captcha: 'false'
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success === 'true' || data.success === true || response.status === 200) {
          sentDirectly = true;
        }
      }
    } catch (fetchErr) {}

    // Finish button-to-progress morph cleanly
    morphButtonDone(sendBtn, sentDirectly);

    // Prepare Gmail Web direct fallback link
    const gmailSubject = encodeURIComponent('TaskFlow Problem Report');
    const gmailBody = encodeURIComponent(
      `TaskFlow Problem Report\n` +
      `=========================================\n\n` +
      `What is your problem?\n${problem}\n\n` +
      `=========================================\n` +
      `Sender Contact: ${senderEmail}\n` +
      `Timestamp: ${new Date().toLocaleString()}\n` +
      `Platform: TaskFlow Executive Productivity\n`
    );
    const gmailWebUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${targetEmail}&su=${gmailSubject}&body=${gmailBody}`;
    const mailtoUrl = `mailto:${targetEmail}?subject=${gmailSubject}&body=${gmailBody}`;

    if (banner) {
      banner.classList.remove('hidden');
      if (sentDirectly) {
        banner.className = 'p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 animate-flow-in flex flex-col gap-2';
        banner.innerHTML = `
          <div class="flex items-center gap-2 font-semibold text-sm">
            <span>Problem report delivered to <strong>${targetEmail}</strong></span>
          </div>
          <p class="text-[11px] text-emerald-700">
            Thank you! Your issue was sent automatically to our email backend.
            <em>(First-time note: Check your inbox or spam for a one-time activation confirmation from FormSubmit if you don't see it immediately).</em>
          </p>
          <div class="pt-1 flex items-center gap-2">
            <a href="${gmailWebUrl}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-[11px] transition">
              <span>View / Send in Gmail Web</span>
            </a>
          </div>
        `;
      } else {
        banner.className = 'p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 animate-flow-in flex flex-col gap-2';
        banner.innerHTML = `
          <div class="flex items-center gap-2 font-semibold text-sm">
            <span>Ready to deliver to <strong>${targetEmail}</strong></span>
          </div>
          <p class="text-[11px] text-blue-700">
            Click below to open directly in Gmail Web or your email client:
          </p>
          <div class="pt-1 flex flex-wrap items-center gap-2">
            <a href="${gmailWebUrl}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs transition">
              <span>Open in Gmail Web</span>
            </a>
            <a href="${mailtoUrl}" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold text-xs transition">
              <span>Open in Desktop Email App</span>
            </a>
          </div>
        `;
      }
    }

    if (problemInput) problemInput.value = '';
    soundSynth.playComplete();
    showToast(sentDirectly ? 'Problem report sent to harshjhahjh2008@gmail.com!' : 'Report prepared for harshjhahjh2008@gmail.com', 'success');
  }

  // --- MODAL: TASK CREATION & EDITING ---
  function openTaskModal(taskToEdit = null) {
    if (!state.currentUser) {
      showToast('Please create an account or log in first to manage tasks.', 'warning');
      openLoginModal();
      return;
    }

    const modal = document.getElementById('taskModal');
    const heading = document.getElementById('modalHeading');
    const taskIdField = document.getElementById('modalTaskId');
    const titleField = document.getElementById('modalTitleInput');
    const descField = document.getElementById('modalDescInput');
    const catField = document.getElementById('modalCategorySelect');
    const prioField = document.getElementById('modalPrioritySelect');
    const dailyTimeInput = document.getElementById('modalDailyTimeInput');
    const weeklyTimeInput = document.getElementById('modalWeeklyTimeInput');

    state.editingTaskId = taskToEdit ? taskToEdit.id : null;
    taskIdField.value = state.editingTaskId || '';

    if (taskToEdit) {
      heading.textContent = 'Edit Task';
      titleField.value = taskToEdit.title || '';
      descField.value = taskToEdit.description || '';
      catField.value = taskToEdit.category || 'Work';
      prioField.value = taskToEdit.priority || 'medium';

      state.modalRepeatMode = taskToEdit.isWeekly ? 'weekly' : taskToEdit.isDaily ? 'daily' : 'none';
      state.modalWeeklyDays = normalizeWeeklyDays(taskToEdit.weeklyDays);
      if (dailyTimeInput) dailyTimeInput.value = taskToEdit.dailyTime || '';
      if (weeklyTimeInput) weeklyTimeInput.value = taskToEdit.weeklyTime || '';

      state.modalSubtasks = (taskToEdit.subtasks || []).map(s => ({ ...s }));

      if (taskToEdit.schedules && taskToEdit.schedules.length > 0) {
        state.modalSchedules = taskToEdit.schedules.map(sch => ({ ...sch }));
      } else {
        state.modalSchedules = [
          {
            id: 'sch_' + Date.now(),
            date: taskToEdit.dueDate || state.selectedDate,
            time: taskToEdit.dueTime || '10:00',
            completed: false
          }
        ];
      }
    } else {
      heading.textContent = 'Create New Task';
      document.getElementById('taskModalForm').reset();
      taskIdField.value = '';
      state.modalRepeatMode = 'none';
      state.modalWeeklyDays = [];
      if (dailyTimeInput) dailyTimeInput.value = '';
      if (weeklyTimeInput) weeklyTimeInput.value = '';
      state.modalSubtasks = [];
      state.modalSchedules = [
        {
          id: 'sch_' + Date.now(),
          date: state.selectedDate || getTodayDateString(),
          time: '10:00',
          completed: false
        }
      ];
    }

    updateModalRepeatUI();
    renderModalSubtasks();
    renderModalSchedules();
    modal.classList.remove('hidden');
    titleField.focus();
  }

  function closeTaskModal() {
    document.getElementById('taskModal').classList.add('hidden');
    state.editingTaskId = null;
    state.modalRepeatMode = 'none';
    state.modalWeeklyDays = [];
    state.modalSubtasks = [];
    state.modalSchedules = [];
  }

  function updateModalRepeatUI() {
    const mode = state.modalRepeatMode || 'none';
    let activeRepeatBtn = null;
    document.querySelectorAll('.repeat-mode-btn').forEach(btn => {
      const isMatch = btn.dataset.repeat === mode;
      btn.classList.toggle('active', isMatch);
      if (isMatch) activeRepeatBtn = btn;
    });
    if (activeRepeatBtn) {
      moveSlidingPill('repeatModeTrack', '.repeat-sliding-knob', activeRepeatBtn, 'is-squashing');
    }

    document.getElementById('modalDailyTimeSection')?.classList.toggle('hidden', mode !== 'daily');
    document.getElementById('modalWeeklySection')?.classList.toggle('hidden', mode !== 'weekly');

    renderModalWeeklyDays();
    renderModalSchedules();
  }

  function renderModalWeeklyDays() {
    const selected = new Set(normalizeWeeklyDays(state.modalWeeklyDays));
    document.querySelectorAll('.weekly-day-btn').forEach(btn => {
      const dayNum = Number(btn.dataset.day);
      btn.classList.toggle('active', selected.has(dayNum));
    });
    updateModalWeeklySummary();
  }

  function updateModalWeeklySummary() {
    const summaryEl = document.getElementById('modalWeeklySummary');
    if (!summaryEl) return;
    const days = normalizeWeeklyDays(state.modalWeeklyDays);
    if (days.length === 0) {
      summaryEl.textContent = 'Select one or more days of the week.';
      return;
    }
    const timeVal = document.getElementById('modalWeeklyTimeInput')?.value || '';
    const label = formatWeeklyDaysLabel(days);
    const timePart = timeVal ? ` at ${formatTime(timeVal)}` : '';
    summaryEl.textContent = `Repeats ${label.toLowerCase()}${timePart}`;
  }

  function renderModalSubtasks() {
    const list = document.getElementById('modalSubtaskList');
    const countLabel = document.getElementById('modalSubtasksCountLabel');
    if (!list) return;

    countLabel.textContent = `${state.modalSubtasks.length} subtasks`;
    list.innerHTML = '';

    if (state.modalSubtasks.length === 0) {
      list.innerHTML = '<p class="text-[11px] text-slate-400 py-1">No subtasks added yet.</p>';
      return;
    }

    state.modalSubtasks.forEach((st, idx) => {
      const row = document.createElement('div');
      row.className = 'flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200/60 text-xs';
      row.innerHTML = `
        <span class="flex-1 text-slate-700 break-words font-medium">${escapeHtml(st.title)}</span>
        <button type="button" class="text-slate-400 hover:text-rose-500 p-1">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
        </button>
      `;
      row.querySelector('button').addEventListener('click', () => {
        state.modalSubtasks.splice(idx, 1);
        renderModalSubtasks();
      });
      list.appendChild(row);
    });
  }

  function renderModalSchedules() {
    const container = document.getElementById('modalScheduleList');
    const section = document.getElementById('modalScheduleSection');

    if (state.modalRepeatMode === 'daily' || state.modalRepeatMode === 'weekly') {
      section.classList.add('hidden');
      return;
    } else {
      section.classList.remove('hidden');
    }

    container.innerHTML = '';

    state.modalSchedules.forEach((sch, index) => {
      const row = document.createElement('div');
      row.className = 'flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs';
      row.innerHTML = `
        <div class="flex-1">
          <label class="block text-[10px] font-bold text-slate-400 mb-0.5">Date</label>
          <input type="date" value="${escapeHtml(sch.date)}" class="modal-sch-date w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800 font-medium">
        </div>
        <div class="w-32">
          <label class="block text-[10px] font-bold text-slate-400 mb-0.5">Custom Time</label>
          <input type="time" value="${escapeHtml(sch.time || '')}" class="modal-sch-time w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800 font-medium">
        </div>
        ${state.modalSchedules.length > 1 ? `
          <button type="button" title="Remove this date" class="modal-sch-remove self-end mb-1 p-1 text-slate-400 hover:text-rose-500">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
          </button>
        ` : ''}
      `;

      row.querySelector('.modal-sch-date').addEventListener('change', (e) => {
        sch.date = e.target.value;
      });
      row.querySelector('.modal-sch-time').addEventListener('change', (e) => {
        sch.time = e.target.value;
      });

      const removeBtn = row.querySelector('.modal-sch-remove');
      if (removeBtn) {
        removeBtn.addEventListener('click', () => {
          state.modalSchedules.splice(index, 1);
          renderModalSchedules();
        });
      }

      container.appendChild(row);
    });
  }

  function handleSaveTask(e) {
    e.preventDefault();
    if (!state.currentUser) return;

    const title = sanitizeText(document.getElementById('modalTitleInput').value, 160);
    if (!title) return;

    const description = sanitizeText(document.getElementById('modalDescInput').value, 1000);
    const rawCat = document.getElementById('modalCategorySelect').value;
    const category = ALLOWED_CATEGORIES.has(rawCat) ? rawCat : 'General';
    const rawPrio = document.getElementById('modalPrioritySelect').value;
    const priority = ALLOWED_PRIORITIES.has(rawPrio) ? rawPrio : 'medium';
    const isDaily = state.modalRepeatMode === 'daily';
    const isWeekly = state.modalRepeatMode === 'weekly';
    const dailyTime = isDaily ? (document.getElementById('modalDailyTimeInput')?.value || '') : '';
    const weeklyDays = isWeekly ? normalizeWeeklyDays(state.modalWeeklyDays) : [];
    const weeklyTime = isWeekly ? (document.getElementById('modalWeeklyTimeInput')?.value || '') : '';

    if (isWeekly && weeklyDays.length === 0) {
      showToast('Please select at least one day of the week.', 'warning');
      return;
    }

    let schedules = [];
    let primaryDueDate = getTodayDateString();
    let primaryDueTime = '';

    if (isDaily) {
      primaryDueTime = dailyTime;
    } else if (isWeekly) {
      primaryDueDate = getNextWeeklyDate(weeklyDays, getTodayDateString());
      primaryDueTime = weeklyTime;
    } else {
      schedules = state.modalSchedules.map(sch => ({
        id: sch.id || 'sch_' + Date.now() + Math.random().toString(36).substring(2, 6),
        date: sch.date || state.selectedDate || getTodayDateString(),
        time: sch.time || '',
        completed: !!sch.completed,
        completedAt: sch.completedAt || null
      }));

      if (schedules.length === 0) {
        schedules = [
          {
            id: 'sch_' + Date.now(),
            date: state.selectedDate || getTodayDateString(),
            time: '10:00',
            completed: false,
            completedAt: null
          }
        ];
      }

      primaryDueDate = schedules[0].date;
      primaryDueTime = schedules[0].time;
    }

    if (state.editingTaskId) {
      const idx = state.tasks.findIndex(t => t.id === state.editingTaskId);
      if (idx !== -1) {
        state.tasks[idx] = {
          ...state.tasks[idx],
          title,
          description,
          category,
          priority,
          isDaily,
          dailyTime,
          isWeekly,
          weeklyDays,
          weeklyTime,
          dueDate: primaryDueDate,
          dueTime: primaryDueTime,
          completedDates: Array.isArray(state.tasks[idx].completedDates) ? state.tasks[idx].completedDates : [],
          skippedDates: Array.isArray(state.tasks[idx].skippedDates) ? state.tasks[idx].skippedDates : [],
          hiddenCompletedDates: Array.isArray(state.tasks[idx].hiddenCompletedDates) ? state.tasks[idx].hiddenCompletedDates : [],
          schedules,
          subtasks: state.modalSubtasks
        };
        showToast(`Updated "${title}"`, 'success');
      }
    } else {
      const newTask = {
        id: 'task_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
        title,
        description,
        category,
        priority,
        isDaily,
        dailyTime,
        isWeekly,
        weeklyDays,
        weeklyTime,
        dueDate: primaryDueDate,
        dueTime: primaryDueTime,
        completedDates: [],
        skippedDates: [],
        hiddenCompletedDates: [],
        schedules,
        subtasks: state.modalSubtasks,
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString()
      };
      state.tasks.unshift(newTask);
      const todayStr = getTodayDateString();
      const todayDow = getDayOfWeek(todayStr);
      let createdMsg = `Created "${title}"`;
      if (isWeekly && !weeklyDays.includes(todayDow)) {
        createdMsg = `Saved "${title}" (${formatWeeklyDaysLabel(weeklyDays)}) — check the Weekly tab to view it.`;
      } else if (isWeekly) {
        createdMsg = `Created "${title}" (${formatWeeklyDaysLabel(weeklyDays)})`;
      } else if (!isDaily && primaryDueDate > todayStr) {
        createdMsg = `Saved "${title}" for ${formatDateFriendly(primaryDueDate)} — check All Backlog to view it.`;
      }
      showToast(createdMsg, 'success');
    }

    saveData();
    closeTaskModal();
    renderAll();
  }

  // --- AUTHENTICATION ENGINE (GATE & MODAL UNIFIED) ---
  let authMode = 'signup'; // 'signup' | 'signin'

  function setGateAuthMode(mode) {
    const tabSignUp = document.getElementById('gateTabBtnSignUp');
    const tabSignIn = document.getElementById('gateTabBtnSignIn');
    const formSignUp = document.getElementById('gateFormSignUp');
    const formSignIn = document.getElementById('gateFormSignIn');

    if (mode === 'signin') {
      tabSignIn?.classList.add('bg-white', 'text-blue-600', 'shadow-sm');
      tabSignIn?.classList.remove('text-slate-600');
      tabSignUp?.classList.remove('bg-white', 'text-blue-600', 'shadow-sm');
      tabSignUp?.classList.add('text-slate-600');

      formSignIn?.classList.remove('hidden');
      formSignUp?.classList.add('hidden');
    } else {
      tabSignUp?.classList.add('bg-white', 'text-blue-600', 'shadow-sm');
      tabSignUp?.classList.remove('text-slate-600');
      tabSignIn?.classList.remove('bg-white', 'text-blue-600', 'shadow-sm');
      tabSignIn?.classList.add('text-slate-600');

      formSignUp?.classList.remove('hidden');
      formSignIn?.classList.add('hidden');
    }
  }

  function setAuthMode(mode) {
    authMode = mode;
    const tabSignIn = document.getElementById('tabBtnSignIn');
    const tabSignUp = document.getElementById('tabBtnSignUp');
    const formSignIn = document.getElementById('formSignIn');
    const formSignUp = document.getElementById('formSignUp');

    if (mode === 'signup') {
      tabSignUp?.classList.add('bg-white', 'text-blue-600', 'shadow-sm');
      tabSignUp?.classList.remove('text-slate-600');
      tabSignIn?.classList.remove('bg-white', 'text-blue-600', 'shadow-sm');
      tabSignIn?.classList.add('text-slate-600');

      formSignUp?.classList.remove('hidden');
      formSignIn?.classList.add('hidden');
    } else {
      tabSignIn?.classList.add('bg-white', 'text-blue-600', 'shadow-sm');
      tabSignIn?.classList.remove('text-slate-600');
      tabSignUp?.classList.remove('bg-white', 'text-blue-600', 'shadow-sm');
      tabSignUp?.classList.add('text-slate-600');

      formSignIn?.classList.remove('hidden');
      formSignUp?.classList.add('hidden');
    }
  }

  function openLoginModal() {
    const modal = document.getElementById('loginModal');
    const tabsContainer = document.getElementById('authTabsContainer');
    const formSection = document.getElementById('authFormSection');
    const loggedInSection = document.getElementById('authLoggedInSection');
    const heading = document.getElementById('authModalHeading');
    const subheading = document.getElementById('authModalSubheading');

    if (state.currentUser && state.currentUser.email) {
      // User is logged in -> show account info card
      tabsContainer?.classList.add('hidden');
      formSection?.classList.add('hidden');
      loggedInSection?.classList.remove('hidden');

      if (heading) heading.textContent = 'My Account';
      if (subheading) subheading.textContent = 'Manage your session or sign out';

      const avatar = document.getElementById('activeProfileAvatar');
      const emailText = document.getElementById('activeProfileEmail');
      if (avatar) avatar.textContent = state.currentUser.email.charAt(0).toUpperCase();
      if (emailText) emailText.textContent = state.currentUser.email;
    } else {
      // User is not logged in -> show tabs & form
      tabsContainer?.classList.remove('hidden');
      formSection?.classList.remove('hidden');
      loggedInSection?.classList.add('hidden');

      if (heading) heading.textContent = 'Account Access';
      if (subheading) subheading.textContent = 'Sign in or create an account with your email and password';

      setAuthMode('signup');
    }

    modal?.classList.remove('hidden');
  }

  function closeLoginModal() {
    document.getElementById('loginModal')?.classList.add('hidden');
  }

  async function executeSignUp(email, password, confirmPassword, rememberMe = false) {
    if (!checkAuthRateLimit()) return;
    if (!email || !password || !confirmPassword) {
      showToast('Please fill in all registration fields.', 'warning');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (email.length > 254 || !emailRegex.test(email)) {
      showToast('Please enter a valid email address.', 'warning');
      return;
    }

    if (password.length < 6 || password.length > 128) {
      showToast('Password must be between 6 and 128 characters.', 'warning');
      return;
    }

    if (password !== confirmPassword) {
      showToast('Passwords do not match. Please verify.', 'warning');
      return;
    }

    const normalizedEmail = email.toLowerCase();
    const existing = state.accounts.find(a => a.email.toLowerCase() === normalizedEmail);
    if (existing) {
      showToast('An account with this email already exists. Please log in.', 'warning');
      setGateAuthMode('signin');
      setAuthMode('signin');
      const gateLoginEmail = document.getElementById('gateInputLoginEmail');
      if (gateLoginEmail) gateLoginEmail.value = normalizedEmail;
      const modalLoginEmail = document.getElementById('inputLoginEmail');
      if (modalLoginEmail) modalLoginEmail.value = normalizedEmail;
      return;
    }

    const hashed = await hashPassword(password);
    const newAccount = {
      email: normalizedEmail,
      passwordHash: hashed.passwordHash,
      passwordSalt: hashed.passwordSalt,
      hashAlgo: hashed.hashAlgo,
      createdAt: new Date().toISOString()
    };

    state.accounts.push(newAccount);
    state.currentUser = { email: newAccount.email, createdAt: newAccount.createdAt };
    clearAuthRateLimit();

    // Remember Me session handling
    if (rememberMe) {
      localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(state.currentUser));
      sessionStorage.removeItem(STORAGE_SESSION_KEY);
    } else {
      sessionStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(state.currentUser));
      localStorage.removeItem(STORAGE_SESSION_KEY);
    }

    // Load tasks for this new user (empty initial task list)
    const userEmailKey = 'taskflow_tasks_' + normalizedEmail;
    try {
      const existingTasks = localStorage.getItem(userEmailKey);
      state.tasks = existingTasks ? JSON.parse(existingTasks) : [];
    } catch (e) {
      state.tasks = [];
    }

    state.needsSkeleton = true;
    saveData();
    closeLoginModal();
    updateAuthUI();
    renderAll();
    particleCelebration.burst();
    soundSynth.playComplete();
    showToast(`Account created! Welcome, ${normalizedEmail}`, 'success');
  }

  async function executeSignIn(email, password, rememberMe = false) {
    if (!checkAuthRateLimit()) return;
    if (!email || !password) {
      showToast('Please enter both email and password.', 'warning');
      return;
    }

    const normalizedEmail = email.toLowerCase();
    const account = state.accounts.find(a => a.email.toLowerCase() === normalizedEmail);
    if (!account) {
      recordAuthFailure();
      showToast('Invalid email or password.', 'warning');
      return;
    }

    const valid = await verifyAccountPassword(account, password);
    if (!valid) {
      recordAuthFailure();
      showToast('Invalid email or password.', 'warning');
      return;
    }

    clearAuthRateLimit();
    state.currentUser = { email: account.email, createdAt: account.createdAt };

    // Remember Me session handling
    if (rememberMe) {
      localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(state.currentUser));
      sessionStorage.removeItem(STORAGE_SESSION_KEY);
    } else {
      sessionStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(state.currentUser));
      localStorage.removeItem(STORAGE_SESSION_KEY);
    }

    // Load this specific user's tasks
    const userEmailKey = 'taskflow_tasks_' + normalizedEmail;
    try {
      const existingTasks = localStorage.getItem(userEmailKey);
      state.tasks = existingTasks ? JSON.parse(existingTasks) : [];
    } catch (e) {
      state.tasks = [];
    }

    state.needsSkeleton = true;
    saveData();
    closeLoginModal();
    updateAuthUI();
    renderAll();
    soundSynth.playComplete();
    showToast(`Welcome back, ${account.email}!` + (rememberMe ? ' (Remembered)' : ''), 'success');
  }

  function executeSignOut() {
    state.currentUser = null;
    state.tasks = [];
    localStorage.removeItem(STORAGE_SESSION_KEY);
    sessionStorage.removeItem(STORAGE_SESSION_KEY);
    saveData();
    closeLoginModal();
    updateAuthUI();
    renderAll();
    showToast('Signed out successfully. Please log in to manage tasks.', 'info');
  }

  // --- Event Listeners Setup ---
  function setupEvents() {
    // 1. Live Clock & Dynamic Urgency Refresh
    setInterval(() => {
      updateLiveClock();
      if (state.currentPage === 'tasks') {
        renderAll();
      }
    }, 15000);

    // 2. SPA Navigation Buttons
    document.getElementById('navLinkTasks')?.addEventListener('click', () => navigateToPage('tasks'));
    document.getElementById('navLinkImprove')?.addEventListener('click', () => navigateToPage('improve'));
    document.getElementById('navLinkSupport')?.addEventListener('click', () => navigateToPage('support'));
    document.getElementById('navLinkPrivacy')?.addEventListener('click', () => navigateToPage('privacy'));

    document.getElementById('navLogoBtn')?.addEventListener('click', () => navigateToPage('tasks'));
    document.getElementById('navBrandText')?.addEventListener('click', () => navigateToPage('tasks'));
    document.getElementById('btnReturnToTasksFromPrivacy')?.addEventListener('click', () => navigateToPage('tasks'));

    // Mobile nav bar clicks
    document.querySelectorAll('.nav-page-btn[data-page]').forEach(btn => {
      btn.addEventListener('click', () => {
        navigateToPage(btn.dataset.page);
      });
    });


    // 4. Sound Toggle
    document.getElementById('btnToggleSound')?.addEventListener('click', () => {
      state.soundEnabled = !state.soundEnabled;
      applyTheme();
      saveData();
      if (state.soundEnabled) {
        soundSynth.playComplete();
        showToast('Sound feedback enabled', 'info');
      } else {
        showToast('Sound muted', 'info');
      }
    });

    // 5. Origin-Aware Data Menu Dropdown
    const dataBtn = document.getElementById('btnDataMenu');
    const dataMenu = document.getElementById('dataMenuDropdown');
    dataBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      dataMenu?.classList.toggle('is-open');
    });
    window.addEventListener('click', () => {
      dataMenu?.classList.remove('is-open');
    });
    dataMenu?.addEventListener('click', (e) => {
      e.stopPropagation();
    });

    // Export JSON
    document.getElementById('btnExportJson')?.addEventListener('click', () => {
      if (!state.currentUser) {
        showToast('Please create an account or log in first to export tasks.', 'warning');
        openLoginModal();
        return;
      }
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state.tasks, null, 2));
      const a = document.createElement('a');
      a.setAttribute('href', dataStr);
      a.setAttribute('download', `taskflow-backup-${getTodayDateString()}.json`);
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast('Tasks backup downloaded!', 'success');
    });

    // Import JSON (strictly validated & sanitized against XSS / prototype pollution)
    document.getElementById('inputImportJson')?.addEventListener('change', (e) => {
      if (!state.currentUser) {
        showToast('Please create an account or log in first to import tasks.', 'warning');
        openLoginModal();
        e.target.value = '';
        return;
      }
      const file = e.target.files[0];
      if (!file) return;
      if (file.size > 5 * 1024 * 1024) {
        showToast('Backup file is too large (max 5 MB).', 'warning');
        e.target.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const parsed = JSON.parse(evt.target.result);
          if (Array.isArray(parsed)) {
            const sanitized = parsed.slice(0, 2000).map(sanitizeImportedTask).filter(Boolean);
            state.tasks = sanitized;
            state.needsSkeleton = true;
            saveData();
            renderAll();
            showToast(`Restored ${sanitized.length} validated task(s)!`, 'success');
          } else {
            showToast('Invalid backup file format.', 'warning');
          }
        } catch (err) {
          showToast('Failed to parse JSON file.', 'warning');
        }
        e.target.value = '';
      };
      reader.readAsText(file);
    });

    // Reload Sample Tasks
    document.getElementById('btnLoadSamples')?.addEventListener('click', () => {
      if (!state.currentUser) {
        showToast('Please create an account or log in first.', 'warning');
        openLoginModal();
        return;
      }
      if (confirm('Reload sample tasks?')) {
        state.tasks = [...getSampleTasks(), ...state.tasks];
        saveData();
        renderAll();
        showToast('Sample tasks loaded!', 'success');
      }
    });

    // Delete All Tasks (Hold-to-Confirm)
    bindHoldToDelete(document.getElementById('btnClearAll'), () => {
      if (!state.currentUser) {
        showToast('Please create an account or log in first.', 'warning');
        openLoginModal();
        return;
      }
      state.tasks = [];
      saveData();
      renderAll();
      dataMenu?.classList.remove('is-open');
      showToast('All tasks cleared.', 'info');
    }, 850);

    // 6. On-Page Auth Gate (Welcome Screen) Events
    document.getElementById('gateTabBtnSignUp')?.addEventListener('click', () => setGateAuthMode('signup'));
    document.getElementById('gateTabBtnSignIn')?.addEventListener('click', () => setGateAuthMode('signin'));
    document.getElementById('gateLinkSwitchToSignIn')?.addEventListener('click', () => setGateAuthMode('signin'));
    document.getElementById('gateLinkSwitchToSignUp')?.addEventListener('click', () => setGateAuthMode('signup'));

    document.getElementById('gateFormSignUp')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('gateInputRegisterEmail')?.value.trim();
      const password = document.getElementById('gateInputRegisterPassword')?.value;
      const confirmPassword = document.getElementById('gateInputRegisterConfirmPassword')?.value;
      const remember = !!document.getElementById('gateRememberMeSignUp')?.checked;
      executeSignUp(email, password, confirmPassword, remember);
    });

    document.getElementById('gateFormSignIn')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('gateInputLoginEmail')?.value.trim();
      const password = document.getElementById('gateInputLoginPassword')?.value;
      const remember = !!document.getElementById('gateRememberMeSignIn')?.checked;
      executeSignIn(email, password, remember);
    });

    // Modal Authentication Events
    document.getElementById('btnUserProfile')?.addEventListener('click', openLoginModal);
    document.getElementById('btnCloseLoginModal')?.addEventListener('click', closeLoginModal);
    document.getElementById('tabBtnSignIn')?.addEventListener('click', () => setAuthMode('signin'));
    document.getElementById('tabBtnSignUp')?.addEventListener('click', () => setAuthMode('signup'));
    document.getElementById('linkSwitchToSignUp')?.addEventListener('click', () => setAuthMode('signup'));
    document.getElementById('linkSwitchToSignIn')?.addEventListener('click', () => setAuthMode('signin'));

    document.getElementById('formSignIn')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('inputLoginEmail')?.value.trim();
      const password = document.getElementById('inputLoginPassword')?.value;
      const remember = !!document.getElementById('modalRememberMeSignIn')?.checked;
      executeSignIn(email, password, remember);
    });

    document.getElementById('formSignUp')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('inputRegisterEmail')?.value.trim();
      const password = document.getElementById('inputRegisterPassword')?.value;
      const confirmPassword = document.getElementById('inputRegisterConfirmPassword')?.value;
      const remember = !!document.getElementById('modalRememberMeSignUp')?.checked;
      executeSignUp(email, password, confirmPassword, remember);
    });

    document.getElementById('btnLogoutSession')?.addEventListener('click', executeSignOut);

    // 7. Task View Tabs (triggers Skeleton Handoff + Sliding Pill Glide)
    document.getElementById('tabUrgency')?.addEventListener('click', () => {
      state.activeTab = 'urgency';
      state.needsSkeleton = true;
      renderAll();
    });
    document.getElementById('tabToday')?.addEventListener('click', () => {
      state.activeTab = 'today';
      state.selectedDate = getTodayDateString();
      state.needsSkeleton = true;
      renderAll();
    });
    document.getElementById('tabDailyRoutines')?.addEventListener('click', () => {
      state.activeTab = 'daily';
      state.needsSkeleton = true;
      renderAll();
    });
    document.getElementById('tabWeekly')?.addEventListener('click', () => {
      state.activeTab = 'weekly';
      state.needsSkeleton = true;
      renderAll();
    });
    document.querySelectorAll('.weekly-filter-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        state.selectedWeeklyDay = pill.dataset.weeklyDay || 'ALL';
        state.needsSkeleton = true;
        renderAll();
      });
    });
    document.getElementById('tabAllTasks')?.addEventListener('click', () => {
      state.activeTab = 'all';
      state.needsSkeleton = true;
      renderAll();
    });

    // 8. Expanding Search & Filters
    const searchWrap = document.getElementById('searchExpandWrap');
    const searchBtn = document.getElementById('btnSearchExpand');
    const searchInput = document.getElementById('searchInput');
    searchBtn?.addEventListener('click', () => {
      searchWrap?.classList.add('is-expanded');
      searchInput?.focus();
    });
    searchInput?.addEventListener('focus', () => {
      searchWrap?.classList.add('is-expanded');
    });
    searchInput?.addEventListener('blur', () => {
      if (!searchInput.value.trim()) {
        searchWrap?.classList.remove('is-expanded');
      }
    });
    searchInput?.addEventListener('input', (e) => {
      state.searchQuery = e.target.value.trim();
      renderAll();
    });

    document.getElementById('filterCategory')?.addEventListener('change', (e) => {
      state.filterCategory = e.target.value;
      renderAll();
    });

    // 9. Task Modal Triggers (Protected)
    document.getElementById('btnOpenNewTaskModal')?.addEventListener('click', () => {
      if (!state.currentUser) {
        showToast('Please create an account or log in first to create tasks.', 'warning');
        if (state.currentPage !== 'tasks') {
          navigateToPage('tasks');
        }
        setGateAuthMode('signup');
        document.getElementById('gateInputRegisterEmail')?.focus();
        return;
      }
      openTaskModal();
    });

    document.getElementById('btnQuickCreateTaskBanner')?.addEventListener('click', () => {
      if (!state.currentUser) {
        showToast('Please create an account or log in first to create tasks.', 'warning');
        openLoginModal();
        return;
      }
      openTaskModal();
    });
    document.getElementById('btnCloseModal')?.addEventListener('click', closeTaskModal);
    document.getElementById('btnCancelModal')?.addEventListener('click', closeTaskModal);
    document.getElementById('taskModalForm')?.addEventListener('submit', handleSaveTask);

    // Repeat schedule mode selector (Dates / Daily / Weekly)
    document.querySelectorAll('.repeat-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.repeat || 'none';
        state.modalRepeatMode = nextMode;
        if (nextMode === 'weekly' && state.modalWeeklyDays.length === 0) {
          state.modalWeeklyDays = [new Date().getDay()];
        }
        updateModalRepeatUI();
      });
    });

    // Weekly day toggle buttons
    document.querySelectorAll('.weekly-day-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const dayNum = Number(btn.dataset.day);
        if (state.modalWeeklyDays.includes(dayNum)) {
          state.modalWeeklyDays = state.modalWeeklyDays.filter(d => d !== dayNum);
        } else {
          state.modalWeeklyDays = normalizeWeeklyDays([...state.modalWeeklyDays, dayNum]);
        }
        renderModalWeeklyDays();
      });
    });

    // Weekly quick presets
    document.getElementById('btnWeeklyPresetWeekdays')?.addEventListener('click', () => {
      state.modalWeeklyDays = [1, 2, 3, 4, 5];
      renderModalWeeklyDays();
    });
    document.getElementById('btnWeeklyPresetWeekend')?.addEventListener('click', () => {
      state.modalWeeklyDays = [0, 6];
      renderModalWeeklyDays();
    });
    document.getElementById('btnWeeklyPresetClear')?.addEventListener('click', () => {
      state.modalWeeklyDays = [];
      renderModalWeeklyDays();
    });
    document.getElementById('modalWeeklyTimeInput')?.addEventListener('input', updateModalWeeklySummary);
    document.getElementById('modalWeeklyTimeInput')?.addEventListener('change', updateModalWeeklySummary);

    document.getElementById('btnAddScheduleRow')?.addEventListener('click', () => {
      state.modalSchedules.push({
        id: 'sch_' + Date.now() + Math.random().toString(36).substring(2, 6),
        date: getOffsetDateString(state.modalSchedules.length),
        time: '14:00',
        completed: false
      });
      renderModalSchedules();
    });

    // Subtasks add
    const subInput = document.getElementById('modalAddSubtaskInput');
    const subAddBtn = document.getElementById('modalBtnAddSubtask');
    const addSubtaskStep = () => {
      const val = subInput.value.trim();
      if (!val) return;
      state.modalSubtasks.push({
        id: 'sub_' + Date.now() + Math.random().toString(36).substring(2, 6),
        title: val,
        done: false
      });
      subInput.value = '';
      renderModalSubtasks();
    };

    subAddBtn?.addEventListener('click', addSubtaskStep);
    subInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addSubtaskStep();
      }
    });

    // 10. Completed Section
    document.getElementById('btnToggleCompletedSection')?.addEventListener('click', () => {
      state.completedSectionCollapsed = !state.completedSectionCollapsed;
      renderAll();
    });

    document.getElementById('btnClearCompleted')?.addEventListener('click', () => {
      if (!state.currentUser) return;
      if (confirm('Clear completed tasks?')) {
        const todayStr = getTodayDateString();
        state.tasks = state.tasks.filter(t => {
          if (t.isDaily || t.isWeekly) {
            if (Array.isArray(t.completedDates) && t.completedDates.includes(todayStr)) {
              if (!Array.isArray(t.hiddenCompletedDates)) t.hiddenCompletedDates = [];
              if (!t.hiddenCompletedDates.includes(todayStr)) t.hiddenCompletedDates.push(todayStr);
            }
            return true;
          }
          if (t.schedules && t.schedules.length > 0) {
            t.schedules = t.schedules.filter(s => !s.completed);
            return t.schedules.length > 0;
          }
          return !t.completed;
        });
        saveData();
        renderAll();
        showToast('Completed tasks cleared.', 'info');
      }
    });

    // 11. Simple Suggestion Bar (Improve TaskFlow)
    document.getElementById('btnSubmitSuggestionSimple')?.addEventListener('click', handleSubmitSuggestionSimple);
    document.getElementById('btnWriteAnotherSuggestion')?.addEventListener('click', handleWriteAnotherSuggestion);

    // 12. Support & Help (Send Problem to harshjhahjh2008@gmail.com)
    document.getElementById('btnSendSupportProblem')?.addEventListener('click', handleSendSupportProblem);
  }

  // --- Intro Logo Reveal Splash Controller (FLIP Fly & Dock into Header) ---
  function initSplashReveal() {
    const splash = document.getElementById('appSplashScreen');
    if (!splash) return;

    const splashLogo = document.getElementById('splashLogoBadge');
    const splashWord = document.getElementById('splashWordmark');
    const headerLogo = document.getElementById('navLogoBtn');
    const headerWord = document.getElementById('navBrandText');

    // Keep real header logo hidden while splash flies in so there is zero double-vision
    headerLogo?.classList.add('header-logo-waiting');
    headerWord?.classList.add('header-logo-waiting');

    let flying = false;
    let cleaned = false;

    const finishDock = () => {
      if (cleaned) return;
      cleaned = true;
      headerLogo?.classList.remove('header-logo-waiting');
      headerWord?.classList.remove('header-logo-waiting');
      headerLogo?.classList.add('header-logo-docked');
      headerWord?.classList.add('header-logo-docked');
      splash.remove();
    };

    const flyToHeader = () => {
      if (flying) return;
      flying = true;

      if (prefersReducedMotion() || !splashLogo || !headerLogo) {
        splash.classList.add('splash-docking');
        setTimeout(finishDock, 180);
        return;
      }

      // 1. Measure current splash positions and target header positions
      const fromLogo = splashLogo.getBoundingClientRect();
      const toLogo = headerLogo.getBoundingClientRect();

      const fromWord = splashWord ? splashWord.getBoundingClientRect() : null;
      const toWord = headerWord ? headerWord.getBoundingClientRect() : null;

      // 2. Pin both elements with fixed coordinates so CSS animations stop fighting transform
      splashLogo.style.position = 'fixed';
      splashLogo.style.left = `${fromLogo.left}px`;
      splashLogo.style.top = `${fromLogo.top}px`;
      splashLogo.style.width = `${fromLogo.width}px`;
      splashLogo.style.height = `${fromLogo.height}px`;
      splashLogo.style.margin = '0';
      splashLogo.style.zIndex = '10001';
      splashLogo.style.opacity = '1';
      splashLogo.style.transform = 'translate(0px, 0px) scale(1)';
      splashLogo.classList.add('is-flying');

      if (splashWord && fromWord && toWord && toWord.width > 0) {
        splashWord.style.position = 'fixed';
        splashWord.style.left = `${fromWord.left}px`;
        splashWord.style.top = `${fromWord.top}px`;
        splashWord.style.margin = '0';
        splashWord.style.zIndex = '10001';
        splashWord.style.transform = 'translate(0px, 0px) scale(1)';
        splashWord.style.opacity = '1';
        splashWord.classList.add('is-flying');
      }

      // Force layout before kicking off transitions
      void splashLogo.offsetWidth;

      // 3. Open the cream backdrop via radial iris & glide logo + wordmark straight into the header
      splash.classList.add('splash-docking');

      if (toLogo.width > 0) {
        const dxLogo = toLogo.left - fromLogo.left;
        const dyLogo = toLogo.top - fromLogo.top;
        const scaleLogo = toLogo.width / fromLogo.width;
        splashLogo.style.transform = `translate(${dxLogo}px, ${dyLogo}px) scale(${scaleLogo})`;
        // Match header rounded-xl (12px) after scaling down
        splashLogo.style.borderRadius = `${Math.round(12 / scaleLogo)}px`;
        splashLogo.style.boxShadow = '0 4px 12px rgba(53, 94, 75, 0.22)';
      }

      if (splashWord && fromWord && toWord && toWord.width > 0) {
        const dxWord = toWord.left - fromWord.left;
        const dyWord = toWord.top - fromWord.top + (toWord.height - fromWord.height * (toWord.height / fromWord.height)) / 2;
        const scaleWord = toWord.height / fromWord.height;
        splashWord.style.transform = `translate(${dxWord}px, ${dyWord}px) scale(${scaleWord})`;
        splashWord.style.letterSpacing = '-0.025em';
      }

      // Cross-fade real header logo & wordmark in right as the flying elements dock
      setTimeout(() => {
        if (splashWord) splashWord.style.opacity = '0';
        headerWord?.classList.remove('header-logo-waiting');
        headerWord?.classList.add('header-logo-docked');
      }, 820);

      setTimeout(() => {
        if (splashLogo) splashLogo.style.opacity = '0';
        headerLogo?.classList.remove('header-logo-waiting');
        headerLogo?.classList.add('header-logo-docked');
      }, 1050);

      // 4. Remove overlay cleanly after the slow cream backdrop iris finishes opening
      setTimeout(finishDock, 1780);
    };

    const delayMs = prefersReducedMotion() ? 220 : 1950;
    const timer = setTimeout(flyToHeader, delayMs);

    splash.addEventListener('click', () => {
      clearTimeout(timer);
      flyToHeader();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !flying) {
        clearTimeout(timer);
        flyToHeader();
      }
    }, { once: true });
  }

  // --- Bootstrap Initialization ---
  function init() {
    initSplashReveal();
    loadData();
    particleCelebration.init();
    setupEvents();
    bindMagneticButtons();
    applyTheme();
    updateAuthUI();
    navigateToPage('tasks');

    // Keep sliding pills aligned on window resize
    window.addEventListener('resize', () => {
      const activeNav = document.querySelector('#mainNavTrack .nav-page-btn.active');
      if (activeNav) moveSlidingPill('mainNavTrack', '.nav-glide-pill', activeNav, 'is-gliding');
      const activeTab = document.querySelector('#viewTabsTrack .tab-btn.active');
      if (activeTab) moveSlidingPill('viewTabsTrack', '.tab-glide-pill', activeTab, 'is-gliding');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

