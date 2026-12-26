const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const TOP_LIMIT = 20;
const MAX_SCORE = 999999;
const MAX_NAME_LEN = 12;
const DEFAULT_NAME = 'ななし';
const RATE_LIMIT_MS = 10_000;
const ID_RE = /^[a-zA-Z0-9_-]{8,80}$/;

// 簡易NGワード（広告規約・荒らし対策。必要に応じて追加可）
const NG_PATTERNS = [
  '死ね', 'しね', '殺す', 'ころす', 'ちんこ', 'まんこ', 'ちんぽ', 'うんこ',
  'せっくす', 'セックス', 'エロ', 'ポルノ', 'アダルト', 'レイプ', 'ガイジ',
  'きしょ', 'きもい', 'クズ', 'アホ', 'バカ', '馬鹿', 'fuck', 'shit', 'bitch',
  'nigger', 'rape', 'porn', 'sex',
];

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}

function getJstWeekInfo(nowMs = Date.now(), offsetWeeks = 0) {
  const jst = new Date(nowMs + JST_OFFSET_MS);
  const day = jst.getUTCDay(); // 0=Sun, 1=Mon, ...
  const diffToMon = (day + 6) % 7;
  const monMs = Date.UTC(
    jst.getUTCFullYear(),
    jst.getUTCMonth(),
    jst.getUTCDate() - diffToMon + offsetWeeks * 7
  );
  const mon = new Date(monMs);
  const sun = new Date(monMs + 6 * 86400000);
  const pad = (n) => String(n).padStart(2, '0');
  const weekId = `${mon.getUTCFullYear()}-${pad(mon.getUTCMonth() + 1)}-${pad(mon.getUTCDate())}`;
  const label = `${mon.getUTCMonth() + 1}/${mon.getUTCDate()}〜${sun.getUTCMonth() + 1}/${sun.getUTCDate()}`;
  return { weekId, label };
}

function sanitizeName(raw) {
  if (typeof raw !== 'string') return { ok: true, name: DEFAULT_NAME };
  // 制御文字・ゼロ幅文字・改行を除去して空白を整理
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return { ok: true, name: DEFAULT_NAME };
  const chars = [...cleaned];
  if (chars.length > MAX_NAME_LEN) {
    return { ok: true, name: chars.slice(0, MAX_NAME_LEN).join('') };
  }
  const normalized = cleaned.toLowerCase().replace(/[\s・._-]/g, '');
  if (NG_PATTERNS.some((w) => normalized.includes(w.toLowerCase()))) {
    return { ok: false, error: 'その名前は使えません' };
  }
  return { ok: true, name: cleaned };
}

function toSafeInt(value, min, max) {
  const num = Number(value);
  if (!Number.isFinite(num) || !Number.isInteger(num)) return null;
  if (num < min || num > max) return null;
  return num;
}

async function computeRank(db, weekId, score, updatedAt) {
  const row = await db
    .prepare(
      `SELECT COUNT(*) AS cnt
       FROM weekly_scores
       WHERE week_id = ?1
         AND (score > ?2 OR (score = ?2 AND updated_at < ?3))`
    )
    .bind(weekId, score, updatedAt)
    .first();
  return Number(row?.cnt || 0) + 1;
}

async function handleGetRanking(request, env) {
  if (!env.DB) {
    return jsonResponse({ error: 'ランキング準備中です' }, 503);
  }
  const url = new URL(request.url);
  const weekParam = url.searchParams.get('week') === 'prev' ? 'prev' : 'current';
  const offset = weekParam === 'prev' ? -1 : 0;
  const { weekId, label } = getJstWeekInfo(Date.now(), offset);
  const rawPlayerId = url.searchParams.get('player_id') || '';
  const playerId = ID_RE.test(rawPlayerId) ? rawPlayerId : '';

  const [listRes, countRes, meRow] = await Promise.all([
    env.DB.prepare(
      `SELECT player_id, player_name, score, station, lap, exited, bags, updated_at
       FROM weekly_scores
       WHERE week_id = ?1
       ORDER BY score DESC, updated_at ASC
       LIMIT ?2`
    )
      .bind(weekId, TOP_LIMIT)
      .all(),
    env.DB.prepare(`SELECT COUNT(*) AS total FROM weekly_scores WHERE week_id = ?1`)
      .bind(weekId)
      .first(),
    playerId
      ? env.DB.prepare(
          `SELECT player_name, score, station, lap, exited, bags, updated_at
           FROM weekly_scores
           WHERE week_id = ?1 AND player_id = ?2`
        )
          .bind(weekId, playerId)
          .first()
      : Promise.resolve(null),
  ]);

  const rows = listRes?.results || [];
  const entries = rows.map((r, i) => ({
    rank: i + 1,
    name: r.player_name,
    score: r.score,
    station: r.station,
    lap: r.lap,
    exited: r.exited,
    bags: r.bags,
    is_me: Boolean(playerId && r.player_id === playerId),
  }));

  let me = null;
  if (meRow) {
    const rank = await computeRank(env.DB, weekId, meRow.score, meRow.updated_at);
    me = {
      rank,
      name: meRow.player_name,
      score: meRow.score,
      station: meRow.station,
      lap: meRow.lap,
      exited: meRow.exited,
      bags: meRow.bags,
    };
  }

  let preview = null;
  const rawPreview = url.searchParams.get('preview_score');
  if (weekParam === 'current' && rawPreview !== null && rawPreview !== '') {
    const previewScore = toSafeInt(rawPreview, 1, MAX_SCORE);
    if (previewScore !== null) {
      const cntRow = await env.DB.prepare(
        `SELECT COUNT(*) AS cnt
         FROM weekly_scores
         WHERE week_id = ?1
           AND player_id != ?2
           AND score >= ?3`
      )
        .bind(weekId, playerId || '', previewScore)
        .first();
      const projectedRank = Number(cntRow?.cnt || 0) + 1;
      const isWeeklyBest = !meRow || previewScore > Number(meRow.score || 0);
      preview = {
        score: previewScore,
        projectedRank,
        isWeeklyBest,
        canRegister: isWeeklyBest && projectedRank <= TOP_LIMIT,
      };
    }
  }

  return jsonResponse({
    week: weekParam,
    weekId,
    weekLabel: label,
    total: Number(countRes?.total || 0),
    entries,
    me,
    preview,
  });
}

