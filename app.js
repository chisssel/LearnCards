import { cards, topics } from './cards.js';
import { getDeck, isWeak, pickCard, ratings, readProgress, recordRating } from './training.js';

const elements = Object.fromEntries(Array.from(document.querySelectorAll('[id]'), element => [element.id, element]));
const storageKey = 'learncards.progress';
const scopes = { all: 'Все темы', ...topics };
const scoreColumns = ['correct', 'partial', 'missed'];
const difficultyLabels = { basic: 'Базовый', intermediate: 'Средний' };
const viewLabels = { train: 'Тренировка', review: 'Повторение', stats: 'Статистика' };
let topic = 'all';
let view = 'train';
let progress = readProgress(null);
let activeCard;
let activeView;
let activeTopic;
let revealed = false;

function showNotice(message) {
  elements.notice.textContent = message;
  elements.notice.hidden = false;
}

try {
  const preferences = JSON.parse(localStorage.getItem('learncards.preferences'));
  const savedTopic = preferences?.topic === 'gitlab' ? 'git' : preferences?.topic;
  if (Object.hasOwn(scopes, savedTopic)) topic = savedTopic;
  if (preferences?.mode === 'weak') view = 'review';
} catch {
  // A missing preference should never block training.
}

let maySaveProgress = true;
try {
  progress = readProgress(localStorage.getItem(storageKey));
} catch {
  maySaveProgress = false;
  showNotice('Не удалось прочитать сохранённый прогресс. Оценки этой тренировки можно выгрузить до закрытия приложения.');
}

function savePreferences() {
  try {
    localStorage.setItem('learncards.preferences', JSON.stringify({
      topic,
      mode: view === 'review' ? 'weak' : 'all',
    }));
  } catch {
    // Training is still available for the current session.
  }
}

function topicIcon(topicId) {
  const icon = document.createElement('span');
  icon.className = 'topic-icon';
  icon.dataset.topic = topicId;
  icon.innerHTML = `<svg aria-hidden="true"><use href="#i-${topicId}"/></svg>`;
  return icon;
}

for (const [id, label] of Object.entries(scopes)) {
  const button = document.createElement('button');
  button.dataset.scope = id;
  button.append(topicIcon(id), label, document.createElement('span'));
  elements.topics.append(button);
  elements.topic.add(new Option(label, id));
}

