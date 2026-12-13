import { databaseCards } from './cards-databases.js';
import { dockerCards } from './cards-docker.js';
import { gitCards } from './cards-git.js';
import { linuxCards } from './cards-linux.js';
import { networkCards } from './cards-networks.js';

export const topics = {
  linux: 'Linux',
  networks: 'Сети',
  docker: 'Docker',
  git: 'Git / GitLab',
  postgres: 'Базы данных',
};

function numberCards(cards, topic) {
  return cards.map((card, index) => ({ ...card, topic, number: index + 1 }));
}

export const cards = [
  ...numberCards(linuxCards, 'linux'),
  ...numberCards(networkCards, 'networks'),
  ...numberCards(dockerCards, 'docker'),
  ...numberCards(gitCards, 'git'),
  ...numberCards(databaseCards, 'postgres'),
];