async function handlePostRanking(request, env) {
  if (!env.DB) {
    return jsonResponse({ error: 'ランキング準備中です' }, 503);
  }

  const contentLen = Number(request.headers.get('content-length') || 0);
  if (contentLen > 4096) {
    return jsonResponse({ error: 'リクエストが大きすぎます' }, 413);
  }

  let body;
  try {
    body = await request.json();
  } catch (_) {
    return jsonResponse({ error: '不正なリクエストです' }, 400);
  }

  const playerId = typeof body?.player_id === 'string' ? body.player_id : '';
  if (!ID_RE.test(playerId)) {
    return jsonResponse({ error: '識別IDが不正です' }, 400);
  }

  const runId = typeof body?.run_id === 'string' && ID_RE.test(body.run_id) ? body.run_id : null;
  const nameRes = sanitizeName(body?.player_name);
  if (!nameRes.ok) {
    return jsonResponse({ error: nameRes.error }, 400);
  }

  const score = toSafeInt(body?.score, 1, MAX_SCORE);
  const station = toSafeInt(body?.station ?? 1, 1, 500);
  const lap = toSafeInt(body?.lap ?? 1, 1, 100);
  const exited = toSafeInt(body?.exited ?? 0, 0, 50000);
  const bags = toSafeInt(body?.bags ?? 0, 0, 50000);

  if (score === null || station === null || lap === null || exited === null || bags === null) {
    return jsonResponse({ error: 'スコアデータが不正です' }, 400);
  }

  // 極端な異常値の簡易除外（COLOR RUSHや6連を含めて十分余裕を持たせた上限）
  const plausibleMax = exited * 3000 + bags * 500 + 15000;
  if (score > plausibleMax) {
    return jsonResponse({ error: '記録を確認できませんでした' }, 400);
  }

  const now = Date.now();
  const { weekId, label } = getJstWeekInfo(now, 0);

  const existing = await env.DB.prepare(
    `SELECT player_name, score, station, lap, exited, bags, last_run_id, updated_at
     FROM weekly_scores
     WHERE week_id = ?1 AND player_id = ?2`
  )
    .bind(weekId, playerId)
    .first();

  if (existing) {
    if (runId && existing.last_run_id === runId) {
      const rank = await computeRank(env.DB, weekId, existing.score, existing.updated_at);
      return jsonResponse({
        ok: true,
        updated: false,
        alreadySubmitted: true,
        weekId,
        weekLabel: label,
        rank,
        bestScore: existing.score,
        name: existing.player_name,
      });
    }

    if (now - Number(existing.updated_at || 0) < RATE_LIMIT_MS) {
      return jsonResponse({ error: '少し待ってからもう一度試してください' }, 429);
    }

    if (score <= Number(existing.score || 0)) {
      const rank = await computeRank(env.DB, weekId, existing.score, existing.updated_at);
      return jsonResponse({
        ok: true,
        updated: false,
        weekId,
        weekLabel: label,
        rank,
        bestScore: existing.score,
        name: existing.player_name,
      });
    }
  }

  await env.DB.prepare(
    `INSERT INTO weekly_scores
       (week_id, player_id, player_name, score, station, lap, exited, bags, last_run_id, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)
     ON CONFLICT (week_id, player_id) DO UPDATE SET
       player_name = excluded.player_name,
       score = excluded.score,
       station = excluded.station,
       lap = excluded.lap,
       exited = excluded.exited,
       bags = excluded.bags,
       last_run_id = excluded.last_run_id,
       updated_at = excluded.updated_at
     WHERE excluded.score > weekly_scores.score`
  )
    .bind(weekId, playerId, nameRes.name, score, station, lap, exited, bags, runId, now)
    .run();

  const saved = await env.DB.prepare(
    `SELECT player_name, score, updated_at
     FROM weekly_scores
     WHERE week_id = ?1 AND player_id = ?2`
  )
    .bind(weekId, playerId)
    .first();

  const rank = saved
    ? await computeRank(env.DB, weekId, saved.score, saved.updated_at)
    : null;

  return jsonResponse({
    ok: true,
    updated: true,
    weekId,
    weekLabel: label,
    rank,
    bestScore: saved?.score ?? score,
    name: saved?.player_name ?? nameRes.name,
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/ranking') {
      try {
        if (request.method === 'GET') {
          return await handleGetRanking(request, env);
        }
        if (request.method === 'POST') {
          return await handlePostRanking(request, env);
        }
        return jsonResponse({ error: 'Method Not Allowed' }, 405);
      } catch (err) {
        return jsonResponse({ error: 'サーバーエラーが発生しました' }, 500);
      }
    }
    return env.ASSETS.fetch(request);
  },
};
