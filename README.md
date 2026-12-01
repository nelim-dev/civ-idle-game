# civ-idle-game

Браузерная экономическая idle/management-игра о развитии цивилизации: от
средневековой деревушки до планетарной империи. Игрок не кликает, а управляет:
распределяет рабочие руки, задаёт приоритеты, строит здания, следит за
потреблением, износом и исследованиями.

Целевая площадка — Яндекс.Игры, язык — только русский, десктоп-первый интерфейс,
оффлайн-прогресса нет.

> Играбельный прототип охватывает ресурсы, здания, население, экономический
> цикл, ручное сохранение одного слота и интерфейс управления по вкладкам.
> Исследования, эпохи, случайные события, деньги и война пока вне текущего
> прототипа. Актуальный статус — в [`docs/status.md`](docs/status.md).

## Статус

Снимок на 2026-12-01.

**Уже работает:**

- игровой цикл: тик 1000 мс на x1, пауза, x2/x5, fast-forward на 100 шагов;
- ресурсы: склады и бонусы складов зданий, возобновляемые природные пулы,
  порча излишков, transient-поток `BuildPower`, история баланса с лимитом,
  разбивка баланса по зданиям, фильтр закрытых ресурсов по `open`;
- распределение запросов на ресурсы по приоритетам (`ResourceManager`);
- здания: производство и потребление, рабочие по приоритетам,
  power/efficiency/level, износ и ремонт, HP и урон, очередь строительства,
  уникальность зданий, улучшение, снос;
- население: потребление еды и воды, жильё, рост и смертность,
  бунт/забастовка, гражданская война и поражение, распределение рабочих,
  политика питания 50/100/150%;
- ручное сохранение и загрузка в один слот `localStorage` (ресурсы, здания,
  население);
- UI: верхняя панель (ход, скорость, пауза, fast-forward, предупреждения,
  меню save/load/настройки/справка, журнал-заглушка), левая навигация по
  вкладкам, таблица ресурсов с раскрытием вклада зданий, карточки зданий и
  очередь строительства, панель населения;
- архитектурный каркас: EventBus, GameManager, GameLoop, Store, Bridge;
- автотесты: Vitest 4.1.12, 389 зелёных тестов в 38 файлах, включая
  валидацию контента, интеграцию bridge и component-тесты панелей.

**Осталось реализовать:**

- экран поражения, журнал событий на реальной системе событий, подсказки и
  графики баланса;
- исследования, эпохи, случайные события, деньги и войну;
- 9 слотов сохранений, автосейв, версии и миграции;
- интеграцию с Яндекс.Играми (SDK, cloud saves, лидерборды, реклама);
- E2E-тесты.

Подробная таблица по механикам, известные баги и текущие задачи —
[`docs/status.md`](docs/status.md).

## Стек

| Слой | Технологии |
|---|---|
| UI | React 19.2.4, Next.js 16.2.10 (App Router), Tailwind CSS 4, React Compiler |
| Состояние UI | Zustand 5.0.14 |
| Логика | TypeScript strict, собственный EventBus, `break_infinity.js` (`Decimal`) |
| Данные | JSON-контент в `src/data`, сохранения в `localStorage` |
| Тесты | Vitest 4.1.12, jsdom, React Testing Library, `@vitest/coverage-v8` |

## Быстрый старт

Требуется Node.js 20.9+ (LTS) и npm.

```bash
npm install
npm run dev
```

