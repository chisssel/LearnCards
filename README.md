# LearnCards

Личный офлайн-тренажёр для собеседований DevOps. Выбери одну тему или «Все темы», ответь вслух и нажми «Проверить», чтобы увидеть короткий ответ и практический нюанс. После оценки откроется следующая карточка. «Пропустить» сменит вопрос без оценки.

Нажми на строку «Краткий ответ» или «Подробнее», чтобы прочитать полное объяснение. Повторное нажатие свернёт его. В обоих вариантах остаются видны блок «На практике» и кнопки оценки. Каждый новый вопрос открывается с кратким ответом после проверки.

В «Статистике» нажми на тему, чтобы увидеть количество ответов каждого типа по вопросам. Нажатие на строку вопроса откроет его в тренировке. «Пройдено» учитывает каждый оценённый вопрос один раз, а «Всего ответов» учитывает все попытки.

В «Повторение» попадают вопросы с последней оценкой «Не ответил» или «Частично». Они также чаще встречаются в обычной тренировке. После оценки «Ответил» вопрос выходит из очереди. Повторение можно запустить из статистики для одной темы или для всех сразу.

Кнопка в углу карточки включает режим фокуса. На компьютере пробел раскрывает ответ, стрелка вправо пропускает вопрос, клавиши 1, 2 и 3 ставят оценку слева направо. Esc возвращает из режима фокуса.

Оценки хранятся в браузере на текущем устройстве. Кнопка «Экспорт прогресса» в шапке скачивает JSON с последней оценкой, временем и количеством оценок каждого типа по карточкам.

## Запуск на Windows

Нужен Node.js 20 или новее.

```powershell
npm start
```

Открой [localhost:4173](http://localhost:4173). Команда собирает статические файлы в `dist/` и запускает локальный сервер. Для отдельной сборки выполни `npm run build`, для тестов — `npm test`.

## GitHub Pages

В [настройках Pages](https://github.com/chisssel/LearnCards/settings/pages) источником публикации должен быть GitHub Actions. При отправке изменений в `main` [процесс публикации](.github/workflows/pages.yml) запускает тесты, собирает проект и публикует содержимое `dist/`. Повторный запуск доступен на [вкладке Actions](https://github.com/chisssel/LearnCards/actions/workflows/pages.yml).

## Установка на iPhone

После публикации открой [LearnCards](https://chisssel.github.io/LearnCards/) в Safari, выбери «Поделиться» → «На экран Домой» и, если Safari показывает такой переключатель, включи «Открыть как веб-приложение». Нажми «Добавить». [Инструкция Apple](https://support.apple.com/ru-ru/guide/iphone/iphea86e5236/ios)

Запусти LearnCards с домашнего экрана с доступом к сети и дождись сообщения «Доступно офлайн». Для проверки закрой приложение, включи авиарежим, запусти его снова, оцени карточку и проверь, что оценка пережила ещё один запуск.

## Редактирование карточек

Нумерованные блоки лежат в отдельных файлах: [Linux](./cards-linux.js), [Сети](./cards-networks.js), [Docker](./cards-docker.js), [Git / GitLab](./cards-git.js), [Базы данных](./cards-databases.js). Номер определяется порядком записей в файле. Временно скрытые карточки Kubernetes сохранены в [cards-kubernetes.js](./cards-kubernetes.js).

Заполни поля `id`, `question`, `answer`, `details` и `practical`. Краткий ответ из `answer` служит первым абзацем полного ответа. В `details` объясни ход рассуждения, добавь пример или разбор частого заблуждения. Абзацы разделяй через `\n\n`. В `practical` оставь подсказку, полезную в обоих режимах. Можно добавить `difficulty` со значением `basic` или `intermediate`. Сохраняй `id` при правках текста, так как он связывает карточку с оценками.

После правок выполни `npm run build` и обнови страницу на том же адресе. Когда браузер скачает все файлы новой версии, открытые вкладки LearnCards перезагрузятся автоматически. Если загрузка прервётся, останется доступна предыдущая версия. Очищать данные сайта не нужно, там хранятся оценки.

Материалы для уточнения ответов по [Dockerfile](https://docs.docker.com/reference/dockerfile/), [логической репликации PostgreSQL](https://www.postgresql.org/docs/current/logical-replication-quick-setup.html) и [переключениям Patroni](https://patroni.readthedocs.io/en/latest/rest_api.html).

Справочные материалы для новых блоков по [Load Average](https://man7.org/linux/man-pages/man5/proc_loadavg.5.html), [iowait](https://docs.kernel.org/filesystems/proc.html), [TLS 1.3](https://www.rfc-editor.org/rfc/rfc9846.html) и [HTTP/3](https://www.rfc-editor.org/rfc/rfc9114.html).

Для вопросов по контейнерам и CI/CD см. [слои и драйверы хранения Docker](https://docs.docker.com/engine/storage/drivers/), [namespaces в Linux](https://man7.org/linux/man-pages/man7/namespaces.7.html) и [синтаксис GitLab CI/CD](https://docs.gitlab.com/ci/yaml/). Для PostgreSQL см. [резервное копирование](https://www.postgresql.org/docs/current/backup.html), [VACUUM](https://www.postgresql.org/docs/current/sql-vacuum.html), [подключения](https://www.postgresql.org/docs/current/runtime-config-connection.html) и [выбор лидера в Patroni](https://patroni.readthedocs.io/en/latest/faq.html#automatic-failover).

Подробнее об отдельных механизмах можно прочитать в документации по [fork](https://man7.org/linux/man-pages/man2/fork.2.html), [идемпотентности HTTP](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2), [кэшу сборки Docker](https://docs.docker.com/build/cache/invalidation/), [тегам Git](https://git-scm.com/docs/git-tag), [ручным заданиям GitLab](https://docs.gitlab.com/ci/jobs/job_control/), [синхронной записи WAL](https://www.postgresql.org/docs/current/runtime-config-wal.html) и [ограничениям логической репликации](https://www.postgresql.org/docs/current/logical-replication-restrictions.html).
