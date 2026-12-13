(() => {
  'use strict';

  const COLS = 5;
  const ROWS = 8;
  const STORAGE_KEY = 'densha_jam_save_v2';

  const COLOR_LABELS = {
    red: '赤',
    blue: '青',
    green: '緑',
    yellow: '黄',
  };

  /**
   * 全10ステージ（Python BFSソルバーで可解性・最短手数検証済み）
   * - doors: { id, edge: 'top'|'bottom'|'left'|'right', positions: number[], color }
   * - leftBench / rightBench: { rows: number[], values: (0|1|2)[] }
   * - blocks: { id, kind: 'exit'|'seeker'|'obstacle', color, cells: [dc,dr][], pos: [c,r] }
   */
  const STAGES = [
    {
      stage: 1,
      title: 'まずはドアへスワイプ！',
      line: '山手線 ・ 快速',
      parMoves: 4,
      guideIcon: '👆',
      guide: '色グループを同じ色のドアへ一気に滑らせよう！',
      doors: [
        { id: 'd1', edge: 'top', positions: [1, 2], color: 'red' },
        { id: 'd2', edge: 'bottom', positions: [2, 3], color: 'blue' },
        { id: 'd3', edge: 'right', positions: [0], color: 'green' },
      ],
      leftBench: { rows: [1, 2, 3, 4, 5, 6], values: [1, 1, 1, 1, 1, 1] },
      rightBench: { rows: [1, 2, 3, 4, 5, 6], values: [1, 1, 1, 1, 1, 1] },
      blocks: [
        { id: 'B1', kind: 'exit', color: 'blue', cells: [[0, 0], [0, 1]], pos: [1, 2] },
        { id: 'R1', kind: 'exit', color: 'red', cells: [[0, 0], [1, 0]], pos: [2, 4] },
        { id: 'G1', kind: 'exit', color: 'green', cells: [[0, 0], [1, 0]], pos: [1, 5] },
        { id: 'O1', kind: 'obstacle', color: 'obstacle', cells: [[0, 0]], pos: [3, 3] },
      ],
    },
    {
      stage: 2,
      title: '席を詰めて道を開けよう！',
      line: '中央線 ・ 快速',
      parMoves: 3,
      guideIcon: '🪑',
      guide: '左の座席を詰めて2席空けると、黄色の立ち客が座るよ！',
      doors: [
        { id: 'd1', edge: 'top', positions: [1, 2], color: 'red' },
        { id: 'd2', edge: 'bottom', positions: [2, 3], color: 'blue' },
      ],
      leftBench: { rows: [1, 2, 3, 4, 5, 6], values: [1, 0, 1, 0, 1, 1] },
      rightBench: { rows: [1, 2, 3, 4, 5, 6], values: [1, 1, 1, 1, 1, 1] },
      blocks: [
        { id: 'S1', kind: 'seeker', color: 'seeker', cells: [[0, 0]], pos: [2, 1] },
        { id: 'R1', kind: 'exit', color: 'red', cells: [[0, 0], [0, 1]], pos: [2, 3] },
        { id: 'B1', kind: 'exit', color: 'blue', cells: [[0, 0], [1, 0]], pos: [1, 5] },
        { id: 'O1', kind: 'obstacle', color: 'obstacle', cells: [[0, 0]], pos: [1, 1] },
        { id: 'O2', kind: 'obstacle', color: 'obstacle', cells: [[0, 0]], pos: [3, 1] },
      ],
    },
    {
      stage: 3,
      title: '爆睡客を避けて座らせよう',
      line: '京浜東北線 ・ 各駅',
      parMoves: 4,
      guideIcon: '💤',
      guide: '左は爆睡客が邪魔！右のベンチを詰めて空席を作ろう',
      doors: [
        { id: 'd1', edge: 'top', positions: [1, 2], color: 'red' },
        { id: 'd2', edge: 'right', positions: [0], color: 'blue' },
        { id: 'd3', edge: 'bottom', positions: [1, 2], color: 'green' },
      ],
      leftBench: { rows: [1, 2, 3, 4, 5, 6], values: [1, 0, 1, 2, 1, 1] },
      rightBench: { rows: [1, 2, 3, 4, 5, 6], values: [1, 1, 0, 1, 0, 1] },
      blocks: [
        { id: 'S1', kind: 'seeker', color: 'seeker', cells: [[0, 0]], pos: [2, 2] },
        { id: 'R1', kind: 'exit', color: 'red', cells: [[0, 0], [0, 1]], pos: [2, 3] },
        { id: 'B1', kind: 'exit', color: 'blue', cells: [[0, 0], [1, 0]], pos: [1, 0] },
        { id: 'G1', kind: 'exit', color: 'green', cells: [[0, 0], [1, 0]], pos: [1, 5] },
        { id: 'O1', kind: 'obstacle', color: 'obstacle', cells: [[0, 0]], pos: [1, 2] },
        { id: 'O2', kind: 'obstacle', color: 'obstacle', cells: [[0, 0]], pos: [3, 2] },
      ],
    },
    {
      stage: 4,
      title: '大きな4人組を運べ！',
      line: '東海道線 ・ 通勤快速',
      parMoves: 4,
      guideIcon: '👥',
      guide: 'ベンチはまとめて玉突きスライドできるよ！',
      doors: [
        { id: 'd1', edge: 'top', positions: [1, 2], color: 'red' },
        { id: 'd2', edge: 'right', positions: [0], color: 'blue' },
        { id: 'd3', edge: 'bottom', positions: [2, 3], color: 'yellow' },
      ],
      leftBench: { rows: [1, 2, 3, 4, 5, 6], values: [0, 1, 0, 1, 1, 1] },
      rightBench: { rows: [1, 2, 3, 4, 5, 6], values: [1, 1, 1, 1, 1, 1] },
      blocks: [
        { id: 'R1', kind: 'exit', color: 'red', cells: [[0, 0], [1, 0], [0, 1], [1, 1]], pos: [1, 4] },
        { id: 'B1', kind: 'exit', color: 'blue', cells: [[0, 0], [1, 0]], pos: [1, 2] },
        { id: 'Y1', kind: 'exit', color: 'yellow', cells: [[0, 0], [0, 1]], pos: [3, 2] },
        { id: 'S1', kind: 'seeker', color: 'seeker', cells: [[0, 0]], pos: [1, 1] },
        { id: 'O1', kind: 'obstacle', color: 'obstacle', cells: [[0, 0]], pos: [3, 1] },
      ],
    },
    {
      stage: 5,
      title: '2人組の席待ち登場！',
      line: '東横線 ・ 特急',
      parMoves: 4,
      guideIcon: '💞',
      guide: '2人組の席待ちは連続2席が空くとまとめて座るぞ！',
      doors: [
        { id: 'd1', edge: 'top', positions: [1, 2], color: 'red' },
        { id: 'd2', edge: 'bottom', positions: [1, 2], color: 'green' },
        { id: 'd3', edge: 'right', positions: [7], color: 'blue' },
      ],
      leftBench: { rows: [1, 2, 3, 4, 5, 6], values: [1, 1, 1, 2, 1, 1] },
      rightBench: { rows: [1, 2, 3, 4, 5, 6], values: [1, 0, 1, 1, 0, 1] },
      blocks: [
        { id: 'S1', kind: 'seeker', color: 'seeker', cells: [[0, 0], [1, 0]], pos: [1, 2] },
        { id: 'R1', kind: 'exit', color: 'red', cells: [[0, 0], [0, 1]], pos: [3, 2] },
        { id: 'B1', kind: 'exit', color: 'blue', cells: [[0, 0], [1, 0]], pos: [1, 4] },
        { id: 'G1', kind: 'exit', color: 'green', cells: [[0, 0], [0, 1]], pos: [2, 5] },
        { id: 'O1', kind: 'obstacle', color: 'obstacle', cells: [[0, 0]], pos: [3, 1] },
        { id: 'O2', kind: 'obstacle', color: 'obstacle', cells: [[0, 0]], pos: [1, 6] },
      ],
    },
    {
      stage: 6,
      title: 'L字グループの大脱出',
      line: '総武線 ・ 快速',
      parMoves: 4,
      guideIcon: '🧩',
      guide: 'L字型は隙間をすり抜けてスイスイ滑れるよ！',
      doors: [
        { id: 'd1', edge: 'top', positions: [1, 2], color: 'green' },
        { id: 'd2', edge: 'right', positions: [0], color: 'yellow' },
        { id: 'd3', edge: 'bottom', positions: [2, 3], color: 'red' },
      ],
      leftBench: { rows: [1, 2, 3, 4, 5, 6], values: [1, 0, 1, 0, 2, 1] },
      rightBench: { rows: [1, 2, 3, 4, 5, 6], values: [1, 1, 1, 1, 1, 1] },
      blocks: [
        { id: 'G1', kind: 'exit', color: 'green', cells: [[0, 0], [0, 1], [1, 1]], pos: [2, 4] },
        { id: 'Y1', kind: 'exit', color: 'yellow', cells: [[0, 0], [1, 0]], pos: [1, 2] },
        { id: 'R1', kind: 'exit', color: 'red', cells: [[0, 0], [0, 1]], pos: [1, 3] },
        { id: 'S1', kind: 'seeker', color: 'seeker', cells: [[0, 0]], pos: [2, 1] },
        { id: 'O1', kind: 'obstacle', color: 'obstacle', cells: [[0, 0]], pos: [1, 1] },
      ],
    },
    {
      stage: 7,
      title: '中央ドア登場！4色ラッシュ',
      line: '埼京線 ・ 通勤快速',
      parMoves: 5,
      guideIcon: '🚪',
      guide: 'ベンチの真ん中にもドアが！緑を左へ一気に逃がそう',
      doors: [
        { id: 'd1', edge: 'top', positions: [1, 2], color: 'red' },
        { id: 'd2', edge: 'bottom', positions: [1, 2], color: 'blue' },
        { id: 'd3', edge: 'left', positions: [3, 4], color: 'green' },
        { id: 'd4', edge: 'bottom', positions: [3, 4], color: 'yellow' },
      ],
      leftBench: { rows: [1, 2, 5, 6], values: [1, 0, 1, 0] },
      rightBench: { rows: [1, 2, 3, 4, 5, 6], values: [1, 0, 1, 0, 1, 1] },
      blocks: [
        { id: 'G1', kind: 'exit', color: 'green', cells: [[0, 0], [1, 0]], pos: [2, 4] },
        { id: 'Y1', kind: 'exit', color: 'yellow', cells: [[0, 0], [0, 1]], pos: [3, 1] },
        { id: 'R1', kind: 'exit', color: 'red', cells: [[0, 0], [0, 1]], pos: [1, 4] },
        { id: 'B1', kind: 'exit', color: 'blue', cells: [[0, 0], [1, 0]], pos: [1, 2] },
        { id: 'S1', kind: 'seeker', color: 'seeker', cells: [[0, 0]], pos: [1, 3] },
        { id: 'O1', kind: 'obstacle', color: 'obstacle', cells: [[0, 0]], pos: [1, 1] },
        { id: 'O2', kind: 'obstacle', color: 'obstacle', cells: [[0, 0]], pos: [1, 6] },
      ],
    },
    {
      stage: 8,
      title: 'ダブル着席コンボ！',
      line: '阪急線 ・ 特急',
      parMoves: 5,
      guideIcon: '✨',
      guide: '左右両方のベンチを動かして通路をスッキリさせよう！',
      doors: [
        { id: 'd1', edge: 'top', positions: [1, 2], color: 'red' },
        { id: 'd2', edge: 'right', positions: [0], color: 'blue' },
        { id: 'd3', edge: 'bottom', positions: [1, 2], color: 'yellow' },
        { id: 'd4', edge: 'left', positions: [7], color: 'green' },
      ],
      leftBench: { rows: [1, 2, 3, 4, 5, 6], values: [1, 0, 1, 1, 0, 1] },
      rightBench: { rows: [1, 2, 3, 4, 5, 6], values: [1, 0, 1, 0, 1, 2] },
      blocks: [
        { id: 'S1', kind: 'seeker', color: 'seeker', cells: [[0, 0]], pos: [2, 1] },
        { id: 'S2', kind: 'seeker', color: 'seeker', cells: [[0, 0], [1, 0]], pos: [1, 4] },
        { id: 'R1', kind: 'exit', color: 'red', cells: [[0, 0], [0, 1]], pos: [2, 2] },
        { id: 'B1', kind: 'exit', color: 'blue', cells: [[0, 0], [1, 0]], pos: [1, 0] },
        { id: 'Y1', kind: 'exit', color: 'yellow', cells: [[0, 0], [0, 1]], pos: [3, 2] },
        { id: 'G1', kind: 'exit', color: 'green', cells: [[0, 0], [1, 0]], pos: [1, 6] },
        { id: 'O1', kind: 'obstacle', color: 'obstacle', cells: [[0, 0]], pos: [1, 1] },
        { id: 'O2', kind: 'obstacle', color: 'obstacle', cells: [[0, 0]], pos: [3, 1] },
      ],
    },
    {
      stage: 9,
      title: 'ラッシュアワー大混雑',
      line: '東西線 ・ 快速',
      parMoves: 5,
      guideIcon: '🚃',
      guide: '大きいグループから先に捌くと一気に広がるよ！',
      doors: [
        { id: 'd1', edge: 'top', positions: [1, 2], color: 'blue' },
        { id: 'd2', edge: 'right', positions: [3, 4], color: 'red' },
        { id: 'd3', edge: 'bottom', positions: [1, 2], color: 'green' },
        { id: 'd4', edge: 'right', positions: [7], color: 'yellow' },
      ],
      leftBench: { rows: [1, 2, 3, 4, 5, 6], values: [1, 0, 1, 0, 1, 1] },
      rightBench: { rows: [1, 2, 5, 6], values: [1, 0, 1, 0] },
      blocks: [
        { id: 'R1', kind: 'exit', color: 'red', cells: [[0, 0], [1, 0], [0, 1], [1, 1]], pos: [1, 4] },
        { id: 'B1', kind: 'exit', color: 'blue', cells: [[0, 0], [1, 0], [1, 1]], pos: [1, 1] },
        { id: 'G1', kind: 'exit', color: 'green', cells: [[0, 0], [0, 1]], pos: [3, 1] },
        { id: 'Y1', kind: 'exit', color: 'yellow', cells: [[0, 0], [1, 0]], pos: [1, 6] },
        { id: 'S1', kind: 'seeker', color: 'seeker', cells: [[0, 0]], pos: [3, 4] },
        { id: 'O1', kind: 'obstacle', color: 'obstacle', cells: [[0, 0]], pos: [1, 3] },
        { id: 'O2', kind: 'obstacle', color: 'obstacle', cells: [[0, 0]], pos: [3, 6] },
      ],
    },
    {
      stage: 10,
      title: '最終駅・全ドア開放！',
      line: '特急 ・ 最終便',
      parMoves: 8,
      guideIcon: '🎉',
      guide: '5グループを順番に捌いて全員スッキリ降ろそう！',
      doors: [
        { id: 'd1', edge: 'top', positions: [1, 2], color: 'red' },
        { id: 'd2', edge: 'bottom', positions: [2, 3], color: 'blue' },
        { id: 'd3', edge: 'left', positions: [5, 6], color: 'green' },
        { id: 'd4', edge: 'right', positions: [1, 2], color: 'yellow' },
      ],
      leftBench: { rows: [1, 2, 3, 4], values: [1, 0, 1, 0] },
      rightBench: { rows: [3, 4, 5, 6], values: [1, 0, 1, 0] },
      blocks: [
        { id: 'Y1', kind: 'exit', color: 'yellow', cells: [[0, 0], [1, 0]], pos: [2, 0] },
        { id: 'B1', kind: 'exit', color: 'blue', cells: [[0, 0], [0, 1]], pos: [1, 1] },
        { id: 'S1', kind: 'seeker', color: 'seeker', cells: [[0, 0]], pos: [2, 2] },
        { id: 'G1', kind: 'exit', color: 'green', cells: [[0, 0], [0, 1], [1, 1]], pos: [1, 3] },
        { id: 'R1', kind: 'exit', color: 'red', cells: [[0, 0], [1, 0]], pos: [1, 5] },
        { id: 'R2', kind: 'exit', color: 'red', cells: [[0, 0], [1, 0]], pos: [2, 6] },
        { id: 'S2', kind: 'seeker', color: 'seeker', cells: [[0, 0], [1, 0]], pos: [1, 7] },
      ],
    },
  ];

  // DOM参照
  const els = {
    stageLabel: document.getElementById('stage-label'),
    stageTitle: document.getElementById('stage-title'),
    starParHint: document.getElementById('star-par-hint'),
    movesCount: document.getElementById('moves-count'),
    remainBadge: document.getElementById('remain-badge'),
    guideBar: document.getElementById('guide-bar'),
    guideIcon: document.getElementById('guide-icon'),
    guideText: document.getElementById('guide-text'),
    lineSign: document.getElementById('train-line-sign'),
    trainViewport: document.getElementById('game-board'),
    trainCar: document.getElementById('train-car'),
    topDoorBar: document.getElementById('top-door-bar'),
    bottomDoorBar: document.getElementById('bottom-door-bar'),
    sideWallLeft: document.getElementById('side-wall-left'),
    sideWallRight: document.getElementById('side-wall-right'),
    carGridWrap: document.getElementById('car-grid-wrap'),
    floorGrid: document.getElementById('floor-grid'),
    benchLayer: document.getElementById('bench-layer'),
    blockLayer: document.getElementById('block-layer'),
    fxLayer: document.getElementById('fx-layer'),
    btnHint: document.getElementById('btn-hint'),
    btnUndo: document.getElementById('btn-undo'),
    btnReset: document.getElementById('btn-reset'),
    btnSound: document.getElementById('btn-sound'),
    soundIcon: document.getElementById('sound-icon'),
    btnStageSelect: document.getElementById('btn-stage-select'),
    resultModal: document.getElementById('result-modal'),
    modalConfetti: document.getElementById('modal-confetti'),
    modalBadge: document.getElementById('modal-badge'),
    modalTitle: document.getElementById('modal-title'),
    modalStars: document.getElementById('modal-stars'),
    modalDesc: document.getElementById('modal-desc'),
    modalActions: document.getElementById('modal-actions'),
    stageModal: document.getElementById('stage-modal'),
    btnCloseStages: document.getElementById('btn-close-stages'),
    stageTotalStars: document.getElementById('stage-total-stars'),
    stageGrid: document.getElementById('stage-grid'),
  };

  // ================= サウンドエンジン =================
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.lastTickAt = 0;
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

    glideTick() {
      const now = performance.now();
      if (now - this.lastTickAt < 55) return;
      this.lastTickAt = now;
      this.tone(360, 440, 0.04, 'sine', 0.045);
    }

    bump() {
      this.tone(130, 82, 0.09, 'triangle', 0.1);
    }

    slide() {
      this.tone(240, 380, 0.11, 'triangle', 0.08);
    }

    seat() {
      this.tone(523.25, 659.25, 0.15, 'sine', 0.1);
      this.tone(783.99, 783.99, 0.13, 'triangle', 0.06, 0.05);
    }

    exitDash(count) {
      const notes = [523.25, 587.33, 659.25, 783.99, 880.0];
      for (let i = 0; i < count; i++) {
        const f = notes[Math.min(i, notes.length - 1)];
        this.tone(f, f * 1.15, 0.12, 'sine', 0.1, i * 0.07);
      }
    }

    clear() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        this.tone(f, f, 0.24, 'triangle', 0.11, idx * 0.09);
      });
    }

    tap() {
      this.tone(420, 340, 0.05, 'sine', 0.06);
    }
  }

  const sfx = new SoundFX();

  // ================= 状態管理 =================
  const save = loadSave();
  let currentStageIdx = Math.min(save.lastStageIdx || 0, STAGES.length - 1);
  let cellSize = 54;
  let state = null;
  let undoStack = [];
  let isAnimating = false;
  let stageEnded = false;
  let nextUid = 1;
  let guideTimer = null;
  let activeDrag = null;
  let hintTarget = null;

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          stars: parsed.stars || {},
          lastStageIdx: Number.isInteger(parsed.lastStageIdx) ? parsed.lastStageIdx : 0,
          muted: Boolean(parsed.muted),
        };
      }
    } catch (_) {
      // ignore
    }
    return { stars: {}, lastStageIdx: 0, muted: false };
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
    const cloneBench = (b) => {
      const out = {};
      for (const r of Object.keys(b)) {
        out[r] = b[r] ? { ...b[r] } : null;
      }
      return out;
    };
    return {
      leftBench: cloneBench(src.leftBench),
      rightBench: cloneBench(src.rightBench),
      blocks: src.blocks.map((blk) => ({
        ...blk,
        cells: blk.cells.map(([dc, dr]) => [dc, dr]),
        pos: [blk.pos[0], blk.pos[1]],
      })),
      moves: src.moves,
    };
  }

  function buildStageState(cfg) {
    const buildBench = (benchSpec, sideSeed) => {
      const map = {};
      benchSpec.rows.forEach((r, idx) => {
        const val = benchSpec.values[idx];
        if (val === 0) {
          map[r] = null;
        } else {
          map[r] = {
            id: `bp_${nextUid++}`,
            kind: val === 2 ? 'fixed' : 'seated',
            variant: (idx * 3 + sideSeed) % 6,
            justSeated: false,
          };
        }
      });
      return map;
    };

    return {
      leftBench: buildBench(cfg.leftBench, 0),
      rightBench: buildBench(cfg.rightBench, 2),
      blocks: cfg.blocks.map((blk, i) => ({
        id: blk.id,
        kind: blk.kind,
        color: blk.color,
        cells: blk.cells.map(([dc, dr]) => [dc, dr]),
        pos: [blk.pos[0], blk.pos[1]],
        variant: i % 6,
      })),
      moves: 0,
    };
  }

  // ================= 盤面ジオメトリ＆判定 =================
  function getSeatRows(side) {
    const cfg = STAGES[currentStageIdx];
    return side === 'left' ? cfg.leftBench.rows : cfg.rightBench.rows;
  }

  function getSeatCellsSet() {
    const cfg = STAGES[currentStageIdx];
    const set = new Set();
    cfg.leftBench.rows.forEach((r) => set.add(`0,${r}`));
    cfg.rightBench.rows.forEach((r) => set.add(`4,${r}`));
    return set;
  }

  function getDoorMap() {
    const cfg = STAGES[currentStageIdx];
    const map = new Map();
    for (const d of cfg.doors) {
      for (const p of d.positions) {
        let key = '';
        if (d.edge === 'left') key = `0,${p}`;
        else if (d.edge === 'right') key = `4,${p}`;
        else if (d.edge === 'top') key = `${p},0`;
        else key = `${p},7`;
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(d);
      }
    }
    return map;
  }

  function canPlaceBlock(block, nx, ny, allBlocks = state.blocks) {
    const seatCells = getSeatCellsSet();
    const occupied = new Set(seatCells);
    for (const ob of allBlocks) {
      if (ob.id === block.id) continue;
      for (const [dc, dr] of ob.cells) {
        occupied.add(`${ob.pos[0] + dc},${ob.pos[1] + dr}`);
      }
    }
    for (const [dc, dr] of block.cells) {
      const tx = nx + dc;
      const ty = ny + dr;
      if (tx < 0 || tx >= COLS || ty < 0 || ty >= ROWS) return false;
      if (occupied.has(`${tx},${ty}`)) return false;
    }
    return true;
  }

  function findMatchingDoorAt(block, bx, by) {
    if (block.kind !== 'exit') return null;
    const doorMap = getDoorMap();
    for (const [dc, dr] of block.cells) {
      const key = `${bx + dc},${by + dr}`;
      const list = doorMap.get(key);
      if (list) {
        const hit = list.find((d) => d.color === block.color);
        if (hit) return hit;
      }
    }
    return null;
  }

  // ================= ベンチ押し出し＆自動着席 =================
  function getBenchPushRange(benchMap, rowsList, row) {
    const pax = benchMap[row];
    if (!pax || pax.kind === 'fixed') return null;

    // 上方向グループと連続空き
    const upGroup = [row];
    let cur = row - 1;
    while (rowsList.includes(cur) && benchMap[cur] && benchMap[cur].kind !== 'fixed') {
      upGroup.push(cur);
      cur--;
    }
    let upEmpties = 0;
    while (rowsList.includes(cur) && benchMap[cur] === null) {
      upEmpties++;
      cur--;
    }

    // 下方向グループと連続空き
    const downGroup = [row];
    cur = row + 1;
    while (rowsList.includes(cur) && benchMap[cur] && benchMap[cur].kind !== 'fixed') {
      downGroup.push(cur);
      cur++;
    }
    let downEmpties = 0;
    while (rowsList.includes(cur) && benchMap[cur] === null) {
      downEmpties++;
      cur++;
    }

    return { upGroup, upEmpties, downGroup, downEmpties };
  }

  function findBenchSeatingTarget(benchMap, rowsList, countNeeded) {
    const runs = [];
    let cur = [];
    for (const r of rowsList) {
      if (benchMap[r] === null && (cur.length === 0 || cur[cur.length - 1] === r - 1)) {
        cur.push(r);
      } else {
        if (cur.length >= 2) runs.push(cur);
        cur = benchMap[r] === null ? [r] : [];
      }
    }
    if (cur.length >= 2) runs.push(cur);
    if (runs.length === 0) return null;

    let best = null;
    let bestScore = -Infinity;

    for (const run of runs) {
      if (countNeeded === 1) {
        const cands = [run[0], run[run.length - 1]];
        for (const k of cands) {
          const prevOcc = rowsList.includes(k - 1) && benchMap[k - 1] !== null ? 1 : 0;
          const nextOcc = rowsList.includes(k + 1) && benchMap[k + 1] !== null ? 1 : 0;
          const prevFix = rowsList.includes(k - 1) && benchMap[k - 1]?.kind === 'fixed' ? 1 : 0;
          const nextFix = rowsList.includes(k + 1) && benchMap[k + 1]?.kind === 'fixed' ? 1 : 0;
          const score = -(prevOcc + nextOcc) * 100 - (prevFix + nextFix) * 10 - k;
          if (score > bestScore) {
            bestScore = score;
            best = { seats: [k], gap: run };
          }
        }
      } else {
        const cands = run.length === 2 ? [run[0]] : [run[0], run[run.length - 2]];
        for (const k of cands) {
          const prevOcc = rowsList.includes(k - 1) && benchMap[k - 1] !== null ? 1 : 0;
          const nextOcc = rowsList.includes(k + 2) && benchMap[k + 2] !== null ? 1 : 0;
          const score = -(prevOcc + nextOcc) * 100 - k;
          if (score > bestScore) {
            bestScore = score;
            best = { seats: [k, k + 1], gap: run };
          }
        }
      }
    }
    return best;
  }

  function applyBenchGroupMove(benchMap, group, stepDir, dist) {
    const next = {};
    for (const k of Object.keys(benchMap)) {
      next[k] = benchMap[k] ? { ...benchMap[k], justSeated: false } : null;
    }
    const movingItems = group.map((r) => next[r]);
    for (const r of group) next[r] = null;
    group.forEach((r, idx) => {
      next[r + stepDir * dist] = movingItems[idx];
    });
    return next;
  }

  // ================= レイアウト計算＆レンダリング =================
  function syncGridSize() {
    const vp = els.trainViewport;
    if (!vp) return;
    const availW = Math.max(220, vp.clientWidth - 46);
    const availH = Math.max(300, vp.clientHeight - 78);
    cellSize = Math.floor(Math.min(availW / COLS, availH / ROWS));
    cellSize = Math.max(34, Math.min(68, cellSize));

    const gridW = cellSize * COLS;
    const gridH = cellSize * ROWS;
    els.carGridWrap.style.width = `${gridW}px`;
    els.carGridWrap.style.height = `${gridH}px`;
    els.topDoorBar.style.width = `${gridW}px`;
    els.bottomDoorBar.style.width = `${gridW}px`;
    els.sideWallLeft.style.height = `${gridH}px`;
    els.sideWallRight.style.height = `${gridH}px`;
  }

  function renderDoorsAndFloor() {
    const cfg = STAGES[currentStageIdx];
    const seatCells = getSeatCellsSet();
    const doorMap = getDoorMap();

    els.topDoorBar.innerHTML = '';
    els.bottomDoorBar.innerHTML = '';
    els.sideWallLeft.innerHTML = '';
    els.sideWallRight.innerHTML = '';

    for (const d of cfg.doors) {
      const gate = document.createElement('div');
      gate.className = `door-gate door-${d.edge} door-${d.color}`;
      gate.dataset.doorId = d.id;
      gate.dataset.doorColor = d.color;

      const minPos = Math.min(...d.positions);
      const span = d.positions.length;

      const arrow = document.createElement('span');
      arrow.className = 'door-arrow';

      if (d.edge === 'top' || d.edge === 'bottom') {
        gate.style.left = `${minPos * cellSize + 3}px`;
        gate.style.width = `${span * cellSize - 6}px`;
        gate.style.top = '1px';
        gate.style.bottom = '1px';
        arrow.textContent = d.edge === 'top' ? '▲ EXIT ▲' : '▼ EXIT ▼';
        (d.edge === 'top' ? els.topDoorBar : els.bottomDoorBar).appendChild(gate);
      } else {
        gate.style.top = `${minPos * cellSize + 3}px`;
        gate.style.height = `${span * cellSize - 6}px`;
        gate.style.left = '1px';
        gate.style.right = '1px';
        arrow.textContent = d.edge === 'left' ? '◀' : '▶';
        (d.edge === 'left' ? els.sideWallLeft : els.sideWallRight).appendChild(gate);
      }
      gate.appendChild(arrow);
    }

    els.floorGrid.innerHTML = '';
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = document.createElement('div');
        const key = `${c},${r}`;
        let cls = 'floor-cell';
        if (seatCells.has(key)) {
          cls += c === 0 ? ' is-seat-left' : ' is-seat-right';
        } else if (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1) {
          cls += ' is-door-zone';
        } else {
          cls += ' is-aisle';
        }
        const doorsHere = doorMap.get(key);
        if (doorsHere && doorsHere.length > 0) {
          cls += ` door-glow-${doorsHere[0].color}`;
        }
        cell.className = cls;
        cell.dataset.col = String(c);
        cell.dataset.row = String(r);
        els.floorGrid.appendChild(cell);
      }
    }
  }

  function renderBench() {
    els.benchLayer.innerHTML = '';
    const renderSide = (side, benchMap, colIdx) => {
      for (const rStr of Object.keys(benchMap)) {
        const r = Number(rStr);
        const pax = benchMap[r];
        if (!pax) continue;

        const el = document.createElement('div');
        el.className =
          `bench-pax is-${side} pax-v${pax.variant}` +
          (pax.kind === 'fixed' ? ' is-fixed' : '') +
          (pax.justSeated ? ' just-seated' : '') +
          (hintTarget?.type === 'bench' && hintTarget.side === side && hintTarget.row === r
            ? ' is-hint-target'
            : '');
        el.dataset.side = side;
        el.dataset.row = String(r);
        el.dataset.paxId = pax.id;
        el.setAttribute('role', 'button');
        el.setAttribute('tabindex', '0');
        el.setAttribute(
          'aria-label',
          `${side === 'left' ? '左' : '右'}ベンチ${r}番 ${pax.kind === 'fixed' ? '爆睡固定客' : '座り客'}`
        );
        el.style.width = `${cellSize}px`;
        el.style.height = `${cellSize}px`;
        el.style.transform = `translate3d(${colIdx * cellSize}px, ${r * cellSize}px, 0)`;

        const inner = document.createElement('div');
        inner.className = 'bench-pax-inner';

        const legs = document.createElement('div');
        legs.className = 'seated-legs';
        const torso = document.createElement('div');
        torso.className = 'seated-torso';
        const head = document.createElement('div');
        head.className = 'seated-head';
        torso.appendChild(head);

        inner.appendChild(legs);
        inner.appendChild(torso);

        if (pax.kind === 'fixed') {
          const zzz = document.createElement('div');
          zzz.className = 'bench-zzz';
          zzz.textContent = 'Zzz';
          inner.appendChild(zzz);
        }

        el.appendChild(inner);
        els.benchLayer.appendChild(el);
      }
    };

    renderSide('left', state.leftBench, 0);
    renderSide('right', state.rightBench, 4);
  }

  function renderBlocks() {
    els.blockLayer.innerHTML = '';
    for (const blk of state.blocks) {
      const groupEl = document.createElement('div');
      groupEl.className =
        `block-group block-${blk.color}` +
        (blk.kind === 'obstacle' ? ' is-obstacle' : '') +
        (hintTarget?.type === 'block' && hintTarget.id === blk.id ? ' is-hint-target' : '');
      groupEl.dataset.blockId = blk.id;
      groupEl.style.transform = `translate3d(${blk.pos[0] * cellSize}px, ${blk.pos[1] * cellSize}px, 0)`;

      const cellSet = new Set(blk.cells.map(([dc, dr]) => `${dc},${dr}`));

      blk.cells.forEach(([dc, dr], idx) => {
        const cellEl = document.createElement('div');
        cellEl.className = 'block-cell';
        if (cellSet.has(`${dc + 1},${dr}`)) cellEl.classList.add('join-right');
        if (cellSet.has(`${dc - 1},${dr}`)) cellEl.classList.add('join-left');
        if (cellSet.has(`${dc},${dr + 1}`)) cellEl.classList.add('join-down');
        if (cellSet.has(`${dc},${dr - 1}`)) cellEl.classList.add('join-up');

        cellEl.style.left = `${dc * cellSize}px`;
        cellEl.style.top = `${dr * cellSize}px`;
        cellEl.style.width = `${cellSize}px`;
        cellEl.style.height = `${cellSize}px`;
        cellEl.dataset.blockId = blk.id;

        if (idx === 0) {
          cellEl.setAttribute('role', 'button');
          cellEl.setAttribute('tabindex', '0');
          const labelKind =
            blk.kind === 'obstacle'
              ? '固定荷物'
              : blk.kind === 'seeker'
              ? `席待ち${blk.cells.length}人`
              : `${COLOR_LABELS[blk.color] || ''}グループ`;
          cellEl.setAttribute('aria-label', `${labelKind} ブロック`);
        }

        const pad = document.createElement('div');
        pad.className = 'block-pad';

        if (blk.kind === 'obstacle') {
          const icon = document.createElement('span');
          icon.className = 'obstacle-icon';
          icon.textContent = '🧳';
          pad.appendChild(icon);
        } else {
          const fig = document.createElement('div');
          fig.className = 'stand-pax';
          const head = document.createElement('div');
          head.className = 'stand-head';
          fig.appendChild(head);
          if (blk.kind === 'seeker' && idx === 0) {
            const badge = document.createElement('span');
            badge.className = 'seeker-badge';
            badge.textContent = '🪑';
            fig.appendChild(badge);
          }
          pad.appendChild(fig);
        }

        cellEl.appendChild(pad);
        groupEl.appendChild(cellEl);
      });

      els.blockLayer.appendChild(groupEl);
    }
  }

  function renderHeader() {
    const cfg = STAGES[currentStageIdx];
    const remainExits = state.blocks.filter((b) => b.kind === 'exit').length;
    els.stageLabel.textContent = `STAGE ${cfg.stage} / ${STAGES.length}`;
    els.stageTitle.textContent = cfg.title;
    els.starParHint.textContent = `★3目標: ${cfg.parMoves}手以内`;
    els.lineSign.textContent = cfg.line;
    els.movesCount.textContent = String(state.moves);
    els.remainBadge.textContent = remainExits === 0 ? '降車完了!' : `あと${remainExits}組`;
    els.btnUndo.disabled = undoStack.length === 0 || isAnimating;
  }

  function renderAll() {
    syncGridSize();
    renderHeader();
    renderDoorsAndFloor();
    renderBench();
    renderBlocks();
  }

  // ================= ガイド＆フィードバック =================
  function setDefaultGuide() {
    const cfg = STAGES[currentStageIdx];
    clearTimeout(guideTimer);
    els.guideBar.classList.remove('is-alert', 'is-success');
    els.guideIcon.textContent = cfg.guideIcon;
    els.guideText.textContent = cfg.guide;
  }

  function flashGuide(icon, text, tone = 'alert', ms = 1800) {
    clearTimeout(guideTimer);
    els.guideBar.classList.remove('is-alert', 'is-success');
    if (tone === 'alert') els.guideBar.classList.add('is-alert');
    if (tone === 'success') els.guideBar.classList.add('is-success');
    els.guideIcon.textContent = icon;
    els.guideText.textContent = text;
    guideTimer = setTimeout(setDefaultGuide, ms);
  }

  function bumpCar() {
    els.trainCar.classList.remove('is-bump');
    void els.trainCar.offsetWidth;
    els.trainCar.classList.add('is-bump');
  }

  function clearSeatPreviews() {
    els.floorGrid
      .querySelectorAll('.is-seating-gap, .is-seating-target')
      .forEach((el) => el.classList.remove('is-seating-gap', 'is-seating-target'));
  }

  function showSeatPreview(side, benchMap) {
    clearSeatPreviews();
    const rowsList = getSeatRows(side);
    const colIdx = side === 'left' ? 0 : 4;
    const seekers = state.blocks.filter((b) => b.kind === 'seeker');
    for (const sk of seekers) {
      const target = findBenchSeatingTarget(benchMap, rowsList, sk.cells.length);
      if (target) {
        target.gap.forEach((r) => {
          const cell = els.floorGrid.querySelector(`[data-col="${colIdx}"][data-row="${r}"]`);
          cell?.classList.add('is-seating-gap');
        });
        target.seats.forEach((r) => {
          const cell = els.floorGrid.querySelector(`[data-col="${colIdx}"][data-row="${r}"]`);
          cell?.classList.add('is-seating-target');
        });
        break;
      }
    }
  }

  // ================= 降車＆着席アニメーション =================
  async function animateExitBlock(blk, door) {
    isAnimating = true;
    const groupEl = els.blockLayer.querySelector(`[data-block-id="${blk.id}"]`);
    if (groupEl) groupEl.remove();

    // 対応ドアを開く
    const doorEl = document.querySelector(`.door-gate[data-door-id="${door.id}"]`);
    doorEl?.classList.add('is-open');

    const colorVar = `var(--c-${blk.color})`;
    const dashEls = [];
    let exitDx = 0;
    let exitDy = 0;
    if (door.edge === 'top') exitDy = -cellSize * 1.15;
    else if (door.edge === 'bottom') exitDy = cellSize * 1.15;
    else if (door.edge === 'left') exitDx = -cellSize * 1.15;
    else exitDx = cellSize * 1.15;

    blk.cells.forEach(([dc, dr], idx) => {
      const cx = (blk.pos[0] + dc + 0.5) * cellSize;
      const cy = (blk.pos[1] + dr + 0.5) * cellSize;
      const p = document.createElement('div');
      p.className = 'dash-pax';
      p.style.left = `${cx - 10}px`;
      p.style.top = `${cy - 10}px`;
      p.style.background = colorVar;
      const dot = document.createElement('div');
      dot.className = 'dash-pax-dot';
      p.appendChild(dot);
      els.fxLayer.appendChild(p);
      dashEls.push(p);

      setTimeout(() => {
        p.style.transform = `translate3d(${exitDx}px, ${exitDy}px, 0) scale(0.65)`;
        p.style.opacity = '0';
      }, 25 + idx * 70);
    });

    const burst = document.createElement('div');
    burst.className = 'fx-burst';
    burst.textContent = `${blk.cells.length}人降車!`;
    burst.style.left = `${(blk.pos[0] + 0.5) * cellSize}px`;
    burst.style.top = `${(blk.pos[1] + 0.3) * cellSize}px`;
    els.fxLayer.appendChild(burst);

    sfx.exitDash(blk.cells.length);
    bumpCar();
    flashGuide('✨', `${COLOR_LABELS[blk.color]}グループが全員降車した！`, 'success', 1400);

    await delay(280 + blk.cells.length * 60);
    dashEls.forEach((el) => el.remove());
    burst.remove();
    doorEl?.classList.remove('is-open');
    isAnimating = false;
  }

  async function processAutoSeating() {
    let seatedAny = false;
    let changed = true;

    while (changed) {
      changed = false;
      const seekers = state.blocks.filter((b) => b.kind === 'seeker');
      for (const sk of seekers) {
        const needed = sk.cells.length;
        const checks = [
          { side: 'left', map: state.leftBench, rows: getSeatRows('left'), col: 0 },
          { side: 'right', map: state.rightBench, rows: getSeatRows('right'), col: 4 },
        ];

        for (const ch of checks) {
          const target = findBenchSeatingTarget(ch.map, ch.rows, needed);
          if (!target) continue;

          // FLIP用：通路のブロック位置を記録
          const skEl = els.blockLayer.querySelector(`[data-block-id="${sk.id}"]`);
          const srcRect = skEl ? skEl.getBoundingClientRect() : null;

          // 通路から除去してベンチへ配置
          state.blocks = state.blocks.filter((b) => b.id !== sk.id);
          const createdIds = [];
          target.seats.forEach((r, idx) => {
            const newId = `bp_${nextUid++}`;
            createdIds.push(newId);
            ch.map[r] = {
              id: newId,
              kind: 'seated',
              variant: (sk.variant + idx) % 6,
              justSeated: true,
            };
          });

          renderBlocks();
          renderBench();

          if (srcRect) {
            createdIds.forEach((pid) => {
              const paxEl = els.benchLayer.querySelector(`[data-pax-id="${pid}"]`);
              if (!paxEl) return;
              const destRect = paxEl.getBoundingClientRect();
              const r = Number(paxEl.dataset.row);
              const dx = srcRect.left + srcRect.width / 2 - (destRect.left + destRect.width / 2);
              const dy = srcRect.top + srcRect.height / 2 - (destRect.top + destRect.height / 2);

              paxEl.classList.add('is-dragging');
              paxEl.style.transform = `translate3d(${ch.col * cellSize + dx}px, ${r * cellSize + dy}px, 0) scale(0.82)`;
              void paxEl.offsetWidth;
              paxEl.classList.remove('is-dragging');
              paxEl.classList.add('is-boarding');
              paxEl.style.transform = `translate3d(${ch.col * cellSize}px, ${r * cellSize}px, 0)`;
              setTimeout(() => paxEl.classList.remove('is-boarding'), 340);
            });
          }

          sfx.seat();
          bumpCar();
          flashGuide('🪑', '席が空いて立ち客が着席！通路が開いたぞ！', 'success', 1900);
          seatedAny = true;
          changed = true;
          await delay(300);
          break;
        }
        if (changed) break;
      }
    }

    return seatedAny;
  }

  // ================= ヒント用ミニA*ソルバー =================
  function computeBestNextHint() {
    const cfg = STAGES[currentStageIdx];
    const rowsL = cfg.leftBench.rows;
    const rowsR = cfg.rightBench.rows;
    const doorMap = getDoorMap();
    const seatCells = getSeatCellsSet();

    const simplifyBench = (bMap, rows) => {
      const o = {};
      rows.forEach((r) => {
        o[r] = bMap[r] === null ? 0 : bMap[r].kind === 'fixed' ? 2 : 1;
      });
      return o;
    };

    const encode = (lb, rb, blks) => {
      const l = rowsL.map((r) => lb[r]).join('');
      const r = rowsR.map((row) => rb[row]).join('');
      const b = blks
        .map((x) => `${x.id}:${x.pos[0]},${x.pos[1]}`)
        .sort()
        .join('|');
      return `${l}#${r}#${b}`;
    };

    const benchTarget = (bObj, rows, needed) => {
      const runs = [];
      let cur = [];
      for (const r of rows) {
        if (bObj[r] === 0 && (cur.length === 0 || cur[cur.length - 1] === r - 1)) cur.push(r);
        else {
          if (cur.length >= 2) runs.push(cur);
          cur = bObj[r] === 0 ? [r] : [];
        }
      }
      if (cur.length >= 2) runs.push(cur);
      if (!runs.length) return null;
      return needed === 1 ? [runs[0][0]] : [runs[0][0], runs[0][1]];
    };

    const autoSeatSim = (lb, rb, blks) => {
      const nlb = { ...lb };
      const nrb = { ...rb };
      let nblks = blks.map((x) => ({ ...x, pos: [...x.pos] }));
      let loop = true;
      while (loop) {
        loop = false;
        for (const sk of nblks.filter((b) => b.kind === 'seeker')) {
          const tL = benchTarget(nlb, rowsL, sk.cells.length);
          if (tL) {
            tL.forEach((rr) => { nlb[rr] = 1; });
            nblks = nblks.filter((b) => b.id !== sk.id);
            loop = true;
            break;
          }
          const tR = benchTarget(nrb, rowsR, sk.cells.length);
          if (tR) {
            tR.forEach((rr) => { nrb[rr] = 1; });
            nblks = nblks.filter((b) => b.id !== sk.id);
            loop = true;
            break;
          }
        }
      }
      return [nlb, nrb, nblks];
    };

    const reachable = (blk, blks) => {
      const occ = new Set(seatCells);
      for (const ob of blks) {
        if (ob.id === blk.id) continue;
        for (const [dc, dr] of ob.cells) occ.add(`${ob.pos[0] + dc},${ob.pos[1] + dr}`);
      }
      const start = `${blk.pos[0]},${blk.pos[1]}`;
      const q = [[blk.pos[0], blk.pos[1]]];
      const seen = new Set([start]);
      const exits = [];
      const moves = [];
      while (q.length) {
        const [cx, cy] = q.shift();
        if (blk.kind === 'exit') {
          let hit = null;
          for (const [dc, dr] of blk.cells) {
            const list = doorMap.get(`${cx + dc},${cy + dr}`);
            const d = list?.find((x) => x.color === blk.color);
            if (d) { hit = d; break; }
          }
          if (hit) {
            exits.push([cx, cy]);
            continue;
          }
        }
        if (cx !== blk.pos[0] || cy !== blk.pos[1]) moves.push([cx, cy]);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx;
          const ny = cy + dy;
          const k = `${nx},${ny}`;
          if (seen.has(k)) continue;
          let ok = true;
          for (const [dc, dr] of blk.cells) {
            const tx = nx + dc;
            const ty = ny + dr;
            if (tx < 0 || tx >= COLS || ty < 0 || ty >= ROWS || occ.has(`${tx},${ty}`)) {
              ok = false;
              break;
            }
          }
          if (ok) {
            seen.add(k);
            q.push([nx, ny]);
          }
        }
      }
      return { exits, moves };
    };

    const lb0 = simplifyBench(state.leftBench, rowsL);
    const rb0 = simplifyBench(state.rightBench, rowsR);
    const blks0 = state.blocks.map((b) => ({
      id: b.id,
      kind: b.kind,
      color: b.color,
      cells: b.cells,
      pos: [...b.pos],
    }));

    const heap = [{ lb: lb0, rb: rb0, blks: blks0, firstAction: null, d: 0, cost: 0 }];
    const heapPush = (item) => {
      heap.push(item);
      let idx = heap.length - 1;
      while (idx > 0) {
        const parent = (idx - 1) >> 1;
        if (heap[parent].cost <= heap[idx].cost) break;
        [heap[parent], heap[idx]] = [heap[idx], heap[parent]];
        idx = parent;
      }
    };
    const heapPop = () => {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length > 0) {
        heap[0] = last;
        let idx = 0;
        const len = heap.length;
        while (true) {
          let smallest = idx;
          const l = idx * 2 + 1;
          const r = idx * 2 + 2;
          if (l < len && heap[l].cost < heap[smallest].cost) smallest = l;
          if (r < len && heap[r].cost < heap[smallest].cost) smallest = r;
          if (smallest === idx) break;
          [heap[idx], heap[smallest]] = [heap[smallest], heap[idx]];
          idx = smallest;
        }
      }
      return top;
    };

    const visited = new Set([encode(lb0, rb0, blks0)]);
    let steps = 0;

    while (heap.length && steps < 30000) {
      const cur = heapPop();
      steps++;

      if (cur.blks.every((b) => b.kind !== 'exit')) {
        return cur.firstAction;
      }
      if (cur.d >= 10) continue;

      const calcCost = (d, blks) => {
        let remExit = 0;
        let remSeek = 0;
        for (const x of blks) {
          if (x.kind === 'exit') remExit++;
          else if (x.kind === 'seeker') remSeek++;
        }
        return d + remExit * 1.5 + remSeek * 0.5;
      };

      // 1. Exits
      for (const blk of cur.blks) {
        if (blk.kind !== 'exit') continue;
        const { exits } = reachable(blk, cur.blks);
        if (exits.length) {
          const nblks = cur.blks.filter((x) => x.id !== blk.id);
          const key = encode(cur.lb, cur.rb, nblks);
          if (!visited.has(key)) {
            visited.add(key);
            heapPush({
              lb: cur.lb,
              rb: cur.rb,
              blks: nblks,
              d: cur.d + 1,
              cost: calcCost(cur.d + 1, nblks),
              firstAction: cur.firstAction || {
                type: 'block',
                id: blk.id,
                msg: `${COLOR_LABELS[blk.color]}グループを同じ色のドアへ滑らせよう！`,
              },
            });
          }
        }
      }

      // 2. Bench pushes
      for (const [side, bObj, rows] of [['left', cur.lb, rowsL], ['right', cur.rb, rowsR]]) {
        for (const r of rows) {
          if (bObj[r] !== 1) continue;
          for (const step of [-1, 1]) {
            const grp = [r];
            let p = r + step;
            while (rows.includes(p) && bObj[p] === 1) {
              grp.push(p);
              p += step;
            }
            let emp = 0;
            while (rows.includes(p) && bObj[p] === 0) {
              emp++;
              p += step;
            }
            for (let dist = 1; dist <= emp; dist++) {
              const nb = { ...bObj };
              grp.forEach((gr) => { nb[gr] = 0; });
              grp.forEach((gr) => { nb[gr + step * dist] = 1; });
              const [nlb, nrb, nblks] =
                side === 'left'
                  ? autoSeatSim(nb, cur.rb, cur.blks)
                  : autoSeatSim(cur.lb, nb, cur.blks);
              const key = encode(nlb, nrb, nblks);
              if (!visited.has(key)) {
                visited.add(key);
                heapPush({
                  lb: nlb,
                  rb: nrb,
                  blks: nblks,
                  d: cur.d + 1,
                  cost: calcCost(cur.d + 1, nblks),
                  firstAction: cur.firstAction || {
                    type: 'bench',
                    side,
                    row: r,
                    msg: `${side === 'left' ? '左' : '右'}ベンチを${step < 0 ? '上' : '下'}へ詰めて空席を作ろう！`,
                  },
                });
              }
            }
          }
        }
      }

      // 3. Non-exit moves（固定荷物はスキップ）
      for (let i = 0; i < cur.blks.length; i++) {
        const blk = cur.blks[i];
        if (blk.kind === 'obstacle') continue;
        const { moves } = reachable(blk, cur.blks);
        for (const [nx, ny] of moves) {
          const nblks = cur.blks.map((x) => ({ ...x, pos: [...x.pos] }));
          nblks[i].pos = [nx, ny];
          const key = encode(cur.lb, cur.rb, nblks);
          if (!visited.has(key)) {
            visited.add(key);
            heapPush({
              lb: cur.lb,
              rb: cur.rb,
              blks: nblks,
              d: cur.d + 1,
              cost: calcCost(cur.d + 1, nblks),
              firstAction: cur.firstAction || {
                type: 'block',
                id: blk.id,
                msg: `${blk.kind === 'seeker' ? '席待ち客' : COLOR_LABELS[blk.color] + 'グループ'}を動かして道を開けよう！`,
              },
            });
          }
        }
      }
    }

    return null;
  }

  function showHint() {
    if (isAnimating || stageEnded) return;
    const hint = computeBestNextHint();
    if (!hint) {
      flashGuide('🔄', '少し手詰まりかも？「戻す」か「最初」を試してみて！', 'alert', 2200);
      return;
    }
    hintTarget = hint;
    sfx.tap();
    flashGuide('💡', hint.msg, 'success', 2600);
    renderBench();
    renderBlocks();
  }

  // ================= ポインター操作（通路ブロック＆ベンチ） =================
  function onBoardPointerDown(e) {
    if (isAnimating || stageEnded) return;

    const benchEl = e.target.closest('.bench-pax');
    if (benchEl) {
      handleBenchPointerDown(e, benchEl);
      return;
    }

    const blockCell = e.target.closest('.block-cell');
    if (blockCell) {
      handleBlockPointerDown(e, blockCell);
    }
  }

  function handleBenchPointerDown(e, paxEl) {
    sfx.init();
    e.preventDefault();

    const side = paxEl.dataset.side;
    const row = Number(paxEl.dataset.row);
    const benchMap = side === 'left' ? state.leftBench : state.rightBench;
    const pax = benchMap[row];
    if (!pax) return;

    if (pax.kind === 'fixed') {
      sfx.bump();
      paxEl.classList.remove('shake-locked');
      void paxEl.offsetWidth;
      paxEl.classList.add('shake-locked');
      flashGuide('💤', '爆睡中！この人は動かせないよ！', 'alert');
      return;
    }

    const rowsList = getSeatRows(side);
    const range = getBenchPushRange(benchMap, rowsList, row);
    if (!range || (range.upEmpties === 0 && range.downEmpties === 0)) {
      sfx.bump();
      paxEl.classList.remove('shake-locked');
      void paxEl.offsetWidth;
      paxEl.classList.add('shake-locked');
      flashGuide('🚧', 'ベンチが詰まっていて動かせないよ！', 'alert');
      return;
    }

    hintTarget = null;
    activeDrag = {
      kind: 'bench',
      pointerId: e.pointerId,
      captureEl: paxEl,
      side,
      row,
      colIdx: side === 'left' ? 0 : 4,
      startY: e.clientY,
      range,
      snapshot: cloneState(state),
      lastSteps: 0,
      lastDir: 0,
    };

    try {
      paxEl.setPointerCapture(e.pointerId);
    } catch (_) {
      // ignore
    }
  }

  function handleBlockPointerDown(e, cellEl) {
    sfx.init();
    e.preventDefault();

    const blockId = cellEl.dataset.blockId;
    const blk = state.blocks.find((b) => b.id === blockId);
    if (!blk) return;

    const groupEl = els.blockLayer.querySelector(`[data-block-id="${blockId}"]`);
    if (blk.kind === 'obstacle') {
      sfx.bump();
      if (groupEl) {
        groupEl.classList.remove('shake-locked');
        void groupEl.offsetWidth;
        groupEl.classList.add('shake-locked');
      }
      flashGuide('🧳', '大きな荷物は動かせないよ！迂回しよう', 'alert');
      return;
    }

    hintTarget = null;
    document.querySelectorAll('.is-hint-target').forEach((el) => el.classList.remove('is-hint-target'));

    if (blk.kind === 'exit') {
      document
        .querySelectorAll(`.door-gate[data-door-color="${blk.color}"]`)
        .forEach((d) => d.classList.add('is-active-door'));
    }

    groupEl?.classList.add('is-dragging');
    try {
      cellEl.setPointerCapture(e.pointerId);
    } catch (_) {
      // ignore
    }

    activeDrag = {
      kind: 'block',
      pointerId: e.pointerId,
      captureEl: cellEl,
      groupEl,
      block: blk,
      origPos: [...blk.pos],
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      lastTime: performance.now(),
      vx: 0,
      vy: 0,
      snapshot: cloneState(state),
      exited: false,
    };
  }

  function onBoardPointerMove(e) {
    if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;
    e.preventDefault();

    if (activeDrag.kind === 'bench') {
      updateBenchDrag(e);
    } else if (activeDrag.kind === 'block') {
      updateBlockDrag(e);
    }
  }

  function updateBenchDrag(e) {
    const { side, colIdx, startY, range } = activeDrag;
    const dy = e.clientY - startY;
    const benchMap = side === 'left' ? state.leftBench : state.rightBench;

    let dir = 0;
    let maxDist = 0;
    let group = [];
    if (dy < 0 && range.upEmpties > 0) {
      dir = -1;
      maxDist = range.upEmpties;
      group = range.upGroup;
    } else if (dy > 0 && range.downEmpties > 0) {
      dir = 1;
      maxDist = range.downEmpties;
      group = range.downGroup;
    }

    const visualDy =
      dir === 0
        ? Math.max(-6, Math.min(6, dy * 0.18))
        : dir < 0
        ? Math.max(dy, -maxDist * cellSize)
        : Math.min(dy, maxDist * cellSize);

    // グループ全員を一緒に滑らかに動かす
    els.benchLayer.querySelectorAll(`.bench-pax.is-${side}`).forEach((el) => {
      const r = Number(el.dataset.row);
      if (group.includes(r)) {
        el.classList.add('is-dragging');
        el.style.transform = `translate3d(${colIdx * cellSize}px, ${r * cellSize + visualDy}px, 0)`;
      } else {
        el.classList.remove('is-dragging');
        el.style.transform = `translate3d(${colIdx * cellSize}px, ${r * cellSize}px, 0)`;
      }
    });

    const threshold = Math.min(18, cellSize * 0.3);
    let steps = 0;
    if (dir !== 0 && Math.abs(dy) >= threshold) {
      steps = Math.min(maxDist, Math.max(1, Math.round(Math.abs(dy) / cellSize)));
    }

    if (steps !== activeDrag.lastSteps || dir !== activeDrag.lastDir) {
      activeDrag.lastSteps = steps;
      activeDrag.lastDir = dir;
      if (steps > 0) {
        const simBench = applyBenchGroupMove(benchMap, group, dir, steps);
        showSeatPreview(side, simBench);
      } else {
        clearSeatPreviews();
      }
    }
  }

  function updateBlockDrag(e) {
    const ctx = activeDrag;
    const blk = ctx.block;
    const now = performance.now();
    const dt = Math.max(8, now - ctx.lastTime);
    ctx.vx = (e.clientX - ctx.lastX) / dt;
    ctx.vy = (e.clientY - ctx.lastY) / dt;
    ctx.lastX = e.clientX;
    ctx.lastY = e.clientY;
    ctx.lastTime = now;

    const targetFx = ctx.origPos[0] + (e.clientX - ctx.startX) / cellSize;
    const targetFy = ctx.origPos[1] + (e.clientY - ctx.startY) / cellSize;

    // 連続ステップ滑走（壁をすり抜けず、角はスムーズに回り込む）
    for (let step = 0; step < 8; step++) {
      const dx = targetFx - blk.pos[0];
      const dy = targetFy - blk.pos[1];
      const stepX = Math.abs(dx) >= 0.44 ? Math.sign(dx) : 0;
      const stepY = Math.abs(dy) >= 0.44 ? Math.sign(dy) : 0;
      if (stepX === 0 && stepY === 0) break;

      let moved = false;
      const tryAxes =
        Math.abs(dx) >= Math.abs(dy)
          ? [
              [stepX, 0],
              [0, stepY],
            ]
          : [
              [0, stepY],
              [stepX, 0],
            ];

      for (const [ax, ay] of tryAxes) {
        if (ax === 0 && ay === 0) continue;
        const nx = blk.pos[0] + ax;
        const ny = blk.pos[1] + ay;
        if (canPlaceBlock(blk, nx, ny)) {
          blk.pos[0] = nx;
          blk.pos[1] = ny;
          moved = true;
          sfx.glideTick();
          break;
        }
      }

      if (!moved) break;

      const hitDoor = findMatchingDoorAt(blk, blk.pos[0], blk.pos[1]);
      if (hitDoor) {
        completeBlockExit(ctx, hitDoor);
        return;
      }
    }

    // 引っかかり感（わずかなスプリング追従）
    const resX = Math.max(-7, Math.min(7, (targetFx - blk.pos[0]) * cellSize * 0.18));
    const resY = Math.max(-7, Math.min(7, (targetFy - blk.pos[1]) * cellSize * 0.18));
    if (ctx.groupEl) {
      ctx.groupEl.style.transform = `translate3d(${blk.pos[0] * cellSize + resX}px, ${
        blk.pos[1] * cellSize + resY
      }px, 0)`;
    }
  }

  async function completeBlockExit(ctx, door) {
    ctx.exited = true;
    const blk = ctx.block;
    finishPointerCleanup(ctx);
    activeDrag = null;

    undoStack.push(ctx.snapshot);
    state.moves += 1;
    state.blocks = state.blocks.filter((b) => b.id !== blk.id);
    renderHeader();

    await animateExitBlock(blk, door);
    renderHeader();
    checkStageClear();
  }

  function finishPointerCleanup(ctx) {
    document
      .querySelectorAll('.door-gate.is-active-door')
      .forEach((d) => d.classList.remove('is-active-door'));
    clearSeatPreviews();
    try {
      if (ctx.captureEl?.hasPointerCapture?.(ctx.pointerId)) {
        ctx.captureEl.releasePointerCapture(ctx.pointerId);
      }
    } catch (_) {
      // ignore
    }
  }

  async function onBoardPointerUp(e) {
    if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;
    const ctx = activeDrag;
    activeDrag = null;
    finishPointerCleanup(ctx);

    if (ctx.kind === 'bench') {
      els.benchLayer.querySelectorAll('.bench-pax.is-dragging').forEach((el) => el.classList.remove('is-dragging'));

      if (e.type === 'pointerup' && ctx.lastSteps > 0 && ctx.lastDir !== 0) {
        isAnimating = true;
        undoStack.push(ctx.snapshot);
        state.moves += 1;

        const group = ctx.lastDir < 0 ? ctx.range.upGroup : ctx.range.downGroup;
        if (ctx.side === 'left') {
          state.leftBench = applyBenchGroupMove(state.leftBench, group, ctx.lastDir, ctx.lastSteps);
        } else {
          state.rightBench = applyBenchGroupMove(state.rightBench, group, ctx.lastDir, ctx.lastSteps);
        }

        sfx.slide();
        renderHeader();
        renderBench();
        await delay(175);
        await processAutoSeating();
        isAnimating = false;
        renderHeader();
        checkStageClear();
      } else {
        renderBench();
      }
      return;
    }

    if (ctx.kind === 'block' && !ctx.exited) {
      const blk = ctx.block;
      ctx.groupEl?.classList.remove('is-dragging');

      // フリック（素早いスワイプ）でまだ動いていなければその方向へ端まで滑走！
      const movedAlready = blk.pos[0] !== ctx.origPos[0] || blk.pos[1] !== ctx.origPos[1];
      const speed = Math.hypot(ctx.vx, ctx.vy);
      if (e.type === 'pointerup' && !movedAlready && speed > 0.38) {
        const ax = Math.abs(ctx.vx) >= Math.abs(ctx.vy) ? Math.sign(ctx.vx) : 0;
        const ay = ax === 0 ? Math.sign(ctx.vy) : 0;
        while (canPlaceBlock(blk, blk.pos[0] + ax, blk.pos[1] + ay)) {
          blk.pos[0] += ax;
          blk.pos[1] += ay;
          const hitDoor = findMatchingDoorAt(blk, blk.pos[0], blk.pos[1]);
          if (hitDoor) {
            await completeBlockExit(ctx, hitDoor);
            return;
          }
        }
      }

      if (ctx.groupEl) {
        ctx.groupEl.style.transform = `translate3d(${blk.pos[0] * cellSize}px, ${blk.pos[1] * cellSize}px, 0)`;
      }

      if (blk.pos[0] !== ctx.origPos[0] || blk.pos[1] !== ctx.origPos[1]) {
        undoStack.push(ctx.snapshot);
        state.moves += 1;
        sfx.bump();
        bumpCar();
        renderHeader();
      }
    }
  }

  // ================= クリア＆ステージ遷移 =================
  function checkStageClear() {
    if (stageEnded || isAnimating) return;
    if (state.blocks.every((b) => b.kind !== 'exit')) {
      handleStageClear();
    }
  }

  function spawnConfetti() {
    els.modalConfetti.innerHTML = '';
    const colors = ['#38bdf8', '#f472b6', '#facc15', '#34d399', '#a78bfa'];
    for (let i = 0; i < 28; i++) {
      const p = document.createElement('span');
      p.className = 'confetti-piece';
      p.style.left = `${Math.random() * 100}%`;
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = `${Math.random() * 0.45}s`;
      els.modalConfetti.appendChild(p);
    }
  }

  async function handleStageClear() {
    stageEnded = true;
    sfx.clear();
    els.trainCar.classList.add('is-departing');
    await delay(460);

    const cfg = STAGES[currentStageIdx];
    const used = Math.max(1, state.moves);
    let earnedStars = 1;
    if (used <= cfg.parMoves) earnedStars = 3;
    else if (used <= cfg.parMoves + 2) earnedStars = 2;

    if (earnedStars > (save.stars[cfg.stage] || 0)) {
      save.stars[cfg.stage] = earnedStars;
      persistSave();
    }

    spawnConfetti();
    const isLast = currentStageIdx === STAGES.length - 1;
    els.modalBadge.textContent = isLast ? 'ALL STAGES CLEAR!' : `STAGE ${cfg.stage} CLEAR!`;
    els.modalTitle.textContent = isLast ? '全路線スッキリ達成！' : '発車オーライ！';

    Array.from(els.modalStars.children).forEach((el, idx) => {
      el.classList.toggle('earned', idx < earnedStars);
    });

    els.modalDesc.textContent =
      earnedStars === 3
        ? `${used}手で最短パーフェクトクリア！（★3）`
        : `${used}手でクリア！（★3目標: ${cfg.parMoves}手以内）`;

    els.modalActions.innerHTML = '';
    if (!isLast) {
      const nextBtn = document.createElement('button');
      nextBtn.className = 'btn-primary';
      nextBtn.type = 'button';
      nextBtn.textContent = `次のステージへ（STAGE ${cfg.stage + 1}）`;
      nextBtn.addEventListener('click', () => loadStage(currentStageIdx + 1));
      els.modalActions.appendChild(nextBtn);
    }

    const replayBtn = document.createElement('button');
    replayBtn.className = isLast ? 'btn-primary' : 'btn-secondary';
    replayBtn.type = 'button';
    replayBtn.textContent = isLast ? 'STAGE 1からもう一度遊ぶ' : 'このステージをやり直す';
    replayBtn.addEventListener('click', () => loadStage(isLast ? 0 : currentStageIdx));
    els.modalActions.appendChild(replayBtn);

    els.resultModal.hidden = false;
  }

  function loadStage(idx) {
    currentStageIdx = Math.max(0, Math.min(idx, STAGES.length - 1));
    save.lastStageIdx = currentStageIdx;
    persistSave();

    state = buildStageState(STAGES[currentStageIdx]);
    undoStack = [];
    hintTarget = null;
    isAnimating = false;
    stageEnded = false;
    activeDrag = null;
    els.trainCar.classList.remove('is-departing', 'is-bump');
    els.fxLayer.innerHTML = '';
    els.resultModal.hidden = true;
    els.stageModal.hidden = true;

    setDefaultGuide();
    renderAll();
  }

  function undoLastMove() {
    if (isAnimating || undoStack.length === 0) return;
    state = undoStack.pop();
    hintTarget = null;
    stageEnded = false;
    els.trainCar.classList.remove('is-departing');
    els.resultModal.hidden = true;
    sfx.tap();
    setDefaultGuide();
    renderAll();
  }

  function openStageSelect() {
    const totalEarned = STAGES.reduce((acc, st) => acc + (save.stars[st.stage] || 0), 0);
    els.stageTotalStars.textContent = `獲得スター: ★ ${totalEarned} / ${STAGES.length * 3}`;
    els.stageGrid.innerHTML = '';

    STAGES.forEach((st, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'stage-card' + (idx === currentStageIdx ? ' is-current' : '');

      const num = document.createElement('div');
      num.className = 'stage-card-num';
      num.textContent = `STAGE ${st.stage}`;

      const tag = document.createElement('div');
      tag.className = 'stage-card-tag';
      tag.textContent = st.title;

      const earned = save.stars[st.stage] || 0;
      const stars = document.createElement('div');
      stars.className = 'stage-card-stars';
      for (let s = 1; s <= 3; s++) {
        const sp = document.createElement('span');
        sp.textContent = '★';
        if (s <= earned) sp.className = 'on';
        stars.appendChild(sp);
      }

      card.appendChild(num);
      card.appendChild(tag);
      card.appendChild(stars);
      card.addEventListener('click', () => loadStage(idx));
      els.stageGrid.appendChild(card);
    });

    els.stageModal.hidden = false;
  }

  function bindEvents() {
    els.carGridWrap.addEventListener('pointerdown', onBoardPointerDown);
    window.addEventListener('pointermove', onBoardPointerMove, { passive: false });
    window.addEventListener('pointerup', onBoardPointerUp);
    window.addEventListener('pointercancel', onBoardPointerUp);

    els.btnHint.addEventListener('click', showHint);
    els.btnUndo.addEventListener('click', undoLastMove);
    els.btnReset.addEventListener('click', () => {
      sfx.tap();
      loadStage(currentStageIdx);
    });

    sfx.muted = save.muted;
    els.soundIcon.textContent = sfx.muted ? '🔇' : '🔊';
    els.btnSound.addEventListener('click', () => {
      sfx.muted = !sfx.muted;
      save.muted = sfx.muted;
      persistSave();
      els.soundIcon.textContent = sfx.muted ? '🔇' : '🔊';
      if (!sfx.muted) sfx.tap();
    });

    els.btnStageSelect.addEventListener('click', () => {
      sfx.tap();
      openStageSelect();
    });
    els.btnCloseStages.addEventListener('click', () => {
      els.stageModal.hidden = true;
    });
    els.stageModal.addEventListener('click', (e) => {
      if (e.target === els.stageModal) els.stageModal.hidden = true;
    });

    window.addEventListener('resize', () => {
      renderAll();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !els.stageModal.hidden) els.stageModal.hidden = true;
      else if (e.key === 'z' || e.key === 'Z') undoLastMove();
      else if (e.key === 'r' || e.key === 'R') loadStage(currentStageIdx);
      else if (e.key === 'h' || e.key === 'H') showHint();
    });
  }

  window.__DenshaJam = { STAGES, loadStage, getState: () => state };

  bindEvents();
  loadStage(currentStageIdx);
})();
