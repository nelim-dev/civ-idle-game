# Аудит зависимостей и безопасность

> **Статус:** снимок на 2026-11-29.
> **Источник:** вывод `npm audit` после установки тестовых библиотек.
> **Назначение:** зафиксировать известные уязвимости, оценить их применимость
> к проекту и не потерять план устранения. Документ не является источником
> правил игры и не заменяет [`docs/status.md`](status.md).

## 1. Контекст проверки

Для этапа 4 (UI MVP) добавлены тестовые зависимости с точными версиями:

| Пакет | Версия | Роль |
|---|---|---|
| `@testing-library/react` | `16.3.3` | рендер компонентов и запросы |
| `@testing-library/dom` | `10.4.2` | ядро запросов, peer-зависимость RTL |
| `@testing-library/jest-dom` | `6.9.1` | DOM-матчеры для Vitest 4 |

Команда установки: `npm install --save-dev --save-exact ...`.
Установлено 22 новых пакета. `npm audit` сообщил о 4 записях:
1 `moderate`, 2 `high`, 1 `critical`.

**Ни одна из четырёх записей не относится к `@testing-library/*`.**
Все они указывают на `next`, вложенный в него `postcss`, `sharp` и
`baseline-browser-mapping`, которые уже были в проекте до установки тестовых
библиотек.

## 2. Что означает запись `npm audit`

`npm audit` не проверяет код в рантайме и не означает, что проект уже
скомпрометирован. Он сверяет установленные версии с GitHub Advisory Database
(GHSA/CVE). Каждая запись — опубликованный известный сценарий, при котором
пакет можно использовать для атаки.

Уровень `critical/high/moderate` — оценка потенциального ущерба, а не факт
эксплуатации. Применимость зависит от того, какие функции пакета реально
используются и как приложение развёрнуто.

Типы из текущего вывода:

- **RCE** — выполнение произвольного кода на сервере;
- **SSRF** — сервер делает запрос по подконтрольному атакующему адресу;
- **DoS** — отказ в обслуживании, падение или зависание;
- **XSS** — внедрение скрипта в страницу;
- **Cache poisoning / disclosure** — подмена или утечка закэшированных данных.

## 3. Текущие записи

### 3.1. `next` — critical

Диапазон уязвимости: `9.3.4-canary.0 – 16.4.4`.
Установленная версия: `16.2.10` ([`package.json`](../package.json)).

Затронутые advisories:

- `GHSA-6gpp-xcg3-4w24` — обход middleware/proxy в App Router с Turbopack;
- `GHSA-m99w-x7hq-7vfj`, `GHSA-p3m5-59mp-jv5r` — DoS в Server Actions;
- `GHSA-89xv-2m56-2m9x` — SSRF в Server Actions на кастомных серверах;
- `GHSA-68g3-v927-f742`, `GHSA-4633-3j49-mh5q` — путаница кэша ответов;
- `GHSA-4c39-4ccg-62r3` — неограниченный payload Server Action в Edge;
- `GHSA-p9j2-gv94-2wf4` — SSRF в rewrites через хост назначения;
- `GHSA-q8wf-6r8g-63ch`, `GHSA-2xp9-vwfh-vxw4`, `GHSA-2464-fhr4-w9xw`,
  `GHSA-7qx7-33qx-rqx2` — RCE/DoS в Image Optimization (SVG, AVIF);
- `GHSA-955p-x3mx-jcvp` — раскрытие внутренних Server Function endpoints;
- `GHSA-p293-qw3h-jr36` — RCE на серверах под Windows;
- `GHSA-vcvr-r3jv-pc5j` — RCE в `next/og` ImageResponse;
- `GHSA-4jqv-mc3x-m676`, `GHSA-mcj8-r9mp-w47p` — порча кэша SSG/ISR;
- `GHSA-39w2-rjm5-chcv` — утечка через MCP-эндпоинт dev-сервера;
- `GHSA-f87g-xv8r-7p7x` — обход `dynamicParams` в metadata routes;
- `GHSA-cjq9-62q9-8jv4` — SSRF в Image Optimization;
- `GHSA-673q-mjm6-r5xr`, `GHSA-vc7v-qv4w-wrv8`, `GHSA-rhh4-g77r-r9qj` —
  утечка и порча кэша `use cache`;
- `GHSA-f3mh-rxg3-f5g2` — раскрытие HttpOnly cookie в Edge runtime;
- `GHSA-pc58-hwjq-p385` — инъекция ответов при проксировании fetch.

Исправлено в `next@16.4.6`.

