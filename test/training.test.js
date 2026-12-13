import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cards, topics } from '../cards.js';
import { getDeck, isWeak, pickCard, readProgress, recordRating } from '../training.js';

test('card IDs are unique and every topic can be trained', () => {
  assert.equal(new Set(cards.map(card => card.id)).size, cards.length);
  for (const topic of Object.keys(topics)) {
    assert.ok(cards.some(card => card.topic === topic), topic);
  }
});

test('every active question has a distinct explanation for the full answer', () => {
  for (const { id, answer, details, practical } of cards) {
    assert.ok(details?.trim(), 'Missing answer details for ' + id);
    assert.notEqual(details.trim(), answer.trim(), id);
    assert.notEqual(details.trim(), practical.trim(), id);
  }
});

test('card numbers follow the supplied deck order', () => {
  const deckCounts = { linux: 41, networks: 35, docker: 32, git: 35, postgres: 13 };
  assert.deepEqual(Object.keys(topics), Object.keys(deckCounts));
  assert.deepEqual([...new Set(cards.map(card => card.topic))], Object.keys(deckCounts));
  for (const [topic, count] of Object.entries(deckCounts)) {
    const deck = cards.filter(card => card.topic === topic);
    assert.deepEqual(deck.map(card => card.number), Array.from({ length: count }, (_, index) => index + 1));
    for (const { question, answer, practical } of deck) {
      assert.ok(question?.trim() && answer?.trim() && practical?.trim());
    }
  }

  const numberOf = id => cards.find(card => card.id === id)?.number;
  assert.equal(numberOf('linux-lvm'), 16);
  assert.equal(numberOf('linux-boot'), 29);
  assert.equal(numberOf('linux-selinux'), 37);
  assert.equal(numberOf('linux-cli-essentials'), 40);
  assert.equal(numberOf('net-vlan'), 19);
  assert.equal(numberOf('net-arp'), 29);
  assert.equal(numberOf('net-browser-request'), 31);
  assert.equal(numberOf('net-cli-essentials'), 35);
  assert.equal(numberOf('docker-writable-layer'), 18);
  assert.equal(numberOf('docker-chmod-layer'), 25);
  assert.equal(numberOf('docker-chmod-size-metrics'), 26);
  assert.equal(numberOf('docker-desktop-kernel'), 30);
  assert.equal(numberOf('gitlab-job-stage'), 9);
  assert.equal(numberOf('gitlab-three-tags'), 25);
  assert.equal(numberOf('gitlab-cache-artifacts'), 34);
  assert.equal(numberOf('pg-wal'), 6);
  assert.equal(numberOf('pg-physical-patroni'), 9);
  assert.equal(numberOf('pg-connections'), 10);
});

test('scores round-trip and a correct answer removes a card from weak review', () => {
  const progress = readProgress(null);
  const now = new Date('2026-01-01T00:00:00.000Z');
  recordRating(progress, 'demo', 'missed', now);
  recordRating(progress, 'demo', 'partial', now);
  assert.equal(isWeak(progress, 'demo'), true);

  const reloaded = readProgress(JSON.stringify({ version: 1, cards: progress }));
  assert.deepEqual(reloaded.demo, {
    lastRating: 'partial',
    lastReviewedAt: now.toISOString(),
    counts: { missed: 1, partial: 1, correct: 0 },
  });
  recordRating(reloaded, 'demo', 'correct', now);
  assert.equal(isWeak(reloaded, 'demo'), false);
  assert.deepEqual(reloaded.demo.counts, { missed: 1, partial: 1, correct: 1 });
});

test('selection favors weak cards and avoids immediate repeats when possible', () => {
  const weak = { id: 'weak' };
  const correct = { id: 'correct' };
  const progress = readProgress(null);
  recordRating(progress, weak.id, 'missed');
  recordRating(progress, correct.id, 'correct');

  assert.equal(pickCard([weak, correct], progress, undefined, () => 0.79), weak);
  assert.equal(pickCard([weak, correct], progress, undefined, () => 0.8), correct);
  assert.equal(pickCard([weak, correct], progress, weak.id), correct);
  assert.equal(pickCard([weak], progress, weak.id), weak);
  assert.equal(pickCard([], progress), undefined);
});

test('all topics count attempts separately from cards and skip archived questions', () => {
  const progress = readProgress(null);
  recordRating(progress, 'pg-wal', 'missed');
  recordRating(progress, 'pg-wal', 'partial');
  recordRating(progress, 'linux-lvm', 'correct');
  recordRating(progress, 'k8s-probes', 'partial');

  const all = getDeck(cards, 'all', progress);
  assert.equal(all.questions.length, cards.length);
  assert.equal(all.reviewed, 2);
  assert.equal(all.attempts, 3);
  assert.deepEqual(all.counts, { missed: 1, partial: 1, correct: 1 });
  assert.deepEqual(all.review.map(card => card.id), ['pg-wal']);

  const linux = getDeck(cards, 'linux', progress);
  assert.equal(linux.attempts, 1);
  assert.deepEqual(linux.review, []);
  recordRating(progress, 'pg-wal', 'correct');
  const postgres = getDeck(cards, 'postgres', progress);
  assert.deepEqual(postgres.counts, { missed: 1, partial: 1, correct: 1 });
  assert.equal(postgres.reviewed, 1);
  assert.deepEqual(getDeck(cards, 'all', progress).review, []);
});

test('partial records from storage produce numeric counts in the statistics', () => {
  const saved = { 'linux-lvm': { lastRating: 'missed', counts: { missed: 2, partial: -1 } } };
  const progress = readProgress(JSON.stringify({ version: 1, cards: saved }));
  assert.equal(getDeck(cards, 'linux', progress).attempts, 2);
  recordRating(progress, 'linux-lvm', 'correct');
  assert.deepEqual(progress['linux-lvm'].counts, { missed: 2, partial: 0, correct: 1 });
});
