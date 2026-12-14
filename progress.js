// STREET JAM Ver.4.0 — Separated Version Management, Calibration Settings, Per-Route Records & Unmet Condition Analysis

export const APP_VERSION = 'Ver.4.0';
export const AUDIO_ENGINE_VERSION = '4.0.0';
export const SONG_DATA_VERSION = '4.0.0';
export const CHART_VERSION = '4.0.0';
export const CURRENT_SCORE_VERSION = 40;
export const SAVE_FORMAT_VERSION = 4;
export const LEGACY_VERSION_CUTOFF = 40; // Ver.1 / Ver.2 / Ver.3.0 / Ver.3.1 are archived cleanly as LEGACY
export const ranks = ['S', 'A', 'B', 'C', 'D'];

export const DEFAULT_SETTINGS = {
  visualOffsetMs: 0,
  judgeOffsetMs: 0,
  masterVol: 0.85,
  bgmVol: 0.82,
  playerVol: 0.96,
  sfxVol: 0.72
};

export const isUnlocked = (number, records) => {
  if (number === 1) return true;
  if (number === 2) return !!records[1]?.clear;
  const offset = (number - 1) % 3, base = number - offset;
  if (offset === 2) return !!records[base]?.clear && !!records[base + 1]?.clear;
  return !!records[base - 1]?.clear;
};

export const rankFor = (score, thresholds) => ranks[thresholds.findIndex(value => score >= value)] ?? 'D';

const hasSet = value => value instanceof Set ? value : new Set(Array.isArray(value) ? value : []);

/**
 * Inspect exact live stage progress against stage.goals and return accurate unmet conditions.
 * Never reports an already-opened link or already-restored target as missing.
 */