Приложение будет доступно по адресу [http://localhost:3000](http://localhost:3000).
Игровой цикл и bridge инициализируются на клиенте в
[`src/app/page.tsx`](src/app/page.tsx).

Сборка и локальный запуск production-версии:

```bash
npm run build
npm start
```

## Скрипты

| Команда | Назначение |
|---|---|
| `npm run dev` | dev-сервер Next.js, основной способ ручной проверки |
| `npm run build` | production-сборка |
| `npm start` | запуск собранного приложения |
| `npm run lint` | ESLint |
| `npm run test` | Vitest, один прогон |
| `npm run test:watch` | Vitest в watch-режиме |
| `npm run test:coverage` | Vitest с отчётом покрытия |

## Архитектура

Проект построен на трёх слоях — представление, логика и данные. Store и Bridge
не являются доменными слоями: это механизмы связи.

```mermaid
flowchart TD
    UI[UI: React components] -->|reads selectors| Store[Store: Zustand]
    UI -->|commands| Facade[GameManager and GameLoop]
    Facade -->|events| Bus[EventBus]
    Bus -->|notifies| Bridge[storeBridge]
    Bridge -->|setState| Store
    Bus --> Services[Logic systems: EconomySystem, BuildingManager, PopulationSystem, SaveManager]
    Services --> Data[Data: JSON content and localStorage saves]
```

Ключевые правила:

- `src/logic/**` не импортирует store, `GameState` и UI;
- `useGameStore.setState` вызывается только в
  [`src/integration/storeBridge.ts`](src/integration/storeBridge.ts);
- `GameLoop` и `GameManager` создаются только через `getGameLoop()` /
  `getGameManager()`, синглтоны живут на `globalThis`;
- между системами общение идёт только через `EventBus`; внутри одной системы
  менеджеры могут вызывать публичные методы друг друга;
- `EconomySystem.runTurn` фиксирует порядок фаз; менеджеры не подписываются
  на `tick` самостоятельно;
- ресурсы меняет только `ResourceManager` — остальные передают
  `ResourceRequest[]`;
- после команд UI `EconomySystem` испускает `economy:changed`, и bridge
  синхронизирует store, не ожидая тика;
- UI читает только store и отправляет команды через публичные фасады.

Основные модули:

| Модуль | Ответственность |
|---|---|
| [`src/logic/EventBus.ts`](src/logic/EventBus.ts) | `on`/`off`/`emit`, единственный канал межсистемного общения |
| [`src/logic/GameManager.ts`](src/logic/GameManager.ts) | оркестратор и фасад команд `send(event, payload)` |
| [`src/logic/GameLoop.ts`](src/logic/GameLoop.ts) | тик, скорость, пауза, fast-forward, SSR-guard |
| [`src/logic/services/Economy/EconomySystem.ts`](src/logic/services/Economy/EconomySystem.ts) | `runTurn`, порядок фаз, обработчики команд, `EconomySnapshot`, сохранение экономики |
| [`src/logic/services/Economy/ResourceSystem/`](src/logic/services/Economy/ResourceSystem) | `ResourceManager`: единственный владелец ресурсов, запросы, склады, порча, transient-потоки |
| [`src/logic/services/Economy/BuildingSystem/`](src/logic/services/Economy/BuildingSystem) | `BuildingManager`: производство, рабочие, износ, ремонт, строительство, улучшение, урон |
| [`src/logic/services/Economy/PopulationSystem/`](src/logic/services/Economy/PopulationSystem) | `PopulationSystem`: потребление, демография, бунт, гражданская война |
| [`src/logic/services/GameSave/`](src/logic/services/GameSave) | сохранения через контракт `Saveable` |
| [`src/store/gameStore.ts`](src/store/gameStore.ts) | Zustand-состояние для UI |
| [`src/integration/storeBridge.ts`](src/integration/storeBridge.ts) | EventBus → `serialize()` → store |

Команды UI: `building:build`, `building:destroy`, `building:power`,
`building:priority`, `building:maintenance`, `building:upgrade`,
`construction:cancel`, `construction:priority`, `population:foodPolicy`.

Системные события: `tick`, `speed:changed`, `economy:changed`, `saveGame`,
`loadGame`.

Подробности и инварианты — [`docs/architecture.md`](docs/architecture.md).

## Структура проекта

```text
src/
  app/            # Next.js App Router: layout, page, глобальные стили
  components/     # UI по доменам
    layout/       # TopBar: ход, скорость, меню, предупреждения
    resources/    # таблица ресурсов и раскрытие баланса по зданиям
    buildings/    # карточки зданий и очередь строительства
    population/   # панель населения и политика питания
    warnings.ts   # подписи предупреждений
  data/           # контент v1; generators.json и resources.json — легаси
  hooks/          # легаси-хуки, не используются в v1
  integration/    # storeBridge и его тесты
  logic/          # EventBus, GameLoop, GameManager, сервисы
    services/
      Economy/
        EconomySystem.ts
        ResourceSystem/   # Resource, ResourceManager
        BuildingSystem/   # Building, BuildingManager
        PopulationSystem/ # PopulationSystem
      GameSave/           # SaveManager и контракт Saveable
  shared/types/   # общие типы слоёв
  store/          # Zustand store
  test/           # setup, helpers, fixtures для тестов
docs/             # дизайн, UI, архитектура, статус, тесты, решения, баги
plans/            # дорожная карта и планы отдельных задач
```

## Документация

| Документ | О чём |
|---|---|
| [`docs/game-design_v1.md`](docs/game-design_v1.md) | правила игры, формулы, механики, схема контента — источник истины для поведения |
| [`docs/architecture.md`](docs/architecture.md) | слои, ответственность модулей, контракты, инварианты |
| [`docs/ui.md`](docs/ui.md) | внешний вид, состав панелей и поведение UI |
| [`docs/status.md`](docs/status.md) | что реализовано, что заглушка, известные расхождения |
| [`docs/testing.md`](docs/testing.md) | парадигма тестирования, уровни, границы слоёв |
| [`docs/decisions.md`](docs/decisions.md) | журнал архитектурных и геймдизайн-решений |
| [`docs/bugs.md`](docs/bugs.md) | журнал багов ручного тестирования UI |
| [`docs/security-audit.md`](docs/security-audit.md) | известные уязвимости зависимостей и план устранения |
| [`plans/mvp-roadmap.md`](plans/mvp-roadmap.md) | этапы, критерии готовности и порядок работ |
| [`AGENTS.md`](AGENTS.md) | правила работы с репозиторием для разработчиков и агентов |

Если документы противоречат друг другу, конфликт фиксируется и уточняется, а не
разрешается молча.

## Тесты

Тесты лежат рядом с кодом: `src/logic/**/*.test.ts`,
`src/integration/**/*.test.ts`, `src/components/**/*.test.tsx`,
`src/app/**/*.test.tsx`, контент — `src/data/content.test.ts`. Общая
инфраструктура — в `src/test/` (setup, helpers, fixtures). Ожидаемое поведение
берётся из дизайн-документа, а не из текущей реализации.

Снимок на 2026-12-01: 389 зелёных тестов в 38 файлах. Покрыты unit-тесты
логики, интеграция bridge и сохранений, валидация контента, component-тесты
панелей (React Testing Library, jsdom). E2E-тесты ещё не реализованы.

Новое поведение разрабатывается по TDD: тесты → красная стадия → заморозка
тестов → реализация. Замороженные тесты не меняются без явного разрешения.

```bash
npm run test
npm run test:coverage
```

Известный баг оформляется как `test.fails` с комментарием и ссылкой на
[`docs/status.md`](docs/status.md); после исправления тест становится обычным.
Уровни тестирования и TDD-границы — в [`docs/testing.md`](docs/testing.md).

## Известные проблемы

Кратко, полный список — в [`docs/status.md`](docs/status.md), раздел 9:

- сейв имеет двойную вложенность `economy.resourcesManager.resourcesManager`;
- сохранение до первого тика не учитывает бонусы складов зданий, после
  загрузки склад не восстанавливается;
- bridge идемпотентен в рамках модуля, но при HMR возможна повторная подписка;
- комментарий в `ResourceRequest` говорит «0 — самый высокий», хотя код и
  дизайн трактуют `0` как самый низкий приоритет;
- тест порчи использует `BuildPower` и после перехода на transient-поток
  проверяет сброс потока, а не порчу излишков;
- `Generator`, `generators.json`, `resources.json` и `useGameState` — легаси
  кликер-прототипа, в v1 не входят;
- известные уязвимости зависимостей (`next`, вложенный `postcss`, `sharp`,
  `baseline-browser-mapping`) — план в
  [`docs/security-audit.md`](docs/security-audit.md).

## Ближайшие шаги

1. **UI MVP.** Экран поражения, журнал событий на реальной системе событий,
   подсказки и графики баланса; доведение панелей по
   [`docs/ui.md`](docs/ui.md).
2. **Сохранения MVP.** Полное состояние игры в слоте, версия и миграции,
   устранение двойной вложенности, автосейв.
3. **Yandex SDK.** Сбор требований платформы, адаптер, lifecycle и cloud
   saves; SDK не импортируется в `src/logic/**`.
4. **После MVP.** 9 слотов и панель сохранений, исследования, эпохи, события,
   деньги и война, E2E-тесты.

## Разработка

- Одна задача — одно изменение: не смешивайте рефакторинг, фичу и тесты.
- Перед изменением кода прочитайте релевантные документы и определите слой.
- Новое поведение — по TDD: тесты, красная стадия, заморозка, реализация.
- Не добавляйте зависимости, не меняйте `src/data/*.json`, `next.config.ts`,
  `tsconfig.json` и `package.json` без запроса.
- Не переписывайте `EventBus` и не переименовывайте файлы, классы и события
  «для красоты».

Проверки перед завершением задачи:

```bash
npm run lint
npx tsc --noEmit
npm run test
npm run build
```

Полные правила — в [`AGENTS.md`](AGENTS.md).
