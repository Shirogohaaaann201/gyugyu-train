(() => {
  'use strict';

  const COLS = 5;
  const ROWS = 6;
  const STORAGE_KEY = 'densha_jam_v3_save';

  const COLOR_LABELS = {
    red: '赤',
    blue: '青',
    green: '緑',
    yellow: '黄',
  };

  /**
   * 全10ステージ（Python BFS/A* ソルバーで可解性・最短手数検証済み）
   * - doors: { edge: 'top'|'bottom', col: 1|2|3, color }
   * - leftBench / rightBench: 6要素配列 (null | 'fixed' | 'red'|'blue'|'green'|'yellow')
   * - pieces: { kind: 'P'|'B'|'K', color, pos: [col, row], count/bags }
   */
  const STAGES = [
    {
      stage: 1,
      title: 'まずは全体スライド＆4人降車！',
      line: '山手線 ・ 快速',
      parMoves: 3,
      guideIcon: '👆',
      guide: '通路スワイプで全員スライド！同色4人並ぶとベンチから降りるよ',
      doors: [{ edge: 'top', col: 2, color: 'red' }],
      leftBench: ['blue', 'blue', null, 'blue', null, null],
      rightBench: [null, null, null, null, null, null],
      pieces: [
        { kind: 'P', color: 'red', pos: [2, 3] },
        { kind: 'P', color: 'blue', pos: [1, 1] },
      ],
    },
    {
      stage: 2,
      title: '色つき荷物を回収しよう！',
      line: '中央線 ・ 快速',
      parMoves: 4,
      guideIcon: '🧳',
      guide: '同じ色の荷物を回収するまでドアから降りられないぞ！',
      doors: [
        { edge: 'top', col: 3, color: 'red' },
        { edge: 'bottom', col: 1, color: 'blue' },
      ],
      leftBench: ['fixed', null, 'fixed', null, 'fixed', null],
      rightBench: ['fixed', null, 'fixed', null, 'fixed', null],
      pieces: [
        { kind: 'P', color: 'red', pos: [1, 2] },
        { kind: 'B', color: 'red', pos: [3, 2], count: 1 },
        { kind: 'B', color: 'blue', pos: [1, 4], count: 1 },
        { kind: 'P', color: 'blue', pos: [3, 4] },
      ],
    },
    {
      stage: 3,
      title: 'トナラー回避！空席を空けろ',
      line: '京浜東北線 ・ 各駅',
      parMoves: 4,
      guideIcon: '🙅',
      guide: 'ベンチは「同色の隣」か「他人と1席以上空いた席」にしか座らないよ！',
      doors: [
        { edge: 'top', col: 1, color: 'red' },
        { edge: 'top', col: 2, color: 'red' },
      ],
      leftBench: ['fixed', null, 'green', 'green', null, 'green'],
      rightBench: ['fixed', null, 'fixed', null, 'fixed', null],
      pieces: [
        { kind: 'P', color: 'green', pos: [2, 2] },
        { kind: 'P', color: 'red', pos: [1, 4] },
        { kind: 'B', color: 'red', pos: [3, 4], count: 1 },
      ],
    },
    {
      stage: 4,
      title: '同色荷物を合体圧縮！',
      line: '東海道線 ・ 通勤快速',
      parMoves: 5,
      guideIcon: '✨',
      guide: '同じ色の荷物同士をぶつけて合体させ、まとめて回収しよう！',
      doors: [
        { edge: 'top', col: 3, color: 'red' },
        { edge: 'bottom', col: 1, color: 'blue' },
        { edge: 'bottom', col: 3, color: 'blue' },
      ],
      leftBench: ['fixed', null, 'fixed', null, 'fixed', null],
      rightBench: ['fixed', null, 'fixed', null, 'fixed', null],
      pieces: [
        { kind: 'B', color: 'red', pos: [1, 1], count: 1 },
        { kind: 'B', color: 'red', pos: [3, 1], count: 1 },
        { kind: 'P', color: 'red', pos: [2, 2] },
        { kind: 'B', color: 'blue', pos: [1, 4], count: 1 },
        { kind: 'B', color: 'blue', pos: [3, 4], count: 1 },
        { kind: 'P', color: 'blue', pos: [2, 3] },
      ],
    },
    {
      stage: 5,
      title: '黒い荷物でピタッと止めろ！',
      line: '東横線 ・ 特急',
      parMoves: 4,
      guideIcon: '⬛',
      guide: '黒い荷物は黒同士で合体できるが回収不可！壁として使おう',
      doors: [{ edge: 'top', col: 2, color: 'red' }],
      leftBench: ['green', 'green', null, 'green', null, null],
      rightBench: [null, null, null, null, null, null],
      pieces: [
        { kind: 'K', color: 'black', pos: [1, 1], count: 1 },
        { kind: 'K', color: 'black', pos: [1, 4], count: 1 },
        { kind: 'P', color: 'green', pos: [2, 2] },
        { kind: 'P', color: 'red', pos: [3, 3] },
        { kind: 'B', color: 'red', pos: [2, 5], count: 1 },
      ],
    },
    {
      stage: 6,
      title: '席を詰めて仲間を隣に呼ぼう',
      line: '総武線 ・ 快速',
      parMoves: 6,
      guideIcon: '🪑',
      guide: 'ベンチを上下に詰めて、仲間が座れる隣席を空けよう！',
      doors: [{ edge: 'top', col: 1, color: 'blue' }],
      leftBench: ['yellow', null, 'yellow', null, 'yellow', null],
      rightBench: ['blue', null, 'blue', 'blue', null, 'fixed'],
      pieces: [
        { kind: 'P', color: 'yellow', pos: [1, 2] },
        { kind: 'B', color: 'yellow', pos: [2, 2], count: 1 },
        { kind: 'P', color: 'blue', pos: [2, 4] },
        { kind: 'K', color: 'black', pos: [3, 4], count: 1 },
      ],
    },
    {
      stage: 7,
      title: '左右ベンチの二刀流！',
      line: '埼京線 ・ 通勤快速',
      parMoves: 8,
      guideIcon: '🚃',
      guide: '左ベンチで赤4人、右ベンチで緑4人を揃えて一気に降車！',
      doors: [
        { edge: 'top', col: 2, color: 'red' },
        { edge: 'bottom', col: 2, color: 'green' },
      ],
      leftBench: ['red', 'red', null, 'red', null, null],
      rightBench: ['green', null, 'green', 'green', null, null],
      pieces: [
        { kind: 'P', color: 'red', pos: [1, 1] },
        { kind: 'B', color: 'red', pos: [2, 2], count: 1 },
        { kind: 'P', color: 'green', pos: [3, 3] },
        { kind: 'B', color: 'green', pos: [2, 4], count: 1 },
        { kind: 'K', color: 'black', pos: [1, 4], count: 1 },
      ],
    },
    {
      stage: 8,
      title: '荷物圧縮＆ベンチ4人消し！',
      line: '阪急線 ・ 特急',
      parMoves: 5,
      guideIcon: '💼',
      guide: 'ドアのない黄客はベンチに4人並べて降ろすしかないぞ！',
      doors: [
        { edge: 'top', col: 1, color: 'blue' },
        { edge: 'bottom', col: 3, color: 'blue' },
      ],
      leftBench: ['yellow', 'yellow', null, 'yellow', null, null],
      rightBench: ['fixed', null, 'fixed', null, 'fixed', null],
      pieces: [
        { kind: 'B', color: 'blue', pos: [1, 0], count: 1 },
        { kind: 'B', color: 'blue', pos: [3, 0], count: 1 },
        { kind: 'P', color: 'blue', pos: [2, 1] },
        { kind: 'P', color: 'yellow', pos: [2, 2] },
        { kind: 'B', color: 'yellow', pos: [3, 3], count: 1 },
        { kind: 'K', color: 'black', pos: [2, 5], count: 1 },
        { kind: 'K', color: 'black', pos: [3, 5], count: 1 },
      ],
    },
    {
      stage: 9,
      title: '満員急行！黒荷物クラッシュ',
      line: '東西線 ・ 快速',
      parMoves: 5,
      guideIcon: '⚡',
      guide: '爆睡客の間でうまく同色4人コンボを決めよう！',
      doors: [
        { edge: 'top', col: 2, color: 'blue' },
        { edge: 'bottom', col: 3, color: 'red' },
      ],
      leftBench: ['fixed', 'green', null, 'green', 'green', null],
      rightBench: ['red', 'red', null, 'red', null, 'fixed'],
      pieces: [
        { kind: 'P', color: 'red', pos: [1, 1] },
        { kind: 'B', color: 'red', pos: [2, 1], count: 1 },
        { kind: 'P', color: 'green', pos: [2, 2] },
        { kind: 'B', color: 'green', pos: [3, 2], count: 1 },
        { kind: 'P', color: 'blue', pos: [1, 4] },
        { kind: 'K', color: 'black', pos: [3, 4], count: 1 },
        { kind: 'K', color: 'black', pos: [2, 5], count: 1 },
      ],
    },
    {
      stage: 10,
      title: '最終急行・全員降車フィナーレ！',
      line: '特急 ・ 最終便',
      parMoves: 9,
      guideIcon: '🎉',
      guide: '全4色が入り乱れる総仕上げ！荷物回収＆ベンチ消しで全員降車だ！',
      doors: [
        { edge: 'top', col: 2, color: 'red' },
        { edge: 'bottom', col: 2, color: 'yellow' },
      ],
      leftBench: ['blue', 'blue', null, 'blue', null, 'fixed'],
      rightBench: ['green', null, 'green', 'green', null, null],
      pieces: [
        { kind: 'B', color: 'red', pos: [1, 0], count: 1 },
        { kind: 'B', color: 'red', pos: [3, 0], count: 1 },
        { kind: 'P', color: 'red', pos: [2, 1] },
        { kind: 'P', color: 'blue', pos: [1, 2] },
        { kind: 'B', color: 'blue', pos: [2, 2], count: 1 },
        { kind: 'P', color: 'green', pos: [3, 3] },
        { kind: 'B', color: 'green', pos: [1, 4], count: 1 },
        { kind: 'K', color: 'black', pos: [2, 4], count: 1 },
        { kind: 'K', color: 'black', pos: [3, 5], count: 1 },
        { kind: 'P', color: 'yellow', pos: [1, 5] },
      ],
    },
  ];

  // DOM 参照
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
    carGridWrap: document.getElementById('car-grid-wrap'),
    floorGrid: document.getElementById('floor-grid'),
    benchLayer: document.getElementById('bench-layer'),
    pieceLayer: document.getElementById('piece-layer'),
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

    whoosh() {
      this.tone(200, 340, 0.11, 'triangle', 0.075);
    }

    bump() {
      this.tone(130, 82, 0.09, 'triangle', 0.09);
    }

    merge() {
      this.tone(440, 660, 0.12, 'sine', 0.09);
    }

    seat() {
      this.tone(523.25, 659.25, 0.14, 'sine', 0.09);
    }

    exitDoor() {
      this.tone(587.33, 880.0, 0.14, 'sine', 0.1);
    }

    benchClear4() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.tone(f, f * 1.05, 0.15, 'sine', 0.1, i * 0.06);
      });
    }

    clear() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.tone(f, f, 0.24, 'triangle', 0.11, i * 0.09);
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
  let cellSize = 58;
  let state = null;
  let undoStack = [];
  let isAnimating = false;
  let stageEnded = false;
  let nextUid = 1;
  let guideTimer = null;
  let activePointer = null;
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
    return {
      leftBench: src.leftBench.map((c) => (c ? { ...c } : null)),
      rightBench: src.rightBench.map((c) => (c ? { ...c } : null)),
      pieces: src.pieces.map((p) => ({ ...p, pos: [p.pos[0], p.pos[1]] })),
      moves: src.moves,
    };
  }

  function buildStageState(cfg) {
    const mkBench = (arr) =>
      arr.map((v) => {
        if (!v) return null;
        return {
          id: `bp_${nextUid++}`,
          kind: v === 'fixed' ? 'fixed' : 'seated',
          color: v === 'fixed' ? 'fixed' : v,
        };
      });

    return {
      leftBench: mkBench(cfg.leftBench),
      rightBench: mkBench(cfg.rightBench),
      pieces: cfg.pieces.map((p) => ({
        id: `pc_${nextUid++}`,
        kind: p.kind,
        color: p.color,
        pos: [p.pos[0], p.pos[1]],
        bags: p.bags || 0,
        count: p.count || 1,
        justPopped: false,
      })),
      moves: 0,
    };
  }

  // ================= コアルール（着席マナー＆4人連結降車） =================
  function checkSeatAllowed(benchArr, row, color) {
    if (benchArr[row] !== null) return { ok: false, reason: 'occupied' };
    const hasSame = benchArr.some((c) => c && c.kind === 'seated' && c.color === color);
    const prev = row > 0 ? benchArr[row - 1] : null;
    const next = row < ROWS - 1 ? benchArr[row + 1] : null;

    if (hasSame) {
      const adjSame =
        (prev && prev.kind === 'seated' && prev.color === color) ||
        (next && next.kind === 'seated' && next.color === color);
      return adjSame ? { ok: true } : { ok: false, reason: 'need_same_neighbor' };
    }

    // 同色がいない場合は両隣とも空席（または端）でないと座らない
    if (prev !== null || next !== null) {
      return { ok: false, reason: 'stranger_buffer' };
    }
    return { ok: true };
  }

  function findFourInRow(benchArr) {
    const indices = [];
    let i = 0;
    while (i < benchArr.length) {
      const cell = benchArr[i];
      if (cell && cell.kind === 'seated') {
        let j = i;
        while (j < benchArr.length && benchArr[j]?.kind === 'seated' && benchArr[j].color === cell.color) {
          j++;
        }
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

  function hasColoredLuggageOnFloor(pieces, color) {
    return pieces.some((p) => p.kind === 'B' && p.color === color);
  }

  function getDoorsMap() {
    const cfg = STAGES[currentStageIdx];
    const map = new Map();
    for (const d of cfg.doors) {
      const r = d.edge === 'top' ? 0 : ROWS - 1;
      const key = `${d.col},${r},${d.edge}`;
      map.set(key, d);
    }
    return map;
  }

  // ================= 2048全体スライド（純粋シミュレーション） =================
  function simulateFloorSlide(srcState, dx, dy) {
    const s = cloneState(srcState);
    const doorsMap = getDoorsMap();
    const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    for (const p of s.pieces) {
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
    const events = [];
    let movedAny = false;

    for (const [sx, sy] of order) {
      const piece = grid[sy][sx];
      if (!piece) continue;
      let cx = sx;
      let cy = sy;

      while (true) {
        // 1. ドア出口判定（上スライドでrow 0 / 下スライドでrow 5）
        if (piece.kind === 'P') {
          if (dy === -1 && cy === 0) {
            const door = doorsMap.get(`${cx},0,top`);
            if (door && door.color === piece.color) {
              if (!hasColoredLuggageOnFloor(s.pieces, piece.color)) {
                grid[cy][cx] = null;
                s.pieces = s.pieces.filter((p) => p.id !== piece.id);
                events.push({ type: 'exit', piece, door, col: cx, row: cy });
                movedAny = true;
                break;
              } else {
                events.push({ type: 'forgot_bag', piece, door, col: cx, row: cy });
                break;
              }
            }
          }
          if (dy === 1 && cy === ROWS - 1) {
            const door = doorsMap.get(`${cx},${ROWS - 1},bottom`);
            if (door && door.color === piece.color) {
              if (!hasColoredLuggageOnFloor(s.pieces, piece.color)) {
                grid[cy][cx] = null;
                s.pieces = s.pieces.filter((p) => p.id !== piece.id);
                events.push({ type: 'exit', piece, door, col: cx, row: cy });
                movedAny = true;
                break;
              } else {
                events.push({ type: 'forgot_bag', piece, door, col: cx, row: cy });
                break;
              }
            }
          }
        }

        const nx = cx + dx;
        const ny = cy + dy;

        // 2. 通路端（上下壁 or 左右ベンチ）に到達
        if (ny < 0 || ny >= ROWS || nx < 1 || nx > 3) {
          if (piece.kind === 'P' && dx === -1 && cx === 1) {
            const chk = checkSeatAllowed(s.leftBench, cy, piece.color);
            if (chk.ok) {
              grid[cy][cx] = null;
              s.pieces = s.pieces.filter((p) => p.id !== piece.id);
              s.leftBench[cy] = {
                id: `bp_${nextUid++}`,
                kind: 'seated',
                color: piece.color,
              };
              events.push({ type: 'seat', side: 'left', row: cy, piece });
              movedAny = true;
            } else if (chk.reason !== 'occupied') {
              events.push({ type: 'refuse_seat', reason: chk.reason, col: cx, row: cy });
            }
          } else if (piece.kind === 'P' && dx === 1 && cx === 3) {
            const chk = checkSeatAllowed(s.rightBench, cy, piece.color);
            if (chk.ok) {
              grid[cy][cx] = null;
              s.pieces = s.pieces.filter((p) => p.id !== piece.id);
              s.rightBench[cy] = {
                id: `bp_${nextUid++}`,
                kind: 'seated',
                color: piece.color,
              };
              events.push({ type: 'seat', side: 'right', row: cy, piece });
              movedAny = true;
            } else if (chk.reason !== 'occupied') {
              events.push({ type: 'refuse_seat', reason: chk.reason, col: cx, row: cy });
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
            // 客 + 同色荷物 → 回収！
            if (piece.kind === 'P' && target.kind === 'B' && piece.color === target.color) {
              grid[cy][cx] = null;
              s.pieces = s.pieces.filter((p) => p.id !== piece.id);
              target.kind = 'P';
              target.bags = (piece.bags || 0) + (target.count || 1);
              delete target.count;
              target.justPopped = true;
              // 元の客IDを保持してスムーズに見せる
              target.id = piece.id;
              mergedAt.add(mKey);
              events.push({ type: 'pickup', col: nx, row: ny, color: piece.color });
              movedAny = true;
              break;
            }
            if (piece.kind === 'B' && target.kind === 'P' && piece.color === target.color) {
              grid[cy][cx] = null;
              s.pieces = s.pieces.filter((p) => p.id !== piece.id);
              target.bags = (target.bags || 0) + (piece.count || 1);
              target.justPopped = true;
              mergedAt.add(mKey);
              events.push({ type: 'pickup', col: nx, row: ny, color: target.color });
              movedAny = true;
              break;
            }
            // 同色荷物 + 同色荷物 → 合体！
            if (piece.kind === 'B' && target.kind === 'B' && piece.color === target.color) {
              grid[cy][cx] = null;
              s.pieces = s.pieces.filter((p) => p.id !== piece.id);
              target.count = (target.count || 1) + (piece.count || 1);
              target.justPopped = true;
              mergedAt.add(mKey);
              events.push({ type: 'merge_bag', col: nx, row: ny, color: target.color });
              movedAny = true;
              break;
            }
            // 黒荷物 + 黒荷物 → 合体圧縮！
            if (piece.kind === 'K' && target.kind === 'K') {
              grid[cy][cx] = null;
              s.pieces = s.pieces.filter((p) => p.id !== piece.id);
              target.count = (target.count || 1) + (piece.count || 1);
              target.justPopped = true;
              mergedAt.add(mKey);
              events.push({ type: 'merge_black', col: nx, row: ny });
              movedAny = true;
              break;
            }
          }
          break;
        }
      }
    }

    return { nextState: s, movedAny, events };
  }

  // ================= ベンチ操作 =================
  function getBenchPushRange(benchArr, row) {
    const cell = benchArr[row];
    if (!cell || cell.kind === 'fixed') return null;

    const upGroup = [row];
    let p = row - 1;
    while (p >= 0 && benchArr[p] && benchArr[p].kind !== 'fixed') {
      upGroup.push(p);
      p--;
    }
    let upEmpties = 0;
    while (p >= 0 && benchArr[p] === null) {
      upEmpties++;
      p--;
    }

    const downGroup = [row];
    p = row + 1;
    while (p < ROWS && benchArr[p] && benchArr[p].kind !== 'fixed') {
      downGroup.push(p);
      p++;
    }
    let downEmpties = 0;
    while (p < ROWS && benchArr[p] === null) {
      downEmpties++;
      p++;
    }

    return { upGroup, upEmpties, downGroup, downEmpties };
  }

  function applyBenchGroupMove(benchArr, group, dir, dist) {
    const next = benchArr.map((c) => (c ? { ...c } : null));
    const items = group.map((r) => next[r]);
    group.forEach((r) => { next[r] = null; });
    group.forEach((r, idx) => { next[r + dir * dist] = items[idx]; });
    return next;
  }

  // ================= レンダリング =================
  function syncGridSize() {
    const vp = els.trainViewport;
    if (!vp) return;
    const availW = Math.max(220, vp.clientWidth - 46);
    const availH = Math.max(260, vp.clientHeight - 76);
    cellSize = Math.floor(Math.min(availW / COLS, availH / ROWS));
    cellSize = Math.max(38, Math.min(72, cellSize));

    const gridW = cellSize * COLS;
    const gridH = cellSize * ROWS;
    els.carGridWrap.style.width = `${gridW}px`;
    els.carGridWrap.style.height = `${gridH}px`;
    els.topDoorBar.style.width = `${gridW}px`;
    els.bottomDoorBar.style.width = `${gridW}px`;
  }

  function renderDoorsAndFloor() {
    const cfg = STAGES[currentStageIdx];
    const doorsMap = getDoorsMap();

    els.topDoorBar.innerHTML = '';
    els.bottomDoorBar.innerHTML = '';

    for (const d of cfg.doors) {
      const gate = document.createElement('div');
      gate.className = `door-gate door-${d.color}`;
      gate.dataset.doorKey = `${d.col},${d.edge === 'top' ? 0 : ROWS - 1},${d.edge}`;
      gate.style.left = `${d.col * cellSize + 3}px`;
      gate.style.width = `${cellSize - 6}px`;

      const arrow = document.createElement('span');
      arrow.className = 'door-arrow';
      arrow.textContent = d.edge === 'top' ? '▲ EXIT' : '▼ EXIT';
      gate.appendChild(arrow);

      (d.edge === 'top' ? els.topDoorBar : els.bottomDoorBar).appendChild(gate);
    }

    // 2人以上連続しているベンチ座席を強調するためのセット
    const streakCells = new Set();
    const markStreaks = (benchArr, col) => {
      let i = 0;
      while (i < ROWS) {
        const c = benchArr[i];
        if (c && c.kind === 'seated') {
          let j = i;
          while (j < ROWS && benchArr[j]?.kind === 'seated' && benchArr[j].color === c.color) j++;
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

    els.floorGrid.innerHTML = '';
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = document.createElement('div');
        let cls = 'floor-cell';
        if (c === 0) {
          cls += ' is-seat-left';
        } else if (c === 4) {
          cls += ' is-seat-right';
        } else {
          cls += ' is-aisle';
        }

        if (r === 0 && doorsMap.has(`${c},0,top`)) {
          cls += ` door-glow-${doorsMap.get(`${c},0,top`).color}`;
        }
        if (r === ROWS - 1 && doorsMap.has(`${c},${ROWS - 1},bottom`)) {
          cls += ` door-glow-${doorsMap.get(`${c},${ROWS - 1},bottom`).color}`;
        }
        if (streakCells.has(`${c},${r}`)) {
          cls += ' is-streak-glow';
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
    const renderSide = (side, benchArr, colIdx) => {
      benchArr.forEach((pax, r) => {
        if (!pax) return;
        const el = document.createElement('div');
        el.className =
          `bench-pax is-${side}` +
          (pax.kind === 'fixed' ? ' is-fixed' : ` color-${pax.color}`) +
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
          `${side === 'left' ? '左' : '右'}ベンチ${r + 1}番 ${
            pax.kind === 'fixed' ? '爆睡固定客' : `${COLOR_LABELS[pax.color]}客`
          }`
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
      });
    };

    renderSide('left', state.leftBench, 0);
    renderSide('right', state.rightBench, 4);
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
    el.classList.toggle(
      'is-hint-target',
      Boolean(hintTarget?.type === 'piece' && hintTarget.id === piece.id)
    );
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');

    if (piece.kind === 'P') {
      el.setAttribute('aria-label', `${COLOR_LABELS[piece.color]}の乗客`);
      const token = document.createElement('div');
      token.className = `pax-token color-${piece.color}`;
      const head = document.createElement('div');
      head.className = 'pax-token-head';
      token.appendChild(head);
      if (piece.bags > 0) {
        const pill = document.createElement('span');
        pill.className = 'carried-bag-pill';
        pill.textContent = piece.bags > 1 ? `🧳×${piece.bags}` : '🧳';
        token.appendChild(pill);
      }
      el.appendChild(token);
    } else {
      const label =
        piece.kind === 'K' ? '黒い荷物' : `${COLOR_LABELS[piece.color]}の荷物`;
      el.setAttribute('aria-label', label);
      const bag = document.createElement('div');
      bag.className = `bag-token color-${piece.color}`;
      const icon = document.createElement('span');
      icon.className = 'bag-icon';
      icon.textContent = piece.kind === 'K' ? '🔒' : '🧳';
      bag.appendChild(icon);
      if (piece.count > 1) {
        const cnt = document.createElement('span');
        cnt.className = 'bag-count';
        cnt.textContent = `×${piece.count}`;
        bag.appendChild(cnt);
      }
      el.appendChild(bag);
    }

    if (piece.justPopped) {
      el.classList.remove('is-pop');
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

  function renderHeader() {
    const cfg = STAGES[currentStageIdx];
    const floorTargetCount = state.pieces.filter((p) => p.kind === 'P' || p.kind === 'B').length;
    const benchTargetCount =
      state.leftBench.filter((c) => c && c.kind === 'seated').length +
      state.rightBench.filter((c) => c && c.kind === 'seated').length;
    const remainTotal = floorTargetCount + benchTargetCount;

    els.stageLabel.textContent = `STAGE ${cfg.stage} / ${STAGES.length}`;
    els.stageTitle.textContent = cfg.title;
    els.starParHint.textContent = `★3目標: ${cfg.parMoves}手以内`;
    els.lineSign.textContent = cfg.line;
    els.movesCount.textContent = String(state.moves);
    els.remainBadge.textContent = remainTotal === 0 ? '全員降車!' : `あと${remainTotal}`;
    els.btnUndo.disabled = undoStack.length === 0 || isAnimating;
  }

  function renderAll() {
    syncGridSize();
    renderHeader();
    renderDoorsAndFloor();
    renderBench();
    syncPiecesDom();
  }

  // ================= エフェクト＆ガイド =================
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

  function spawnBubble(col, row, text, isGood = false) {
    const b = document.createElement('div');
    b.className = `fx-bubble${isGood ? ' is-good' : ''}`;
    b.textContent = text;
    b.style.left = `${(col + 0.5) * cellSize}px`;
    b.style.top = `${(row + 0.35) * cellSize}px`;
    els.fxLayer.appendChild(b);
    setTimeout(() => b.remove(), 1150);
  }

  function bumpCar() {
    els.trainCar.classList.remove('is-bump');
    void els.trainCar.offsetWidth;
    els.trainCar.classList.add('is-bump');
  }

  // ================= 4人揃いチェック＆実行 =================
  async function checkAndAnimateBenchClears() {
    let clearedAny = false;

    for (const [side, benchArr, col] of [
      ['left', state.leftBench, 0],
      ['right', state.rightBench, 4],
    ]) {
      const indices = findFourInRow(benchArr);
      if (indices.length >= 4) {
        clearedAny = true;
        const color = benchArr[indices[0]].color;
        indices.forEach((r) => {
          spawnBubble(col, r, '🎉 降車!', true);
          benchArr[r] = null;
        });
        sfx.benchClear4();
        bumpCar();
        flashGuide('🎉', `${COLOR_LABELS[color]}が4人揃ってベンチから降車！`, 'success', 2000);
        renderDoorsAndFloor();
        renderBench();
        renderHeader();
        await delay(260);
      }
    }

    return clearedAny;
  }

  // ================= スライド実行 =================
  async function executeFloorSlide(dx, dy) {
    if (isAnimating || stageEnded) return;
    hintTarget = null;
    els.fxLayer.querySelectorAll('.hint-arrow-overlay').forEach((el) => el.remove());

    const snapshot = cloneState(state);
    const { nextState, movedAny, events } = simulateFloorSlide(state, dx, dy);

    // 動けなくても「荷物忘れた！」「隣が他人！」が起きてたらフィードバックを出す
    if (!movedAny) {
      sfx.bump();
      events.forEach((ev) => {
        if (ev.type === 'forgot_bag') {
          const gate = document.querySelector(`[data-door-key="${ev.door.col},${ev.door.edge === 'top' ? 0 : ROWS - 1},${ev.door.edge}"]`);
          if (gate) {
            gate.classList.remove('is-locked');
            void gate.offsetWidth;
            gate.classList.add('is-locked');
          }
          spawnBubble(ev.col, ev.row, '🧳 荷物忘れた!');
          flashGuide('🧳', `${COLOR_LABELS[ev.piece.color]}の荷物を回収してから降りよう！`, 'alert');
        } else if (ev.type === 'refuse_seat') {
          const msg = ev.reason === 'need_same_neighbor' ? '🙅 仲間の隣へ!' : '🙅 隣が他人!';
          spawnBubble(ev.col, ev.row, msg);
          flashGuide('🙅', '同色の隣か、1席以上空いた場所にしか座らないよ！', 'alert');
        }
      });
      return;
    }

    isAnimating = true;
    undoStack.push(snapshot);
    nextState.moves += 1;
    state = nextState;

    sfx.whoosh();
    renderHeader();
    syncPiecesDom();
    renderBench();

    // イベント演出
    let playedMerge = false;
    let playedSeat = false;
    let playedExit = false;

    for (const ev of events) {
      if (ev.type === 'pickup') {
        if (!playedMerge) { sfx.merge(); playedMerge = true; }
        spawnBubble(ev.col, ev.row, '🧳 回収!', true);
      } else if (ev.type === 'merge_bag' || ev.type === 'merge_black') {
        if (!playedMerge) { sfx.merge(); playedMerge = true; }
        spawnBubble(ev.col, ev.row, '✨ 合体!', true);
      } else if (ev.type === 'seat') {
        if (!playedSeat) { sfx.seat(); playedSeat = true; }
        spawnBubble(ev.side === 'left' ? 0 : 4, ev.row, '💺 着席', true);
      } else if (ev.type === 'exit') {
        if (!playedExit) { sfx.exitDoor(); playedExit = true; }
        const gate = document.querySelector(`[data-door-key="${ev.door.col},${ev.door.edge === 'top' ? 0 : ROWS - 1},${ev.door.edge}"]`);
        if (gate) {
          gate.classList.add('is-open');
          setTimeout(() => gate.classList.remove('is-open'), 320);
        }
        spawnBubble(ev.col, ev.row, '🚃 降車!', true);
      } else if (ev.type === 'forgot_bag') {
        spawnBubble(ev.col, ev.row, '🧳 荷物忘れた!');
        flashGuide('🧳', `${COLOR_LABELS[ev.piece.color]}の荷物を回収してから降りよう！`, 'alert');
      } else if (ev.type === 'refuse_seat') {
        spawnBubble(ev.col, ev.row, ev.reason === 'need_same_neighbor' ? '🙅 仲間の隣へ!' : '🙅 隣が他人!');
      }
    }

    await delay(180);
    renderDoorsAndFloor();
    await checkAndAnimateBenchClears();
    isAnimating = false;
    renderHeader();
    checkStageClear();
  }

  // ================= ポインター操作（通路スワイプ & ベンチ操作） =================
  function onBoardPointerDown(e) {
    if (isAnimating || stageEnded) return;
    sfx.init();

    const benchEl = e.target.closest('.bench-pax');
    if (benchEl) {
      startBenchPointer(e, benchEl);
      return;
    }

    // 通路スワイプ（2048全体スライド）
    e.preventDefault();
    activePointer = {
      kind: 'aisle',
      pointerId: e.pointerId,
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

  function startBenchPointer(e, paxEl) {
    e.preventDefault();
    const side = paxEl.dataset.side;
    const row = Number(paxEl.dataset.row);
    const benchArr = side === 'left' ? state.leftBench : state.rightBench;
    const pax = benchArr[row];
    if (!pax) return;

    if (pax.kind === 'fixed') {
      sfx.bump();
      paxEl.classList.remove('shake-locked');
      void paxEl.offsetWidth;
      paxEl.classList.add('shake-locked');
      flashGuide('💤', '爆睡中！この人は動かせないよ！', 'alert');
      return;
    }

    const range = getBenchPushRange(benchArr, row);
    const aisleCol = side === 'left' ? 1 : 3;
    const canPullOut = !state.pieces.some((p) => p.pos[0] === aisleCol && p.pos[1] === row);

    hintTarget = null;
    els.fxLayer.querySelectorAll('.hint-arrow-overlay').forEach((el) => el.remove());

    activePointer = {
      kind: 'bench',
      pointerId: e.pointerId,
      captureEl: paxEl,
      side,
      row,
      colIdx: side === 'left' ? 0 : 4,
      aisleCol,
      startX: e.clientX,
      startY: e.clientY,
      range,
      canPullOut,
      mode: null, // 'vertical' | 'pull'
      lastSteps: 0,
      lastDir: 0,
      pullReady: false,
    };

    try {
      paxEl.setPointerCapture(e.pointerId);
    } catch (_) {
      // ignore
    }
  }

  function onBoardPointerMove(e) {
    if (!activePointer || e.pointerId !== activePointer.pointerId) return;
    e.preventDefault();

    if (activePointer.kind === 'aisle') {
      if (activePointer.fired) return;
      const dx = e.clientX - activePointer.startX;
      const dy = e.clientY - activePointer.startY;
      const threshold = 24;
      if (Math.abs(dx) >= threshold || Math.abs(dy) >= threshold) {
        activePointer.fired = true;
        if (Math.abs(dx) >= Math.abs(dy)) {
          executeFloorSlide(dx > 0 ? 1 : -1, 0);
        } else {
          executeFloorSlide(0, dy > 0 ? 1 : -1);
        }
      }
      return;
    }

    if (activePointer.kind === 'bench') {
      updateBenchPointerMove(e);
    }
  }

  function updateBenchPointerMove(e) {
    const ctx = activePointer;
    const dx = e.clientX - ctx.startX;
    const dy = e.clientY - ctx.startY;

    // 通路へ引き出す向き判定
    const pullSign = ctx.side === 'left' ? 1 : -1;
    if (ctx.canPullOut && dx * pullSign > 20 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      ctx.mode = 'pull';
      ctx.pullReady = true;
      els.floorGrid
        .querySelectorAll('.is-pull-target')
        .forEach((el) => el.classList.remove('is-pull-target'));
      els.floorGrid
        .querySelector(`[data-col="${ctx.aisleCol}"][data-row="${ctx.row}"]`)
        ?.classList.add('is-pull-target');
      const pxEl = els.benchLayer.querySelector(
        `.bench-pax.is-${ctx.side}[data-row="${ctx.row}"]`
      );
      if (pxEl) {
        pxEl.classList.add('is-dragging');
        const pullDx = Math.max(-cellSize * 0.85, Math.min(cellSize * 0.85, dx));
        pxEl.style.transform = `translate3d(${ctx.colIdx * cellSize + pullDx}px, ${ctx.row * cellSize}px, 0)`;
      }
      return;
    }

    // 縦方向玉突きスライド
    ctx.mode = 'vertical';
    ctx.pullReady = false;
    els.floorGrid
      .querySelectorAll('.is-pull-target')
      .forEach((el) => el.classList.remove('is-pull-target'));

    let dir = 0;
    let maxDist = 0;
    let group = [];
    if (dy < 0 && ctx.range.upEmpties > 0) {
      dir = -1;
      maxDist = ctx.range.upEmpties;
      group = ctx.range.upGroup;
    } else if (dy > 0 && ctx.range.downEmpties > 0) {
      dir = 1;
      maxDist = ctx.range.downEmpties;
      group = ctx.range.downGroup;
    }

    const visualDy =
      dir === 0
        ? Math.max(-6, Math.min(6, dy * 0.18))
        : dir < 0
        ? Math.max(dy, -maxDist * cellSize)
        : Math.min(dy, maxDist * cellSize);

    els.benchLayer.querySelectorAll(`.bench-pax.is-${ctx.side}`).forEach((el) => {
      const r = Number(el.dataset.row);
      if (group.includes(r)) {
        el.classList.add('is-dragging');
        el.style.transform = `translate3d(${ctx.colIdx * cellSize}px, ${r * cellSize + visualDy}px, 0)`;
      } else {
        el.classList.remove('is-dragging');
        el.style.transform = `translate3d(${ctx.colIdx * cellSize}px, ${r * cellSize}px, 0)`;
      }
    });

    const threshold = Math.min(18, cellSize * 0.3);
    ctx.lastDir = dir;
    ctx.lastSteps =
      dir !== 0 && Math.abs(dy) >= threshold
        ? Math.min(maxDist, Math.max(1, Math.round(Math.abs(dy) / cellSize)))
        : 0;
  }

  async function onBoardPointerUp(e) {
    if (!activePointer || e.pointerId !== activePointer.pointerId) return;
    const ctx = activePointer;
    activePointer = null;

    els.floorGrid
      .querySelectorAll('.is-pull-target')
      .forEach((el) => el.classList.remove('is-pull-target'));

    try {
      if (ctx.captureEl?.hasPointerCapture?.(e.pointerId)) {
        ctx.captureEl.releasePointerCapture(e.pointerId);
      }
      if (els.carGridWrap.hasPointerCapture?.(e.pointerId)) {
        els.carGridWrap.releasePointerCapture(e.pointerId);
      }
    } catch (_) {
      // ignore
    }

    if (ctx.kind !== 'bench') return;

    els.benchLayer.querySelectorAll('.bench-pax.is-dragging').forEach((el) => el.classList.remove('is-dragging'));

    if (e.type === 'pointerup' && ctx.mode === 'pull' && ctx.pullReady && ctx.canPullOut) {
      await executeBenchPullOut(ctx.side, ctx.row, ctx.aisleCol);
      return;
    }

    if (e.type === 'pointerup' && ctx.lastSteps > 0 && ctx.lastDir !== 0) {
      await executeBenchPush(ctx.side, ctx.row, ctx.lastDir, ctx.lastSteps);
    } else {
      renderBench();
    }
  }

  async function executeBenchPush(side, row, dir, steps) {
    if (isAnimating || stageEnded) return;
    const benchArr = side === 'left' ? state.leftBench : state.rightBench;
    const range = getBenchPushRange(benchArr, row);
    if (!range) return;
    const maxDist = dir < 0 ? range.upEmpties : range.downEmpties;
    const dist = Math.min(steps, maxDist);
    if (dist <= 0) return;

    isAnimating = true;
    undoStack.push(cloneState(state));
    state.moves += 1;

    const group = dir < 0 ? range.upGroup : range.downGroup;
    if (side === 'left') {
      state.leftBench = applyBenchGroupMove(state.leftBench, group, dir, dist);
    } else {
      state.rightBench = applyBenchGroupMove(state.rightBench, group, dir, dist);
    }

    sfx.whoosh();
    renderHeader();
    renderDoorsAndFloor();
    renderBench();

    await delay(180);
    await checkAndAnimateBenchClears();
    isAnimating = false;
    renderHeader();
    checkStageClear();
  }

  async function executeBenchPullOut(side, row, aisleCol) {
    if (isAnimating || stageEnded) return;
    const benchArr = side === 'left' ? state.leftBench : state.rightBench;
    const pax = benchArr[row];
    if (!pax || pax.kind === 'fixed') return;
    if (state.pieces.some((p) => p.pos[0] === aisleCol && p.pos[1] === row)) return;

    isAnimating = true;
    undoStack.push(cloneState(state));
    state.moves += 1;

    benchArr[row] = null;
    state.pieces.push({
      id: `pc_${nextUid++}`,
      kind: 'P',
      color: pax.color,
      pos: [aisleCol, row],
      bags: 0,
      justPopped: true,
    });

    sfx.seat();
    renderHeader();
    renderDoorsAndFloor();
    renderBench();
    syncPiecesDom();
    spawnBubble(aisleCol, row, '通路へ!', true);

    await delay(170);
    isAnimating = false;
  }

  // ================= ヒント用ミニA*ソルバー =================
  function computeBestNextHint() {
    const doorsMap = getDoorsMap();

    const simFromSimple = (lb, rb, pieces, dx, dy) => {
      const f = {};
      pieces.forEach((p) => { f[`${p.x},${p.y}`] = { ...p }; });
      const nlb = [...lb];
      const nrb = [...rb];

      const hasBag = (color) => Object.values(f).some((v) => v && v.kind === 'B' && v.color === color);
      const seatAllowed = (arr, r, col) => {
        if (arr[r] !== null) return false;
        const hasSame = arr.some((v) => v === col);
        const prev = r > 0 ? arr[r - 1] : null;
        const next = r < ROWS - 1 ? arr[r + 1] : null;
        return hasSame ? prev === col || next === col : prev === null && next === null;
      };
      const clear4 = (arr) => {
        const out = [...arr];
        let i = 0;
        while (i < ROWS) {
          if (out[i] && out[i] !== 'fixed') {
            let j = i;
            while (j < ROWS && out[j] === out[i]) j++;
            if (j - i >= 4) for (let k = i; k < j; k++) out[k] = null;
            i = j;
          } else i++;
        }
        return out;
      };

      const xs = dx > 0 ? [3, 2, 1] : [1, 2, 3];
      const ys = dy > 0 ? [5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5];
      const order = [];
      if (dy !== 0) for (const y of ys) for (const x of xs) order.push([x, y]);
      else for (const x of xs) for (const y of ys) order.push([x, y]);

      const merged = new Set();
      let moved = false;
      for (const [sx, sy] of order) {
        const pc = f[`${sx},${sy}`];
        if (!pc) continue;
        let cx = sx;
        let cy = sy;
        while (true) {
          if (pc.kind === 'P') {
            if (dy === -1 && cy === 0 && doorsMap.get(`${cx},0,top`)?.color === pc.color && !hasBag(pc.color)) {
              delete f[`${cx},${cy}`];
              moved = true;
              break;
            }
            if (dy === 1 && cy === ROWS - 1 && doorsMap.get(`${cx},${ROWS - 1},bottom`)?.color === pc.color && !hasBag(pc.color)) {
              delete f[`${cx},${cy}`];
              moved = true;
              break;
            }
          }
          const nx = cx + dx;
          const ny = cy + dy;
          if (ny < 0 || ny >= ROWS || nx < 1 || nx > 3) {
            if (pc.kind === 'P' && dx === -1 && cx === 1 && seatAllowed(nlb, cy, pc.color)) {
              nlb[cy] = pc.color;
              delete f[`${cx},${cy}`];
              moved = true;
            } else if (pc.kind === 'P' && dx === 1 && cx === 3 && seatAllowed(nrb, cy, pc.color)) {
              nrb[cy] = pc.color;
              delete f[`${cx},${cy}`];
              moved = true;
            }
            break;
          }
          const tgt = f[`${nx},${ny}`];
          if (!tgt) {
            f[`${nx},${ny}`] = pc;
            delete f[`${cx},${cy}`];
            cx = nx;
            cy = ny;
            pc.x = cx;
            pc.y = cy;
            moved = true;
          } else {
            const mk = `${nx},${ny}`;
            if (!merged.has(mk)) {
              if (pc.kind === 'P' && tgt.kind === 'B' && pc.color === tgt.color) {
                delete f[`${cx},${cy}`];
                tgt.kind = 'P';
                merged.add(mk);
                moved = true;
                break;
              }
              if (pc.kind === 'B' && tgt.kind === 'P' && pc.color === tgt.color) {
                delete f[`${cx},${cy}`];
                merged.add(mk);
                moved = true;
                break;
              }
              if (pc.kind === 'B' && tgt.kind === 'B' && pc.color === tgt.color) {
                delete f[`${cx},${cy}`];
                merged.add(mk);
                moved = true;
                break;
              }
              if (pc.kind === 'K' && tgt.kind === 'K') {
                delete f[`${cx},${cy}`];
                merged.add(mk);
                moved = true;
                break;
              }
            }
            break;
          }
        }
      }
      return {
        lb: clear4(nlb),
        rb: clear4(nrb),
        pieces: Object.values(f),
        moved,
      };
    };

    const simplifyBench = (arr) => arr.map((c) => (!c ? null : c.kind === 'fixed' ? 'fixed' : c.color));
    const lb0 = simplifyBench(state.leftBench);
    const rb0 = simplifyBench(state.rightBench);
    const pcs0 = state.pieces.map((p) => ({ kind: p.kind, color: p.color, x: p.pos[0], y: p.pos[1] }));

    const encode = (lb, rb, pcs) =>
      `${lb.map((v) => v || '_').join(',')}#${rb.map((v) => v || '_').join(',')}#${pcs
        .map((p) => `${p.kind}${p.color[0]}@${p.x},${p.y}`)
        .sort()
        .join('|')}`;

    const heur = (lb, rb, pcs) => {
      const fCnt = pcs.filter((p) => p.kind === 'P' || p.kind === 'B').length;
      const bCnt = lb.filter((v) => v && v !== 'fixed').length + rb.filter((v) => v && v !== 'fixed').length;
      return fCnt * 1.4 + bCnt * 0.55;
    };

    const heap = [{ lb: lb0, rb: rb0, pieces: pcs0, d: 0, cost: heur(lb0, rb0, pcs0), first: null }];
    const pushHeap = (item) => {
      heap.push(item);
      let i = heap.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heap[p].cost <= heap[i].cost) break;
        [heap[p], heap[i]] = [heap[i], heap[p]];
        i = p;
      }
    };
    const popHeap = () => {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        while (true) {
          let s = i;
          const l = i * 2 + 1;
          const r = i * 2 + 2;
          if (l < heap.length && heap[l].cost < heap[s].cost) s = l;
          if (r < heap.length && heap[r].cost < heap[s].cost) s = r;
          if (s === i) break;
          [heap[i], heap[s]] = [heap[s], heap[i]];
          i = s;
        }
      }
      return top;
    };

    const visited = new Set([encode(lb0, rb0, pcs0)]);
    let explored = 0;

    while (heap.length && explored < 25000) {
      const cur = popHeap();
      explored++;

      const doneFloor = cur.pieces.every((p) => p.kind === 'K');
      const doneBench =
        cur.lb.every((v) => !v || v === 'fixed') && cur.rb.every((v) => !v || v === 'fixed');
      if (doneFloor && doneBench) return cur.first;
      if (cur.d >= 11) continue;

      // 4 slides
      for (const [label, arrow, dx, dy] of [
        ['上', '▲ 上へ', 0, -1],
        ['下', '▼ 下へ', 0, 1],
        ['左', '◀ 左へ', -1, 0],
        ['右', '▶ 右へ', 1, 0],
      ]) {
        const res = simFromSimple(cur.lb, cur.rb, cur.pieces, dx, dy);
        if (!res.moved) continue;
        const k = encode(res.lb, res.rb, res.pieces);
        if (!visited.has(k)) {
          visited.add(k);
          pushHeap({
            lb: res.lb,
            rb: res.rb,
            pieces: res.pieces,
            d: cur.d + 1,
            cost: cur.d + 1 + heur(res.lb, res.rb, res.pieces),
            first: cur.first || {
              type: 'slide',
              arrow,
              msg: `通路を${label}へスワイプしよう！`,
            },
          });
        }
      }

      // Bench pushes
      for (const [side, arr] of [['left', cur.lb], ['right', cur.rb]]) {
        for (let r = 0; r < ROWS; r++) {
          if (!arr[r] || arr[r] === 'fixed') continue;
          for (const step of [-1, 1]) {
            const grp = [r];
            let p = r + step;
            while (p >= 0 && p < ROWS && arr[p] && arr[p] !== 'fixed') {
              grp.push(p);
              p += step;
            }
            let emp = 0;
            while (p >= 0 && p < ROWS && arr[p] === null) {
              emp++;
              p += step;
            }
            for (let dist = 1; dist <= emp; dist++) {
              const narr = [...arr];
              const vals = grp.map((g) => narr[g]);
              grp.forEach((g) => { narr[g] = null; });
              grp.forEach((g, idx) => { narr[g + step * dist] = vals[idx]; });
              // clear4 inline
              let i = 0;
              while (i < ROWS) {
                if (narr[i] && narr[i] !== 'fixed') {
                  let j = i;
                  while (j < ROWS && narr[j] === narr[i]) j++;
                  if (j - i >= 4) for (let m = i; m < j; m++) narr[m] = null;
                  i = j;
                } else i++;
              }
              const nlb = side === 'left' ? narr : cur.lb;
              const nrb = side === 'right' ? narr : cur.rb;
              const k = encode(nlb, nrb, cur.pieces);
              if (!visited.has(k)) {
                visited.add(k);
                pushHeap({
                  lb: nlb,
                  rb: nrb,
                  pieces: cur.pieces,
                  d: cur.d + 1,
                  cost: cur.d + 1 + heur(nlb, nrb, cur.pieces),
                  first: cur.first || {
                    type: 'bench',
                    side,
                    row: r,
                    msg: `${side === 'left' ? '左' : '右'}ベンチを${step < 0 ? '上' : '下'}へ詰めよう！`,
                  },
                });
              }
            }
          }
        }
      }

      // Pull outs
      for (const [side, arr, aisleCol] of [['left', cur.lb, 1], ['right', cur.rb, 3]]) {
        for (let r = 0; r < ROWS; r++) {
          const v = arr[r];
          if (!v || v === 'fixed') continue;
          if (cur.pieces.some((p) => p.x === aisleCol && p.y === r)) continue;
          const narr = [...arr];
          narr[r] = null;
          const npcs = cur.pieces.map((p) => ({ ...p }));
          npcs.push({ kind: 'P', color: v, x: aisleCol, y: r });
          const nlb = side === 'left' ? narr : cur.lb;
          const nrb = side === 'right' ? narr : cur.rb;
          const k = encode(nlb, nrb, npcs);
          if (!visited.has(k)) {
            visited.add(k);
            pushHeap({
              lb: nlb,
              rb: nrb,
              pieces: npcs,
              d: cur.d + 1,
              cost: cur.d + 1 + heur(nlb, nrb, npcs) + 0.4,
              first: cur.first || {
                type: 'bench',
                side,
                row: r,
                msg: `${side === 'left' ? '左' : '右'}ベンチの客を通路へ引き出そう！`,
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
    els.fxLayer.querySelectorAll('.hint-arrow-overlay').forEach((el) => el.remove());

    const hint = computeBestNextHint();
    if (!hint) {
      flashGuide('🔄', '少し手詰まりかも？「戻す」か「最初」を試してみて！', 'alert', 2200);
      return;
    }

    hintTarget = hint;
    sfx.tap();
    flashGuide('💡', hint.msg, 'success', 2600);
    renderBench();

    if (hint.type === 'slide') {
      const ov = document.createElement('div');
      ov.className = 'hint-arrow-overlay';
      ov.textContent = hint.arrow;
      els.fxLayer.appendChild(ov);
      setTimeout(() => ov.remove(), 2200);
    }
  }

  // ================= クリア＆モーダル =================
  function checkStageClear() {
    if (stageEnded || isAnimating) return;
    const floorClear = state.pieces.every((p) => p.kind === 'K');
    const benchClear =
      state.leftBench.every((c) => !c || c.kind === 'fixed') &&
      state.rightBench.every((c) => !c || c.kind === 'fixed');
    if (floorClear && benchClear) {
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
    let earned = 1;
    if (used <= cfg.parMoves) earned = 3;
    else if (used <= cfg.parMoves + 2) earned = 2;

    if (earned > (save.stars[cfg.stage] || 0)) {
      save.stars[cfg.stage] = earned;
      persistSave();
    }

    spawnConfetti();
    const isLast = currentStageIdx === STAGES.length - 1;
    els.modalBadge.textContent = isLast ? 'ALL STAGES CLEAR!' : `STAGE ${cfg.stage} CLEAR!`;
    els.modalTitle.textContent = isLast ? '全路線スッキリ達成！' : '発車オーライ！';

    Array.from(els.modalStars.children).forEach((el, idx) => {
      el.classList.toggle('earned', idx < earned);
    });

    els.modalDesc.textContent =
      earned === 3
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
    activePointer = null;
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
    els.fxLayer.innerHTML = '';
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
      if (e.key === 'Escape' && !els.stageModal.hidden) {
        els.stageModal.hidden = true;
        return;
      }
      if (e.key === 'z' || e.key === 'Z') {
        undoLastMove();
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        loadStage(currentStageIdx);
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        showHint();
        return;
      }

      if (isAnimating || stageEnded) return;
      const focusedBench = document.activeElement?.closest?.('.bench-pax');
      if (focusedBench) {
        const side = focusedBench.dataset.side;
        const row = Number(focusedBench.dataset.row);
        if (e.key === 'ArrowUp') { e.preventDefault(); executeBenchPush(side, row, -1, 1); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); executeBenchPush(side, row, 1, 1); }
        else if ((side === 'left' && e.key === 'ArrowRight') || (side === 'right' && e.key === 'ArrowLeft')) {
          e.preventDefault();
          executeBenchPullOut(side, row, side === 'left' ? 1 : 3);
        }
        return;
      }

      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); executeFloorSlide(0, -1); }
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); executeFloorSlide(0, 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); executeFloorSlide(-1, 0); }
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); executeFloorSlide(1, 0); }
    });
  }

  window.__DenshaJamV3 = { STAGES, loadStage, getState: () => state };

  bindEvents();
  loadStage(currentStageIdx);
})();