export function analyzeUnmetConditions(stage, { restored, opened, parts, selectedRoute = null } = {}) {
  const restoredSet = hasSet(restored);
  const openedSet = hasSet(opened);
  const currentRoles = parts instanceof Map ? parts.size : (Number.isFinite(parts) ? parts : 0);
  const currentRestored = restoredSet.size;
  const goals = Array.isArray(stage?.goals) && stage.goals.length ? stage.goals : [{ hits: [], opened: [], minRoles: 0, minRestored: 0 }];

  const evaluateGoal = (goal, idx) => {
    const reqLinks = Array.isArray(goal.opened) ? goal.opened : [];
    const reqHits = Array.isArray(goal.hits) ? goal.hits : [];
    const needRestored = Math.max(0, goal.minRestored || 0);
    const needRoles = Math.max(0, goal.minRoles || 0);

    const openedLinks = reqLinks
      .filter(id => openedSet.has(id))
      .map(id => stage.links.find(l => l.id === id))
      .filter(Boolean);
    const missingLinks = reqLinks
      .filter(id => !openedSet.has(id))
      .map(id => {
        const link = stage.links.find(l => l.id === id);
        if (!link) return { id, name: id, missingPairLabels: [] };
        const missingPairLabels = link.pair
          .filter(oid => !restoredSet.has(oid))
          .map(oid => stage.byId?.[oid]?.label || oid);
        return { id: link.id, name: link.name, missingPairLabels };
      });

    const restoredTargets = reqHits
      .filter(id => restoredSet.has(id))
      .map(id => stage.byId?.[id])
      .filter(Boolean);
    const missingTargets = reqHits
      .filter(id => !restoredSet.has(id))
      .map(id => {
        const obj = stage.byId?.[id];
        const gateLink = obj?.gate ? stage.links.find(l => l.id === obj.gate) : null;
        const gateOpen = !obj?.gate || openedSet.has(obj.gate);
        return {
          id,
          label: obj?.label || id,
          gateId: obj?.gate || null,
          gateName: gateLink?.name || null,
          gateOpen,
          isFinal: id === reqHits[reqHits.length - 1]
        };
      });

    const remainRestored = Math.max(0, needRestored - currentRestored);
    const remainRoles = Math.max(0, needRoles - currentRoles);
    const unmetCount = missingLinks.length + missingTargets.length + (remainRestored > 0 ? 1 : 0) + (remainRoles > 0 ? 1 : 0);
    const progressScore = openedLinks.length * 4 + restoredTargets.length * 3 - unmetCount;

    return {
      goalIndex: idx,
      reqLinks,
      reqHits,
      openedLinks,
      missingLinks,
      restoredTargets,
      missingTargets,
      needRestored,
      currentRestored,
      remainRestored,
      needRoles,
      currentRoles,
      remainRoles,
      unmetCount,
      progressScore,
      satisfied: unmetCount === 0
    };
  };

  let chosen = null;
  if (selectedRoute && Array.isArray(stage?.routeChoices)) {
    const rc = stage.routeChoices.find(choice => choice.id === selectedRoute);
    if (rc && Number.isInteger(rc.goalIndex) && goals[rc.goalIndex]) {
      chosen = evaluateGoal(goals[rc.goalIndex], rc.goalIndex);
    }
  }
  if (!chosen) {
    const evaluated = goals.map((g, i) => evaluateGoal(g, i));
    evaluated.sort((a, b) => a.unmetCount - b.unmetCount || b.progressScore - a.progressScore);
    chosen = evaluated[0];
  }

  const alreadyDone = [];
  const unmetItems = [];

  for (const link of chosen.openedLinks) {
    alreadyDone.push(`「${link.name}」開放済み ✓`);
  }
  for (const obj of chosen.restoredTargets) {
    alreadyDone.push(`「${obj.label}」復活済み ✓`);
  }
  if (chosen.needRestored > 0 && chosen.remainRestored === 0) {
    alreadyDone.push(`復活対象数 ${chosen.currentRestored}/${chosen.needRestored} 達成 ✓`);
  }
  if (chosen.needRoles > 0 && chosen.remainRoles === 0) {
    alreadyDone.push(`音楽パート数 ${chosen.currentRoles}/${chosen.needRoles} 達成 ✓`);
  }

  for (const ml of chosen.missingLinks) {
    const pairHint = ml.missingPairLabels.length
      ? `（必要対象：${ml.missingPairLabels.join('・')}）`
      : '';
    unmetItems.push(`未成立の必須リンク：「${ml.name}」${pairHint}`);
  }
  for (const mt of chosen.missingTargets) {
    const roleTag = mt.isFinal ? '未復活の最終対象' : '未復活の必須対象';
    if (mt.gateName && !mt.gateOpen) {
      unmetItems.push(`${roleTag}：「${mt.label}」（まず「${mt.gateName}」を開放）`);
    } else if (mt.gateName && mt.gateOpen) {
      unmetItems.push(`${roleTag}：「${mt.label}」（エリア開放済み・フレーズ演奏で復活）`);
    } else {
      unmetItems.push(`${roleTag}：「${mt.label}」`);
    }
  }
  if (chosen.needRestored > 0 && chosen.remainRestored > 0) {
    unmetItems.push(`復活対象数が不足：現在 ${chosen.currentRestored} / 必要 ${chosen.needRestored}（あと ${chosen.remainRestored} 対象）`);
  }
  if (chosen.needRoles > 0 && chosen.remainRoles > 0) {
    unmetItems.push(`音楽パート数が不足：現在 ${chosen.currentRoles} / 必要 ${chosen.needRoles}（あと ${chosen.remainRoles} パート）`);
  }

  let headline = '楽曲終了：クリア条件が未達成';
  let nextAdvice = '各フレーズを演奏して未達成のクリア条件を完了しよう';

  if (chosen.satisfied) {
    headline = 'クリア条件達成';
    nextAdvice = '全クリア条件を達成しました';
  } else if (chosen.missingLinks.length === 0 && chosen.missingTargets.length === 0 && chosen.remainRestored > 0) {
    const openedName = chosen.openedLinks.map(l => `「${l.name}」`).join('・');
    headline = `楽曲終了：復活対象数があと ${chosen.remainRestored} 対象不足（${chosen.currentRestored}/${chosen.needRestored}）`;
    nextAdvice = openedName
      ? `${openedName}は開放済み！あと ${chosen.remainRestored} 対象を復活させよう`
      : `あと ${chosen.remainRestored} 対象を復活させよう`;
  } else if (chosen.missingLinks.length === 0 && chosen.missingTargets.length > 0) {
    const target = chosen.missingTargets[0];
    const openedName = chosen.openedLinks.map(l => `「${l.name}」`).join('・');
    headline = `楽曲終了：${target.isFinal ? '最終対象' : '必須対象'}「${target.label}」が未復活`;
    nextAdvice = openedName
      ? `${openedName}は開放済み！次は「${target.label}」のフレーズを復活させよう`
      : `次は「${target.label}」のフレーズを復活させよう`;
  } else if (chosen.missingLinks.length > 0) {
    const first = chosen.missingLinks[0];
    headline = `楽曲終了：必須リンク「${first.name}」が未成立`;
    const pairStep = first.missingPairLabels.length
      ? `「${first.missingPairLabels.join('」「')}」を復活させて「${first.name}」を開放しよう`
      : `「${first.name}」のリンクを成立させよう`;
    if (chosen.remainRestored > 0) {
      nextAdvice = `${pairStep}（クリアには合計 ${chosen.needRestored} 対象・あと ${chosen.remainRestored} 対象の復活が必要）`;
    } else if (chosen.missingTargets.length > 0) {
      const finalTarget = chosen.missingTargets[chosen.missingTargets.length - 1];
      nextAdvice = `${pairStep} → 最後に「${finalTarget.label}」を復活`;
    } else {
      nextAdvice = pairStep;
    }
  } else if (chosen.remainRoles > 0) {
    headline = `楽曲終了：音楽パート数があと ${chosen.remainRoles} パート不足（${chosen.currentRoles}/${chosen.needRoles}）`;
    nextAdvice = `異なる役割の対象をあと ${chosen.remainRoles} パート復活させよう`;
  }

  return {
    ...chosen,
    alreadyDone,
    unmetItems,
    headline,
    nextAdvice
  };
}

