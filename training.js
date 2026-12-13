export const ratings = ['missed', 'partial', 'correct'];
const weights = { missed: 4, partial: 3, unseen: 2, correct: 1 };

export function readProgress(serialized) {
  const progress = Object.create(null);
  if (serialized === null) return progress;

  const saved = JSON.parse(serialized);
  if (saved?.version !== 1 || !saved.cards || typeof saved.cards !== 'object' || Array.isArray(saved.cards)) {
    throw new Error('Неизвестный формат прогресса');
  }

  for (const [id, entry] of Object.entries(saved.cards)) {
    if (!entry || !ratings.includes(entry.lastRating) || !entry.counts) continue;
    const counts = {};
    for (const rating of ratings) {
      const count = entry.counts[rating];
      counts[rating] = Number.isSafeInteger(count) && count >= 0 ? count : 0;
    }
    progress[id] = { ...entry, counts };
  }
  return progress;
}

export function recordRating(progress, id, rating, now = new Date()) {
  if (!ratings.includes(rating)) throw new Error('Неизвестная оценка');

  const counts = { missed: 0, partial: 0, correct: 0, ...progress[id]?.counts };
  counts[rating]++;
  progress[id] = { lastRating: rating, lastReviewedAt: now.toISOString(), counts };
}

export function isWeak(progress, id) {
  return ['missed', 'partial'].includes(progress[id]?.lastRating);
}

export function getDeck(cards, topic, progress) {
  const questions = topic === 'all' ? cards : cards.filter(card => card.topic === topic);
  const review = [];
  const counts = { missed: 0, partial: 0, correct: 0 };
  let reviewed = 0;

  for (const card of questions) {
    const entry = progress[card.id];
    if (!entry) continue;
    reviewed++;
    if (isWeak(progress, card.id)) review.push(card);
    for (const rating of ratings) counts[rating] += entry.counts[rating];
  }
  const attempts = counts.missed + counts.partial + counts.correct;
  return { questions, review, reviewed, counts, attempts };
}

export function pickCard(cards, progress, previousId, random = Math.random) {
  if (cards.length < 2) return cards[0];

  const candidates = cards.filter(card => card.id !== previousId);
  const weightedCards = candidates.map(card => ({
    card,
    weight: weights[progress[card.id]?.lastRating ?? 'unseen'],
  }));
  const total = weightedCards.reduce((sum, { weight }) => sum + weight, 0);
  let remaining = random() * total;
  for (const { card, weight } of weightedCards) {
    remaining -= weight;
    if (remaining < 0) return card;
  }
  return weightedCards.at(-1).card;
}
