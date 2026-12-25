# Skills Report — Phase 0

Все 25 навыков из задания проверены: сначала локальное окружение, затем
оригинальные репозитории на GitHub (клонирование `--depth 1`, чтение
`SKILL.md`). Нативная установка (`npx skills add ...`) в песочницу не
выполнялась: инструкции прочитаны напрямую из оригинальных источников,
что прямо разрешено заданием (§03.3). Непроверенные скрипты не запускались.

## Фактически полученные источники

| Источник | Репозиторий | Коммит | Что взято |
|---|---|---|---|
| Emil Kowalski Skills | `emilkowalski/skills` | `82d613b` | 23 навыка (см. ниже) + README |
| Design Taste Frontend | `Leonxlnx/taste-skill` | `bada7b7` | `skills/taste-skill/SKILL.md` (Taste Skill **2.6**, актуальная ветка; в задании фигурировала 2.5.1 — взята совместимая актуальная, номер зафиксирован здесь) |
| Impeccable | `pbakaus/impeccable` | клон получен | принципы аудита/редизайна интерфейса |
| Hallmark | `Nutlope/hallmark` | `04977e1`, skill v2.0.0 | «anti-AI-slop» направление, одна идея на экран |

## Статус по всем 25 навыкам пользователя

### A. Design and creative direction

| Навык | Источник | Статус | Применение |
|---|---|---|---|
| Apple Design | emilkowalski/skills/apple-design | прочитан | природное движение, обратимость, отзыв на нажатие, иерархия, reduced motion |
| Design Taste Frontend | Leonxlnx/taste-skill 2.6 | прочитан | арт-дирекшн, антишаблонность, проверка результата |
| Emil Design Eng | emilkowalski/skills/emil-design-eng | прочитан | микроанимации кнопок (press scale), конкретизированные transitions вместо `all`, timing |
| Impeccable | pbakaus/impeccable | прочитан (клон) | аудит композиции/иерархии, устранение типовых AI-ошибок |
| Hallmark | Nutlope/hallmark v2.0.0 | прочитан | индивидуальное направление, одна доминирующая идея на сцену |
| Learn Taste | emilkowalski/skills/learn-taste | прочитан | правила зафиксированы в `docs/DESIGN_SYSTEM.md` / `MOTION_SYSTEM.md` |
| Ask Emil | emilkowalski/skills/ask-emil | прочитан | выбор последовательности навыков по фазам задания |
| Prototype | emilkowalski/skills/prototype | прочитан | рассмотрены Concept A/B/C (§08 задания); выбран синтез A+B |
| Pick UI Library | emilkowalski/skills/pick-ui-library | прочитан | выбран стек без фреймворка: Three.js (из исходника) + GSAP ScrollTrigger; без лишних библиотек |

### B. Motion design and animation (все — emilkowalski/skills)

| Навык | Статус | Применение |
|---|---|---|
| Animate | прочитан | новые анимации глав/появлений с осознанными кривыми |
| Animation Performance | прочитан | transform/opacity, пауза рендера вне экрана, авто-деградация качества, damping |
| Animation Vocabulary | прочитан | терминология и паттерны в `MOTION_SYSTEM.md` |
| Choreograph | прочитан | синхронизация яблока, камеры, света, текста, фона по единой шкале p∈[0,1] |
| Find Animation Opportunities | прочитан | анимации только в главах истории, reveal секций, hover/press; каталоги/формы спокойны |
| Improve Animations | прочитан | итерация после первой реализации (см. `QA_REPORT.md`) |
| Review Animations | применён как чек-лист | проверка вперёд/назад, быстрой/медленной прокрутки — см. `QA_REPORT.md` |
| Remove Animations | применён | отказано от tilt карточек, magnetic buttons, постоянного параллакса текста |

### C. Interaction and mobile

| Навык | Источник | Статус | Применение |
|---|---|---|---|
| Gestures | emilkowalski | прочитан | 3D не перехватывает касания: нет OrbitControls, осей конфликта со скроллом нет; pointer-parallax только для fine pointer и без захвата |
| Mobile Native | emilkowalski | прочитан | `svh/dvh`, safe-area, hover-guard `@media (hover:hover)`, отсутствие sticky-hover, увеличенные тач-цели |

### D. QA

| Навык | Источник | Применение |
|---|---|---|
| Break UI | emilkowalski | проверка длинных текстов/узких экранов в `QA_REPORT.md`; `text-wrap: balance/pretty` |
| Fix Layout Shift | emilkowalski | фиксированная высота пина, `aspect-ratio` у медиа, изображения с width/height, контент не зависит от загрузки 3D |

### E. Discovery

| Навык | Статус |
|---|---|
| Find Skills | выполнен: оригиналы найдены на GitHub (Emil, Taste) и через поиск репозиториев (Impeccable — pbakaus, Hallmark — Nutlope) |

### F. Conditional

| Навык | Статус | Причина |
|---|---|---|
| Ask Sonner | не применён | в проекте нет тостов/уведомлений; стек — чистый HTML/JS без React |
| Animate Expo | неприменим | нет React Native / Expo, и добавлять их в веб-сайт нельзя по заданию |
| Write Swift | неприменим | нет нативного Apple-приложения |

## Приоритет при конфликтах

Применён порядок §03.4 задания. В частности, Taste/Emil-осторожность
к scroll-анимациям не отменила прямо запрошенную пользователем
кинематографическую концепцию, но она реализована обратимо, без
scroll-hijacking и с полноценным reduced-motion fallback.