function renderNavigation(deck) {
  elements.heading.textContent = viewLabels[view];
  for (const button of elements.navigation.children) {
    if (button.dataset.view === view) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  elements.badge.textContent = deck.review.length;
  elements.badge.hidden = deck.review.length === 0;
  elements.topic.value = topic;
  elements['mobile-topic'].dataset.topic = topic;
  elements['topic-symbol'].setAttribute('href', '#i-' + topic);

  for (const button of elements.topics.children) {
    const id = button.dataset.scope;
    const { questions, review } = getDeck(cards, id, progress);
    const count = view === 'review' ? review.length : questions.length;
    button.setAttribute('aria-pressed', id === topic);
    button.lastElementChild.textContent = count;
  }

  elements.progress.max = deck.questions.length;
  elements.progress.value = deck.reviewed;
  elements['progress-value'].textContent = `${deck.reviewed} из ${deck.questions.length}`;
  elements.study.hidden = view === 'stats';
  elements.statistics.hidden = view !== 'stats';
  elements['review-heading'].hidden = view !== 'review' || !deck.review.length;
  elements.remaining.textContent = 'Осталось ' + deck.review.length;
}

function renderCard(deck, previousId, requestedCard) {
  const pool = view === 'review' ? deck.review : deck.questions;
  activeView = view;
  activeTopic = topic;
  activeCard = requestedCard ?? pickCard(pool, progress, previousId);
  revealed = false;
  elements.card.hidden = !activeCard;
  elements.empty.hidden = !!activeCard;
  elements['question-keys'].hidden = !activeCard;
  elements['rating-keys'].hidden = true;
  if (!activeCard) {
    setFocusMode(false);
    elements['empty-title'].textContent = previousId ? 'Повторение завершено' : 'Пока нечего повторять';
    elements['review-all'].hidden = topic === 'all' || !getDeck(cards, 'all', progress).review.length;
    return;
  }

  elements.card.dataset.topic = activeCard.topic;
  elements['card-topic'].textContent = topics[activeCard.topic];
  elements.number.textContent = 'Вопрос № ' + activeCard.number;
  elements.difficulty.textContent = difficultyLabels[activeCard.difficulty] ?? '';
  elements.question.textContent = activeCard.question;
  elements['short-answer'].textContent = activeCard.answer;
  elements['answer-details'].textContent = activeCard.details;
  setAnswerExpanded(false);
  elements.practical.textContent = activeCard.practical;
  elements.answer.hidden = true;
  elements.rating.hidden = true;
  elements.actions.hidden = false;
  elements.skip.hidden = pool.length < 2;
  elements['skip-key'].hidden = pool.length < 2;
}

function setAnswerExpanded(expanded) {
  elements['answer-details'].hidden = !expanded;
  elements['answer-toggle'].setAttribute('aria-expanded', String(expanded));
  elements['answer-title'].textContent = expanded ? 'Полный ответ' : 'Краткий ответ';
  elements['answer-action'].textContent = expanded ? 'Свернуть' : 'Подробнее';
}

function reveal() {
  if (view === 'stats' || !activeCard || revealed) return;
  revealed = true;
  const counts = progress[activeCard.id]?.counts;
  elements.history.hidden = !counts;
  if (counts) {
    for (const rating of scoreColumns) {
      elements.history.querySelector('.' + rating + ' strong').textContent = counts[rating];
    }
  }
  elements.answer.hidden = false;
  elements.rating.hidden = false;
  elements.actions.hidden = true;
  elements['question-keys'].hidden = true;
  elements['rating-keys'].hidden = false;
  elements['answer-toggle'].focus({ preventScroll: true });
  elements.card.scrollIntoView({ block: 'nearest' });
}

function nextCard(rating) {
  if (view === 'stats' || !activeCard) return;
  const previousId = activeCard.id;
  if (rating) {
    if (!revealed) return;
    recordRating(progress, previousId, rating);
    if (maySaveProgress) {
      try {
        localStorage.setItem(storageKey, JSON.stringify({ version: 1, cards: progress }));
      } catch {
        showNotice('Не удалось сохранить оценки. Выгрузите прогресс до закрытия приложения.');
      }
    }
  } else if (revealed || elements.skip.hidden) {
    return;
  }

  const deck = getDeck(cards, topic, progress);
  renderNavigation(deck);
  renderCard(deck, previousId);
  focusQuestion();
  window.scrollTo(0, 0);
}

function focusQuestion() {
  const title = activeCard ? elements.question : elements['empty-title'];
  title.focus({ preventScroll: true });
}

function setFocusMode(enabled) {
  document.body.classList.toggle('focused', enabled);
  elements.focus.setAttribute('aria-pressed', enabled);
  elements.focus.title = enabled ? 'Выйти из режима фокуса' : 'Режим фокуса';
  elements.focus.querySelector('use').setAttribute('href', enabled ? '#i-shrink' : '#i-expand');
}

function resultRow(button, counts) {
  const row = document.createElement('tr');
  const label = document.createElement('th');
  label.scope = 'row';
  label.append(button);
  row.append(label);
  for (const rating of scoreColumns) {
    const cell = row.insertCell();
    const count = counts?.[rating] ?? 0;
    cell.className = count ? rating : 'zero';
    cell.textContent = count;
  }
  row.insertCell().innerHTML = '<svg aria-hidden="true"><use href="#i-right"/></svg>';
  return row;
}

function topicRow(id, label) {
  const { questions, reviewed, counts } = getDeck(cards, id, progress);
  const button = document.createElement('button');
  button.dataset.scope = id;
  const name = document.createElement('span');
  name.textContent = label;
  const coverage = document.createElement('small');
  coverage.textContent = `Пройдено ${reviewed} из ${questions.length}`;
  name.append(coverage);
  button.append(topicIcon(id), name);
  return resultRow(button, counts);
}

function questionRow(card) {
  const button = document.createElement('button');
  button.dataset.id = card.id;
  button.title = 'Открыть вопрос в тренировке';
  const name = document.createElement('span');
  name.textContent = card.question;
  const number = document.createElement('small');
  number.textContent = '№ ' + card.number;
  if (isWeak(progress, card.id)) {
    number.textContent += ' · На повторение';
    number.className = 'review-label';
  }
  name.prepend(number);
  button.append(name);
  return resultRow(button, progress[card.id]?.counts);
}

function renderStatistics(deck) {
  const overview = topic === 'all';
  elements.overview.hidden = overview;
  elements['stats-title'].textContent = overview ? 'Статистика' : topics[topic];
  elements.attempts.textContent = deck.attempts;
  for (const rating of scoreColumns) {
    elements[rating].textContent = deck.counts[rating];
  }
  elements.repeat.querySelector('span').textContent = `Повторить (${deck.review.length})`;
  elements.repeat.disabled = deck.review.length === 0;
  elements['list-title'].textContent = overview ? 'По темам' : 'По вопросам';
  elements['item-label'].textContent = overview ? 'Тема' : 'Вопрос';
  elements['review-filter'].hidden = overview;

  const questions = elements['only-review'].checked ? deck.review : deck.questions;
  const rows = overview
    ? Object.entries(topics).map(([id, label]) => topicRow(id, label))
    : questions.map(questionRow);
  elements.results.replaceChildren(...rows);
  elements['no-results'].hidden = rows.length > 0;
}

function navigate(nextView, nextTopic = topic, requestedCard) {
  elements['only-review'].checked = false;
  view = nextView;
  topic = nextTopic;
  const deck = getDeck(cards, topic, progress);
  renderNavigation(deck);
  if (view === 'stats') {
    renderStatistics(deck);
    elements['stats-title'].focus({ preventScroll: true });
  } else {
    if (activeView !== view || activeTopic !== topic || requestedCard) {
      renderCard(deck, undefined, requestedCard);
    }
    focusQuestion();
    savePreferences();
  }
  window.scrollTo(0, 0);
}

elements.navigation.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button) navigate(button.dataset.view);
});
elements.topics.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button) navigate(view, button.dataset.scope);
});
elements.topic.addEventListener('change', () => navigate(view, elements.topic.value));
elements.results.addEventListener('click', event => {
  const button = event.target.closest('tr')?.querySelector('button');
  if (!button) return;
  if (button.dataset.scope) {
    navigate('stats', button.dataset.scope);
  } else {
    navigate('train', topic, cards.find(card => card.id === button.dataset.id));
  }
});
elements['only-review'].addEventListener('change', () => renderStatistics(getDeck(cards, topic, progress)));
elements.overview.addEventListener('click', () => navigate('stats', 'all'));
elements.repeat.addEventListener('click', () => navigate('review'));
elements['review-all'].addEventListener('click', () => navigate('review', 'all'));
elements.resume.addEventListener('click', () => navigate('train'));
elements.focus.addEventListener('click', () => {
  setFocusMode(!document.body.classList.contains('focused'));
  focusQuestion();
});
elements.reveal.addEventListener('click', reveal);
elements['answer-toggle'].addEventListener('click', () => setAnswerExpanded(elements['answer-details'].hidden));
elements.skip.addEventListener('click', () => nextCard());
elements.rating.addEventListener('click', event => {
  const button = event.target.closest('button[data-rating]');
  if (button) nextCard(button.dataset.rating);
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') setFocusMode(false);
  if (view === 'stats' || !activeCard || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target.closest('select, input, button:focus-visible:not(#answer-toggle)')) return;
  if (event.code === 'Space' && !revealed) {
    event.preventDefault();
    reveal();
  } else if (event.key === 'ArrowRight' && !revealed) {
    nextCard();
  } else if (revealed && ['1', '2', '3'].includes(event.key)) {
    nextCard(ratings[Number(event.key) - 1]);
  }
});

elements.export.addEventListener('click', () => {
  const exportedAt = new Date().toISOString();
  const file = new Blob([JSON.stringify({ version: 1, exportedAt, cards: progress }, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = `learncards-${exportedAt.slice(0, 10)}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30_000);
});

async function prepareOffline() {
  if (!('serviceWorker' in navigator)) {
    elements.offline.textContent = 'Только онлайн';
    return;
  }

  function markReady() {
    if (!navigator.serviceWorker.controller) return;
    elements.offline.textContent = 'Доступно офлайн';
    elements.offline.classList.add('ready');
  }

  navigator.serviceWorker.addEventListener('controllerchange', markReady);
  markReady();

  try {
    const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
    function watchInstallation() {
      const worker = registration.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'redundant' && !navigator.serviceWorker.controller) {
          elements.offline.textContent = 'Только онлайн';
        }
      });
    }
    registration.addEventListener('updatefound', watchInstallation);
    watchInstallation();
    markReady();
  } catch {
    if (!navigator.serviceWorker.controller) {
      elements.offline.textContent = 'Только онлайн';
    }
  }
}

navigate(view);
prepareOffline();