/**
 * Ver.4.0 Performance Evaluator (Section 37):
 * - Accuracy = (PERFECT * 1.0 + GOOD * 0.5) / totalPlayableNotes
 * - Hit Rate = (PERFECT + GOOD) / totalPlayableNotes (strictly separated from Accuracy)
 * - Rank is driven strictly by musical accuracy & consistency (never boosted to S by bonus points alone!)
 * - Stage Clear is evaluated independently from Performance Rank.
 */
export function evaluatePerformance({ counts, maxCombo = 0, clear = false, unmetSummary = null, playableTotal = null }) {
  const perfect = counts?.PERFECT ?? 0;
  const good = counts?.GOOD ?? 0;
  const miss = counts?.MISS ?? 0;
  const totalNotes = Math.max(perfect + good + miss, Number.isFinite(playableTotal) ? playableTotal : 0);
  const hitCount = perfect + good;
  const accuracy = totalNotes > 0 ? Math.round(((perfect * 1.0 + good * 0.5) / totalNotes) * 100) : 0;
  const hitRate = totalNotes > 0 ? Math.round((hitCount / totalNotes) * 100) : 0;
  const sComboTarget = Math.min(20, Math.max(8, Math.ceil(totalNotes * 0.25)));

  // Pure rhythm rank (independent of stage clear — Section 33!)
  let rhythmRank = 'D';
  if (accuracy >= 90 && hitRate >= 94 && maxCombo >= sComboTarget) {
    rhythmRank = 'S';
  } else if (accuracy >= 78 && hitRate >= 82) {
    rhythmRank = 'A';
  } else if (accuracy >= 62 && hitRate >= 68) {
    rhythmRank = 'B';
  } else if (accuracy >= 45) {
    rhythmRank = 'C';
  } else {
    rhythmRank = 'D';
  }

  // On FAILED, cap display rank at C only if needed? Section 33 explicitly says:
  // "ステージのクリアと演奏ランクは分離してください。高精度で演奏していても攻略条件が不足している場合は、その事実を正確に表示してください。"
  // Therefore keep the honest rhythmRank!
  const rank = rhythmRank;

  let nextGoal = '';
  if (!clear) {
    nextGoal = unmetSummary?.nextAdvice || '各フレーズを演奏して未達成のクリア条件を完了しよう';
  } else if (rank === 'S') {
    nextGoal = '✦ 最高ランク S 達成！別ルートのアレンジやフルコンボにも挑戦しよう';
  } else if (rank === 'A') {
    const tips = [];
    if (accuracy < 90) tips.push(`精度をあと ${90 - accuracy}ポイント改善（現在 ${accuracy}% → 目標 90%）`);
    if (hitRate < 94) tips.push(`成功率をあと ${94 - hitRate}ポイント改善（現在 ${hitRate}% → 目標 94%）`);
    if (maxCombo < sComboTarget) tips.push(`最大コンボあと ${sComboTarget - maxCombo}（目標 ${sComboTarget}）`);
    nextGoal = `Sランクまで：${tips.join(' ／ ')}`;
  } else if (rank === 'B') {
    const tips = [];
    if (accuracy < 78) tips.push(`精度をあと ${78 - accuracy}ポイント改善（現在 ${accuracy}% → 目標 78%）`);
    if (hitRate < 82) tips.push(`成功率をあと ${82 - hitRate}ポイント改善（現在 ${hitRate}% → 目標 82%）`);
    nextGoal = `Aランクまで：${tips.join(' ／ ')}`;
  } else if (rank === 'C') {
    const tips = [];
    if (accuracy < 62) tips.push(`精度をあと ${62 - accuracy}ポイント改善（現在 ${accuracy}% → 目標 62%）`);
    if (hitRate < 68) tips.push(`成功率をあと ${68 - hitRate}ポイント改善（現在 ${hitRate}% → 目標 68%）`);
    nextGoal = `Bランクまで：${tips.join(' ／ ')}`;
  } else {
    nextGoal = `Cランクまで：精度をあと ${Math.max(1, 45 - accuracy)}ポイント改善（現在 ${accuracy}% → 目標 45%）`;
  }

  return { rank, accuracy, hitRate, totalNotes, maxCombo, sComboTarget, nextGoal };
}