### 3.2. `postcss` — high

Диапазон уязвимости: `<= 8.5.22`.
Путь: `node_modules/next/node_modules/postcss` (вложенная версия Next).

Затронутые advisories:

- `GHSA-qx2v-qp2m-jg93` — XSS через неэкранированный `</style>` при stringify;
- `GHSA-6g55-p6wh-862q`, `GHSA-fxqj-rqcc-2cmp` — чтение произвольных файлов
  и неполное исправление через `sourceMappingURL`;
- `GHSA-r28c-9q8g-f849` — path traversal при автозагрузке source map.

Исправление доступно только через обновление Next.

### 3.3. `sharp` — high

Диапазон уязвимости: `<= 0.35.5-rc.1`.
Путь: опциональная зависимость Next для Image Optimization (`sharp ^0.34.5`).

Затронутые advisories:

- `GHSA-f88m-g3jw-g9cj` — CVE в libvips: `CVE-2026-33327`, `CVE-2026-33328`,
  `CVE-2026-35590`, `CVE-2026-35591`;
- `GHSA-g89c-p67h-r497`, `GHSA-2jg2-4ch7-h545` — уязвимости libheif;
- `GHSA-wq5f-xc86-pv6w` — уязвимость librsvg;
- `GHSA-rgj7-g3m4-5g8c` — сводная запись по libheif.

Исправление доступно только через обновление Next.

### 3.4. `baseline-browser-mapping` — moderate

Диапазон уязвимости: `>= 2.0.0 < 2.11.0`.
Транзитивная зависимость browserslist внутри Next.

Advisory: `GHSA-w5vr-8v7q-w6rv` — падение процесса на некорректном вводе
(DoS). Исправляется обновлением в пределах совместимого диапазона.

## 4. Применимость к проекту

На 2026-11-29 проект устроен так:

- игра клиентская: в [`src/app`](../src/app) только `layout.tsx`, `page.tsx`
  и `globals.css`;
- нет `next/image`, `next/og`, `middleware`, Server Actions и route handlers;
- `sharp` и серверная оптимизация изображений не используются;
- `postcss` обрабатывает только собственный CSS проекта на сборке;
- для Яндекс.Игр планируется статическая сборка без Node-сервера в рантайме.

Практическая оценка:

| Запись | Применимо сейчас | Комментарий |
|---|---|---|
| `next` server-side RCE/SSRF/Server Actions | Нет | соответствующие функции не используются |
| `next` cache poisoning SSG/ISR | Нет при статическом экспорте | появится при хостинге через `next start` |
| `next` dev MCP disclosure | Только локально | dev-сервер разработчика, не пользователь |
| `postcss` XSS/чтение файлов | Низкий риск | вход — собственный CSS, не пользовательский |
| `sharp` CVE | Нет | Image Optimization не используется |
| `baseline-browser-mapping` DoS | Низкий риск | этап сборки, вход не от пользователя |

Вывод: прямой угрозы для игрока в текущей конфигурации нет. Перед публичным
релизом обновление Next обязательно.

## 5. План устранения

1. **Отдельная задача:** обновить `next` с `16.2.10` до `16.4.6` (патч в
   пределах мажорной 16.x), затем прогнать `npm run lint`, `npx tsc --noEmit`,
   `npm run test`, `npm run build`.
2. **Не запускать** `npm audit fix --force` вслепую: он изменит Next вне
   зафиксированного диапазона и может сломать сборку.
3. При необходимости — `npm audit fix` без `--force` для
   `baseline-browser-mapping`, с проверкой diff `package-lock.json`.
4. Зафиксировать `output: "export"` для статической сборки на этапе 6
   (Яндекс.Игры), чтобы серверные векторы не существовали в рантайме.
5. После обновления перепроверить `npm audit` и обновить этот документ.

## 6. Как перепроверить

```text
npm audit
npm audit --omit=dev
npm audit signatures
npm ls next postcss sharp baseline-browser-mapping
```

- `npm audit` — известные уязвимости всего дерева;
- `npm audit --omit=dev` — только то, что попадает в продакшн;
- `npm audit signatures` — подписи реестра и provenance, не уязвимости;
- `npm ls` — фактические установленные версии и источники зависимостей.

## 7. Журнал

| Дата | Событие |
|---|---|
| 2026-11-29 | Создан документ после установки тестовых библиотек этапа 4. Зафиксированы 4 записи `npm audit`: `next` (critical), `postcss` (high), `sharp` (high), `baseline-browser-mapping` (moderate). Новых уязвимостей тестовые пакеты не добавили. |
