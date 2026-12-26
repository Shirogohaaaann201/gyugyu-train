(() => {
  'use strict';

  const COLS = 5;
  const ROWS = 6;
  const MOVES_PER_STATION = 8;
  const STATIONS_PER_LAP = 5;
  const BAG_INITIAL_TTL = 4;
  const BAGS_PER_PERSON_LIMIT = 2;
  const IS_LOCAL_DEV =
    window.location.protocol === 'file:' ||
    /^(localhost|127\.0\.0\.1|\[\:\:1\])$/.test(window.location.hostname);
  const IS_PRODUCTION = !IS_LOCAL_DEV; // ローカル確認時は誤クリック防止でダミー枠を表示
  const ADMAX_PC_ID = '623cda47ca6f0497edc0f6fc345d5073';
  const ADMAX_SP_ID = 'e7b2139ba69224333941bf3142cef46c';
  const STORAGE_KEY = 'densha_endless_2048_v1';

  function getMaxBags(count) {
    return (count || 1) * BAGS_PER_PERSON_LIMIT;
  }

  const COLOR_LABELS = {
    red: '赤',
    blue: '青',
    green: '緑',
    yellow: '黄',
  };

  const DOOR_SLOTS = [
    { edge: 'top', col: 1 },
    { edge: 'top', col: 3 },
    { edge: 'bottom', col: 1 },
    { edge: 'bottom', col: 3 },
  ];

  const SVG_SOUND_ON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.2a9 9 0 0 1 0 13.6"/></svg>';
  const SVG_SOUND_OFF =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5Z"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
  const SVG_LOCK =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

  const PAX_PALETTE = {
    red: { top: '#f87171', main: '#ef4444', dark: '#b91c1c' },
    blue: { top: '#60a5fa', main: '#2563eb', dark: '#1d4ed8' },
    green: { top: '#34d399', main: '#10b981', dark: '#047857' },
    yellow: { top: '#fef08a', main: '#eab308', dark: '#a16207' },
  };

  function createKokeshiSvg(color, seated = false) {
    const p = PAX_PALETTE[color] || PAX_PALETTE.blue;
    if (seated) {
      const bodyPath =
        'M16 50 C14 40 16 32 23 30 L41 30 C48 32 50 40 48 50 C48 53 45 54 41 54 L23 54 C19 54 16 53 16 50 Z';
      return (
        `<svg class="kokeshi-svg is-seated" viewBox="0 0 64 64" aria-hidden="true">` +
        `<ellipse cx="32" cy="56" rx="18" ry="4" fill="rgba(15,23,42,0.28)"/>` +
        `<g fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round">` +
        `<ellipse cx="25" cy="54" rx="4.6" ry="2.8"/>` +
        `<ellipse cx="39" cy="54" rx="4.6" ry="2.8"/>` +
        `<path d="${bodyPath}"/>` +
        `<circle cx="32" cy="21" r="12.5"/>` +
        `</g>` +
        `<ellipse cx="25" cy="54" rx="4.4" ry="2.6" fill="#334155"/>` +
        `<ellipse cx="39" cy="54" rx="4.4" ry="2.6" fill="#334155"/>` +
        `<path d="${bodyPath}" fill="${p.main}" stroke="rgba(15,23,42,0.2)" stroke-width="1.2"/>` +
        `<path d="M19 37 C22 33 27 31 32 31 C37 31 42 33 45 37 C40 35 24 35 19 37 Z" fill="${p.top}" opacity="0.45"/>` +
        `<path d="M17.5 48 L46.5 48 C46.5 52 44 53.5 40 53.5 L24 53.5 C20 53.5 17.5 52 17.5 48 Z" fill="${p.dark}" opacity="0.42"/>` +
        `<path d="M27.5 30.5 L32 36 L36.5 30.5" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<circle cx="32" cy="21" r="12.5" fill="#fde0c2" stroke="rgba(71,44,24,0.28)" stroke-width="1.2"/>` +
        `<path d="M19.6 20 A12.5 12.5 0 0 1 44.4 20 C42 15 37.5 13 32 13 C26.5 13 22 15 19.6 20 Z" fill="#27221f"/>` +
        `<circle cx="27.6" cy="23.2" r="1.6" fill="#27221f"/>` +
        `<circle cx="36.4" cy="23.2" r="1.6" fill="#27221f"/>` +
        `<ellipse cx="24.3" cy="25.6" rx="2.1" ry="1.2" fill="#f87171" opacity="0.32"/>` +
        `<ellipse cx="39.7" cy="25.6" rx="2.1" ry="1.2" fill="#f87171" opacity="0.32"/>` +
        `</svg>`
      );
    }

    const bodyPath =
      'M17 53 C15 41 17 31 24 28 L40 28 C47 31 49 41 47 53 C47 56.5 44 58 40 58 L24 58 C20 58 17 56.5 17 53 Z';
    return (
      `<svg class="kokeshi-svg is-standing" viewBox="0 0 64 64" aria-hidden="true">` +
      `<ellipse cx="32" cy="58.5" rx="16.5" ry="3.8" fill="rgba(15,23,42,0.22)"/>` +
      `<g fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round">` +
      `<path d="${bodyPath}"/>` +
      `<circle cx="32" cy="19" r="13"/>` +
      `</g>` +
      `<path d="${bodyPath}" fill="${p.main}" stroke="rgba(15,23,42,0.2)" stroke-width="1.2"/>` +
      `<path d="M20 35 C23 31 27.5 29.5 32 29.5 C36.5 29.5 41 31 44 35 C39 33 25 33 20 35 Z" fill="${p.top}" opacity="0.48"/>` +
      `<path d="M18 52 L46 52 C46 56 43.5 57.5 39.5 57.5 L24.5 57.5 C20.5 57.5 18 56 18 52 Z" fill="${p.dark}" opacity="0.38"/>` +
      `<path d="M27.5 29 L32 35.5 L36.5 29" fill="none" stroke="rgba(255,255,255,0.68)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<circle cx="32" cy="19" r="13" fill="#fde0c2" stroke="rgba(71,44,24,0.28)" stroke-width="1.2"/>` +
      `<path d="M19.1 18 A13 13 0 0 1 44.9 18 C42.4 13 37.8 11 32 11 C26.2 11 21.6 13 19.1 18 Z" fill="#27221f"/>` +
      `<circle cx="27.5" cy="21.6" r="1.65" fill="#27221f"/>` +
      `<circle cx="36.5" cy="21.6" r="1.65" fill="#27221f"/>` +
      `<ellipse cx="24" cy="24.2" rx="2.2" ry="1.25" fill="#f87171" opacity="0.32"/>` +
      `<ellipse cx="40" cy="24.2" rx="2.2" ry="1.25" fill="#f87171" opacity="0.32"/>` +
      `</svg>`
    );
  }

  // DOM 参照
  const els = {
    stationPill: document.getElementById('station-pill'),
    stationTag: document.getElementById('station-tag'),
    stationNext: document.getElementById('station-next'),
    scoreVal: document.getElementById('score-val'),
    bestVal: document.getElementById('best-val'),
    exitedChip: document.getElementById('exited-chip'),
    lineSign: document.getElementById('train-line-sign'),
    signClosedBadge: document.getElementById('sign-closed-badge'),
    signClosedDot: document.getElementById('sign-closed-dot'),
    signClosedText: document.getElementById('sign-closed-text'),
    trainViewport: document.getElementById('game-board'),
    trainCar: document.getElementById('train-car'),
    topDoorBar: document.getElementById('top-door-bar'),
    bottomDoorBar: document.getElementById('bottom-door-bar'),
    carGridWrap: document.getElementById('car-grid-wrap'),
    floorGrid: document.getElementById('floor-grid'),
    benchLayer: document.getElementById('bench-layer'),
    pieceLayer: document.getElementById('piece-layer'),
    fxLayer: document.getElementById('fx-layer'),
    btnHelp: document.getElementById('btn-help'),
    btnReset: document.getElementById('btn-reset'),
    btnSound: document.getElementById('btn-sound'),
    soundIcon: document.getElementById('sound-icon'),
    startOverlay: document.getElementById('start-overlay'),
    startBestVal: document.getElementById('start-best-val'),
    btnStart: document.getElementById('btn-start'),
    btnStartRanking: document.getElementById('btn-start-ranking'),
    btnStartHelp: document.getElementById('btn-start-help'),
    resultModal: document.getElementById('result-modal'),
    modalBadge: document.getElementById('modal-badge'),
    modalTitle: document.getElementById('modal-title'),
    resultScoreBig: document.getElementById('result-score-big'),
    resultRankPreview: document.getElementById('result-rank-preview'),
    resStationVal: document.getElementById('res-station-val'),
    resStationSub: document.getElementById('res-station-sub'),
    resExitedVal: document.getElementById('res-exited-val'),
    resBagsVal: document.getElementById('res-bags-val'),
    rankingSubmitBox: document.getElementById('ranking-submit-box'),
    rankingNameInput: document.getElementById('ranking-name-input'),
    btnSubmitRanking: document.getElementById('btn-submit-ranking'),
    rankingSubmitStatus: document.getElementById('ranking-submit-status'),
    modalActions: document.getElementById('modal-actions'),
    rankingModal: document.getElementById('ranking-modal'),
    btnCloseRanking: document.getElementById('btn-close-ranking'),
    btnRankCurrent: document.getElementById('btn-rank-current'),
    btnRankPrev: document.getElementById('btn-rank-prev'),
    rankingPeriod: document.getElementById('ranking-period'),
    rankingList: document.getElementById('ranking-list'),
    rankingMeBar: document.getElementById('ranking-me-bar'),
    helpModal: document.getElementById('help-modal'),
    helpViewport: document.getElementById('help-viewport'),
    helpTrack: document.getElementById('help-track'),
    helpDots: document.getElementById('help-dots'),
    btnHelpPrev: document.getElementById('btn-help-prev'),
    btnHelpNext: document.getElementById('btn-help-next'),
    btnCloseHelp: document.getElementById('btn-close-help'),
    btnPrivacy: document.getElementById('btn-privacy'),
    privacyModal: document.getElementById('privacy-modal'),
    btnClosePrivacy: document.getElementById('btn-close-privacy'),
    adContainer: document.getElementById('ad-container'),
    adPlaceholder: document.getElementById('ad-placeholder'),
    adContainerPc: document.getElementById('ad-container-pc'),
    adPlaceholderPc: document.getElementById('ad-placeholder-pc'),
    stationTransit: document.getElementById('station-transit'),
    transitCard: document.getElementById('transit-card'),
    transitEyebrow: document.getElementById('transit-eyebrow'),
    transitName: document.getElementById('transit-name'),
    transitSub: document.getElementById('transit-sub'),
    joltFlash: document.getElementById('jolt-flash'),
    joltFlashArrow: document.getElementById('jolt-flash-arrow'),
    joltFlashLabel: document.getElementById('jolt-flash-label'),
    feverFlash: document.getElementById('fever-flash'),
    feverEyebrow: document.getElementById('fever-eyebrow'),
    feverTitle: document.getElementById('fever-title'),
    feverPts: document.getElementById('fever-pts'),
    feverSub: document.getElementById('fever-sub'),
  };

  // ================= サウンドエンジン =================
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    tone(f0, f1, dur, type = 'sine', vol = 0.1, delaySec = 0) {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime + delaySec;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, now);
      if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    whoosh() { this.tone(210, 350, 0.11, 'triangle', 0.07); }
    bump() { this.tone(130, 82, 0.09, 'triangle', 0.09); }
    merge() { this.tone(440, 660, 0.12, 'sine', 0.09); }
    seat() { this.tone(523.25, 659.25, 0.13, 'sine', 0.085); }
    exitDoor() { this.tone(587.33, 880.0, 0.14, 'sine', 0.1); }
    expireWarn() { this.tone(240, 175, 0.16, 'sawtooth', 0.055); }
    tap() { this.tone(420, 340, 0.05, 'sine', 0.055); }

    mergeCombo(step = 0, big = false) {
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
      const f = scale[Math.min(step, scale.length - 1)];
      this.tone(f * 0.9, f * 1.15, 0.13, 'sine', big ? 0.11 : 0.09);
      if (big) this.tone(f * 1.5, f * 1.5, 0.18, 'triangle', 0.07, 0.035);
    }

    joltWarn() {
      this.tone(330, 290, 0.08, 'sawtooth', 0.055, 0);
      this.tone(280, 220, 0.09, 'sawtooth', 0.055, 0.08);
    }

    jolt() {
      this.tone(190, 72, 0.2, 'sawtooth', 0.095, 0);
      this.tone(125, 58, 0.22, 'triangle', 0.11, 0.05);
    }

    lapUp() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.tone(f, f, 0.18, 'triangle', 0.09, i * 0.065);
      });
    }

    benchClear4() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.tone(f, f * 1.05, 0.15, 'sine', 0.1, i * 0.06);
      });
    }

    jackpot() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      notes.forEach((f, i) => {
        this.tone(f, f * 1.03, 0.24, 'triangle', 0.11, i * 0.055);
      });
      this.tone(1046.5, 1046.5, 0.45, 'sine', 0.09, 0.34);
      this.tone(1567.98, 2093.0, 0.42, 'sine', 0.08, 0.38);
    }

    stationBell() {
      this.tone(659.25, 659.25, 0.12, 'triangle', 0.08, 0);
      this.tone(783.99, 783.99, 0.16, 'triangle', 0.08, 0.09);
      this.tone(1046.5, 1046.5, 0.2, 'sine', 0.07, 0.18);
    }

    gameOver() {
      this.tone(329.63, 277.18, 0.18, 'triangle', 0.1, 0);
      this.tone(261.63, 207.65, 0.28, 'triangle', 0.1, 0.16);
    }
  }

  const sfx = new SoundFX();

  // ================= 状態管理 =================
  const save = loadSave();
  let cellSize = 58;
  let state = null;
  let isAnimating = false;
  let isGameOver = false;
  let hasStarted = false;
  let runToken = 0;
  let runStartBest = save.bestScore;
  let currentRunId = generatePlayerId();
  let runSubmitted = false;
  let runSubmittedRank = null;
  let activeRankingWeek = 'current';
  let rankingFetchSeq = 0;
  let resultPreviewSeq = 0;
  let resetConfirmTimer = null;
  let helpSlideIdx = 0;
  let helpSlideCount = 0;
  let helpPointer = null;
  let nextUid = 1;
  let activePointer = null;

  function generatePlayerId() {
    try {
      if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
      }
    } catch (_) {
      // ignore non-secure context
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
      const r = (Math.random() * 16) | 0;
      const v = ch === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function generatePlayerName() {
    const num = Math.floor(1000 + Math.random() * 9000);
    return `通勤客#${num}`;
  }

  function loadSave() {
    const fallback = {
      bestScore: 0,
      muted: false,
      playerId: generatePlayerId(),
      playerName: generatePlayerName(),
      rankingName: '',
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        const restored = {
          bestScore: Number(p.bestScore) || 0,
          muted: Boolean(p.muted),
          playerId: typeof p.playerId === 'string' && p.playerId ? p.playerId : fallback.playerId,
          playerName: typeof p.playerName === 'string' && p.playerName ? p.playerName : fallback.playerName,
          rankingName: typeof p.rankingName === 'string' ? [...p.rankingName].slice(0, 12).join('') : '',
        };
        if (!p.playerId || !p.playerName) {
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(restored));
          } catch (_) {
            // ignore
          }
        }
        return restored;
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fallback));
    } catch (_) {
      // WebView等でストレージ利用不可時はメモリ上の仮IDのまま続行
    }
    return fallback;
  }

  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (_) {
      // ignore
    }
  }

  function delay(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  function cloneState(src) {
    return {
      leftBench: src.leftBench.map((c) => (c ? { ...c } : null)),
      rightBench: src.rightBench.map((c) => (c ? { ...c } : null)),
      pieces: src.pieces.map((p) => ({ ...p, pos: [p.pos[0], p.pos[1]] })),
      moves: src.moves,
      score: src.score,
      exitedCount: src.exitedCount,
      clearedBags: src.clearedBags || 0,
      runSeed: src.runSeed || 1,
    };
  }

  function getStationNumber(moves = state.moves) {
    return Math.floor(moves / MOVES_PER_STATION) + 1;
  }

  function getLapInfo(stationNum = getStationNumber()) {
    const lap = Math.floor((stationNum - 1) / STATIONS_PER_LAP) + 1;
    const stInLap = ((stationNum - 1) % STATIONS_PER_LAP) + 1;
    return { lap, stInLap };
  }

  function getStationLabel(stationNum) {
    const { lap, stInLap } = getLapInfo(stationNum);
    return `L${lap} · ${stInLap}/${STATIONS_PER_LAP}`;
  }

  function seededRand(seed) {
    let x = (seed >>> 0) || 1;
    return () => {
      x = (x * 1664525 + 1013904223) >>> 0;
      return x / 4294967296;
    };
  }

  function getClosedColorForStation(stationNum, runSeed) {
    // LAP 3以降（ST.11〜）の偶数駅のみ1色閉鎖（奇数駅は全色開放）
    const { lap } = getLapInfo(stationNum);
    if (lap < 3 || stationNum % 2 !== 0) return null;
    const pool = ['red', 'blue', 'green', 'yellow'];
    const rng = seededRand(runSeed * 7919 + stationNum * 104729 + 31);
    const pick = pool[Math.floor(rng() * pool.length)];
    if (stationNum >= 14) {
      const pr = seededRand(runSeed * 7919 + (stationNum - 2) * 104729 + 31);
      const prevPick = pool[Math.floor(pr() * pool.length)];
      if (pick === prevPick) return pool[(pool.indexOf(pick) + 1) % pool.length];
    }
    return pick;
  }

  function planStationJolts(stationNum, runSeed) {
    const { lap, stInLap } = getLapInfo(stationNum);
    // LAP 3以降の駅移動時（新LAP突入駅は除く）に急カーブ／急加減速を抽選
    if (lap < 3 || stInLap === 1) return [];
    const rng = seededRand(runSeed * 4211 + stationNum * 8191 + 17);
    if (rng() >= 0.55) return [];
    const dirs = [
      { dx: -1, dy: 0, label: '急カーブ ←', arrow: '←', banner: '急カーブ！', cls: 'is-jolt-left' },
      { dx: 1, dy: 0, label: '急カーブ →', arrow: '→', banner: '急カーブ！', cls: 'is-jolt-right' },
      { dx: 0, dy: -1, label: '急ブレーキ ↑', arrow: '↑', banner: '急ブレーキ！', cls: 'is-jolt-up' },
      { dx: 0, dy: 1, label: '急加速 ↓', arrow: '↓', banner: '急加速！', cls: 'is-jolt-down' },
    ];
    const count = lap >= 4 && rng() < 0.4 ? 2 : 1;
    const picks = [];
    for (let i = 0; i < count; i++) {
      picks.push(dirs[Math.floor(rng() * dirs.length)]);
    }
    return picks;
  }

  function getUnlockedConfig(stationNum, runSeed = state?.runSeed || 1) {
    const { lap } = getLapInfo(stationNum);
    const colors = ['red', 'blue'];
    if (stationNum >= 3) colors.push('green');
    if (stationNum >= 5) colors.push('yellow');

    // LAP 1（ST.1〜5）は要素解放＆固定配置
    if (lap === 1) {
      const doors = DOOR_SLOTS.slice(0, colors.length).map((slot, idx) => ({
        ...slot,
        color: colors[idx],
      }));
      return { colors, doors, closedColor: null, closedSlots: [], shuffled: false, lap };
    }

    const rng = seededRand(runSeed * 7919 + stationNum * 104729);
    const shuffledColors = [...colors];
    for (let i = shuffledColors.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [shuffledColors[i], shuffledColors[j]] = [shuffledColors[j], shuffledColors[i]];
    }

    const closedColor = getClosedColorForStation(stationNum, runSeed);
    const doors = [];
    const closedSlots = [];
    DOOR_SLOTS.forEach((slot, idx) => {
      const col = shuffledColors[idx];
      if (col === closedColor) {
        closedSlots.push({ ...slot, color: col });
      } else {
        doors.push({ ...slot, color: col });
      }
    });

    return { colors, doors, closedColor, closedSlots, shuffled: true, lap };
  }

  function getDoorsMap(stationNum = getStationNumber(), runSeed = state?.runSeed || 1) {
    const { doors } = getUnlockedConfig(stationNum, runSeed);
    const map = new Map();
    for (const d of doors) {
      const r = d.edge === 'top' ? 0 : ROWS - 1;
      map.set(`${d.col},${r},${d.edge}`, d);
    }
    return map;
  }

  function createInitialState() {
    const startColors = ['red', 'blue'];
    const leftBench = Array(ROWS).fill(null);
    const rightBench = Array(ROWS).fill(null);

    // 座席2人を左右ベンチのランダムな合法位置へ配置（他色の隣には初期配置しない）
    for (let i = 0; i < 2; i++) {
      const candidates = [];
      const col = startColors[Math.floor(Math.random() * startColors.length)];
      for (const bench of [leftBench, rightBench]) {
        for (let r = 0; r < ROWS; r++) {
          if (checkSeatAllowed(bench, r, col).ok) {
            candidates.push({ bench, row: r });
          }
        }
      }
      if (candidates.length > 0) {
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        pick.bench[pick.row] = { id: `bp_${nextUid++}`, color: col, count: 1, bags: 0 };
      }
    }

    // 通路3人を重複なしのランダムマスへ配置（赤・青を最低1人ずつ含める）
    const aisleCells = [];
    for (let c = 1; c <= 3; c++) {
      for (let r = 0; r < ROWS; r++) aisleCells.push([c, r]);
    }
    for (let i = aisleCells.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [aisleCells[i], aisleCells[j]] = [aisleCells[j], aisleCells[i]];
    }

    const paxColors = ['red', 'blue', startColors[Math.floor(Math.random() * startColors.length)]];
    for (let i = paxColors.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [paxColors[i], paxColors[j]] = [paxColors[j], paxColors[i]];
    }

    const pieces = paxColors.map((col, idx) => ({
      id: `pc_${nextUid++}`,
      kind: 'P',
      color: col,
      pos: aisleCells[idx],
      bags: 0,
      count: 1,
      ttl: 0,
      justSpawned: false,
    }));

    return {
      leftBench,
      rightBench,
      pieces,
      moves: 0,
      score: 0,
      exitedCount: 0,
      clearedBags: 0,
      runSeed: Math.floor(Math.random() * 100000) + 1,
    };
  }

  // ================= 着席マナー＆ベンチロジック =================
  function checkSeatAllowed(benchArr, row, color, incomingColors = null) {
    if (benchArr[row] !== null) return { ok: false, reason: 'occupied' };
    const prev = row > 0 ? benchArr[row - 1] : null;
    const next = row < ROWS - 1 ? benchArr[row + 1] : null;
    const incPrev = !prev && incomingColors ? incomingColors[row - 1] : null;
    const incNext = !next && incomingColors ? incomingColors[row + 1] : null;

    // 1. 隣に同じ色がいれば（既に着席 or 同時着席の仲間）、反対側が別色でもOK！
    if (
      (prev && prev.color === color) ||
      (next && next.color === color) ||
      incPrev === color ||
      incNext === color
    ) {
      return { ok: true };
    }
    // 2. 隣に同じ色がいない場合、移動前から隣に違う色がいなければOK（空席並び同時着席可）
    if ((prev && prev.color !== color) || (next && next.color !== color)) {
      return { ok: false, reason: 'stranger_buffer' };
    }
    return { ok: true };
  }

  function inspectStandUp(src, side, row) {
    const benchArr = side === 'left' ? src.leftBench : src.rightBench;
    const pax = benchArr[row];
    if (!pax) return { ok: false, reason: 'empty_seat' };

    const aisleCol = side === 'left' ? 1 : 3;
    const blocker = src.pieces.find((p) => p.pos[0] === aisleCol && p.pos[1] === row);
    if (!blocker) {
      return { ok: true, mode: 'empty', aisleCol, pax };
    }

    const paxCnt = pax.count || 1;
    const paxBags = pax.bags || 0;

    // 目の前が同色の色荷物 → 所持上限以内なら回収して立ち上がり！
    if (blocker.kind === 'B' && blocker.color === pax.color) {
      const bagVal = blocker.count || 1;
      if (paxBags + bagVal <= getMaxBags(paxCnt)) {
        return { ok: true, mode: 'pickup', aisleCol, pax, blocker };
      }
      return { ok: false, reason: 'bag_full', aisleCol, maxBags: getMaxBags(paxCnt) };
    }

    // 目の前が同色・同数の客 → 合体して立ち上がり！
    if (blocker.kind === 'P' && blocker.color === pax.color && (blocker.count || 1) === paxCnt) {
      const newCnt = paxCnt + (blocker.count || 1);
      const newBags = paxBags + (blocker.bags || 0);
      if (newBags <= getMaxBags(newCnt)) {
        return { ok: true, mode: 'merge', aisleCol, pax, blocker };
      }
      return { ok: false, reason: 'bag_full', aisleCol, maxBags: getMaxBags(newCnt) };
    }

    return { ok: false, reason: 'blocked', aisleCol };
  }

  function slideBenchVertical(benchArr, dy) {
    const compacted = benchArr.filter((c) => c !== null);
    const emptyCount = ROWS - compacted.length;
    const next =
      dy < 0
        ? [...compacted, ...Array(emptyCount).fill(null)]
        : [...Array(emptyCount).fill(null), ...compacted];

    let changed = false;
    for (let i = 0; i < ROWS; i++) {
      if ((next[i]?.id || null) !== (benchArr[i]?.id || null)) {
        changed = true;
        break;
      }
    }
    return { next, changed };
  }

  function findFourInRow(benchArr) {
    const indices = [];
    let i = 0;
    while (i < ROWS) {
      const cell = benchArr[i];
      if (cell) {
        let j = i;
        while (j < ROWS && benchArr[j]?.color === cell.color) j++;
        if (j - i >= 4) {
          for (let k = i; k < j; k++) indices.push(k);
        }
        i = j;
      } else {
        i++;
      }
    }
    return indices;
  }

  // ================= 2048全体スライドシミュレーション =================
  function simulateGlobalSlide(srcState, dx, dy) {
    const s = cloneState(srcState);
    const stationNum = getStationNumber(s.moves);
    const doorsMap = getDoorsMap(stationNum, s.runSeed);
    const events = [];
    let movedAny = false;
    let aisleProgress = false;

    // 1. 上下スワイプ時は左右ベンチの人も一斉に端までスライド！
    if (dy !== 0) {
      const resL = slideBenchVertical(s.leftBench, dy);
      const resR = slideBenchVertical(s.rightBench, dy);
      s.leftBench = resL.next;
      s.rightBench = resR.next;
      if (resL.changed || resR.changed) movedAny = true;
    }

    // 2. 通路の全ピースを一斉に端までスライド
    const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    for (const p of s.pieces) {
      p.justSpawned = false;
      p.justPopped = false;
      p.justMerged = false;
      grid[p.pos[1]][p.pos[0]] = p;
    }

    const xs = dx > 0 ? [3, 2, 1] : [1, 2, 3];
    const ys = dy > 0 ? [5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5];
    const order = [];
    if (dy !== 0) {
      for (const y of ys) for (const x of xs) order.push([x, y]);
    } else {
      for (const x of xs) for (const y of ys) order.push([x, y]);
    }

    const mergedAt = new Set();
    const benchMerged = new Set();
    const preLeft = s.leftBench.map((c) => (c ? { ...c } : null));
    const preRight = s.rightBench.map((c) => (c ? { ...c } : null));

    // 横スワイプ時の同時着席チェック用（移動前空席に先頭到着する客の色を記録）
    const incomingSideColors = {};
    if (dx !== 0) {
      const preBench = dx === -1 ? preLeft : preRight;
      const scanXs = dx === -1 ? [1, 2, 3] : [3, 2, 1];
      for (let r = 0; r < ROWS; r++) {
        if (preBench[r] !== null) continue;
        for (const x of scanXs) {
          const p = grid[r][x];
          if (p) {
            if (p.kind === 'P') incomingSideColors[r] = p.color;
            break;
          }
        }
      }
    }

    for (const [sx, sy] of order) {
      const piece = grid[sy][sx];
      if (!piece) continue;
      let cx = sx;
      let cy = sy;

      while (true) {
        // 出口ドア判定
        if (piece.kind === 'P') {
          if (dy === -1 && cy === 0) {
            const door = doorsMap.get(`${cx},0,top`);
            if (door && door.color === piece.color) {
              grid[cy][cx] = null;
              s.pieces = s.pieces.filter((p) => p.id !== piece.id);
              const cnt = piece.count || 1;
              const pts = 100 * cnt * (1 + (piece.bags || 0));
              s.score += pts;
              s.exitedCount += cnt;
              events.push({ type: 'exit', piece, door, col: cx, row: cy, pts, count: cnt });
              movedAny = true;
              aisleProgress = true;
              break;
            }
          }
          if (dy === 1 && cy === ROWS - 1) {
            const door = doorsMap.get(`${cx},${ROWS - 1},bottom`);
            if (door && door.color === piece.color) {
              grid[cy][cx] = null;
              s.pieces = s.pieces.filter((p) => p.id !== piece.id);
              const cnt = piece.count || 1;
              const pts = 100 * cnt * (1 + (piece.bags || 0));
              s.score += pts;
              s.exitedCount += cnt;
              events.push({ type: 'exit', piece, door, col: cx, row: cy, pts, count: cnt });
              movedAny = true;
              aisleProgress = true;
              break;
            }
          }
        }

        const nx = cx + dx;
        const ny = cy + dy;

        if (ny < 0 || ny >= ROWS || nx < 1 || nx > 3) {
          // 横スワイプで左右ベンチへ着席／座席合体／色荷物の押し付け回収
          if ((dx === -1 && cx === 1) || (dx === 1 && cx === 3)) {
            const side = dx === -1 ? 'left' : 'right';
            const benchArr = side === 'left' ? s.leftBench : s.rightBench;
            const preBench = side === 'left' ? preLeft : preRight;
            const seatPax = benchArr[cy];
            const bKey = `${side},${cy}`;

            if (piece.kind === 'P') {
              if (seatPax === null) {
                const chk = checkSeatAllowed(preBench, cy, piece.color, incomingSideColors);
                if (chk.ok) {
                  const cnt = piece.count || 1;
                  grid[cy][cx] = null;
                  s.pieces = s.pieces.filter((p) => p.id !== piece.id);
                  benchArr[cy] = {
                    id: `bp_${nextUid++}`,
                    color: piece.color,
                    count: cnt,
                    bags: piece.bags || 0,
                  };
                  benchMerged.add(bKey);
                  const pts = 30 * cnt;
                  s.score += pts;
                  events.push({ type: 'seat', side, row: cy, count: cnt, pts });
                  movedAny = true;
                  aisleProgress = true;
                } else if (chk.reason !== 'occupied') {
                  events.push({ type: 'refuse_seat', reason: chk.reason, col: cx, row: cy });
                }
              } else if (
                !benchMerged.has(bKey) &&
                seatPax.color === piece.color &&
                (seatPax.count || 1) === (piece.count || 1)
              ) {
                const newCnt = (seatPax.count || 1) + (piece.count || 1);
                const newBags = (seatPax.bags || 0) + (piece.bags || 0);
                if (newBags <= getMaxBags(newCnt)) {
                  grid[cy][cx] = null;
                  s.pieces = s.pieces.filter((p) => p.id !== piece.id);
                  seatPax.count = newCnt;
                  seatPax.bags = newBags;
                  benchMerged.add(bKey);
                  const pts = 50 * newCnt;
                  s.score += pts;
                  events.push({ type: 'bench_merge_pax', side, row: cy, count: newCnt, pts });
                  movedAny = true;
                  aisleProgress = true;
                } else {
                  events.push({ type: 'full_bag', col: cx, row: cy, maxBags: getMaxBags(newCnt) });
                }
              }
            } else if (piece.kind === 'B') {
              if (seatPax && seatPax.color === piece.color) {
                const bagVal = piece.count || 1;
                if ((seatPax.bags || 0) + bagVal <= getMaxBags(seatPax.count)) {
                  grid[cy][cx] = null;
                  s.pieces = s.pieces.filter((p) => p.id !== piece.id);
                  seatPax.bags = (seatPax.bags || 0) + bagVal;
                  const pts = 60 * bagVal;
                  s.score += pts;
                  s.clearedBags = (s.clearedBags || 0) + bagVal;
                  events.push({ type: 'bench_pickup', side, row: cy, bags: bagVal, pts });
                  movedAny = true;
                  aisleProgress = true;
                } else {
                  events.push({ type: 'full_bag', col: cx, row: cy, maxBags: getMaxBags(seatPax.count) });
                }
              }
            }
          }
          break;
        }

        const target = grid[ny][nx];
        if (!target) {
          grid[ny][nx] = piece;
          grid[cy][cx] = null;
          cx = nx;
          cy = ny;
          piece.pos = [cx, cy];
          movedAny = true;
        } else {
          const mKey = `${nx},${ny}`;
          if (!mergedAt.has(mKey)) {
            // 客 + 同色客 → 本家2048式・同数同士のみ合体（荷物上限内）！
            if (
              piece.kind === 'P' &&
              target.kind === 'P' &&
              piece.color === target.color &&
              (piece.count || 1) === (target.count || 1)
            ) {
              const newCnt = (target.count || 1) + (piece.count || 1);
              const newBags = (target.bags || 0) + (piece.bags || 0);
              if (newBags <= getMaxBags(newCnt)) {
                grid[cy][cx] = null;
                s.pieces = s.pieces.filter((p) => p.id !== piece.id);
                target.count = newCnt;
                target.bags = newBags;
                target.justPopped = true;
                mergedAt.add(mKey);
                const pts = 50 * target.count;
                s.score += pts;
                events.push({ type: 'merge_pax', col: nx, row: ny, count: target.count, pts });
                movedAny = true;
                aisleProgress = true;
                break;
              }
              events.push({ type: 'full_bag', col: cx, row: cy, maxBags: getMaxBags(newCnt) });
              break;
            }
            // 客 + 同色荷物 → 回収（人数×2個まで）！
            if (piece.kind === 'P' && target.kind === 'B' && piece.color === target.color) {
              const bagVal = target.count || 1;
              if ((piece.bags || 0) + bagVal <= getMaxBags(piece.count)) {
                grid[ny][nx] = piece;
                grid[cy][cx] = null;
                piece.pos = [nx, ny];
                s.pieces = s.pieces.filter((p) => p.id !== target.id);
                piece.bags = (piece.bags || 0) + bagVal;
                piece.justPopped = true;
                mergedAt.add(mKey);
                const pts = 60 * bagVal;
                s.score += pts;
                s.clearedBags = (s.clearedBags || 0) + bagVal;
                events.push({ type: 'pickup', col: nx, row: ny, pts });
                movedAny = true;
                aisleProgress = true;
                break;
              }
              events.push({ type: 'full_bag', col: cx, row: cy, maxBags: getMaxBags(piece.count) });
              break;
            }
            if (piece.kind === 'B' && target.kind === 'P' && piece.color === target.color) {
              const bagVal = piece.count || 1;
              if ((target.bags || 0) + bagVal <= getMaxBags(target.count)) {
                grid[cy][cx] = null;
                s.pieces = s.pieces.filter((p) => p.id !== piece.id);
                target.bags = (target.bags || 0) + bagVal;
                target.justPopped = true;
                mergedAt.add(mKey);
                const pts = 60 * bagVal;
                s.score += pts;
                s.clearedBags = (s.clearedBags || 0) + bagVal;
                events.push({ type: 'pickup', col: nx, row: ny, pts });
                movedAny = true;
                aisleProgress = true;
                break;
              }
              events.push({ type: 'full_bag', col: nx, row: ny, maxBags: getMaxBags(target.count) });
              break;
            }
            // 同色荷物 + 同色荷物 → 同数同士のみ合体＆タイマー延長！
            if (
              piece.kind === 'B' &&
              target.kind === 'B' &&
              piece.color === target.color &&
              (piece.count || 1) === (target.count || 1)
            ) {
              grid[cy][cx] = null;
              s.pieces = s.pieces.filter((p) => p.id !== piece.id);
              target.count = (target.count || 1) + (piece.count || 1);
              target.ttl = BAG_INITIAL_TTL;
              target.justMerged = true;
              target.justPopped = true;
              mergedAt.add(mKey);
              s.score += 40 * target.count;
              events.push({ type: 'merge_bag', col: nx, row: ny, count: target.count });
              movedAny = true;
              aisleProgress = true;
              break;
            }
            // 黒荷物 + 黒荷物 → 同数合体（2+2=×4で駅員回収消滅！）
            if (piece.kind === 'K' && target.kind === 'K' && (piece.count || 1) === (target.count || 1)) {
              grid[cy][cx] = null;
              s.pieces = s.pieces.filter((p) => p.id !== piece.id);
              const sum = (target.count || 1) + (piece.count || 1);
              mergedAt.add(mKey);
              if (sum >= 4) {
                grid[ny][nx] = null;
                s.pieces = s.pieces.filter((p) => p.id !== target.id);
                s.score += 200;
                s.clearedBags = (s.clearedBags || 0) + sum;
                events.push({ type: 'clear_black', col: nx, row: ny });
              } else {
                target.count = sum;
                target.justPopped = true;
                s.score += 40;
                events.push({ type: 'merge_black', col: nx, row: ny, count: sum });
              }
              movedAny = true;
              aisleProgress = true;
              break;
            }
          }
          break;
        }
      }
    }

    if (findFourInRow(s.leftBench).length >= 4 || findFourInRow(s.rightBench).length >= 4) {
      aisleProgress = true;
    }

    return { nextState: s, movedAny, aisleProgress, events };
  }

  function hasAnyValidMove(src = state) {
    const aisleFull = src.pieces.length >= 18;
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const res = simulateGlobalSlide(src, dx, dy);
      if (aisleFull) {
        if (res.aisleProgress) return true;
        // 満員でも上下ベンチ圧縮後に左右で座れる場合があるかチェック
        if (dy !== 0 && res.movedAny) {
          if (simulateGlobalSlide(res.nextState, -1, 0).aisleProgress) return true;
          if (simulateGlobalSlide(res.nextState, 1, 0).aisleProgress) return true;
        }
      } else if (res.movedAny) {
        return true;
      }
    }
    for (let r = 0; r < ROWS; r++) {
      for (const side of ['left', 'right']) {
        const res = inspectStandUp(src, side, r);
        if (res.ok && (!aisleFull || res.mode !== 'empty')) return true;
      }
    }
    return false;
  }

  function getEscapeHint(src = state) {
    if (!src || src.pieces.length < 18) return null;
    const dirs = [[0, -1, 'up'], [0, 1, 'down'], [-1, 0, 'left'], [1, 0, 'right']];
    const escapeDirs = [];
    for (const [dx, dy, name] of dirs) {
      const res = simulateGlobalSlide(src, dx, dy);
      if (res.aisleProgress) return null;
      if (dy !== 0 && res.movedAny) {
        if (
          simulateGlobalSlide(res.nextState, -1, 0).aisleProgress ||
          simulateGlobalSlide(res.nextState, 1, 0).aisleProgress
        ) {
          escapeDirs.push(name);
        }
      }
    }
    const seats = [];
    for (let r = 0; r < ROWS; r++) {
      for (const side of ['left', 'right']) {
        const res = inspectStandUp(src, side, r);
        if (res.ok && res.mode !== 'empty') {
          seats.push({ side, row: r });
        }
      }
    }
    if (seats.length === 0 && escapeDirs.length === 0) return null;
    return { seats, dirs: escapeDirs };
  }

  function clearEscapeHints() {
    if (els.benchLayer) {
      els.benchLayer.querySelectorAll('.bench-pax.is-escape-hint').forEach((el) => {
        el.classList.remove('is-escape-hint');
      });
    }
    if (els.fxLayer) {
      els.fxLayer.querySelectorAll('.escape-dir-hint').forEach((el) => el.remove());
    }
  }

  function updateEscapeHints() {
    clearEscapeHints();
    if (!hasStarted || isGameOver || !state) return;
    const hint = getEscapeHint(state);
    if (!hint) return;
    if (hint.seats.length > 0) {
      for (const { side, row } of hint.seats) {
        const el = els.benchLayer?.querySelector(`.bench-pax.is-${side}[data-row="${row}"]`);
        if (el) el.classList.add('is-escape-hint');
      }
      return;
    }
    if (hint.dirs.length > 0 && els.fxLayer) {
      const { ox, oy } = getFxGridOffset();
      const dir = hint.dirs[0];
      const badge = document.createElement('div');
      badge.className = 'escape-dir-hint';
      badge.textContent = dir === 'up' ? '↑' : '↓';
      badge.style.left = `${ox + (cellSize * COLS) / 2}px`;
      badge.style.top = dir === 'up' ? `${oy + 8}px` : `${oy + cellSize * ROWS - 42}px`;
      els.fxLayer.appendChild(badge);
    }
  }

  // ================= レンダリング =================
  let lastViewportW = 0;
  let lastViewportH = 0;
  function syncGridSize() {
    const vp = els.trainViewport;
    if (!vp) return;
    lastViewportW = vp.clientWidth;
    lastViewportH = vp.clientHeight;

    const topEl = els.trainCar?.querySelector('.car-end-top');
    const botEl = els.trainCar?.querySelector('.car-end-bottom');
    const chromeH =
      topEl && botEl && (topEl.offsetHeight > 0 || botEl.offsetHeight > 0)
        ? topEl.offsetHeight + botEl.offsetHeight + 22
        : 98;

    const availW = Math.max(160, vp.clientWidth - 46);
    const availH = Math.max(180, vp.clientHeight - chromeH);
    cellSize = Math.floor(Math.min(availW / COLS, availH / ROWS));
    cellSize = Math.max(30, Math.min(72, cellSize));

    const gridW = cellSize * COLS;
    const gridH = cellSize * ROWS;
    els.carGridWrap.style.width = `${gridW}px`;
    els.carGridWrap.style.height = `${gridH}px`;
    els.topDoorBar.style.width = `${gridW}px`;
    els.bottomDoorBar.style.width = `${gridW}px`;
  }

  function handleViewportResize() {
    if (!state || !els.trainViewport) return;
    const prevCell = cellSize;
    const w = els.trainViewport.clientWidth;
    const h = els.trainViewport.clientHeight;
    if (w === lastViewportW && h === lastViewportH) return;
    syncGridSize();
    if (cellSize !== prevCell) {
      renderDoorsAndFloor();
      renderBench();
      syncPiecesDom();
    }
  }

  function renderDoorsAndFloor() {
    const stationNum = getStationNumber();
    const { doors, closedSlots } = getUnlockedConfig(stationNum, state.runSeed);
    const doorsMap = getDoorsMap(stationNum, state.runSeed);

    els.topDoorBar.innerHTML = '';
    els.bottomDoorBar.innerHTML = '';

    const isNarrowDoor = cellSize < 48;
    const openDoorFont = cellSize < 36 ? '7px' : isNarrowDoor ? '8.5px' : '';
    const closedDoorFont = cellSize < 36 ? '7px' : cellSize < 44 ? '8px' : '';

    for (const d of doors) {
      const gate = document.createElement('div');
      gate.className = `door-gate door-${d.color}`;
      gate.dataset.doorKey = `${d.col},${d.edge === 'top' ? 0 : ROWS - 1},${d.edge}`;
      gate.style.left = `${d.col * cellSize + 2}px`;
      gate.style.width = `${cellSize - 4}px`;

      const arrow = document.createElement('span');
      arrow.className = 'door-arrow';
      arrow.textContent = isNarrowDoor ? 'EXIT' : d.edge === 'top' ? '▲ EXIT' : '▼ EXIT';
      if (openDoorFont) arrow.style.fontSize = openDoorFont;
      gate.appendChild(arrow);

      (d.edge === 'top' ? els.topDoorBar : els.bottomDoorBar).appendChild(gate);
    }

    for (const c of closedSlots) {
      const gate = document.createElement('div');
      gate.className = `door-gate is-closed closed-${c.color}`;
      gate.setAttribute('aria-label', `${COLOR_LABELS[c.color]}出口なし`);
      gate.style.left = `${c.col * cellSize + 2}px`;
      gate.style.width = `${cellSize - 4}px`;

      const label = document.createElement('span');
      label.className = 'door-arrow';
      label.textContent = `${COLOR_LABELS[c.color]} ×`;
      if (closedDoorFont) label.style.fontSize = closedDoorFont;
      gate.appendChild(label);

      (c.edge === 'top' ? els.topDoorBar : els.bottomDoorBar).appendChild(gate);
    }

    const streakCells = getBenchStreakCells();

    els.floorGrid.innerHTML = '';
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = document.createElement('div');
        let cls = 'floor-cell';
        if (c === 0) cls += ' is-seat-left';
        else if (c === 4) cls += ' is-seat-right';
        else cls += ' is-aisle';

        if (r === 0 && doorsMap.has(`${c},0,top`)) {
          cls += ` door-glow-${doorsMap.get(`${c},0,top`).color}`;
        }
        if (r === ROWS - 1 && doorsMap.has(`${c},${ROWS - 1},bottom`)) {
          cls += ` door-glow-${doorsMap.get(`${c},${ROWS - 1},bottom`).color}`;
        }
        if (streakCells.has(`${c},${r}`)) cls += ' is-streak-glow';

        cell.className = cls;
        cell.dataset.col = String(c);
        cell.dataset.row = String(r);
        els.floorGrid.appendChild(cell);
      }
    }
  }

  function createBagPillEl(bags, maxBags, baseClass) {
    const pill = document.createElement('span');
    pill.className = `${baseClass}${bags >= maxBags ? ' is-bag-full' : ''}`;
    const mini = document.createElement('span');
    mini.className = 'bag-mini-icon';
    mini.setAttribute('aria-hidden', 'true');
    const txt = document.createElement('span');
    txt.textContent = `${bags}/${maxBags}`;
    pill.appendChild(mini);
    pill.appendChild(txt);
    return pill;
  }

  function getBenchStreakCells() {
    const streakCells = new Set();
    const markStreaks = (benchArr, col) => {
      let i = 0;
      while (i < ROWS) {
        const c = benchArr[i];
        if (c) {
          let j = i;
          while (j < ROWS && benchArr[j]?.color === c.color) j++;
          if (j - i >= 2) {
            for (let k = i; k < j; k++) streakCells.add(`${col},${k}`);
          }
          i = j;
        } else {
          i++;
        }
      }
    };
    markStreaks(state.leftBench, 0);
    markStreaks(state.rightBench, 4);
    return streakCells;
  }

  function updateBenchStreakGlow() {
    const streakCells = getBenchStreakCells();
    const seatCells = els.floorGrid.querySelectorAll('.floor-cell.is-seat-left, .floor-cell.is-seat-right');
    seatCells.forEach((cell) => {
      cell.classList.toggle('is-streak-glow', streakCells.has(`${cell.dataset.col},${cell.dataset.row}`));
    });
  }

  function renderBench() {
    els.benchLayer.innerHTML = '';
    const renderSide = (side, benchArr, colIdx) => {
      benchArr.forEach((pax, r) => {
        if (!pax) return;
        const cnt = pax.count || 1;
        const bags = pax.bags || 0;
        const maxBags = getMaxBags(cnt);
        const el = document.createElement('div');
        el.className = `bench-pax is-${side} color-${pax.color}`;
        el.dataset.side = side;
        el.dataset.row = String(r);
        el.dataset.paxId = pax.id;
        el.setAttribute('role', 'button');
        el.setAttribute('tabindex', '0');
        el.setAttribute(
          'aria-label',
          `${side === 'left' ? '左' : '右'}ベンチ${r + 1}番 ${COLOR_LABELS[pax.color]}客${cnt > 1 ? ` ×${cnt}` : ''}${bags > 0 ? ` 荷物${bags}/${maxBags}` : ''}`
        );
        el.style.width = `${cellSize}px`;
        el.style.height = `${cellSize}px`;
        el.style.transform = `translate3d(${colIdx * cellSize}px, ${r * cellSize}px, 0)`;

        const inner = document.createElement('div');
        inner.className = 'bench-pax-inner';
        inner.innerHTML = createKokeshiSvg(pax.color, true);
        if (cnt > 1) {
          const badge = document.createElement('span');
          const tierCls = cnt >= 8 ? ' is-tier-8' : cnt >= 4 ? ' is-tier-4' : '';
          badge.className = `bench-count-badge${tierCls}`;
          badge.textContent = `×${cnt}`;
          inner.appendChild(badge);
        }
        if (bags > 0) {
          inner.appendChild(createBagPillEl(bags, maxBags, 'bench-bag-pill'));
        }
        el.appendChild(inner);
        els.benchLayer.appendChild(el);
      });
    };

    renderSide('left', state.leftBench, 0);
    renderSide('right', state.rightBench, 4);
    updateBenchStreakGlow();
  }

  function createPieceDom(piece) {
    const el = document.createElement('div');
    el.className = 'piece-item';
    el.dataset.pieceId = piece.id;
    el.style.width = `${cellSize}px`;
    el.style.height = `${cellSize}px`;
    el.style.transform = `translate3d(${piece.pos[0] * cellSize}px, ${piece.pos[1] * cellSize}px, 0)`;
    updatePieceDomVisual(el, piece);
    return el;
  }

  function updatePieceDomVisual(el, piece) {
    el.innerHTML = '';
    if (piece.kind === 'P') {
      const cnt = piece.count || 1;
      const bags = piece.bags || 0;
      const maxBags = getMaxBags(cnt);
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute(
        'aria-label',
        `${COLOR_LABELS[piece.color]}客${cnt > 1 ? ` ×${cnt}` : ''}${bags > 0 ? ` 荷物${bags}/${maxBags}` : ''} (${piece.pos[0]},${piece.pos[1]})`
      );
      const token = document.createElement('div');
      token.className = `pax-token color-${piece.color}`;
      token.innerHTML = createKokeshiSvg(piece.color, false);
      if (cnt > 1) {
        const countBadge = document.createElement('span');
        const tierCls = cnt >= 8 ? ' is-tier-8' : cnt >= 4 ? ' is-tier-4' : '';
        countBadge.className = `pax-count-badge${tierCls}`;
        countBadge.textContent = `×${cnt}`;
        token.appendChild(countBadge);
      }
      if (bags > 0) {
        token.appendChild(createBagPillEl(bags, maxBags, 'carried-bag-pill'));
      }
      el.appendChild(token);
    } else {
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      const bagCnt = piece.count || 1;
      const labelPrefix = piece.kind === 'K' ? '黒荷物' : `${COLOR_LABELS[piece.color]}荷物`;
      el.setAttribute(
        'aria-label',
        `${labelPrefix}${bagCnt > 1 ? ` ×${bagCnt}` : ''}${piece.kind === 'B' ? ` 残り${piece.ttl}` : ''} (${piece.pos[0]},${piece.pos[1]})`
      );
      const bag = document.createElement('div');
      bag.className =
        `bag-token color-${piece.color}` +
        (piece.kind === 'B' && piece.ttl <= 1 ? ' is-expiring' : '');
      if (piece.kind === 'K') {
        const icon = document.createElement('span');
        icon.className = 'bag-icon';
        icon.innerHTML = SVG_LOCK;
        bag.appendChild(icon);
      }

      if (piece.count > 1) {
        const cnt = document.createElement('span');
        const tierCls = piece.count >= 8 ? ' is-tier-8' : piece.count >= 4 ? ' is-tier-4' : '';
        cnt.className = `bag-count${tierCls}`;
        cnt.textContent = `×${piece.count}`;
        bag.appendChild(cnt);
      }

      if (piece.kind === 'B') {
        const ttl = document.createElement('span');
        ttl.className = `bag-ttl${piece.ttl <= 1 ? ' is-urgent' : ''}`;
        ttl.textContent = `${piece.ttl}`;
        bag.appendChild(ttl);
      }
      el.appendChild(bag);
    }

    el.classList.remove('is-spawn', 'is-pop');
    if (piece.justSpawned) {
      void el.offsetWidth;
      el.classList.add('is-spawn');
      piece.justSpawned = false;
    } else if (piece.justPopped) {
      void el.offsetWidth;
      el.classList.add('is-pop');
      piece.justPopped = false;
    }
  }

  function syncPiecesDom() {
    const existing = new Map();
    for (const ch of Array.from(els.pieceLayer.children)) {
      existing.set(ch.dataset.pieceId, ch);
    }
    const activeIds = new Set();
    for (const piece of state.pieces) {
      activeIds.add(piece.id);
      let el = existing.get(piece.id);
      if (!el) {
        el = createPieceDom(piece);
        els.pieceLayer.appendChild(el);
      } else {
        el.style.width = `${cellSize}px`;
        el.style.height = `${cellSize}px`;
        el.style.transform = `translate3d(${piece.pos[0] * cellSize}px, ${piece.pos[1] * cellSize}px, 0)`;
        updatePieceDomVisual(el, piece);
      }
    }
    for (const [id, el] of existing.entries()) {
      if (!activeIds.has(id)) el.remove();
    }
  }

  let lastRenderedScore = 0;
  function renderHeader() {
    const stationNum = getStationNumber();
    const { lap, stInLap } = getLapInfo(stationNum);
    const stLabel = getStationLabel(stationNum);
    const remainMovesInSt = MOVES_PER_STATION - (state.moves % MOVES_PER_STATION);

    els.stationTag.textContent = stLabel;
    els.stationNext.textContent = `あと${remainMovesInSt}`;
    if (els.stationPill) {
      els.stationPill.classList.toggle('is-lap-2', lap === 2);
      els.stationPill.classList.toggle('is-lap-3', lap >= 3);
    }
    if (!els.trainCar.classList.contains('is-departing')) {
      els.lineSign.textContent = `停車中 ・ L${lap} ${stInLap}/${STATIONS_PER_LAP}`;
    }
    const cfg = getUnlockedConfig(stationNum, state.runSeed);
    if (els.signClosedBadge) {
      if (cfg.closedColor && !els.trainCar.classList.contains('is-departing')) {
        els.signClosedDot.className = `sign-closed-dot dot-${cfg.closedColor}`;
        els.signClosedText.textContent = `${COLOR_LABELS[cfg.closedColor]} ×`;
        els.signClosedBadge.hidden = false;
      } else {
        els.signClosedBadge.hidden = true;
      }
    }
    els.scoreVal.textContent = state.score.toLocaleString();
    if (state.score > lastRenderedScore) {
      els.scoreVal.classList.remove('is-bump');
      void els.scoreVal.offsetWidth;
      els.scoreVal.classList.add('is-bump');
    }
    lastRenderedScore = state.score;
    els.bestVal.textContent = Math.max(save.bestScore, state.score).toLocaleString();
    els.exitedChip.textContent = `降 ${state.exitedCount}`;
  }

  function renderAll() {
    syncGridSize();
    renderHeader();
    renderDoorsAndFloor();
    renderBench();
    syncPiecesDom();
  }

  // ================= 駅移動＆FX演出 =================
  const BURST_COLORS = {
    red: ['#ef4444', '#fca5a5', '#fde047'],
    blue: ['#3b82f6', '#93c5fd', '#ffffff'],
    green: ['#10b981', '#6ee7b7', '#fef08a'],
    yellow: ['#eab308', '#fef08a', '#ffffff'],
    gold: ['#fde047', '#f59e0b', '#fb923c', '#ffffff'],
    mix: ['#f43f5e', '#3b82f6', '#10b981', '#facc15', '#a855f7'],
  };

  let feverHideTimer = null;
  function clearFeverFlash() {
    if (feverHideTimer) {
      clearTimeout(feverHideTimer);
      feverHideTimer = null;
    }
    if (els.feverFlash) {
      els.feverFlash.hidden = true;
      els.feverFlash.classList.remove('is-5', 'is-6', 'is-rush', 'rush-red', 'rush-blue', 'rush-green', 'rush-yellow');
    }
  }

  function showRushFlash(color, totalRushPts, sweptPeople, sweptBags) {
    if (!els.feverFlash) return;
    clearFeverFlash();
    els.feverEyebrow.textContent = '★ COLOR RUSH ★';
    els.feverTitle.textContent = `${COLOR_LABELS[color] || ''} 全降車！`;
    els.feverPts.textContent = `+${totalRushPts.toLocaleString()} pts`;
    if (sweptPeople > 0 || sweptBags > 0) {
      const parts = [];
      if (sweptPeople > 0) parts.push(`客${sweptPeople}人`);
      if (sweptBags > 0) parts.push(`荷物${sweptBags}個`);
      els.feverSub.textContent = parts.join('・');
      els.feverSub.hidden = false;
    } else {
      els.feverSub.textContent = 'ラッシュボーナス！';
      els.feverSub.hidden = false;
    }
    els.feverFlash.classList.add('is-rush', `rush-${color}`);
    void els.feverFlash.offsetWidth;
    els.feverFlash.hidden = false;
    feverHideTimer = setTimeout(clearFeverFlash, 1280);
  }

  function showFeverFlash(len, clearPts, clearedBlackCount) {
    if (!els.feverFlash) return;
    clearFeverFlash();
    const is6 = len >= 6;
    els.feverEyebrow.textContent = is6 ? '★ JACKPOT CLEAR ★' : 'SUPER CLEAR';
    els.feverTitle.textContent = is6 ? '6連 FULL!' : '5連 CLEAR!';
    els.feverPts.textContent = `+${clearPts.toLocaleString()} pts`;
    if (clearedBlackCount > 0) {
      els.feverSub.textContent = is6 ? `黒荷物 全消去（${clearedBlackCount}個）` : `黒荷物 ${clearedBlackCount}個消去`;
      els.feverSub.hidden = false;
    } else {
      els.feverSub.hidden = true;
    }
    els.feverFlash.classList.add(is6 ? 'is-6' : 'is-5');
    void els.feverFlash.offsetWidth;
    els.feverFlash.hidden = false;
    feverHideTimer = setTimeout(clearFeverFlash, is6 ? 1420 : 1000);
  }

  function vibrateShort(ms = 12) {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch (_) {
      // ignore
    }
  }

  function getFxGridOffset() {
    if (!els.carGridWrap || !els.fxLayer) return { ox: 0, oy: 0 };
    const gr = els.carGridWrap.getBoundingClientRect();
    const fr = els.fxLayer.getBoundingClientRect();
    return { ox: gr.left - fr.left, oy: gr.top - fr.top };
  }

  function spawnParticles(col, row, paletteKey = 'gold', count = 8) {
    const palette = BURST_COLORS[paletteKey] || BURST_COLORS.gold;
    const { ox, oy } = getFxGridOffset();
    const cx = ox + (col + 0.5) * cellSize;
    const cy = oy + (row + 0.5) * cellSize;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = 'fx-particle';
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const dist = cellSize * (0.45 + Math.random() * 0.72);
      p.style.left = `${cx}px`;
      p.style.top = `${cy}px`;
      p.style.background = palette[i % palette.length];
      p.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
      p.style.setProperty('--ty', `${Math.sin(angle) * dist}px`);
      p.style.setProperty('--rot', `${Math.floor(Math.random() * 360 - 180)}deg`);
      els.fxLayer.appendChild(p);
      setTimeout(() => p.remove(), 600);
    }
  }

  function spawnLapConfetti(count = 20) {
    const palette = BURST_COLORS.mix;
    const host = els.fxLayer || els.trainCar;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = 'fx-particle is-confetti';
      p.style.left = `${6 + Math.random() * 88}%`;
      p.style.top = `${-2 + Math.random() * 14}%`;
      p.style.background = palette[i % palette.length];
      p.style.setProperty('--tx', `${(Math.random() - 0.5) * 90}px`);
      p.style.setProperty('--ty', `${220 + Math.random() * 210}px`);
      p.style.setProperty('--rot', `${Math.floor(Math.random() * 540 - 270)}deg`);
      host.appendChild(p);
      setTimeout(() => p.remove(), 1100);
    }
  }

  function spawnBubble(col, row, text, tone = 'normal') {
    const b = document.createElement('div');
    const toneCls =
      tone === 'mega'
        ? ' is-mega'
        : tone === 'big'
          ? ' is-big'
          : tone === 'good'
            ? ' is-good'
            : tone === 'warn'
              ? ' is-warn'
              : '';
    b.className = `fx-bubble${toneCls}`;
    b.textContent = text;
    const { ox, oy } = getFxGridOffset();
    const rawX = ox + (col + 0.5) * cellSize;
    const rawY = oy + (row + 0.35) * cellSize;
    const fxW = els.fxLayer ? els.fxLayer.clientWidth : cellSize * COLS;
    const fxH = els.fxLayer ? els.fxLayer.clientHeight : cellSize * ROWS;
    const estHalfW = Math.min(fxW * 0.42, Math.max(36, text.length * (tone === 'mega' ? 6.8 : tone === 'big' ? 5.6 : 4.6) + 12));
    const x = fxW > estHalfW * 2 ? Math.max(estHalfW, Math.min(fxW - estHalfW, rawX)) : fxW / 2;
    const y = Math.max(24, Math.min(fxH - 18, rawY));
    b.style.left = `${x}px`;
    b.style.top = `${y}px`;
    els.fxLayer.appendChild(b);
    setTimeout(() => b.remove(), tone === 'mega' ? 1280 : 1150);
  }

  function bumpCar(kind = 'normal') {
    const cls =
      kind === 'jackpot'
        ? 'is-jackpot-shake'
        : kind === 'heavy'
          ? 'is-bump-heavy'
          : kind === 'normal'
            ? 'is-bump'
            : kind;
    els.trainCar.classList.remove(
      'is-bump', 'is-bump-heavy', 'is-jackpot-shake', 'is-jolt-warn', 'is-jolt-left', 'is-jolt-right', 'is-jolt-up', 'is-jolt-down'
    );
    void els.trainCar.offsetWidth;
    els.trainCar.classList.add(cls);
  }

  function playSlideFeedback(events) {
    let combo = 0;
    let playedSeat = false;
    let playedExit = false;

    for (const ev of events) {
      if (ev.type === 'merge_pax') {
        const isMega = ev.count >= 8;
        const isBig = ev.count >= 4;
        sfx.mergeCombo(combo++, isBig);
        spawnBubble(ev.col, ev.row, `×${ev.count} +${ev.pts}`, isMega ? 'mega' : isBig ? 'big' : 'good');
        spawnParticles(ev.col, ev.row, isBig ? 'gold' : 'mix', isMega ? 20 : isBig ? 14 : 7);
        if (isBig) { bumpCar('heavy'); vibrateShort(isMega ? 20 : 12); }
      } else if (ev.type === 'pickup') {
        sfx.mergeCombo(combo++, ev.pts >= 120);
        spawnBubble(ev.col, ev.row, `+${ev.pts}`, ev.pts >= 120 ? 'big' : 'good');
        spawnParticles(ev.col, ev.row, 'gold', 6);
      } else if (ev.type === 'bench_merge_pax') {
        const c = ev.side === 'left' ? 0 : 4;
        const isMega = ev.count >= 8;
        const isBig = ev.count >= 4;
        sfx.mergeCombo(combo++, isBig);
        spawnBubble(c, ev.row, `×${ev.count} +${ev.pts}`, isMega ? 'mega' : isBig ? 'big' : 'good');
        spawnParticles(c, ev.row, isBig ? 'gold' : 'mix', isMega ? 20 : isBig ? 14 : 8);
        const seatEl = els.benchLayer.querySelector(`.bench-pax.is-${ev.side}[data-row="${ev.row}"]`);
        if (seatEl) {
          seatEl.classList.remove('is-pop');
          void seatEl.offsetWidth;
          seatEl.classList.add('is-pop');
        }
        if (isBig) { bumpCar('heavy'); vibrateShort(isMega ? 20 : 12); }
      } else if (ev.type === 'bench_pickup') {
        const c = ev.side === 'left' ? 0 : 4;
        sfx.mergeCombo(combo++, false);
        spawnBubble(c, ev.row, `+${ev.pts}`, 'good');
        spawnParticles(c, ev.row, 'gold', 6);
      } else if (ev.type === 'merge_bag') {
        sfx.mergeCombo(combo++, (ev.count || 2) >= 4);
        spawnBubble(ev.col, ev.row, `×${ev.count || 2}`, (ev.count || 2) >= 4 ? 'big' : 'good');
        spawnParticles(ev.col, ev.row, 'gold', 7);
      } else if (ev.type === 'merge_black') {
        sfx.mergeCombo(combo++, false);
        spawnBubble(ev.col, ev.row, `×${ev.count || 2}`, 'normal');
        spawnParticles(ev.col, ev.row, 'mix', 6);
      } else if (ev.type === 'clear_black') {
        sfx.benchClear4();
        bumpCar('heavy');
        vibrateShort(18);
        spawnBubble(ev.col, ev.row, '+200', 'big');
        spawnParticles(ev.col, ev.row, 'gold', 16);
      } else if (ev.type === 'seat') {
        if (!playedSeat) { sfx.seat(); playedSeat = true; }
        const c = ev.side === 'left' ? 0 : 4;
        spawnBubble(c, ev.row, `+${ev.pts || 30}`, 'good');
        spawnParticles(c, ev.row, 'blue', 5);
      } else if (ev.type === 'exit') {
        if (!playedExit) { sfx.exitDoor(); playedExit = true; }
        const gate = document.querySelector(
          `[data-door-key="${ev.door.col},${ev.door.edge === 'top' ? 0 : ROWS - 1},${ev.door.edge}"]`
        );
        if (gate) {
          gate.classList.add('is-open');
          setTimeout(() => gate.classList.remove('is-open'), 320);
        }
        const tone = ev.pts >= 400 ? 'mega' : ev.pts >= 200 ? 'big' : 'good';
        spawnBubble(ev.col, ev.row, `+${ev.pts}`, tone);
        spawnParticles(ev.col, ev.row, ev.door.color || 'gold', ev.pts >= 200 ? 14 : 8);
        if (ev.pts >= 200) { bumpCar('heavy'); vibrateShort(12); }
      } else if (ev.type === 'refuse_seat') {
        spawnBubble(ev.col, ev.row, '×', 'warn');
      } else if (ev.type === 'full_bag') {
        spawnBubble(ev.col, ev.row, '満杯', 'warn');
      }
    }
  }

  async function playStationTransit(stationNum, cfg, jolts = [], token = runToken) {
    if (!els.stationTransit || token !== runToken) return;
    const { lap, stInLap } = getLapInfo(stationNum);
    const isNewLap = stInLap === 1 && lap >= 2;
    const stLabel = getStationLabel(stationNum);
    let subText = '';
    if (isNewLap) {
      subText = lap === 2 ? '出口シャッフル' : lap === 3 ? '出口欠け・急カーブ' : 'スピードUP';
    } else if (jolts.length > 0) {
      subText = jolts.length === 1 ? jolts[0].label : `${jolts[0].label} / ${jolts[1].label}`;
    } else if (stationNum === 3) {
      subText = '緑・色荷物';
    } else if (stationNum === 5) {
      subText = '黄・黒荷物';
    } else if (cfg.closedColor) {
      subText = `${COLOR_LABELS[cfg.closedColor]} 出口なし`;
    }

    if (els.transitCard) {
      els.transitCard.classList.toggle('is-lap', isNewLap);
      els.transitCard.classList.toggle('is-jolt', !isNewLap && jolts.length > 0);
    }
    if (els.transitEyebrow) {
      els.transitEyebrow.textContent = isNewLap ? 'NEW LAP' : jolts.length > 0 ? 'CAUTION' : 'NEXT STATION';
    }
    els.transitName.textContent = isNewLap ? `LAP ${lap}` : stLabel;
    if (subText) {
      els.transitSub.textContent = subText;
      els.transitSub.hidden = false;
    } else {
      els.transitSub.hidden = true;
    }

    els.lineSign.textContent = `走行中 → L${lap} ${stInLap}/${STATIONS_PER_LAP}`;
    if (els.signClosedBadge) els.signClosedBadge.hidden = true;
    els.trainCar.classList.add('is-departing');
    els.stationTransit.hidden = false;
    void els.stationTransit.offsetWidth;

    if (isNewLap) {
      sfx.lapUp();
      spawnLapConfetti();
      vibrateShort(22);
    } else if (jolts.length > 0) {
      sfx.jolt();
      vibrateShort(16);
    } else {
      sfx.stationBell();
    }

    await delay(400);
    if (token !== runToken) return;
    renderHeader();
    renderDoorsAndFloor();
    renderBench();
    syncPiecesDom();

    await delay(400);
    if (token !== runToken) return;
    els.stationTransit.hidden = true;
    els.trainCar.classList.remove('is-departing');
    renderHeader();
  }

  async function applyTransitJolts(jolts, token = runToken) {
    if (!jolts || jolts.length === 0 || token !== runToken) return;
    const altDirs = [
      { dx: -1, dy: 0, arrow: '←', banner: '急カーブ！', cls: 'is-jolt-left' },
      { dx: 1, dy: 0, arrow: '→', banner: '急カーブ！', cls: 'is-jolt-right' },
      { dx: 0, dy: -1, arrow: '↑', banner: '急ブレーキ！', cls: 'is-jolt-up' },
      { dx: 0, dy: 1, arrow: '↓', banner: '急加速！', cls: 'is-jolt-down' },
    ];
    for (const j of jolts) {
      if (token !== runToken) return;
      let res = simulateGlobalSlide(state, j.dx, j.dy);
      let used = j;
      if (!res.movedAny) {
        const alt = altDirs.find((d) => simulateGlobalSlide(state, d.dx, d.dy).movedAny);
        if (!alt) break;
        res = simulateGlobalSlide(state, alt.dx, alt.dy);
        used = alt;
      }

      // 発火直前の警告パルス＆予備SE
      sfx.joltWarn();
      els.trainCar.classList.remove('is-jolt-warn');
      void els.trainCar.offsetWidth;
      els.trainCar.classList.add('is-jolt-warn');
      await delay(180);
      if (token !== runToken) return;
      els.trainCar.classList.remove('is-jolt-warn');

      state = res.nextState; // ターン消費・TTL減少・新規湧きなし
      sfx.jolt();
      bumpCar(used.cls);
      vibrateShort(30);
      if (els.joltFlash) {
        els.joltFlashArrow.textContent = used.arrow || '!';
        els.joltFlashLabel.textContent = used.banner || used.label || 'CAUTION!';
        els.joltFlash.hidden = true;
        void els.joltFlash.offsetWidth;
        els.joltFlash.hidden = false;
      }
      renderHeader();
      renderBench();
      syncPiecesDom();
      playSlideFeedback(res.events);
      await delay(400);
      if (token !== runToken) return;
      if (els.joltFlash) els.joltFlash.hidden = true;
      await checkAndAnimateColorRushes(res.events, token);
      if (token !== runToken) return;
      await checkAndAnimateBenchClears(token);
      if (token !== runToken) return;
    }
  }

  // ================= ×8 EXIT 色全消し（COLOR RUSH） =================
  async function checkAndAnimateColorRushes(events, token = runToken) {
    if (token !== runToken || !events || events.length === 0) return false;
    const rushColors = [];
    const seen = new Set();
    for (const ev of events) {
      if (ev.type === 'exit' && (ev.count || 1) >= 8 && ev.door?.color && !seen.has(ev.door.color)) {
        seen.add(ev.door.color);
        rushColors.push(ev.door.color);
      }
    }
    if (rushColors.length === 0) return false;

    for (const color of rushColors) {
      if (token !== runToken) return false;
      let sweptPeople = 0;
      let sweptBags = 0;
      let sweepPts = 0;

      // 1. 通路の同色客・同色荷物を全回収（黒荷物は残す）
      const kept = [];
      for (const p of state.pieces) {
        if (p.kind === 'P' && p.color === color) {
          const cnt = p.count || 1;
          const bags = p.bags || 0;
          sweptPeople += cnt;
          sweptBags += bags;
          sweepPts += 100 * cnt + 100 * bags;
          state.exitedCount += cnt;
          spawnParticles(p.pos[0], p.pos[1], color, 10);
        } else if (p.kind === 'B' && p.color === color) {
          const bagVal = p.count || 1;
          sweptBags += bagVal;
          sweepPts += 60 * bagVal;
          state.clearedBags = (state.clearedBags || 0) + bagVal;
          spawnParticles(p.pos[0], p.pos[1], color, 8);
        } else {
          kept.push(p);
        }
      }
      state.pieces = kept;

      // 2. 左右ベンチの同色客も全員降車
      for (const [benchArr, col] of [
        [state.leftBench, 0],
        [state.rightBench, 4],
      ]) {
        for (let r = 0; r < ROWS; r++) {
          const seat = benchArr[r];
          if (seat && seat.color === color) {
            const cnt = seat.count || 1;
            const bags = seat.bags || 0;
            sweptPeople += cnt;
            sweptBags += bags;
            sweepPts += 100 * cnt + 100 * bags;
            state.exitedCount += cnt;
            spawnParticles(col, r, color, 10);
            benchArr[r] = null;
          }
        }
      }

      const totalRushPts = 300 + sweepPts;
      state.score += totalRushPts;

      showRushFlash(color, totalRushPts, sweptPeople, sweptBags);
      spawnParticles(2, 2.5, color, 22);
      spawnLapConfetti(32);
      sfx.jackpot();
      bumpCar('jackpot');
      vibrateShort([25, 35, 45]);
      renderHeader();
      renderDoorsAndFloor();
      renderBench();
      syncPiecesDom();
      await delay(560);
      if (token !== runToken) return false;
    }

    return true;
  }

  // ================= 4人揃い降車＆黒荷物掃除 =================
  async function checkAndAnimateBenchClears(token = runToken) {
    if (token !== runToken) return false;
    let clearedAny = false;

    for (const [benchArr, col] of [
      [state.leftBench, 0],
      [state.rightBench, 4],
    ]) {
      if (token !== runToken) return false;
      const indices = findFourInRow(benchArr);
      if (indices.length >= 4) {
        clearedAny = true;
        const len = indices.length;
        const peopleCount = indices.reduce((sum, r) => sum + (benchArr[r]?.count || 1), 0);
        const totalBags = indices.reduce((sum, r) => sum + (benchArr[r]?.bags || 0), 0);
        const basePts = len >= 6 ? 1400 : len === 5 ? 800 : 400;
        const blackClearMax = len >= 6 ? Infinity : len === 5 ? 2 : 1;
        const clearPts =
          basePts +
          Math.max(0, peopleCount - len) * 80 +
          totalBags * 100;

        const midRow = (indices[0] + indices[len - 1]) / 2;
        const clearColor = benchArr[indices[0]]?.color || 'gold';
        indices.forEach((r) => {
          benchArr[r] = null;
        });
        const bubbleText =
          len >= 6
            ? `6連 FULL! +${clearPts}`
            : len === 5
              ? `5連! +${clearPts}`
              : `+${clearPts}`;
        const bubbleTone = len >= 5 || clearPts >= 600 ? 'mega' : 'big';
        const sparkCount = len >= 6 ? 14 : len === 5 ? 10 : 6;
        // 5連・6連は中央カットインも出すため、通常バブルは4連のみベンチ際へ
        if (len === 4) {
          spawnBubble(col, midRow, bubbleText, bubbleTone);
        }
        indices.forEach((r) => spawnParticles(col, r, clearColor, sparkCount));
        if (len >= 5) {
          spawnParticles(col, midRow, 'gold', len >= 6 ? 22 : 14);
          spawnParticles(2, 2.5, 'mix', len >= 6 ? 24 : 12);
          spawnLapConfetti(len >= 6 ? 32 : 20);
        }
        if (len >= 6) {
          setTimeout(() => {
            if (token === runToken) {
              spawnParticles(1, 1.5, 'gold', 16);
              spawnParticles(3, 3.5, 'mix', 16);
              spawnLapConfetti(28);
            }
          }, 180);
        }

        state.score += clearPts;
        state.exitedCount += peopleCount;

        // 黒荷物のお掃除ボーナス（4連:1個 / 5連:2個 / 6連:全消し、大きい順に優先）
        let clearedBlackCount = 0;
        const blackBags = state.pieces.filter((p) => p.kind === 'K');
        if (blackBags.length > 0) {
          blackBags.sort((a, b) => (b.count || 1) - (a.count || 1));
          const targets = blackBags.slice(0, blackClearMax);
          clearedBlackCount = targets.length;
          const targetIds = new Set(targets.map((t) => t.id));
          state.pieces = state.pieces.filter((p) => !targetIds.has(p.id));
          for (const targetK of targets) {
            state.score += 100;
            state.clearedBags = (state.clearedBags || 0) + (targetK.count || 1);
            spawnBubble(targetK.pos[0], targetK.pos[1], '+100', 'big');
            spawnParticles(targetK.pos[0], targetK.pos[1], 'gold', 12);
          }
        }

        if (len >= 5) {
          showFeverFlash(len, clearPts, clearedBlackCount);
        }

        if (len >= 6) {
          sfx.jackpot();
          bumpCar('jackpot');
          vibrateShort([35, 40, 45, 35, 65]);
        } else if (len === 5) {
          sfx.benchClear4();
          sfx.lapUp();
          bumpCar('heavy');
          vibrateShort(30);
        } else {
          sfx.benchClear4();
          bumpCar('heavy');
          vibrateShort(22);
        }
        renderDoorsAndFloor();
        renderBench();
        syncPiecesDom();
        renderHeader();
        await delay(len >= 6 ? 680 : len === 5 ? 440 : 250);
        if (token !== runToken) return false;
      }
    }

    return clearedAny;
  }

  // ================= ターン終了処理（荷物劣化＆乗車スポーン） =================
  async function finalizeTurn(prevStation, token = runToken) {
    if (token !== runToken) return;
    const stationNum = getStationNumber();

    // 1. 色つき荷物の期限減少（今ターン合体したばかり・新登場はスキップ）
    let anyExpired = false;
    for (const p of state.pieces) {
      if (p.kind === 'B') {
        if (p.justMerged) {
          p.justMerged = false;
          continue;
        }
        p.ttl -= 1;
        if (p.ttl <= 0) {
          p.kind = 'K';
          p.color = 'black';
          p.count = 1;
          p.ttl = 0;
          p.justPopped = true;
          anyExpired = true;
        }
      }
    }

    if (anyExpired) {
      sfx.expireWarn();
    }

    // 2. 新しい乗客／荷物の乗車スポーン
    const stationCfg = getUnlockedConfig(stationNum, state.runSeed);
    const { colors } = stationCfg;
    const isStationArrival = state.moves % MOVES_PER_STATION === 0;
    let spawnCount = 1;
    if (isStationArrival && stationNum >= 8) spawnCount = 2;
    if (isStationArrival && stationNum >= 12) spawnCount = 3;
    if (state.pieces.length <= 1) spawnCount = Math.max(spawnCount, 2);

    for (let i = 0; i < spawnCount; i++) {
      const occupied = new Set(state.pieces.map((p) => `${p.pos[0]},${p.pos[1]}`));
      const empties = [];
      for (let c = 1; c <= 3; c++) {
        for (let r = 0; r < ROWS; r++) {
          if (!occupied.has(`${c},${r}`)) empties.push([c, r]);
        }
      }
      if (empties.length === 0) break;

      const [sc, sr] = empties[Math.floor(Math.random() * empties.length)];
      const roll = Math.random();

      if (stationNum < 3 || roll < 0.58) {
        const col = colors[Math.floor(Math.random() * colors.length)];
        state.pieces.push({
          id: `pc_${nextUid++}`,
          kind: 'P',
          color: col,
          pos: [sc, sr],
          bags: 0,
          count: 1,
          ttl: 0,
          justSpawned: true,
        });
      } else if (stationNum < 5 || roll < 0.87) {
        // 盤面にいる乗客の色を優先して色荷物を出す
        const paxColors = state.pieces.filter((p) => p.kind === 'P').map((p) => p.color);
        const col =
          paxColors.length > 0
            ? paxColors[Math.floor(Math.random() * paxColors.length)]
            : colors[Math.floor(Math.random() * colors.length)];
        state.pieces.push({
          id: `pc_${nextUid++}`,
          kind: 'B',
          color: col,
          pos: [sc, sr],
          bags: 0,
          count: 1,
          ttl: BAG_INITIAL_TTL,
          justSpawned: true,
        });
      } else {
        state.pieces.push({
          id: `pc_${nextUid++}`,
          kind: 'K',
          color: 'black',
          pos: [sc, sr],
          bags: 0,
          count: 1,
          ttl: 0,
          justSpawned: true,
        });
      }
    }

    // 3. 駅到着演出（発車→停車＋LAP 3以降の急カーブ／急加減速）
    if (stationNum > prevStation) {
      const jolts = planStationJolts(stationNum, state.runSeed);
      await playStationTransit(stationNum, stationCfg, jolts, token);
      if (token !== runToken) return;
      await applyTransitJolts(jolts, token);
      if (token !== runToken) return;
    } else {
      renderHeader();
      renderDoorsAndFloor();
      renderBench();
      syncPiecesDom();
    }

    if (state.score > save.bestScore) {
      save.bestScore = state.score;
      persistSave();
    }

    if (!hasAnyValidMove(state)) {
      await delay(300);
      if (token !== runToken) return;
      handleGameOver();
      return;
    }
    updateEscapeHints();
  }

  // ================= 操作実行 =================
  async function executeGlobalSlide(dx, dy) {
    if (!hasStarted || isAnimating || isGameOver || !els.helpModal.hidden) return;

    const prevStation = getStationNumber();
    const { nextState, movedAny, events } = simulateGlobalSlide(state, dx, dy);

    if (!movedAny) {
      sfx.bump();
      events.forEach((ev) => {
        if (ev.type === 'refuse_seat') {
          spawnBubble(ev.col, ev.row, '×', 'warn');
        } else if (ev.type === 'full_bag') {
          spawnBubble(ev.col, ev.row, '満杯', 'warn');
        }
      });
      return;
    }

    const token = runToken;
    isAnimating = true;
    clearResetConfirm();
    clearEscapeHints();

    nextState.moves += 1;
    state = nextState;

    sfx.whoosh();
    renderHeader();
    renderBench();
    syncPiecesDom();
    playSlideFeedback(events);

    await delay(175);
    if (token !== runToken) return;
    await checkAndAnimateColorRushes(events, token);
    if (token !== runToken) return;
    await checkAndAnimateBenchClears(token);
    if (token !== runToken) return;
    await finalizeTurn(prevStation, token);
    if (token !== runToken) return;
    isAnimating = false;
    renderHeader();
  }

  async function executeStandUp(side, row) {
    if (!hasStarted || isAnimating || isGameOver || !els.helpModal.hidden) return;
    const res = inspectStandUp(state, side, row);
    if (!res.ok) {
      if (res.reason === 'empty_seat') return;
      sfx.bump();
      const el = els.benchLayer.querySelector(`.bench-pax.is-${side}[data-row="${row}"]`);
      if (el) {
        el.classList.remove('shake-locked');
        void el.offsetWidth;
        el.classList.add('shake-locked');
      }
      if (res.reason === 'bag_full') {
        spawnBubble(res.aisleCol, row, '満杯', 'warn');
      }
      return;
    }

    const token = runToken;
    isAnimating = true;
    clearResetConfirm();
    clearEscapeHints();
    const prevStation = getStationNumber();

    const benchArr = side === 'left' ? state.leftBench : state.rightBench;
    const { mode, aisleCol, pax, blocker } = res;
    benchArr[row] = null;
    state.moves += 1;

    if (mode === 'empty') {
      state.pieces.push({
        id: `pc_${nextUid++}`,
        kind: 'P',
        color: pax.color,
        pos: [aisleCol, row],
        bags: pax.bags || 0,
        count: pax.count || 1,
        ttl: 0,
        justSpawned: true,
      });
      sfx.seat();
      renderBench();
      syncPiecesDom();
    } else if (mode === 'pickup') {
      const bagVal = blocker.count || 1;
      const pts = 60 * bagVal;
      state.score += pts;
      state.clearedBags = (state.clearedBags || 0) + bagVal;
      state.pieces = state.pieces.filter((p) => p.id !== blocker.id);
      state.pieces.push({
        id: `pc_${nextUid++}`,
        kind: 'P',
        color: pax.color,
        pos: [aisleCol, row],
        bags: (pax.bags || 0) + bagVal,
        count: pax.count || 1,
        ttl: 0,
        justPopped: true,
      });
      sfx.merge();
      renderBench();
      syncPiecesDom();
      spawnBubble(aisleCol, row, `+${pts}`, 'good');
    } else if (mode === 'merge') {
      const newCnt = (blocker.count || 1) + (pax.count || 1);
      const pts = 50 * newCnt;
      state.score += pts;
      blocker.count = newCnt;
      blocker.bags = (blocker.bags || 0) + (pax.bags || 0);
      blocker.justPopped = true;
      sfx.merge();
      renderBench();
      syncPiecesDom();
      spawnBubble(aisleCol, row, `×${newCnt} +${pts}`, 'good');
    }

    await delay(170);
    if (token !== runToken) return;
    await checkAndAnimateBenchClears(token);
    if (token !== runToken) return;
    await finalizeTurn(prevStation, token);
    if (token !== runToken) return;
    isAnimating = false;
    renderHeader();
  }

  // ================= ポインター入力 =================
  function onBoardPointerDown(e) {
    if (!hasStarted || isAnimating || isGameOver || !els.helpModal.hidden) return;
    sfx.init();

    const benchEl = e.target.closest('.bench-pax');
    e.preventDefault();
    activePointer = {
      pointerId: e.pointerId,
      benchSide: benchEl ? benchEl.dataset.side : null,
      benchRow: benchEl ? Number(benchEl.dataset.row) : -1,
      startX: e.clientX,
      startY: e.clientY,
      fired: false,
    };

    try {
      els.carGridWrap.setPointerCapture(e.pointerId);
    } catch (_) {
      // ignore
    }
  }

  function onBoardPointerMove(e) {
    if (!activePointer || e.pointerId !== activePointer.pointerId) return;
    e.preventDefault();
    if (activePointer.fired) return;

    const dx = e.clientX - activePointer.startX;
    const dy = e.clientY - activePointer.startY;
    const threshold = 24;

    if (Math.abs(dx) >= threshold || Math.abs(dy) >= threshold) {
      activePointer.fired = true;
      if (Math.abs(dx) >= Math.abs(dy)) {
        executeGlobalSlide(dx > 0 ? 1 : -1, 0);
      } else {
        // 上下スワイプはベンチ上からでも全員一斉上下スライド！
        executeGlobalSlide(0, dy > 0 ? 1 : -1);
      }
    }
  }

  function onBoardPointerUp(e) {
    if (!activePointer || e.pointerId !== activePointer.pointerId) return;
    const ctx = activePointer;
    activePointer = null;

    try {
      if (els.carGridWrap.hasPointerCapture?.(e.pointerId)) {
        els.carGridWrap.releasePointerCapture(e.pointerId);
      }
    } catch (_) {
      // ignore
    }

    // ベンチの客を軽くタップした場合は1ターンで立ち上がり
    if (e.type === 'pointerup' && !ctx.fired && ctx.benchSide) {
      const dist = Math.hypot(e.clientX - ctx.startX, e.clientY - ctx.startY);
      if (dist < 12) {
        executeStandUp(ctx.benchSide, ctx.benchRow);
      }
    }
  }

  // ================= ルール説明（1画面1説明スワイプ） =================
  function buildHelpSlides() {
    const k = (color, seated = false, cls = '') =>
      `<span class="hv-kokeshi ${cls}">${createKokeshiSvg(color, seated)}</span>`;
    return [
      {
        title: '全員まとめてスライド',
        desc: 'スワイプ（矢印 / WASD）で客も荷物も端まで滑る。\n同色EXITから降車！',
        visual:
          `<div class="hv-scene">` +
          `<div class="hv-mini-car">` +
          `<div class="hv-door-row"><span class="hv-door red">▲ EXIT</span><span class="hv-door blue">▲ EXIT</span></div>` +
          `<div class="hv-grid-3">` +
          `<div class="hv-cell seat">${k('red', true, 'sm')}</div>` +
          `<div class="hv-cell">${k('red', false, 'sm')}</div>` +
          `<div class="hv-cell">${k('blue', false, 'sm')}</div>` +
          `<div class="hv-cell seat"></div>` +
          `<div class="hv-cell"></div>` +
          `<div class="hv-cell">${k('red', false, 'sm')}</div>` +
          `</div></div>` +
          `<div class="hv-arrow-pad" aria-hidden="true">` +
          `<span class="hv-arrow-key empty"></span><span class="hv-arrow-key">↑</span><span class="hv-arrow-key empty"></span>` +
          `<span class="hv-arrow-key">←</span><span class="hv-arrow-key empty"></span><span class="hv-arrow-key">→</span>` +
          `<span class="hv-arrow-key empty"></span><span class="hv-arrow-key">↓</span><span class="hv-arrow-key empty"></span>` +
          `</div></div>`,
      },
      {
        title: '同色・同数で合体',
        desc: '1+1→2、2+2→4のように\n同じ色・同じ数だけ合体できる。',
        visual:
          `<div class="hv-scene">` +
          `<div class="hv-col">` +
          `<div class="hv-row">${k('red', false, 'md')}<span class="hv-op">+</span>${k('red', false, 'md')}<span class="hv-op">→</span><span class="hv-kokeshi md">${createKokeshiSvg('red', false)}<span class="hv-badge">×2</span></span></div>` +
          `<div class="hv-row"><span class="hv-kokeshi md">${createKokeshiSvg('blue', false)}<span class="hv-badge">×2</span></span><span class="hv-op">+</span><span class="hv-kokeshi md">${createKokeshiSvg('blue', false)}<span class="hv-badge">×2</span></span><span class="hv-op">→</span><span class="hv-kokeshi md">${createKokeshiSvg('blue', false)}<span class="hv-badge is-gold">×4</span></span></div>` +
          `</div></div>`,
      },
      {
        title: '座席に座れる条件',
        desc: '隣が同色（反対が別色でも）か空き隣ならOK。\n同色がなく別色の隣だけはNG！',
        visual:
          `<div class="hv-scene">` +
          `<div class="hv-seat-cases">` +
          `<div class="hv-seat-case">` +
          `<div class="hv-seat-strip is-ok">` +
          `<div class="hv-seat-cell"></div>` +
          `<div class="hv-seat-cell is-target-ok">${k('red', true)}</div>` +
          `<div class="hv-seat-cell"></div>` +
          `</div>` +
          `<span class="hv-seat-pill ok">OK</span>` +
          `<span class="hv-seat-cap">両隣が空き</span>` +
          `</div>` +
          `<div class="hv-seat-case">` +
          `<div class="hv-seat-strip is-ok">` +
          `<div class="hv-seat-cell">${k('red', true)}</div>` +
          `<div class="hv-seat-cell is-target-ok">${k('red', true)}</div>` +
          `<div class="hv-seat-cell">${k('blue', true)}</div>` +
          `</div>` +
          `<span class="hv-seat-pill ok">OK</span>` +
          `<span class="hv-seat-cap">同色の隣</span>` +
          `</div>` +
          `<div class="hv-seat-case">` +
          `<div class="hv-seat-strip is-ng">` +
          `<div class="hv-seat-cell">${k('blue', true)}</div>` +
          `<div class="hv-seat-cell is-target-ng">${k('red', true)}<span class="hv-seat-x">×</span></div>` +
          `<div class="hv-seat-cell"></div>` +
          `</div>` +
          `<span class="hv-seat-pill ng">NG</span>` +
          `<span class="hv-seat-cap">別色だけ</span>` +
          `</div>` +
          `</div></div>`,
      },
      {
        title: 'ベンチで4席降車',
        desc: '同じ色が4席そろうと一斉降車。\n黒荷物も1個いっしょに消去！',
        visual:
          `<div class="hv-scene">` +
          `<div class="hv-bench-strip">` +
          `<div class="hv-bench-slot">${k('blue', true)}</div>` +
          `<div class="hv-bench-slot">${k('blue', true)}</div>` +
          `<div class="hv-bench-slot">${k('blue', true)}</div>` +
          `<div class="hv-bench-slot">${k('blue', true)}</div>` +
          `</div>` +
          `<div class="hv-col">` +
          `<span class="hv-chip good">4席そろって降車！</span>` +
          `<span class="hv-chip good">黒荷物も1個消去</span>` +
          `</div></div>`,
      },
      {
        title: '座席から立ち上がる',
        desc: '座席をタップ／クリックで立ち上がり。\n前の同色荷物の回収・合体も可。',
        visual:
          `<div class="hv-scene">` +
          `<div class="hv-stand-pair">` +
          `<div class="hv-cell seat">${k('red', true, 'sm')}<span class="hv-tap-ring"></span></div>` +
          `<div class="hv-cell"></div>` +
          `</div>` +
          `<span class="hv-op">→</span>` +
          `<div class="hv-stand-pair">` +
          `<div class="hv-cell seat"></div>` +
          `<div class="hv-cell">${k('red', false, 'sm')}</div>` +
          `</div></div>`,
      },
      {
        title: '荷物と黒荷物',
        desc: '色荷物は4手放置で黒化。\n黒荷物は×4合体か4席降車で消去。',
        visual:
          `<div class="hv-scene">` +
          `<div class="hv-bag blue"><span class="hv-bag-ttl">4</span></div>` +
          `<span class="hv-op">→</span>` +
          `<div class="hv-bag black">${SVG_LOCK}</div>` +
          `<span class="hv-op">→</span>` +
          `<div class="hv-bag-slot">` +
          `<div class="hv-bag black">${SVG_LOCK}<span class="hv-bag-cnt">×4</span></div>` +
          `<span class="hv-chip good hv-bag-clear-tag">消去！</span>` +
          `</div></div>`,
      },
      {
        title: '周回とイベント',
        desc: '8手ごとに発車、5駅で1周。\n周回するほど出口や揺れが変化！',
        visual:
          `<div class="hv-scene">` +
          `<div class="hv-lap-card">` +
          `<div class="hv-lap-row"><span class="hv-chip l1">LAP 1</span><span>色・荷物が順に登場</span></div>` +
          `<div class="hv-lap-row"><span class="hv-chip l2">LAP 2</span><span>出口シャッフル</span></div>` +
          `<div class="hv-lap-row"><span class="hv-chip l3">LAP 3+</span><span>出口欠け・急カーブ</span></div>` +
          `</div></div>`,
      },
      {
        title: '×8降車で色全消し',
        desc: '×8以上を同色EXITから降ろすと、\nその色の客・荷物が全部一斉降車！',
        visual:
          `<div class="hv-scene">` +
          `<div class="hv-rush-gate">` +
          `<span class="hv-door red">▲ EXIT</span>` +
          `<span class="hv-kokeshi md">${createKokeshiSvg('red', false)}<span class="hv-badge is-rainbow">×8</span></span>` +
          `</div>` +
          `<span class="hv-op">→</span>` +
          `<div class="hv-rush-result">` +
          `<div class="hv-rush-mini-row">${k('red', true, 'sm')}${k('red', false, 'sm')}<span class="hv-bag red xs"></span></div>` +
          `<span class="hv-chip good">同色ぜんぶ降車！</span>` +
          `<span class="hv-rush-note">※黒荷物は残る</span>` +
          `</div></div>`,
      },
      {
        title: '得点① 客のアクション',
        desc: '5連は黒荷物2個、6連は黒荷物全消し！\n合体客は増分+80/人、荷物+100/個。',
        visual:
          `<div class="hv-scene">` +
          `<div class="hv-score-table">` +
          `<div class="hv-score-row is-head"><span class="hv-score-act">アクション</span><span class="hv-score-pts">得点</span></div>` +
          `<div class="hv-score-row is-compact"><span class="hv-score-act">EXIT降車</span><span class="hv-score-pts">100×人×(1+荷)</span></div>` +
          `<div class="hv-score-row is-compact"><span class="hv-score-act">×8全消し（色ラッシュ）</span><span class="hv-score-pts is-gold">+300＋全降車</span></div>` +
          `<div class="hv-score-row is-compact"><span class="hv-score-act">客合体（通路/席/離席）</span><span class="hv-score-pts">50×合体後数</span></div>` +
          `<div class="hv-score-row is-compact"><span class="hv-score-act">着席</span><span class="hv-score-pts">30×人数</span></div>` +
          `<div class="hv-score-row is-compact"><span class="hv-score-act">ベンチ降車（4/5/6連）</span><span class="hv-score-pts is-gold">400/800/1400</span></div>` +
          `</div></div>`,
      },
      {
        title: '得点② 荷物のアクション',
        desc: '黒荷物の掃除は4席降車時におまけ。\n一番大きい黒荷物を優先消去！',
        visual:
          `<div class="hv-scene">` +
          `<div class="hv-score-table">` +
          `<div class="hv-score-row is-head"><span class="hv-score-act">アクション</span><span class="hv-score-pts">得点</span></div>` +
          `<div class="hv-score-row is-compact"><span class="hv-score-act">色荷物回収（通路/席/離席）</span><span class="hv-score-pts is-bag">60×数</span></div>` +
          `<div class="hv-score-row is-compact"><span class="hv-score-act">色荷物合体</span><span class="hv-score-pts is-bag">40×合体後数</span></div>` +
          `<div class="hv-score-row is-compact"><span class="hv-score-act">黒荷物合体（1+1→×2）</span><span class="hv-score-pts">40</span></div>` +
          `<div class="hv-score-row is-compact"><span class="hv-score-act">黒荷物消去（2+2→×4）</span><span class="hv-score-pts is-gold">200</span></div>` +
          `<div class="hv-score-row is-compact"><span class="hv-score-act">黒荷物掃除（4席降車）</span><span class="hv-score-pts is-gold">100</span></div>` +
          `</div></div>`,
      },
    ];
  }

  function setHelpSlide(idx) {
    if (!els.helpTrack || helpSlideCount === 0) return;
    helpSlideIdx = Math.max(0, Math.min(helpSlideCount - 1, idx));
    els.helpTrack.classList.remove('is-dragging');
    els.helpTrack.style.transform = `translate3d(-${helpSlideIdx * 100}%, 0, 0)`;
    if (els.btnHelpPrev) els.btnHelpPrev.disabled = helpSlideIdx === 0;
    if (els.btnHelpNext) els.btnHelpNext.disabled = helpSlideIdx === helpSlideCount - 1;
    if (els.helpDots) {
      Array.from(els.helpDots.children).forEach((dot, i) => {
        const active = i === helpSlideIdx;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    }
  }

  function initHelpCarousel() {
    if (!els.helpTrack || !els.helpDots) return;
    const slides = buildHelpSlides();
    helpSlideCount = slides.length;
    els.helpTrack.innerHTML = '';
    els.helpDots.innerHTML = '';

    slides.forEach((slide, i) => {
      const slideEl = document.createElement('section');
      slideEl.className = 'help-slide';
      slideEl.innerHTML =
        `<div class="help-visual">${slide.visual}</div>` +
        `<h3 class="help-slide-title">${slide.title}</h3>` +
        `<p class="help-slide-desc">${slide.desc.replace(/\n/g, '<br />')}</p>`;
      els.helpTrack.appendChild(slideEl);

      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'help-dot';
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-label', `${i + 1}ページ目: ${slide.title}`);
      dot.addEventListener('click', () => {
        sfx.tap();
        setHelpSlide(i);
      });
      els.helpDots.appendChild(dot);
    });

    if (els.btnHelpPrev) {
      els.btnHelpPrev.addEventListener('click', () => {
        if (helpSlideIdx > 0) {
          sfx.tap();
          setHelpSlide(helpSlideIdx - 1);
        }
      });
    }
    if (els.btnHelpNext) {
      els.btnHelpNext.addEventListener('click', () => {
        if (helpSlideIdx < helpSlideCount - 1) {
          sfx.tap();
          setHelpSlide(helpSlideIdx + 1);
        }
      });
    }

    if (els.helpViewport) {
      const endDrag = (e) => {
        if (!helpPointer || e.pointerId !== helpPointer.pointerId) return;
        const dx = e.clientX - helpPointer.startX;
        const wasDragging = helpPointer.dragging;
        helpPointer = null;
        els.helpTrack.classList.remove('is-dragging');
        if (wasDragging) {
          if (dx <= -36 && helpSlideIdx < helpSlideCount - 1) {
            sfx.tap();
            setHelpSlide(helpSlideIdx + 1);
          } else if (dx >= 36 && helpSlideIdx > 0) {
            sfx.tap();
            setHelpSlide(helpSlideIdx - 1);
          } else {
            setHelpSlide(helpSlideIdx);
          }
        }
      };

      els.helpViewport.addEventListener('pointerdown', (e) => {
        helpPointer = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          dragging: false,
        };
        try {
          els.helpViewport.setPointerCapture(e.pointerId);
        } catch (_) {
          // ignore
        }
      });

      els.helpViewport.addEventListener('pointermove', (e) => {
        if (!helpPointer || e.pointerId !== helpPointer.pointerId) return;
        const dx = e.clientX - helpPointer.startX;
        const dy = e.clientY - helpPointer.startY;
        if (!helpPointer.dragging) {
          if (Math.abs(dx) < 8) return;
          if (Math.abs(dy) > Math.abs(dx)) {
            helpPointer = null;
            return;
          }
          helpPointer.dragging = true;
          els.helpTrack.classList.add('is-dragging');
        }
        e.preventDefault();
        const width = els.helpViewport.clientWidth || 300;
        let offsetPx = dx;
        if ((helpSlideIdx === 0 && dx > 0) || (helpSlideIdx === helpSlideCount - 1 && dx < 0)) {
          offsetPx = dx * 0.25;
        }
        const pct = -helpSlideIdx * 100 + (offsetPx / width) * 100;
        els.helpTrack.style.transform = `translate3d(${pct}%, 0, 0)`;
      });

      els.helpViewport.addEventListener('pointerup', endDrag);
      els.helpViewport.addEventListener('pointercancel', endDrag);
    }

    setHelpSlide(0);
  }

  function openHelpModal() {
    sfx.tap();
    setHelpSlide(0);
    els.helpModal.hidden = false;
  }

  function closeHelpModal() {
    els.helpModal.hidden = true;
  }

  function startGame() {
    if (hasStarted) return;
    sfx.init();
    sfx.tap();
    hasStarted = true;
    if (els.startOverlay) els.startOverlay.hidden = true;
  }

  // ================= 週間ランキング =================
  async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 8000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...options, signal: ctrl.signal });
      let data = null;
      try {
        data = await res.json();
      } catch (_) {
        data = null;
      }
      return { ok: res.ok, status: res.status, data };
    } finally {
      clearTimeout(timer);
    }
  }

  function setRankingTabUi(week) {
    activeRankingWeek = week === 'prev' ? 'prev' : 'current';
    if (els.btnRankCurrent) {
      const on = activeRankingWeek === 'current';
      els.btnRankCurrent.classList.toggle('is-active', on);
      els.btnRankCurrent.setAttribute('aria-selected', on ? 'true' : 'false');
    }
    if (els.btnRankPrev) {
      const on = activeRankingWeek === 'prev';
      els.btnRankPrev.classList.toggle('is-active', on);
      els.btnRankPrev.setAttribute('aria-selected', on ? 'true' : 'false');
    }
  }

  function renderRankingMessage(msg) {
    if (!els.rankingList) return;
    els.rankingList.innerHTML = '';
    const el = document.createElement('div');
    el.className = 'ranking-empty';
    el.textContent = msg;
    els.rankingList.appendChild(el);
    if (els.rankingMeBar) els.rankingMeBar.hidden = true;
  }

  async function loadRanking(week = activeRankingWeek) {
    if (!els.rankingList) return;
    setRankingTabUi(week);
    const seq = ++rankingFetchSeq;
    if (els.rankingPeriod) els.rankingPeriod.textContent = '';
    renderRankingMessage('読み込み中…');

    try {
      const qs = `week=${encodeURIComponent(activeRankingWeek)}&player_id=${encodeURIComponent(save.playerId)}`;
      const { ok, data } = await fetchJsonWithTimeout(`/api/ranking?${qs}`);
      if (seq !== rankingFetchSeq) return;
      if (!ok || !data || !Array.isArray(data.entries)) {
        renderRankingMessage(data?.error || 'ランキングに接続できませんでした');
        return;
      }

      if (els.rankingPeriod) {
        els.rankingPeriod.textContent = data.weekLabel ? `${data.weekLabel}` : '';
      }

      els.rankingList.innerHTML = '';
      if (data.entries.length === 0) {
        renderRankingMessage(
          activeRankingWeek === 'prev'
            ? '先週の記録はありません'
            : 'まだ記録がありません。一番乗りを目指そう！'
        );
        return;
      }

      let meInTop = false;
      for (const entry of data.entries) {
        if (entry.is_me) meInTop = true;
        const row = document.createElement('div');
        row.className = `ranking-row${entry.is_me ? ' is-me' : ''}`;

        const rankEl = document.createElement('span');
        rankEl.className = `ranking-rank${entry.rank <= 3 ? ` is-${entry.rank}` : ''}`;
        rankEl.textContent = String(entry.rank);

        const info = document.createElement('div');
        info.className = 'ranking-info';

        const nameEl = document.createElement('span');
        nameEl.className = 'ranking-name';
        nameEl.textContent = entry.name || 'ななし';

        const metaEl = document.createElement('span');
        metaEl.className = 'ranking-meta';
        metaEl.textContent = `L${entry.lap} ST.${entry.station} · 降${entry.exited}`;

        info.appendChild(nameEl);
        info.appendChild(metaEl);

        const scoreEl = document.createElement('span');
        scoreEl.className = 'ranking-score';
        scoreEl.textContent = Number(entry.score || 0).toLocaleString();

        row.appendChild(rankEl);
        row.appendChild(info);
        row.appendChild(scoreEl);
        els.rankingList.appendChild(row);
      }

      if (els.rankingMeBar) {
        if (!meInTop && data.me) {
          els.rankingMeBar.innerHTML = '';
          const tag = document.createElement('span');
          tag.className = 'ranking-me-tag';
          tag.textContent = `あなた ${data.me.rank}位`;

          const info = document.createElement('div');
          info.className = 'ranking-info';
          const nameEl = document.createElement('span');
          nameEl.className = 'ranking-name';
          nameEl.textContent = data.me.name || 'ななし';
          info.appendChild(nameEl);

          const scoreEl = document.createElement('span');
          scoreEl.className = 'ranking-score';
          scoreEl.textContent = Number(data.me.score || 0).toLocaleString();

          els.rankingMeBar.appendChild(tag);
          els.rankingMeBar.appendChild(info);
          els.rankingMeBar.appendChild(scoreEl);
          els.rankingMeBar.hidden = false;
        } else {
          els.rankingMeBar.hidden = true;
        }
      }
    } catch (_) {
      if (seq !== rankingFetchSeq) return;
      renderRankingMessage('ランキングに接続できませんでした');
    }
  }

  function openRankingModal(week = 'current') {
    if (!els.rankingModal) return;
    sfx.tap();
    els.rankingModal.hidden = false;
    loadRanking(week);
  }

  function closeRankingModal() {
    if (els.rankingModal) els.rankingModal.hidden = true;
  }

  async function submitCurrentScore() {
    if (!isGameOver || runSubmitted || !state || state.score <= 0) return;
    if (!els.btnSubmitRanking || !els.rankingSubmitStatus) return;

    const rawName = els.rankingNameInput ? els.rankingNameInput.value : '';
    const trimmedName = [...rawName.trim()].slice(0, 12).join('');
    save.rankingName = trimmedName;
    persistSave();

    const stationNum = getStationNumber();
    const { lap } = getLapInfo(stationNum);
    const clearedBags = state.clearedBags || 0;

    els.btnSubmitRanking.disabled = true;
    if (els.rankingNameInput) els.rankingNameInput.disabled = true;
    els.rankingSubmitStatus.classList.remove('is-error');
    els.rankingSubmitStatus.textContent = '送信中…';

    try {
      const { ok, data } = await fetchJsonWithTimeout('/api/ranking', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          player_id: save.playerId,
          player_name: trimmedName,
          score: state.score,
          station: stationNum,
          lap,
          exited: state.exitedCount,
          bags: clearedBags,
          run_id: currentRunId,
        }),
      });

      if (!ok || !data?.ok) {
        els.rankingSubmitStatus.classList.add('is-error');
        els.rankingSubmitStatus.textContent = data?.error || '登録できませんでした';
        els.btnSubmitRanking.disabled = false;
        if (els.rankingNameInput) els.rankingNameInput.disabled = false;
        return;
      }

      runSubmitted = true;
      runSubmittedRank = Number(data.rank) || null;
      els.btnSubmitRanking.textContent = '登録済み';
      if (data.updated) {
        els.rankingSubmitStatus.textContent = `今週 ${data.rank}位 に登録しました！（${data.name}）`;
        if (els.resultRankPreview) {
          els.resultRankPreview.classList.remove('is-loading');
          els.resultRankPreview.classList.add('is-rankin');
          els.resultRankPreview.textContent = `今週 ${data.rank}位 に登録済み！`;
          els.resultRankPreview.hidden = false;
        }
        sfx.merge();
      } else if (data.alreadySubmitted) {
        els.rankingSubmitStatus.textContent = `登録済みです（今週 ${data.rank}位）`;
      } else {
        els.rankingSubmitStatus.textContent = `今週の自己ベスト（${Number(data.bestScore || 0).toLocaleString()} / ${data.rank}位）を維持しました`;
      }
    } catch (_) {
      els.rankingSubmitStatus.classList.add('is-error');
      els.rankingSubmitStatus.textContent = '通信できませんでした';
      els.btnSubmitRanking.disabled = false;
      if (els.rankingNameInput) els.rankingNameInput.disabled = false;
    }
  }

  async function loadResultRankPreview(score) {
    const seq = ++resultPreviewSeq;
    const previewEl = els.resultRankPreview;
    const submitBox = els.rankingSubmitBox;
    if (!previewEl && !submitBox) return;

    if (submitBox) submitBox.hidden = true;
    if (score <= 0) {
      if (previewEl) previewEl.hidden = true;
      return;
    }

    if (previewEl) {
      previewEl.classList.remove('is-rankin');
      previewEl.classList.add('is-loading');
      previewEl.textContent = '順位を確認中…';
      previewEl.hidden = false;
    }

    try {
      const qs =
        `week=current&player_id=${encodeURIComponent(save.playerId)}` +
        `&preview_score=${encodeURIComponent(String(score))}`;
      const { ok, data } = await fetchJsonWithTimeout(`/api/ranking?${qs}`);
      if (seq !== resultPreviewSeq || !isGameOver || els.resultModal.hidden) return;
      if (!ok || !data?.preview) {
        if (previewEl) {
          previewEl.classList.remove('is-loading', 'is-rankin');
          previewEl.textContent = '順位を確認できませんでした';
        }
        return;
      }

      const { projectedRank, isWeeklyBest, canRegister } = data.preview;
      if (previewEl) previewEl.classList.remove('is-loading');

      if (canRegister) {
        if (previewEl) {
          previewEl.classList.add('is-rankin');
          previewEl.textContent = `今週 ${projectedRank}位 ランクイン！`;
          previewEl.hidden = false;
        }
        if (submitBox) {
          submitBox.hidden = false;
          if (els.rankingNameInput) {
            els.rankingNameInput.value = save.rankingName || '';
            els.rankingNameInput.disabled = runSubmitted;
          }
          if (els.btnSubmitRanking) {
            els.btnSubmitRanking.disabled = runSubmitted;
            els.btnSubmitRanking.textContent = runSubmitted ? '登録済み' : 'ランキング登録';
          }
          if (els.rankingSubmitStatus) {
            els.rankingSubmitStatus.classList.remove('is-error');
            els.rankingSubmitStatus.textContent = '';
          }
        }
      } else if (isWeeklyBest) {
        if (previewEl) {
          previewEl.classList.remove('is-rankin');
          previewEl.textContent = `今週 ${projectedRank}位相当（登録は20位以内）`;
          previewEl.hidden = false;
        }
      } else {
        if (previewEl) {
          previewEl.classList.remove('is-rankin');
          const meRank = data.me?.rank;
          const meScore = Number(data.me?.score || 0).toLocaleString();
          previewEl.textContent = meRank
            ? `今週のベスト：${meScore}（現在 ${meRank}位）`
            : `今週 ${projectedRank}位相当`;
          previewEl.hidden = false;
        }
      }
    } catch (_) {
      if (seq !== resultPreviewSeq || !isGameOver || els.resultModal.hidden) return;
      if (previewEl) {
        previewEl.classList.remove('is-loading', 'is-rankin');
        previewEl.textContent = '順位を確認できませんでした';
      }
    }
  }

  // ================= ゲームオーバー＆リセット =================
  function handleGameOver() {
    isGameOver = true;
    sfx.gameOver();

    const isNewRecord = state.score > 0 && state.score > runStartBest;
    if (state.score > save.bestScore) {
      save.bestScore = state.score;
      persistSave();
    }

    const stationNum = getStationNumber();
    const { lap } = getLapInfo(stationNum);
    const clearedBags = state.clearedBags || 0;

    els.modalBadge.textContent = isNewRecord ? 'NEW RECORD' : 'TRAIN FULL';
    els.modalBadge.classList.toggle('is-record', isNewRecord);
    els.modalTitle.textContent = '満員停車';

    els.resultScoreBig.textContent = `${state.score.toLocaleString()} pts`;
    els.resStationVal.textContent = `ST.${stationNum}`;
    els.resStationSub.textContent = `LAP ${lap}`;
    els.resExitedVal.textContent = `${state.exitedCount}`;
    els.resBagsVal.textContent = `${clearedBags}`;

    loadResultRankPreview(state.score);

    els.modalActions.innerHTML = '';
    const retryBtn = document.createElement('button');
    retryBtn.className = 'btn-primary';
    retryBtn.type = 'button';
    retryBtn.textContent = 'もう一度';
    retryBtn.addEventListener('click', resetGame);
    els.modalActions.appendChild(retryBtn);

    const shareBtn = document.createElement('button');
    shareBtn.className = 'btn-share-x';
    shareBtn.type = 'button';
    shareBtn.textContent = 'Xでシェア';
    shareBtn.addEventListener('click', () => {
      sfx.tap();
      shareToX({
        score: state.score,
        stationNum,
        lap,
        exitedCount: state.exitedCount,
        clearedBags,
        rank: runSubmittedRank,
      });
    });
    els.modalActions.appendChild(shareBtn);

    const rankBtn = document.createElement('button');
    rankBtn.className = 'btn-ranking-open';
    rankBtn.type = 'button';
    rankBtn.textContent = '週間ランキングを見る';
    rankBtn.addEventListener('click', () => openRankingModal('current'));
    els.modalActions.appendChild(rankBtn);

    els.resultModal.hidden = false;
  }

  function shareToX({ score, stationNum, lap, exitedCount, clearedBags, rank }) {
    const gameUrl = `${window.location.origin}${window.location.pathname}`;
    const rankPart = rank ? `・週間${rank}位` : '';
    const text =
      `ぎゅうぎゅうトレイン ${score.toLocaleString()}点${rankPart}（LAP ${lap} / ST.${stationNum} / 降客${exitedCount} / 荷物${clearedBags}）\n` +
      `#ぎゅうぎゅうトレイン #ブラウザゲーム\n`;
    const shareUrl =
      `https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(gameUrl)}`;
    const win = window.open(shareUrl, '_blank', 'noopener,noreferrer');
    if (!win) {
      window.location.href = shareUrl;
    }
  }

  function initAdSlot() {
    const usePcAd = window.matchMedia('(min-width: 760px) and (hover: hover) and (pointer: fine)').matches;
    if (els.adPlaceholder) els.adPlaceholder.hidden = IS_PRODUCTION;
    if (els.adPlaceholderPc) els.adPlaceholderPc.hidden = IS_PRODUCTION;
    if (!IS_PRODUCTION) return;

    const target = usePcAd ? els.adContainerPc : els.adContainer;
    const adId = usePcAd ? ADMAX_PC_ID : ADMAX_SP_ID;
    if (!target || target.querySelector('.admax-ads')) return;

    const adEl = document.createElement('div');
    adEl.className = 'admax-ads';
    adEl.dataset.admaxId = adId;
    adEl.style.display = 'inline-block';
    if (usePcAd) {
      adEl.style.width = '728px';
      adEl.style.height = '90px';
    }
    target.appendChild(adEl);

    window.admaxads = window.admaxads || [];
    window.admaxads.push({ admax_id: adId, type: 'banner' });

    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.charset = 'utf-8';
    script.src = 'https://adm.shinobi.jp/st/t.js';
    script.async = true;
    target.appendChild(script);
  }

  function clearResetConfirm() {
    if (resetConfirmTimer) {
      clearTimeout(resetConfirmTimer);
      resetConfirmTimer = null;
    }
    if (els.btnReset) {
      els.btnReset.classList.remove('is-confirm');
      els.btnReset.setAttribute('aria-label', 'やり直す');
      const txt = els.btnReset.querySelector('.btn-txt');
      if (txt) txt.textContent = '最初';
    }
  }

  function onResetButtonClick() {
    sfx.tap();
    if (!isGameOver && state && state.moves > 0 && !els.btnReset.classList.contains('is-confirm')) {
      els.btnReset.classList.add('is-confirm');
      els.btnReset.setAttribute('aria-label', 'もう一度押してリセット');
      const txt = els.btnReset.querySelector('.btn-txt');
      if (txt) txt.textContent = '確認?';
      resetConfirmTimer = setTimeout(clearResetConfirm, 2600);
      return;
    }
    resetGame();
  }

  function resetGame() {
    clearResetConfirm();
    clearEscapeHints();
    runToken += 1;
    resultPreviewSeq += 1;
    state = createInitialState();
    runStartBest = save.bestScore;
    currentRunId = generatePlayerId();
    runSubmitted = false;
    runSubmittedRank = null;
    if (els.resultRankPreview) els.resultRankPreview.hidden = true;
    if (els.rankingSubmitBox) els.rankingSubmitBox.hidden = true;
    lastRenderedScore = 0;
    isAnimating = false;
    isGameOver = false;
    activePointer = null;
    els.fxLayer.innerHTML = '';
    if (els.stationTransit) els.stationTransit.hidden = true;
    if (els.joltFlash) els.joltFlash.hidden = true;
    clearFeverFlash();
    els.trainCar.classList.remove(
      'is-departing',
      'is-bump',
      'is-bump-heavy',
      'is-jackpot-shake',
      'is-jolt-warn',
      'is-jolt-left',
      'is-jolt-right',
      'is-jolt-up',
      'is-jolt-down'
    );
    els.resultModal.hidden = true;
    if (els.startBestVal) {
      els.startBestVal.textContent = save.bestScore.toLocaleString();
    }
    renderAll();
  }

  function bindEvents() {
    els.carGridWrap.addEventListener('pointerdown', onBoardPointerDown);
    window.addEventListener('pointermove', onBoardPointerMove, { passive: false });
    window.addEventListener('pointerup', onBoardPointerUp);
    window.addEventListener('pointercancel', onBoardPointerUp);

    if (els.btnStart) {
      els.btnStart.addEventListener('click', startGame);
    }
    if (els.btnStartRanking) {
      els.btnStartRanking.addEventListener('click', () => openRankingModal('current'));
    }
    if (els.btnStartHelp) {
      els.btnStartHelp.addEventListener('click', openHelpModal);
    }
    if (els.btnSubmitRanking) {
      els.btnSubmitRanking.addEventListener('click', submitCurrentScore);
    }
    if (els.rankingNameInput) {
      els.rankingNameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          submitCurrentScore();
        }
      });
    }
    if (els.btnCloseRanking) {
      els.btnCloseRanking.addEventListener('click', closeRankingModal);
    }
    if (els.rankingModal) {
      els.rankingModal.addEventListener('click', (e) => {
        if (e.target === els.rankingModal) closeRankingModal();
      });
    }
    if (els.btnRankCurrent) {
      els.btnRankCurrent.addEventListener('click', () => {
        if (activeRankingWeek !== 'current') {
          sfx.tap();
          loadRanking('current');
        }
      });
    }
    if (els.btnRankPrev) {
      els.btnRankPrev.addEventListener('click', () => {
        if (activeRankingWeek !== 'prev') {
          sfx.tap();
          loadRanking('prev');
        }
      });
    }

    els.btnReset.addEventListener('click', onResetButtonClick);

    sfx.muted = save.muted;
    els.soundIcon.innerHTML = sfx.muted ? SVG_SOUND_OFF : SVG_SOUND_ON;
    els.btnSound.addEventListener('click', () => {
      sfx.muted = !sfx.muted;
      save.muted = sfx.muted;
      persistSave();
      els.soundIcon.innerHTML = sfx.muted ? SVG_SOUND_OFF : SVG_SOUND_ON;
      if (!sfx.muted) sfx.tap();
    });

    els.btnHelp.addEventListener('click', openHelpModal);
    els.btnCloseHelp.addEventListener('click', closeHelpModal);
    els.helpModal.addEventListener('click', (e) => {
      if (e.target === els.helpModal) closeHelpModal();
    });

    if (els.btnPrivacy && els.privacyModal) {
      els.btnPrivacy.addEventListener('click', () => {
        sfx.tap();
        els.privacyModal.hidden = false;
      });
    }
    if (els.btnClosePrivacy && els.privacyModal) {
      els.btnClosePrivacy.addEventListener('click', () => {
        els.privacyModal.hidden = true;
      });
    }
    if (els.privacyModal) {
      els.privacyModal.addEventListener('click', (e) => {
        if (e.target === els.privacyModal) els.privacyModal.hidden = true;
      });
    }

    window.addEventListener('resize', handleViewportResize);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleViewportResize);
    }
    if (typeof ResizeObserver !== 'undefined' && els.trainViewport) {
      const ro = new ResizeObserver(handleViewportResize);
      ro.observe(els.trainViewport);
    }

    window.addEventListener('keydown', (e) => {
      if (els.rankingModal && !els.rankingModal.hidden) {
        if (e.key === 'Escape') closeRankingModal();
        return;
      }
      if (els.privacyModal && !els.privacyModal.hidden) {
        if (e.key === 'Escape') els.privacyModal.hidden = true;
        return;
      }
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
        return;
      }
      if (!els.helpModal.hidden) {
        if (e.key === 'Escape') {
          closeHelpModal();
          return;
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          if (helpSlideIdx > 0) { sfx.tap(); setHelpSlide(helpSlideIdx - 1); }
          return;
        }
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          if (helpSlideIdx < helpSlideCount - 1) { sfx.tap(); setHelpSlide(helpSlideIdx + 1); }
          return;
        }
        return;
      }

      if (!hasStarted) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startGame();
        }
        return;
      }

      if (isAnimating || isGameOver) return;

      if (e.key === 'Enter' || e.key === ' ') {
        const focusedBench = document.activeElement?.closest?.('.bench-pax');
        if (focusedBench) {
          e.preventDefault();
          executeStandUp(focusedBench.dataset.side, Number(focusedBench.dataset.row));
          return;
        }
      }

      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); executeGlobalSlide(0, -1); }
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); executeGlobalSlide(0, 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); executeGlobalSlide(-1, 0); }
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); executeGlobalSlide(1, 0); }
    });
  }

  initAdSlot();
  initHelpCarousel();
  bindEvents();
  resetGame();
})();