const sanitizeSlot = obj => {
  if (!obj || !Number.isFinite(obj.score) || !ranks.includes(obj.rank)) return null;
  return {
    score: Math.max(0, Math.round(obj.score)),
    rank: obj.rank,
    bestAccuracy: Number.isFinite(obj.bestAccuracy) ? Math.max(0, Math.min(100, Math.round(obj.bestAccuracy))) : null,
    bestHitRate: Number.isFinite(obj.bestHitRate) ? Math.max(0, Math.min(100, Math.round(obj.bestHitRate))) : null,
    bestCombo: Number.isFinite(obj.bestCombo) ? Math.max(0, Math.round(obj.bestCombo)) : null,
    completedFullSong: obj.completedFullSong === true,
    clear: obj.clear === true,
    scoreVersion: Number.isFinite(obj.scoreVersion) ? obj.scoreVersion : CURRENT_SCORE_VERSION
  };
};

const sanitizeLegacy = obj => {
  if (!obj || !Number.isFinite(obj.score) || !ranks.includes(obj.rank)) return null;
  return {
    score: Math.max(0, Math.round(obj.score)),
    rank: obj.rank,
    clear: obj.clear === true,
    scoreVersion: Number.isFinite(obj.scoreVersion) ? obj.scoreVersion : 1
  };
};

