(() => {
  'use strict';

  /**
   * ステージデータ定義
   * - waiting（数値）または waitingQueue（'N': 通常客, 'P': 2人組ペア）のどちらでも指定可能
   * - parMoves: ★3評価の基準手数（全ステージBFSで最短手数検証済み）
   */
  const STAGES = [
    // --- 仕様書準拠 初期5ステージ ---
    {
      stage: 1,
      title: 'まずは席を詰めよう',
      line: '山手線 ・ 内回り',
      maxMoves: 3,
      parMoves: 2,
      leftSeat: [1, 0, 1, 0, 1, 0, 1],
      rightSeat: [1, 1, 1, 1, 1, 1, 1],
      waiting: 2,
      guide: 'スワイプで席を詰めて2人分の隙間を作ろう！',
    },
    {
      stage: 2,
      title: '左右の座席を活用しよう',
      line: '中央線 ・ 快速',
      maxMoves: 4,
      parMoves: 2,
      leftSeat: [1, 0, 1, 0, 1, 1, 1],
      rightSeat: [1, 1, 0, 1, 0, 1, 1],
      waiting: 2,
      guide: '左右どちらの席でも2席空けば座れるよ！',
    },
    {
      stage: 3,
      title: '爆睡サラリーマンを避けろ',
      line: '京浜東北線 ・ 各駅',
      maxMoves: 3,
      parMoves: 1,
      leftSeat: [1, 0, 1, 2, 0, 1, 0],
      rightSeat: [1, 1, 1, 1, 1, 1, 1],
      waiting: 1,
      guideIcon: '💤',
      guide: '爆睡中の乗客はスライドできないぞ！',
    },
    {
      stage: 4,
      title: '上下の隙間を見極めろ',
      line: '東海道線 ・ 通勤快速',
      maxMoves: 4,
      parMoves: 2,
      leftSeat: [0, 1, 0, 2, 1, 0, 1],
      rightSeat: [1, 0, 2, 0, 1, 0, 1],
      waiting: 2,
      guide: '固定客に挟まれたゾーンごとの空席数を数えよう！',
    },
    {
      stage: 5,
      title: '満員電車のパズルマスター',
      line: '総武線 ・ 快速',
      maxMoves: 5,
      parMoves: 2,
      leftSeat: [1, 0, 1, 0, 2, 0, 1],
      rightSeat: [0, 1, 2, 1, 0, 1, 0],
      waiting: 2,
      guide: 'どの乗客を動かせば効率よく2席空くかな？',
    },

    // --- 拡張ステージ 6〜8（純粋 [0,1,2] の戦略パズル） ---
    {
      stage: 6,
      title: '端っこトナラー回避の罠',
      line: '埼京線 ・ 通勤快速',
      maxMoves: 5,
      parMoves: 4,
      leftSeat: [0, 1, 1, 0, 1, 1, 0],
      rightSeat: [1, 1, 1, 1, 1, 1, 1],
      waiting: 2,
      guide: '立ち客は端の空席を好むよ！押す向きに注意！',
    },
    {
      stage: 7,
      title: 'ラッシュ時のダブル詰め',
      line: '阪急線 ・ 急行',
      maxMoves: 7,
      parMoves: 6,
      leftSeat: [0, 1, 1, 0, 2, 1, 0],
      rightSeat: [0, 1, 0, 1, 1, 1, 0],
      waiting: 3,
      guide: '右側のベンチは遠い空席をどう寄せるかがカギ！',
    },
    {
      stage: 8,
      title: '東西線の混雑チャレンジ',
      line: '東西線 ・ 快速',
      maxMoves: 7,
      parMoves: 6,
      leftSeat: [0, 1, 1, 0, 1, 1, 0],
      rightSeat: [0, 1, 1, 0, 2, 1, 0],
      waiting: 3,
      guide: '左右それぞれのブロックで無駄なく席を作ろう！',
    },

    // --- 拡張ステージ 9〜12（2人組ペア客ギミック導入） ---
    {
      stage: 9,
      title: '仲良し2人組がやってきた',
      line: '東横線 ・ 特急',
      maxMoves: 4,
      parMoves: 3,
      leftSeat: [0, 1, 0, 1, 1, 1, 1],
      rightSeat: [0, 1, 1, 0, 1, 1, 0],
      waitingQueue: ['P', 'N'],
      guideIcon: '💞',
      guide: '2人組は連続した2席にまとめて座るよ！',
    },
    {
      stage: 10,
      title: '乗る順番が運命を分ける',
      line: '小田急線 ・ 急行',
      maxMoves: 6,
      parMoves: 5,
      leftSeat: [0, 1, 1, 0, 1, 1, 0],
      rightSeat: [0, 1, 0, 2, 1, 1, 1],
      waitingQueue: ['P', 'N', 'N'],
      guide: '先頭の2人組をどちらのベンチに座らせる？',
    },
    {
      stage: 11,
      title: 'ギリギリ座席パズル',
      line: '京王線 ・ 特急',
      maxMoves: 5,
      parMoves: 4,
      leftSeat: [1, 0, 1, 1, 0, 1, 0],
      rightSeat: [0, 1, 0, 1, 2, 0, 1],
      waitingQueue: ['P', 'N', 'N'],
      guide: '2席しかないエリアを2人組に譲るのがコツ！',
    },
    {
      stage: 12,
      title: '終電前の完全満席',
      line: '特急 ・ 最終便',
      maxMoves: 7,
      parMoves: 6,
      leftSeat: [0, 1, 1, 0, 1, 0, 1],
      rightSeat: [0, 1, 1, 0, 1, 0, 2],
      waitingQueue: ['N', 'P', 'N', 'P'],
      guideIcon: '🚃',
      guide: '空席ゼロの完全満席を目指せ！順番が超重要！',
    },
  ];

  const SEAT_COUNT = 7;
  const STORAGE_KEY = 'densha_slider_save_v1';

  // DOM 参照
  const els = {
    stageLabel: document.getElementById('stage-label'),
    stageTitle: document.getElementById('stage-title'),
    starParHint: document.getElementById('star-par-hint'),
    movesPill: document.getElementById('moves-pill'),
    movesCount: document.getElementById('moves-count'),
    guideBar: document.getElementById('guide-bar'),
    guideIcon: document.getElementById('guide-icon'),
    guideText: document.getElementById('guide-text'),
    lineSign: document.getElementById('train-line-sign'),
    leftSlots: document.getElementById('left-seat-slots'),
    rightSlots: document.getElementById('right-seat-slots'),
    leftPaxLayer: document.getElementById('left-passenger-layer'),
    rightPaxLayer: document.getElementById('right-passenger-layer'),
    leftTrack: document.getElementById('left-seat-track'),
    rightTrack: document.getElementById('right-seat-track'),
    waitingNum: document.getElementById('waiting-num'),
    aisleQueue: document.getElementById('aisle-queue'),
    aisleToast: document.getElementById('aisle-toast'),
    tutorialFinger: document.getElementById('tutorial-finger'),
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

  // ================= サウンドエンジン（Web Audio API） =================
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    tone(freqStart, freqEnd, duration, type = 'sine', volume = 0.1, delaySec = 0) {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;

      const now = this.ctx.currentTime + delaySec;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    tap() {
      this.tone(420, 320, 0.06, 'sine', 0.06);
    }

    blocked() {
      this.tone(135, 85, 0.11, 'triangle', 0.11);
    }

    slide() {
      this.tone(250, 390, 0.13, 'triangle', 0.09);
    }

    seat(combo = 0) {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      const f = notes[Math.min(combo, notes.length - 1)];
      this.tone(f, f * 1.03, 0.18, 'sine', 0.11);
      this.tone(f * 1.5, f * 1.5, 0.14, 'triangle', 0.05, 0.05);
    }

    clear() {
      // 駅の発車メロディ風4音チャイム
      const melody = [523.25, 659.25, 783.99, 1046.5];
      melody.forEach((f, idx) => {
        this.tone(f, f, 0.24, 'triangle', 0.11, idx * 0.09);
      });
    }

    fail() {
      this.tone(329.63, 293.66, 0.18, 'triangle', 0.1, 0);
      this.tone(261.63, 220.0, 0.28, 'triangle', 0.1, 0.15);
    }
  }

  const sfx = new SoundFX();

  // ================= ゲーム状態 =================
  const save = loadSave();
  let currentStageIdx = Math.min(save.lastStageIdx || 0, STAGES.length - 1);
  let nextPaxUid = 1;
  let state = null;
  let undoStack = [];
  let isAnimating = false;
  let stageEnded = false;
  let tutorialDismissed = false;
  let guideTimer = null;
  let toastTimer = null;
  let dragCtx = null;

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
      // ignore storage errors
    }
    return { stars: {}, lastStageIdx: 0, muted: false };
  }

  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (_) {
      // ignore storage errors
    }
  }

  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function cloneCells(cells) {
    return cells.map((c) => (c ? { ...c, justSeated: false } : null));
  }

  function cloneQueue(queue) {
    return queue.map((q) => ({ ...q, variants: [...q.variants] }));
  }

  function normalizeQueueSpec(stageCfg) {
    if (Array.isArray(stageCfg.waitingQueue)) {
      return stageCfg.waitingQueue.slice();
    }
    const count = Number(stageCfg.waiting) || 0;
    return Array.from({ length: count }, () => 'N');
  }

  function buildInitialCells(arr, sideSeed) {
    return arr.map((val, idx) => {
      if (val === 0) return null;
      return {
        id: `p_${nextPaxUid++}`,
        kind: val === 2 ? 2 : 1,
        variant: (idx * 3 + sideSeed) % 6,
        justSeated: false,
      };
    });
  }

  function buildWaitingQueue(types) {
    return types.map((kind, idx) => {
      const v1 = (idx * 2 + 1) % 6;
      const v2 = (idx * 2 + 4) % 6;
      return {
        id: `w_${nextPaxUid++}`,
        kind,
        variants: kind === 'P' ? [v1, v2] : [v1],
      };
    });
  }

  // ================= パズルコアロジック =================
  /**
   * 連続した2マス以上の空席を検出し、立ち客が最も座りたがる席インデックスを選ぶ
   * ルール：隣に人がいない端の席（トナラー回避）を優先し、固定客からも離れる。同点は上側優先。
   */
  function findBestSeatingTarget(cells, waiterKind) {
    const n = cells.length;
    let bestChoice = null;
    let bestScore = -Infinity;

    let i = 0;
    while (i < n) {
      if (cells[i] === null) {
        let j = i;
        while (j < n && cells[j] === null) j++;
        const runLen = j - i;
        if (runLen >= 2) {
          if (waiterKind === 'N') {
            const cands = [i, j - 1];
            for (const k of cands) {
              const adj =
                (k - 1 >= 0 && cells[k - 1] !== null ? 1 : 0) +
                (k + 1 < n && cells[k + 1] !== null ? 1 : 0);
              const adjFixed =
                (k - 1 >= 0 && cells[k - 1]?.kind === 2 ? 1 : 0) +
                (k + 1 < n && cells[k + 1]?.kind === 2 ? 1 : 0);
              const score = -adj * 100 - adjFixed * 10 - k;
              if (score > bestScore) {
                bestScore = score;
                bestChoice = { indices: [k], gapStart: i, gapEnd: j - 1 };
              }
            }
          } else {
            // 'P': 2人組は連続2席を使う。3連以上の空席でも端を選んで残りを保つ
            const cands = runLen === 2 ? [i] : [i, j - 2];
            for (const k of cands) {
              const adj =
                (k - 1 >= 0 && cells[k - 1] !== null ? 1 : 0) +
                (k + 2 < n && cells[k + 2] !== null ? 1 : 0);
              const adjFixed =
                (k - 1 >= 0 && cells[k - 1]?.kind === 2 ? 1 : 0) +
                (k + 2 < n && cells[k + 2]?.kind === 2 ? 1 : 0);
              const score = -adj * 100 - adjFixed * 10 - k;
              if (score > bestScore) {
                bestScore = score;
                bestChoice = { indices: [k, k + 1], gapStart: i, gapEnd: j - 1 };
              }
            }
          }
        }
        i = j;
      } else {
        i++;
      }
    }

    return bestChoice;
  }

  /**
   * ドラッグ中のプレビュー用シミュレーション（状態は変更しない）
   */
  function simulateMovePreview(side, fromIdx, toIdx) {
    const cells = cloneCells(state[side]);
    const moving = cells[fromIdx];
    cells[fromIdx] = null;
    cells[toIdx] = moving;

    const previewGap = new Set();
    const previewTargets = new Set();

    if (state.waitingQueue.length > 0) {
      const firstChoice = findBestSeatingTarget(cells, state.waitingQueue[0].kind);
      if (firstChoice) {
        for (let idx = firstChoice.gapStart; idx <= firstChoice.gapEnd; idx++) {
          previewGap.add(idx);
        }
        for (const tIdx of firstChoice.indices) {
          previewTargets.add(tIdx);
        }
      }
    }

    return { previewGap, previewTargets };
  }

  function getSlideBounds(cells, idx) {
    let upSteps = 0;
    for (let k = idx - 1; k >= 0 && cells[k] === null; k--) upSteps++;
    let downSteps = 0;
    for (let k = idx + 1; k < SEAT_COUNT && cells[k] === null; k++) downSteps++;
    return { upSteps, downSteps };
  }

  // ================= レンダリング =================
  function initSlotDom() {
    const makeSlots = (container, side) => {
      container.innerHTML = '';
      for (let i = 0; i < SEAT_COUNT; i++) {
        const slot = document.createElement('div');
        slot.className = 'seat-slot';
        slot.dataset.side = side;
        slot.dataset.index = String(i);
        container.appendChild(slot);
      }
    };
    makeSlots(els.leftSlots, 'left');
    makeSlots(els.rightSlots, 'right');
  }

  function formatPassengerAriaLabel(pax, side, idx) {
    const sideText = side === 'left' ? '左席' : '右席';
    const roleText = pax.kind === 2 ? '爆睡固定客' : '通常客';
    return `${sideText}${idx + 1}番 ${roleText}`;
  }

  function createPassengerElement(pax, side, idx) {
    const el = document.createElement('div');
    el.className = `passenger pax-v${pax.variant}` + (pax.kind === 2 ? ' is-fixed' : '');
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.setAttribute('aria-label', formatPassengerAriaLabel(pax, side, idx));
    el.dataset.id = pax.id;
    el.dataset.side = side;
    el.dataset.index = String(idx);
    el.style.transform = `translate3d(0, ${idx * 100}%, 0)`;

    const body = document.createElement('div');
    body.className = 'pax-body';

    const shadow = document.createElement('div');
    shadow.className = 'pax-shadow';

    const shoulders = document.createElement('div');
    shoulders.className = 'pax-shoulders';

    const head = document.createElement('div');
    head.className = 'pax-head';
    const hair = document.createElement('div');
    hair.className = 'pax-hair';
    head.appendChild(hair);
    shoulders.appendChild(head);

    body.appendChild(shadow);
    body.appendChild(shoulders);

    if (pax.kind === 2) {
      const briefcase = document.createElement('div');
      briefcase.className = 'pax-briefcase';
      const zzz = document.createElement('div');
      zzz.className = 'pax-zzz';
      zzz.textContent = 'Zzz';
      body.appendChild(briefcase);
      body.appendChild(zzz);
    }

    el.appendChild(body);
    return el;
  }

  function syncBenchLayer(layerEl, cells, side) {
    const existingById = new Map();
    for (const child of Array.from(layerEl.children)) {
      existingById.set(child.dataset.id, child);
    }

    const activeIds = new Set();
    const newlyCreatedEls = [];

    cells.forEach((pax, idx) => {
      if (!pax) return;
      activeIds.add(pax.id);
      let el = existingById.get(pax.id);
      if (!el) {
        el = createPassengerElement(pax, side, idx);
        layerEl.appendChild(el);
        if (pax.justSeated) {
          newlyCreatedEls.push(el);
        }
      } else {
        el.dataset.side = side;
        el.dataset.index = String(idx);
        el.setAttribute('aria-label', formatPassengerAriaLabel(pax, side, idx));
        if (!dragCtx || dragCtx.paxId !== pax.id) {
          el.style.transform = `translate3d(0, ${idx * 100}%, 0)`;
        }
      }
      if (pax.justSeated) {
        el.classList.remove('just-seated');
        void el.offsetWidth;
        el.classList.add('just-seated');
      }
    });

    for (const [id, el] of existingById.entries()) {
      if (!activeIds.has(id)) {
        el.remove();
      }
    }

    return newlyCreatedEls;
  }

  function renderWaitingQueue() {
    els.aisleQueue.innerHTML = '';

    if (state.waitingQueue.length === 0) {
      els.waitingNum.textContent = '0人';
      const doneMsg = document.createElement('div');
      doneMsg.className = 'aisle-empty-msg';
      doneMsg.textContent = '全員着席！';
      els.aisleQueue.appendChild(doneMsg);
      return;
    }

    const totalPeople = state.waitingQueue.reduce((acc, w) => acc + (w.kind === 'P' ? 2 : 1), 0);
    els.waitingNum.textContent = `${totalPeople}人`;

    state.waitingQueue.forEach((waiter, idx) => {
      const card = document.createElement('div');
      card.className =
        'aisle-waiter' +
        (idx === 0 ? ' is-next' : '') +
        (waiter.kind === 'P' ? ' is-pair' : '');
      card.dataset.waiterId = waiter.id;

      if (idx === 0) {
        const badge = document.createElement('span');
        badge.className = 'waiter-next-badge';
        badge.textContent = waiter.kind === 'P' ? 'NEXT 2人組' : 'NEXT';
        card.appendChild(badge);
      }

      const figs = document.createElement('div');
      figs.className = 'waiter-figures';
      waiter.variants.forEach((v) => {
        const mini = document.createElement('div');
        mini.className = `waiter-mini pax-v${v}`;
        const head = document.createElement('div');
        head.className = 'pax-head';
        const hair = document.createElement('div');
        hair.className = 'pax-hair';
        head.appendChild(hair);
        mini.appendChild(head);
        figs.appendChild(mini);
      });
      card.appendChild(figs);

      if (waiter.kind === 'P' && idx > 0) {
        const tag = document.createElement('span');
        tag.className = 'pair-tag';
        tag.textContent = '2人組';
        card.appendChild(tag);
      }

      els.aisleQueue.appendChild(card);
    });
  }

  function renderHeader() {
    const stageCfg = STAGES[currentStageIdx];
    els.stageLabel.textContent = `STAGE ${stageCfg.stage} / ${STAGES.length}`;
    els.stageTitle.textContent = stageCfg.title;
    els.starParHint.textContent = `★3目標: ${stageCfg.parMoves}手`;
    els.lineSign.textContent = stageCfg.line;
    els.movesCount.textContent = String(state.moves);
    els.movesPill.classList.toggle('is-last-move', state.moves <= 1 && state.waitingQueue.length > 0);
    els.btnUndo.disabled = undoStack.length === 0 || isAnimating;
  }

  function updateTutorialHint() {
    const isStage1 = STAGES[currentStageIdx].stage === 1;
    const show = isStage1 && !tutorialDismissed && undoStack.length === 0 && !stageEnded;
    els.tutorialFinger.hidden = !show;
    if (!show) return;

    // 左席インデックス2の乗客の上に表示
    const targetPax = els.leftPaxLayer.querySelector('.passenger[data-index="2"]');
    const boardRect = document.getElementById('game-board').getBoundingClientRect();
    if (targetPax && boardRect.width > 0) {
      const r = targetPax.getBoundingClientRect();
      els.tutorialFinger.style.left = `${r.left - boardRect.left + r.width * 0.55}px`;
      els.tutorialFinger.style.top = `${r.top - boardRect.top + r.height * 0.45}px`;
    }
  }

  function renderAll() {
    renderHeader();
    syncBenchLayer(els.leftPaxLayer, state.left, 'left');
    syncBenchLayer(els.rightPaxLayer, state.right, 'right');
    renderWaitingQueue();
    requestAnimationFrame(updateTutorialHint);
  }

  // ================= ガイド＆トースト =================
  function setDefaultGuide() {
    const stageCfg = STAGES[currentStageIdx];
    clearTimeout(guideTimer);
    els.guideBar.classList.remove('is-alert', 'is-success');
    els.guideIcon.textContent =
      stageCfg.guideIcon || (stageCfg.waitingQueue?.includes('P') ? '💞' : '👆');
    els.guideText.textContent = stageCfg.guide;
  }

  function flashGuide(icon, text, tone = 'alert', durationMs = 1700) {
    clearTimeout(guideTimer);
    els.guideBar.classList.remove('is-alert', 'is-success');
    if (tone === 'alert') els.guideBar.classList.add('is-alert');
    if (tone === 'success') els.guideBar.classList.add('is-success');
    els.guideIcon.textContent = icon;
    els.guideText.textContent = text;
    guideTimer = setTimeout(() => {
      setDefaultGuide();
    }, durationMs);
  }

  function showAisleToast(text) {
    clearTimeout(toastTimer);
    els.aisleToast.textContent = text;
    els.aisleToast.classList.add('is-visible');
    toastTimer = setTimeout(() => {
      els.aisleToast.classList.remove('is-visible');
    }, 1250);
  }

  // ================= ステージ初期化 =================
  function loadStage(stageIndex) {
    currentStageIdx = Math.max(0, Math.min(stageIndex, STAGES.length - 1));
    save.lastStageIdx = currentStageIdx;
    persistSave();

    const cfg = STAGES[currentStageIdx];
    const queueTypes = normalizeQueueSpec(cfg);

    state = {
      left: buildInitialCells(cfg.leftSeat, 0),
      right: buildInitialCells(cfg.rightSeat, 2),
      waitingQueue: buildWaitingQueue(queueTypes),
      moves: cfg.maxMoves,
    };

    undoStack = [];
    isAnimating = false;
    stageEnded = false;
    clearSlotHighlights();
    els.resultModal.hidden = true;
    els.stageModal.hidden = true;

    setDefaultGuide();
    renderAll();
  }

  function undoLastMove() {
    if (isAnimating || undoStack.length === 0) return;
    const prev = undoStack.pop();
    state = prev;
    stageEnded = false;
    els.resultModal.hidden = true;
    sfx.tap();
    setDefaultGuide();
    renderAll();
  }

  // ================= ドラッグ・スワイプ操作 =================
  function getSlotElement(side, idx) {
    const container = side === 'left' ? els.leftSlots : els.rightSlots;
    return container.children[idx] || null;
  }

  function clearSlotHighlights() {
    document
      .querySelectorAll('.seat-slot.is-slide-path, .seat-slot.is-slide-target, .seat-slot.is-seating-gap, .seat-slot.is-seating-preview')
      .forEach((slot) => {
        slot.classList.remove(
          'is-slide-path',
          'is-slide-target',
          'is-seating-gap',
          'is-seating-preview'
        );
      });
  }

  function applyDragPreview(side, fromIdx, targetIdx, upSteps, downSteps) {
    clearSlotHighlights();

    for (let d = 1; d <= upSteps; d++) {
      getSlotElement(side, fromIdx - d)?.classList.add('is-slide-path');
    }
    for (let d = 1; d <= downSteps; d++) {
      getSlotElement(side, fromIdx + d)?.classList.add('is-slide-path');
    }

    if (targetIdx === null) return;

    getSlotElement(side, targetIdx)?.classList.add('is-slide-target');
    const sim = simulateMovePreview(side, fromIdx, targetIdx);
    sim.previewGap.forEach((idx) => {
      getSlotElement(side, idx)?.classList.add('is-seating-gap');
    });
    sim.previewTargets.forEach((idx) => {
      getSlotElement(side, idx)?.classList.add('is-seating-preview');
    });
  }

  function triggerElementAnim(el, cls, ms = 360) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), ms);
  }

  function onBoardPointerDown(e) {
    if (isAnimating || stageEnded) return;
    const paxEl = e.target.closest('.passenger');
    if (!paxEl) return;

    sfx.init();
    e.preventDefault();

    const side = paxEl.dataset.side;
    const paxId = paxEl.dataset.id;
    const cells = state[side];
    const idx = cells.findIndex((c) => c && c.id === paxId);
    if (idx === -1) return;

    const pax = cells[idx];
    if (pax.kind === 2) {
      sfx.blocked();
      triggerElementAnim(paxEl, 'shake-locked');
      flashGuide('💤', '爆睡中！この人は動かせないよ！', 'alert');
      return;
    }

    const { upSteps, downSteps } = getSlideBounds(cells, idx);
    if (upSteps === 0 && downSteps === 0) {
      sfx.blocked();
      triggerElementAnim(paxEl, 'shake-locked');
      flashGuide('🚧', '上下とも塞がっていて動かせないよ！', 'alert');
      return;
    }

    const trackEl = side === 'left' ? els.leftTrack : els.rightTrack;
    const cellHeight = trackEl.clientHeight / SEAT_COUNT;

    dragCtx = {
      pointerId: e.pointerId,
      paxEl,
      paxId,
      side,
      idx,
      startY: e.clientY,
      lastDy: 0,
      cellHeight,
      upSteps,
      downSteps,
      targetIdx: null,
      lastPreviewKey: '',
    };

    paxEl.classList.add('is-dragging');
    try {
      paxEl.setPointerCapture(e.pointerId);
    } catch (_) {
      // ignore if capture unavailable
    }

    applyDragPreview(side, idx, null, upSteps, downSteps);
  }

  function onBoardPointerMove(e) {
    if (!dragCtx || e.pointerId !== dragCtx.pointerId) return;
    e.preventDefault();

    const { paxEl, side, idx, startY, cellHeight, upSteps, downSteps } = dragCtx;
    const dy = e.clientY - startY;
    dragCtx.lastDy = dy;

    let visualDy = 0;
    if (dy < 0) {
      visualDy = upSteps > 0 ? Math.max(dy, -upSteps * cellHeight) : Math.max(dy * 0.2, -7);
    } else if (dy > 0) {
      visualDy = downSteps > 0 ? Math.min(dy, downSteps * cellHeight) : Math.min(dy * 0.2, 7);
    }

    paxEl.style.transform = `translate3d(0, calc(${idx * 100}% + ${visualDy}px), 0)`;

    const threshold = Math.min(18, Math.max(10, cellHeight * 0.25));
    let targetIdx = null;
    if (dy <= -threshold && upSteps > 0) {
      targetIdx = idx - upSteps;
    } else if (dy >= threshold && downSteps > 0) {
      targetIdx = idx + downSteps;
    }

    dragCtx.targetIdx = targetIdx;
    const previewKey = String(targetIdx);
    if (previewKey !== dragCtx.lastPreviewKey) {
      dragCtx.lastPreviewKey = previewKey;
      applyDragPreview(side, idx, targetIdx, upSteps, downSteps);
    }
  }

  function onBoardPointerUp(e) {
    if (!dragCtx || e.pointerId !== dragCtx.pointerId) return;
    const ctx = dragCtx;
    dragCtx = null;

    ctx.paxEl.classList.remove('is-dragging');
    clearSlotHighlights();
    try {
      if (ctx.paxEl.hasPointerCapture(e.pointerId)) {
        ctx.paxEl.releasePointerCapture(e.pointerId);
      }
    } catch (_) {
      // ignore
    }

    if (e.type === 'pointerup' && ctx.targetIdx !== null) {
      tutorialDismissed = true;
      updateTutorialHint();
      executeMove(ctx.side, ctx.idx, ctx.targetIdx);
      return;
    }

    // キャンセルまたは短タップ時は元位置へ戻し、進める方向をヒント表示
    ctx.paxEl.style.transform = `translate3d(0, ${ctx.idx * 100}%, 0)`;
    if (e.type === 'pointerup' && Math.abs(ctx.lastDy) < 8) {
      sfx.tap();
      if (ctx.upSteps > 0 && ctx.downSteps === 0) {
        triggerElementAnim(ctx.paxEl, 'hint-nudge-up');
      } else if (ctx.downSteps > 0 && ctx.upSteps === 0) {
        triggerElementAnim(ctx.paxEl, 'hint-nudge-down');
      } else {
        triggerElementAnim(ctx.paxEl, 'hint-nudge-up');
      }
    }
  }

  // ================= 移動＆連鎖着席実行 =================
  async function executeMove(side, fromIdx, toIdx) {
    if (isAnimating || stageEnded) return;
    isAnimating = true;

    // Undoスナップショット保存
    undoStack.push({
      left: cloneCells(state.left),
      right: cloneCells(state.right),
      waitingQueue: cloneQueue(state.waitingQueue),
      moves: state.moves,
    });

    state.moves = Math.max(0, state.moves - 1);

    const cells = state[side];
    const movingPax = cells[fromIdx];
    cells[fromIdx] = null;
    cells[toIdx] = movingPax;
    movingPax.justSeated = false;

    sfx.slide();
    renderAll();

    await delay(185);

    // 連続空席（0, 0）を調べて自動着席を連鎖実行
    let combo = 0;
    while (state.waitingQueue.length > 0) {
      const nextWaiter = state.waitingQueue[0];
      const choice = findBestSeatingTarget(state[side], nextWaiter.kind);
      if (!choice) break;

      // FLIPアニメーション用の開始座標（通路の待ち行列）を記録
      const waiterEl = els.aisleQueue.querySelector(`[data-waiter-id="${nextWaiter.id}"]`);
      const sourceRect = waiterEl ? waiterEl.getBoundingClientRect() : null;

      state.waitingQueue.shift();
      const targetLayer = side === 'left' ? els.leftPaxLayer : els.rightPaxLayer;

      choice.indices.forEach((seatIdx, subIdx) => {
        state[side][seatIdx] = {
          id: `seated_${nextPaxUid++}`,
          kind: 1,
          variant: nextWaiter.variants[subIdx] ?? nextWaiter.variants[0],
          justSeated: true,
        };
      });

      renderHeader();
      const createdEls = syncBenchLayer(targetLayer, state[side], side);
      renderWaitingQueue();

      // 通路から座席へ滑らかに着席するFLIPアニメーション
      if (sourceRect && createdEls.length > 0) {
        createdEls.forEach((el) => {
          const seatIdx = Number(el.dataset.index);
          const destRect = el.getBoundingClientRect();
          const dx = sourceRect.left + sourceRect.width / 2 - (destRect.left + destRect.width / 2);
          const dy = sourceRect.top + sourceRect.height / 2 - (destRect.top + destRect.height / 2);

          el.classList.add('is-dragging');
          el.style.transform = `translate3d(${dx}px, calc(${seatIdx * 100}% + ${dy}px), 0) scale(0.85)`;
          void el.offsetWidth;
          el.classList.remove('is-dragging');
          el.classList.add('is-boarding');
          el.style.transform = `translate3d(0, ${seatIdx * 100}%, 0)`;
          setTimeout(() => el.classList.remove('is-boarding'), 300);
        });
      }

      sfx.seat(combo);
      showAisleToast(nextWaiter.kind === 'P' ? '💞 2人組が着席！' : '💺 1人着席！');
      if (combo >= 1) {
        flashGuide('✨', '連続着席コンボ！一気に2人座ったぞ！', 'success', 1900);
      }

      combo++;
      await delay(235);
    }

    isAnimating = false;
    renderHeader();

    // 勝敗判定
    if (state.waitingQueue.length === 0) {
      handleStageClear();
    } else if (state.moves <= 0) {
      handleGameOver();
    }
  }

  // ================= クリア＆ゲームオーバー =================
  function spawnConfetti() {
    els.modalConfetti.innerHTML = '';
    const colors = ['#38bdf8', '#f472b6', '#facc15', '#34d399', '#a78bfa'];
    for (let i = 0; i < 26; i++) {
      const p = document.createElement('span');
      p.className = 'confetti-piece';
      p.style.left = `${Math.random() * 100}%`;
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = `${Math.random() * 0.45}s`;
      p.style.transform = `rotate(${Math.random() * 180}deg)`;
      els.modalConfetti.appendChild(p);
    }
  }

  function handleStageClear() {
    stageEnded = true;
    const cfg = STAGES[currentStageIdx];
    const usedMoves = cfg.maxMoves - state.moves;
    let earnedStars = 1;
    if (usedMoves <= cfg.parMoves) {
      earnedStars = 3;
    } else if (usedMoves <= cfg.parMoves + 1) {
      earnedStars = 2;
    }

    const prevBest = save.stars[cfg.stage] || 0;
    if (earnedStars > prevBest) {
      save.stars[cfg.stage] = earnedStars;
      persistSave();
    }

    sfx.clear();
    spawnConfetti();

    const isLastStage = currentStageIdx === STAGES.length - 1;
    els.modalBadge.textContent = isLastStage ? 'ALL STAGES CLEAR!' : `STAGE ${cfg.stage} CLEAR!`;
    els.modalBadge.classList.remove('is-fail');
    els.modalTitle.textContent = isLastStage ? '満員電車マスター！' : '全員スッキリ着席！';

    els.modalStars.hidden = false;
    Array.from(els.modalStars.children).forEach((starEl, i) => {
      starEl.classList.toggle('earned', i < earnedStars);
    });

    els.modalDesc.textContent =
      earnedStars === 3
        ? `最短 ${usedMoves}手 でパーフェクト達成！（★3）`
        : `使用手数 ${usedMoves}手 でクリア！（★3目標: ${cfg.parMoves}手）`;

    els.modalActions.innerHTML = '';
    if (!isLastStage) {
      const nextBtn = document.createElement('button');
      nextBtn.className = 'btn-primary';
      nextBtn.type = 'button';
      nextBtn.textContent = `次のステージへ（STAGE ${cfg.stage + 1}）`;
      nextBtn.addEventListener('click', () => loadStage(currentStageIdx + 1));
      els.modalActions.appendChild(nextBtn);
    }

    const replayBtn = document.createElement('button');
    replayBtn.className = isLastStage ? 'btn-primary' : 'btn-secondary';
    replayBtn.type = 'button';
    replayBtn.textContent = isLastStage ? 'STAGE 1からもう一度遊ぶ' : 'このステージをやり直す';
    replayBtn.addEventListener('click', () => loadStage(isLastStage ? 0 : currentStageIdx));
    els.modalActions.appendChild(replayBtn);

    els.resultModal.hidden = false;
  }

  function handleGameOver() {
    stageEnded = true;
    sfx.fail();
    els.modalConfetti.innerHTML = '';
    els.modalBadge.textContent = 'OUT OF MOVES';
    els.modalBadge.classList.add('is-fail');
    els.modalTitle.textContent = '手数が足りなかった…';
    els.modalStars.hidden = true;
    const remainPeople = state.waitingQueue.reduce((acc, w) => acc + (w.kind === 'P' ? 2 : 1), 0);
    els.modalDesc.textContent = `あと ${remainPeople}人 座れずに残っています。動かす向きや順番を見直してみよう！`;

    els.modalActions.innerHTML = '';

    if (undoStack.length > 0) {
      const undoBtn = document.createElement('button');
      undoBtn.className = 'btn-primary';
      undoBtn.type = 'button';
      undoBtn.textContent = '1手戻して考え直す';
      undoBtn.addEventListener('click', undoLastMove);
      els.modalActions.appendChild(undoBtn);
    }

    const retryBtn = document.createElement('button');
    retryBtn.className = undoStack.length > 0 ? 'btn-secondary' : 'btn-primary';
    retryBtn.type = 'button';
    retryBtn.textContent = '最初からリトライ';
    retryBtn.addEventListener('click', () => loadStage(currentStageIdx));
    els.modalActions.appendChild(retryBtn);

    els.resultModal.hidden = false;
  }

  // ================= ステージ選択モーダル =================
  function openStageSelect() {
    const totalEarned = STAGES.reduce((sum, st) => sum + (save.stars[st.stage] || 0), 0);
    const totalMax = STAGES.length * 3;
    els.stageTotalStars.textContent = `獲得スター: ★ ${totalEarned} / ${totalMax}`;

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
      tag.textContent = st.waitingQueue?.includes('P') ? '💞 2人組あり' : st.title;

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

  // ================= イベント登録＆初期化 =================
  function bindEvents() {
    const board = document.getElementById('game-board');
    board.addEventListener('pointerdown', onBoardPointerDown);
    window.addEventListener('pointermove', onBoardPointerMove, { passive: false });
    window.addEventListener('pointerup', onBoardPointerUp);
    window.addEventListener('pointercancel', onBoardPointerUp);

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
      if (e.target === els.stageModal) {
        els.stageModal.hidden = true;
      }
    });

    window.addEventListener('resize', () => {
      updateTutorialHint();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !els.stageModal.hidden) {
        els.stageModal.hidden = true;
      } else if ((e.key === 'z' || e.key === 'Z') && (e.ctrlKey || !e.shiftKey)) {
        undoLastMove();
      } else if (e.key === 'r' || e.key === 'R') {
        loadStage(currentStageIdx);
      } else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !isAnimating && !stageEnded) {
        const paxEl = document.activeElement?.closest?.('.passenger');
        if (!paxEl) return;
        e.preventDefault();
        const side = paxEl.dataset.side;
        const idx = state[side].findIndex((c) => c && c.id === paxEl.dataset.id);
        if (idx === -1) return;
        const pax = state[side][idx];
        if (pax.kind === 2) {
          sfx.blocked();
          triggerElementAnim(paxEl, 'shake-locked');
          flashGuide('💤', '爆睡中！この人は動かせないよ！', 'alert');
          return;
        }
        const { upSteps, downSteps } = getSlideBounds(state[side], idx);
        const step = e.key === 'ArrowUp' ? -upSteps : downSteps;
        if (step === 0) {
          sfx.blocked();
          triggerElementAnim(paxEl, 'shake-locked');
          return;
        }
        tutorialDismissed = true;
        updateTutorialHint();
        executeMove(side, idx, idx + step);
      }
    });
  }

  // テスト・デバッグ用に外部参照も可能に（純粋エンジン検証用）
  window.__DenshaSlider = {
    STAGES,
    loadStage,
    getState: () => state,
  };

  initSlotDom();
  bindEvents();
  loadStage(currentStageIdx);
})();
