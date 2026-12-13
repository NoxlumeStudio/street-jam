export const APP_VERSION = 'Ver.3.1';
export const CURRENT_SCORE_VERSION = 31;
export const LEGACY_VERSION_CUTOFF = 3;
export const ranks = ['S', 'A', 'B', 'C', 'D'];

export const isUnlocked = (number, records) => {
  if (number === 1) return true;
  if (number === 2) return !!records[1]?.clear;
  const offset = (number - 1) % 3, base = number - offset;
  if (offset === 2) return !!records[base]?.clear && !!records[base + 1]?.clear;
  return !!records[base - 1]?.clear;
};

// Legacy score-threshold fallback (retained for export compatibility)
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
      unmetItems.push(`${roleTag}：「${mt.label}」（エリア開放済み・あとは演奏して復活）`);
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

  let headline = '時間切れ：クリア条件が未達成';
  let nextAdvice = '制限時間内に未達成のクリア条件を完了しよう';

  if (chosen.satisfied) {
    headline = 'クリア条件達成';
    nextAdvice = '全クリア条件を達成しました';
  } else if (chosen.missingLinks.length === 0 && chosen.missingTargets.length === 0 && chosen.remainRestored > 0) {
    const openedName = chosen.openedLinks.map(l => `「${l.name}」`).join('・');
    headline = `時間切れ：復活対象数があと ${chosen.remainRestored} 対象不足（${chosen.currentRestored}/${chosen.needRestored}）`;
    nextAdvice = openedName
      ? `${openedName}は開放済み！あと ${chosen.remainRestored} 対象を復活させよう`
      : `あと ${chosen.remainRestored} 対象を復活させよう`;
  } else if (chosen.missingLinks.length === 0 && chosen.missingTargets.length > 0) {
    const target = chosen.missingTargets[0];
    const openedName = chosen.openedLinks.map(l => `「${l.name}」`).join('・');
    headline = `時間切れ：${target.isFinal ? '最終対象' : '必須対象'}「${target.label}」が未復活`;
    nextAdvice = openedName
      ? `${openedName}は開放済み！次は「${target.label}」を復活させればクリア`
      : `次は「${target.label}」を復活させればクリア`;
  } else if (chosen.missingLinks.length > 0) {
    const first = chosen.missingLinks[0];
    headline = `時間切れ：必須リンク「${first.name}」が未成立`;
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
    headline = `時間切れ：音楽パート数があと ${chosen.remainRoles} パート不足（${chosen.currentRoles}/${chosen.needRoles}）`;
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

// Unified Ver.3.1 Performance Evaluator — separates stage clear from rhythm performance rank.
// Uses percentage-point ("ポイント") diffs to avoid misleading relative-% phrasing.
export function evaluatePerformance({ counts, maxCombo = 0, clear = false, unmetSummary = null }) {
  const perfect = counts?.PERFECT ?? 0;
  const good = counts?.GOOD ?? 0;
  const miss = counts?.MISS ?? 0;
  const totalNotes = perfect + good + miss;
  const hitCount = perfect + good;
  const accuracy = totalNotes > 0 ? Math.round(((perfect + good * 0.6) / totalNotes) * 100) : 0;
  const hitRate = totalNotes > 0 ? Math.round((hitCount / totalNotes) * 100) : 0;
  const sComboTarget = Math.min(8, Math.max(4, Math.ceil(totalNotes * 0.45)));

  let rank = 'D';
  if (!clear) {
    rank = accuracy >= 70 && hitRate >= 70 ? 'C' : 'D';
  } else if (accuracy >= 90 && miss <= 2 && maxCombo >= sComboTarget) {
    rank = 'S';
  } else if (accuracy >= 78 && hitRate >= 82) {
    rank = 'A';
  } else if (accuracy >= 62 && hitRate >= 65) {
    rank = 'B';
  } else if (accuracy >= 42) {
    rank = 'C';
  } else {
    rank = 'D';
  }

  let nextGoal = '';
  if (!clear) {
    nextGoal = unmetSummary?.nextAdvice || '制限時間内に未達成のクリア条件を完了しよう';
  } else if (rank === 'S') {
    nextGoal = '✦ 最高ランク S 達成！別ルートやフルコンボにも挑戦しよう';
  } else if (rank === 'A') {
    const tips = [];
    if (accuracy < 90) tips.push(`精度をあと ${90 - accuracy}ポイント改善（現在 ${accuracy}% → 目標 90%）`);
    if (miss > 2) tips.push(`MISSをあと ${miss - 2}回減らす（目標 2以下）`);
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
    if (hitRate < 65) tips.push(`成功率をあと ${65 - hitRate}ポイント改善（現在 ${hitRate}% → 目標 65%）`);
    nextGoal = `Bランクまで：${tips.join(' ／ ')}`;
  } else {
    nextGoal = `Cランクまで：精度をあと ${Math.max(1, 42 - accuracy)}ポイント改善（現在 ${accuracy}% → 目標 42%）`;
  }

  return { rank, accuracy, hitRate, totalNotes, maxCombo, sComboTarget, nextGoal };
}

const sanitizeCurrent = obj => {
  if (!obj || !Number.isFinite(obj.score) || !ranks.includes(obj.rank)) return null;
  return {
    score: Math.max(0, Math.round(obj.score)),
    rank: obj.rank,
    bestAccuracy: Number.isFinite(obj.bestAccuracy) ? Math.max(0, Math.min(100, Math.round(obj.bestAccuracy))) : null,
    bestCombo: Number.isFinite(obj.bestCombo) ? Math.max(0, Math.round(obj.bestCombo)) : null,
    scoreVersion: Number.isFinite(obj.scoreVersion) && obj.scoreVersion >= LEGACY_VERSION_CUTOFF
      ? obj.scoreVersion
      : CURRENT_SCORE_VERSION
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

export function normalizeRecord(item) {
  if (!item || typeof item !== 'object') return null;
  const routesCleared = Array.isArray(item.routesCleared)
    ? [...new Set(item.routesCleared.filter(x => typeof x === 'string'))]
    : [];
  const clear = item.clear === true;

  // Ver.3.1 structured format (already has explicit current / legacy slots)
  if ('current' in item || 'legacy' in item) {
    const current = sanitizeCurrent(item.current);
    const legacy = sanitizeLegacy(item.legacy);
    if (!current && !legacy && !clear && !routesCleared.length) return null;
    return {
      clear: clear || Boolean(legacy?.clear),
      routesCleared,
      current,
      legacy,
      scoreVersion: CURRENT_SCORE_VERSION
    };
  }

  // Migrate pre-Ver.3.1 flat record safely
  if (!Number.isFinite(item.score) || !ranks.includes(item.rank)) {
    if (!clear && !routesCleared.length) return null;
    return { clear, routesCleared, current: null, legacy: null, scoreVersion: CURRENT_SCORE_VERSION };
  }

  const ver = Number.isFinite(item.scoreVersion) ? item.scoreVersion : 1;
  if (ver < LEGACY_VERSION_CUTOFF) {
    // Old scoring era (v1/v2): isolate in `legacy` so it is NEVER compared against current Ver.3.x ranks!
    return {
      clear,
      routesCleared,
      current: null,
      legacy: {
        score: Math.max(0, Math.round(item.score)),
        rank: item.rank,
        clear,
        scoreVersion: ver
      },
      scoreVersion: CURRENT_SCORE_VERSION
    };
  }

  // Ver.3.0 flat record: same accuracy-based evaluation, promote directly to `current`
  return {
    clear,
    routesCleared,
    current: sanitizeCurrent({
      score: item.score,
      rank: item.rank,
      bestAccuracy: item.bestAccuracy,
      bestCombo: item.bestCombo,
      scoreVersion: ver
    }),
    legacy: null,
    scoreVersion: CURRENT_SCORE_VERSION
  };
}

/**
 * Record a new run under the current Ver.3.1 evaluation rules.
 * - Keeps `legacy` untouched and NEVER compares `current` vs `legacy`.
 * - Preserves `clear` unlock flag and accumulated `routesCleared`.
 */
export function recordRunResult(prevRecord, { score, rank, accuracy, maxCombo, clear, routeId = null }) {
  const prev = normalizeRecord(prevRecord) || {
    clear: false,
    routesCleared: [],
    current: null,
    legacy: null,
    scoreVersion: CURRENT_SCORE_VERSION
  };
  const prevCur = prev.current;
  const routesCleared = new Set(prev.routesCleared);
  if (clear && routeId) routesCleared.add(routeId);

  const safeScore = Math.max(0, Math.round(score || 0));
  const safeAcc = Math.max(0, Math.min(100, Math.round(accuracy || 0)));
  const safeCombo = Math.max(0, Math.round(maxCombo || 0));

  let isNewBest = false;
  let isFirstCurrent = false;
  let nextCurrent = prevCur;

  if (!prevCur) {
    isFirstCurrent = true;
    nextCurrent = {
      score: safeScore,
      rank,
      bestAccuracy: safeAcc,
      bestCombo: safeCombo,
      scoreVersion: CURRENT_SCORE_VERSION
    };
  } else {
    const rankImproved = ranks.indexOf(rank) < ranks.indexOf(prevCur.rank);
    const scoreImproved = safeScore > prevCur.score;
    const accImproved = safeAcc > (prevCur.bestAccuracy ?? -1);
    isNewBest = rankImproved || scoreImproved;
    nextCurrent = {
      score: Math.max(prevCur.score, safeScore),
      rank: rankImproved ? rank : prevCur.rank,
      bestAccuracy: Math.max(prevCur.bestAccuracy ?? 0, safeAcc),
      bestCombo: Math.max(prevCur.bestCombo ?? 0, safeCombo),
      scoreVersion: CURRENT_SCORE_VERSION
    };
    if (!isNewBest && accImproved && clear) {
      // Accuracy improvement preserved silently in bestAccuracy
    }
  }

  return {
    record: {
      clear: Boolean(prev.clear || clear),
      routesCleared: [...routesCleared],
      current: nextCurrent,
      legacy: prev.legacy,
      scoreVersion: CURRENT_SCORE_VERSION
    },
    isNewBest,
    isFirstCurrent,
    hasLegacyOnlyBefore: !prevCur && Boolean(prev.legacy)
  };
}

export function loadProgress(test, storage) {
  if (test) return { records: {}, muted: false };
  try {
    const raw = JSON.parse(storage().getItem('street-jam-progress-v1'));
    const records = {};
    for (let n = 1; n <= 12; n++) {
      const normalized = normalizeRecord(raw?.records?.[n]);
      if (normalized) records[n] = normalized;
    }
    return { records, muted: raw?.muted === true };
  } catch {
    return { records: {}, muted: false };
  }
}

export function saveProgress(test, storage, progress) {
  if (test) return;
  try {
    storage().setItem('street-jam-progress-v1', JSON.stringify(progress));
  } catch {}
}