/**
 * Normalize & migrate any Ver.1 / Ver.2 / Ver.3.0 / Ver.3.1 / Ver.4.0 stage record.
 * - Preserves `clear` unlock flag & `routesCleared`.
 * - Isolates pre-Ver.4.0 (`scoreVersion < 40`) records in `legacy` so they are NEVER compared against Ver.4.0 full-song scores!
 */
export function normalizeRecord(item) {
  if (!item || typeof item !== 'object') return null;
  const routesCleared = Array.isArray(item.routesCleared)
    ? [...new Set(item.routesCleared.filter(x => typeof x === 'string'))]
    : [];
  const clear = item.clear === true;

  // Ver.4.0 format
  if (item.saveFormatVersion >= SAVE_FORMAT_VERSION) {
    const current = sanitizeSlot(item.current);
    const legacy = sanitizeLegacy(item.legacy);
    const routes = {};
    if (item.routes && typeof item.routes === 'object') {
      for (const [rid, rdata] of Object.entries(item.routes)) {
        const clean = sanitizeSlot(rdata);
        if (clean) routes[rid] = clean;
      }
    }
    if (!current && !legacy && !clear && !routesCleared.length && !Object.keys(routes).length) return null;
    return {
      clear: clear || Boolean(current?.clear) || Boolean(legacy?.clear),
      completedV4: Boolean(item.completedV4 || current?.completedFullSong),
      routesCleared,
      current,
      routes,
      legacy,
      scoreVersion: CURRENT_SCORE_VERSION,
      saveFormatVersion: SAVE_FORMAT_VERSION
    };
  }

  // Ver.3.1 structured format -> archive Ver.3.x `current` into `legacy` cleanly (preserving older legacy if no v3 current)
  if ('current' in item || 'legacy' in item) {
    const v3Cur = item.current && Number.isFinite(item.current.score) && ranks.includes(item.current.rank) ? item.current : null;
    const oldLeg = sanitizeLegacy(item.legacy);
    const migratedLegacy = v3Cur
      ? { score: Math.max(0, Math.round(v3Cur.score)), rank: v3Cur.rank, clear: clear, scoreVersion: v3Cur.scoreVersion || 31 }
      : oldLeg;
    if (!migratedLegacy && !clear && !routesCleared.length) return null;
    return {
      clear: clear || Boolean(migratedLegacy?.clear),
      completedV4: false,
      routesCleared,
      current: null,
      routes: {},
      legacy: migratedLegacy,
      scoreVersion: CURRENT_SCORE_VERSION,
      saveFormatVersion: SAVE_FORMAT_VERSION
    };
  }

  // Flat pre-Ver.3.1 record
  if (!Number.isFinite(item.score) || !ranks.includes(item.rank)) {
    if (!clear && !routesCleared.length) return null;
    return {
      clear,
      completedV4: false,
      routesCleared,
      current: null,
      routes: {},
      legacy: null,
      scoreVersion: CURRENT_SCORE_VERSION,
      saveFormatVersion: SAVE_FORMAT_VERSION
    };
  }

  const ver = Number.isFinite(item.scoreVersion) ? item.scoreVersion : 1;
  return {
    clear,
    completedV4: false,
    routesCleared,
    current: null,
    routes: {},
    legacy: {
      score: Math.max(0, Math.round(item.score)),
      rank: item.rank,
      clear,
      scoreVersion: ver
    },
    scoreVersion: CURRENT_SCORE_VERSION,
    saveFormatVersion: SAVE_FORMAT_VERSION
  };
}

/**
 * Record a completed Ver.4.0 run per-stage AND per-route.
 * - NEVER compares Ver.4.0 runs against legacy records.
 * - Preserves unlocks, legacy archive, and per-route fairness.
 */
