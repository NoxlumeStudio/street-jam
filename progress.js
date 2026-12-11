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

// Unified Ver.3.0 Performance Evaluator — separates stage clear from rhythm performance rank!
// Consistent across all 12 stages & all routes regardless of total note count.
export function evaluatePerformance({ counts, maxCombo = 0, clear = false }) {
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

  // Actionable, exact next-rank coaching goal derived directly from the real rank thresholds
  let nextGoal = '';
  if (!clear) {
    nextGoal = 'まずは制限時間内に目標リンクを開放してステージクリアを目指そう';
  } else if (rank === 'S') {
    nextGoal = '✦ 最高ランク S 達成！別ルートやフルコンボにも挑戦しよう';
  } else if (rank === 'A') {
    const tips = [];
    if (accuracy < 90) tips.push(`精度あと ${90 - accuracy}%（目標 90%）`);
    if (miss > 2) tips.push(`MISSをあと ${miss - 2}回 減らす（目標 2以下）`);
    if (maxCombo < sComboTarget) tips.push(`最大コンボあと ${sComboTarget - maxCombo}（目標 ${sComboTarget}）`);
    nextGoal = `Sランクまで：${tips.join(' ／ ')}`;
  } else if (rank === 'B') {
    const tips = [];
    if (accuracy < 78) tips.push(`精度あと ${78 - accuracy}%（目標 78%）`);
    if (hitRate < 82) tips.push(`成功率あと ${82 - hitRate}%（目標 82%）`);
    nextGoal = `Aランクまで：${tips.join(' ／ ')}`;
  } else if (rank === 'C') {
    const tips = [];
    if (accuracy < 62) tips.push(`精度あと ${62 - accuracy}%（目標 62%）`);
    if (hitRate < 65) tips.push(`成功率あと ${65 - hitRate}%（目標 65%）`);
    nextGoal = `Bランクまで：${tips.join(' ／ ')}`;
  } else {
    nextGoal = `Cランクまで：精度あと ${Math.max(1, 42 - accuracy)}%（現在 ${accuracy}% → 目標 42%）`;
  }

  return { rank, accuracy, hitRate, totalNotes, maxCombo, sComboTarget, nextGoal };
}

export function loadProgress(test, storage) {
  if (test) return { records: {}, muted: false };
  try {
    const raw = JSON.parse(storage().getItem('street-jam-progress-v1'));
    const records = {};
    for (let n = 1; n <= 12; n++) {
      const item = raw?.records?.[n];
      if (item && Number.isFinite(item.score) && ranks.includes(item.rank)) {
        records[n] = {
          score: Math.max(0, item.score),
          rank: item.rank,
          clear: item.clear === true,
          routesCleared: Array.isArray(item.routesCleared) ? item.routesCleared.filter(x => typeof x === 'string') : [],
          bestAccuracy: Number.isFinite(item.bestAccuracy) ? Math.max(0, Math.min(100, item.bestAccuracy)) : null,
          bestCombo: Number.isFinite(item.bestCombo) ? Math.max(0, item.bestCombo) : null,
          scoreVersion: Number.isFinite(item.scoreVersion) ? item.scoreVersion : 1
        };
      }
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