export function recordRunResult(prevRecord, {
  score,
  rank,
  accuracy,
  hitRate = 0,
  maxCombo,
  clear,
  completedFullSong = true,
  routeId = 'linear',
  usedAutoPlay = false
}) {
  const prev = normalizeRecord(prevRecord) || {
    clear: false,
    completedV4: false,
    routesCleared: [],
    current: null,
    routes: {},
    legacy: null,
    scoreVersion: CURRENT_SCORE_VERSION,
    saveFormatVersion: SAVE_FORMAT_VERSION
  };
  if (usedAutoPlay) {
    return { record: prev, saved: false, isNewBest: false, isFirstCurrent: false, hasLegacyOnlyBefore: !prev.current && Boolean(prev.legacy) };
  }
  const rKey = routeId || 'linear';
  const routesCleared = new Set(prev.routesCleared);
  if (clear && routeId && routeId !== 'linear') routesCleared.add(routeId);

  const safeScore = Math.max(0, Math.round(score || 0));
  const safeAcc = Math.max(0, Math.min(100, Math.round(accuracy || 0)));
  const safeHit = Math.max(0, Math.min(100, Math.round(hitRate || 0)));
  const safeCombo = Math.max(0, Math.round(maxCombo || 0));

  const mergeSlot = oldSlot => {
    if (!oldSlot) {
      return {
        isNewBest: false,
        isFirst: true,
        slot: {
          score: safeScore,
          rank,
          bestAccuracy: safeAcc,
          bestHitRate: safeHit,
          bestCombo: safeCombo,
          completedFullSong: Boolean(completedFullSong),
          clear: Boolean(clear),
          scoreVersion: CURRENT_SCORE_VERSION
        }
      };
    }
    const rankImproved = ranks.indexOf(rank) < ranks.indexOf(oldSlot.rank);
    const accImproved = safeAcc > (oldSlot.bestAccuracy ?? -1);
    const scoreImproved = safeScore > oldSlot.score;
    return {
      isNewBest: rankImproved || accImproved || scoreImproved,
      isFirst: false,
      slot: {
        score: Math.max(oldSlot.score, safeScore),
        rank: rankImproved ? rank : oldSlot.rank,
        bestAccuracy: Math.max(oldSlot.bestAccuracy ?? 0, safeAcc),
        bestHitRate: Math.max(oldSlot.bestHitRate ?? 0, safeHit),
        bestCombo: Math.max(oldSlot.bestCombo ?? 0, safeCombo),
        completedFullSong: Boolean(oldSlot.completedFullSong || completedFullSong),
        clear: Boolean(oldSlot.clear || clear),
        scoreVersion: CURRENT_SCORE_VERSION
      }
    };
  };

  const stageRes = mergeSlot(prev.current);
  const routeRes = mergeSlot(prev.routes?.[rKey] || null);
  const nextRoutes = { ...(prev.routes || {}), [rKey]: routeRes.slot };

  return {
    record: {
      clear: Boolean(prev.clear || clear),
      completedV4: Boolean(prev.completedV4 || completedFullSong),
      routesCleared: [...routesCleared],
      current: stageRes.slot,
      routes: nextRoutes,
      legacy: prev.legacy,
      scoreVersion: CURRENT_SCORE_VERSION,
      saveFormatVersion: SAVE_FORMAT_VERSION
    },
    saved: true,
    isNewBest: routeRes.isNewBest,
    isFirstCurrent: stageRes.isFirst,
    hasLegacyOnlyBefore: !prev.current && Boolean(prev.legacy)
  };
}

export function sanitizeSettings(raw) {
  const clamp = (v, min, max, def) => (Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : def);
  return {
    visualOffsetMs: Math.round(clamp(raw?.visualOffsetMs, -200, 200, DEFAULT_SETTINGS.visualOffsetMs)),
    judgeOffsetMs: Math.round(clamp(raw?.judgeOffsetMs, -200, 200, DEFAULT_SETTINGS.judgeOffsetMs)),
    masterVol: Number(clamp(raw?.masterVol, 0, 1, DEFAULT_SETTINGS.masterVol).toFixed(2)),
    bgmVol: Number(clamp(raw?.bgmVol, 0, 1, DEFAULT_SETTINGS.bgmVol).toFixed(2)),
    playerVol: Number(clamp(raw?.playerVol, 0, 1, DEFAULT_SETTINGS.playerVol).toFixed(2)),
    sfxVol: Number(clamp(raw?.sfxVol, 0, 1, DEFAULT_SETTINGS.sfxVol).toFixed(2))
  };
}

/**
 * Compute robust median timing offset from calibration taps (ignores extreme outliers).
 */
export function computeCalibrationSuggestion(deltasMs) {
  const clean = (deltasMs || []).filter(v => Number.isFinite(v) && Math.abs(v) <= 250).sort((a, b) => a - b);
  if (clean.length < 3) return null;
  const mid = Math.floor(clean.length / 2);
  const median = clean.length % 2 === 1 ? clean[mid] : Math.round((clean[mid - 1] + clean[mid]) / 2);
  const clamped = Math.max(-180, Math.min(180, Math.round(median)));
  const snapped = Math.round(clamped / 5) * 5;
  const trend = clamped <= -12 ? 'EARLY' : clamped >= 12 ? 'LATE' : 'SYNC';
  return { suggestedMs: snapped, suggestedJudgeOffsetMs: snapped, medianMs: clamped, sampleCount: clean.length, trend };
}

export function loadProgress(test, storage) {
  if (test) return { records: {}, muted: false, settings: { ...DEFAULT_SETTINGS }, saveFormatVersion: SAVE_FORMAT_VERSION };
  try {
    const raw = JSON.parse(storage().getItem('street-jam-progress-v1'));
    const records = {};
    for (let n = 1; n <= 12; n++) {
      const normalized = normalizeRecord(raw?.records?.[n]);
      if (normalized) records[n] = normalized;
    }
    return {
      records,
      muted: raw?.muted === true,
      settings: sanitizeSettings(raw?.settings),
      saveFormatVersion: SAVE_FORMAT_VERSION
    };
  } catch {
    return { records: {}, muted: false, settings: { ...DEFAULT_SETTINGS }, saveFormatVersion: SAVE_FORMAT_VERSION };
  }
}

export function saveProgress(test, storage, progress) {
  if (test) return;
  try {
    storage().setItem('street-jam-progress-v1', JSON.stringify({
      ...progress,
      saveFormatVersion: SAVE_FORMAT_VERSION
    }));
  } catch {}
}

/**
 * Serialize validated save data into a portable JSON backup string
 * (helps players migrate saves between Safari browser and iOS Home Screen PWA, or across devices).
 */
export function exportSaveBackup(progress) {
  const cleanRecords = {};
  for (let n = 1; n <= 12; n++) {
    const norm = normalizeRecord(progress?.records?.[n]);
    if (norm) cleanRecords[n] = norm;
  }
  return JSON.stringify({
    app: 'street-jam',
    appVersion: APP_VERSION,
    saveFormatVersion: SAVE_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    muted: progress?.muted === true,
    settings: sanitizeSettings(progress?.settings),
    records: cleanRecords
  });
}

/**
 * Parse and validate a portable save backup string without risking corruption.
 * Returns normalized progress object or null if invalid.
 */
export function importSaveBackup(rawText) {
  try {
    const parsed = JSON.parse(String(rawText || '').trim());
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.app && parsed.app !== 'street-jam') return null;
    if (!parsed.records || typeof parsed.records !== 'object') return null;
    const records = {};
    for (let n = 1; n <= 12; n++) {
      const norm = normalizeRecord(parsed.records[n] ?? parsed.records[String(n)]);
      if (norm) records[n] = norm;
    }
    return {
      records,
      muted: parsed.muted === true,
      settings: sanitizeSettings(parsed.settings),
      saveFormatVersion: SAVE_FORMAT_VERSION
    };
  } catch {
    return null;
  }
}

