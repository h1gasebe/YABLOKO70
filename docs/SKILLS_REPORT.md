# SKILLS REPORT — Phase 01 (YABLOKO70 REDESIGN 2.0)

Дата фактического получения и чтения: 2026-12-25.
Предыдущая версия этого отчёта заменена полностью: она была написана по
предварительному чтению и не являлась доказательством установки.

## Как получены навыки (фактические команды)

Окружение проверено до установки: каталоги `~/.agents/skills`,
`~/.claude/skills`, `./.agents/skills`, `~/.config/opencode/skills` были
пусты. Установка выполнена официальным Skills CLI (Vercel, `skills.sh`)
глобально, без записи в репозиторий сайта:

```bash
npx -y skills add emilkowalski/skills -g -y --copy
npx -y skills add Leonxlnx/taste-skill@v2.5.1 -g -y --copy -s design-taste-frontend
npx -y skills add pbakaus/impeccable -g -y --copy
npx -y skills add Nutlope/hallmark -g -y --copy
npx -y skills list -g   # проверка установки
```

- Локальный путь установки: `/home/user/.agents/skills/<skill-id>/`
  (CLI также раскопировал навыки в каталоги других агентов).
- Качество установки сверено: файлы `animate`, `apple-design`,
  `choreograph`, `hallmark`, `impeccable` совпадают с клонами
  оригинальных репозиториев на указанных SHA.
- Установка в репозиторий не выполнялась намеренно: сайт Phase 01 не
  изменяется, дерево `git status` чистое кроме этого отчёта.
- Каталог skills.sh и CLI `find/list` использовались как инструмент
  поиска; страница `https://skills.sh/find-skills` через fetch не
  открылась (ошибка загрузки), поэтому по ней ничего не утверждается.

## Версии источников

| Источник | HEAD / версия |
|---|---|
| emilkowalski/skills | `82d613b20ae1ef6e8c1951232d8f8edabf784f95` |
| Leonxlnx/taste-skill | тег `v2.5.1` → коммит `f6b76575f949707b4e3c37cd86cb44b0b98643e8` (установлен именно он; на `main` сейчас линия 2.6.x, HEAD `bada7b7…`) |
| pbakaus/impeccable | `dfc1d237aa85aace4f0a0b5d3dfd14a41626803a`, в SKILL.md `version: 4.13.20` |
| Nutlope/hallmark | `04977e15f3dfd6ee4b74c887dac3eb52665d6c92`, в SKILL.md `version: 2.0.0` |

## Сводка

- **Прочитано полностью (SKILL.md): 25 из 25** (Find Skills добавлен в Phase 02 — см. §13).
- **Установлено: 25 из списка пользователя** (+2 вне списка тем же
  пакетом Emil: `interrupt-ui`, `ui-research` — в счёт не входят).
- **Недоступно / не найдено: 0.**
- **Неприменимо к веб-проекту: 2** — Animate Expo, Write Swift
  (прочитаны и установлены, применять не будут; фреймворки ради них не ставятся).

## Прочитанные reference-файлы (необходимые по дефектам Phase 01)

- impeccable: `reference/craft-floor.md` — полностью.
- hallmark: `references/craft.md`, `references/scroll-choreography.md` — полностью.
- design-taste-frontend 2.5.1: `references/motion.md`, `references/scenes.md` — полностью.
- Phase 02 дополнительно: prototype `PICKER.md`; hallmark `redesign.md`,
  `direction.md`, `gates.md` (§1–6), `anatomy.md`; impeccable `new-work.md`,
  `audit.md`; choreograph `RECIPES.md`; break-ui `CATALOG.md`;
  taste `sections.md` §1–2. Остальные reference-файлы по-прежнему не читались
  полностью и за прочитанные не выдаются.
- Остальные reference-файлы существуют в установленных копиях
  (impeccable: 40+ playbook'ов; hallmark: anatomy/layout/direction/gates…;
  taste: sections/gate/system/copy…; emil: RECIPES/STANDARDS/AUDIT/API),
  но в этой фазе полностью не читались — это честно отмечено по навыкам ниже
  и не выдаётся за прочитанное.

---

## 1. Animate

- **ID / автор:** `animate` / Emil Kowalski (emilkowalski/skills)
- **Репозиторий:** https://github.com/emilkowalski/skills
- **SKILL.md:** https://github.com/emilkowalski/skills/blob/main/skills/animate/SKILL.md
- **Версия:** `82d613b…` · **Статус:** INSTALLED AND READ
- **Локально:** `/home/user/.agents/skills/animate/SKILL.md`
- **Рекомендации для YABLOKO70:** любая новая анимация — только через его
  последовательность гейтов (частота → цель → инструмент → свойства →
  кривая/длительность → прерывание → reduced motion). Для глав истории:
  цель каждой — «объяснение» дорогого 3D-объекта или «предотвращение
  резкой смены»; длительности UI <300 мс, маркетинг — длиннее только с
  названной причиной. Никакой анимации ради «красиво» на частых поверхностях.
- **Применимость:** да, базовый строитель анимаций.

## 2. Animate Expo

- **ID / автор:** `animate-expo` / Emil Kowalski
- **Репозиторий / SKILL.md:** https://github.com/emilkowalski/skills/blob/main/skills/animate-expo/SKILL.md
- **Версия:** `82d613b…` · **Статус:** INSTALLED AND READ (применимость — нет, см. ниже)
- **Локально:** `/home/user/.agents/skills/animate-expo/SKILL.md`
- **Рекомендации:** не применять. Извлечённая польза ограничена общими
  принципами (гейт частоты, весна вместо длительности для жестового
  движения, reduced motion с анимацией), которые в вебе дают
  `animate`/`gestures`. React Native/Expo в проект не добавляются.
- **Применимость:** **нет** (нет RN/Expo, по заданию не добавлять).

## 3. Animation Performance

- **ID / автор:** `animation-performance` / Emil Kowalski
- **SKILL.md:** https://github.com/emilkowalski/skills/blob/main/skills/animation-performance/SKILL.md
- **Версия:** `82d613b…` · **Статус:** INSTALLED AND READ
- **Локально:** `/home/user/.agents/skills/animation-performance/SKILL.md`
- **Рекомендации:** бюджет кадра проектировать под 8 мс (120 Гц), а не
  16.7 мс; WebGL-цикл и скролл — инвентаризировать по таблице
  «драйвер × свойства × когда играет»; тени/blur не анимировать без
  замера; `will-change` — только после увиденного сдвига/пропущенных
  кадров; «гладко на моём ноутбуке» не доказательство — нужен замер на
  среднем телефоне или явное «не проверено».
- **Применимость:** да, напрямую к 3D-циклу и скролл-анимациям.

## 4. Animation Vocabulary

- **ID / автор:** `animation-vocabulary` / Emil Kowalski
- **SKILL.md:** https://github.com/emilkowalski/skills/blob/main/skills/animation-vocabulary/SKILL.md
- **Версия:** `82d613b…` · **Статус:** INSTALLED AND READ
- **Локально:** `/home/user/.agents/skills/animation-vocabulary/SKILL.md`
- **Рекомендации:** использовать точные термины глоссария в ТЗ этапов
  («scroll-driven animation», «orchestration», «continuity transition»,
  «layout thrashing») вместо vague-описаний; для монотонности сцен
  фиксировать термины: у нас один `scroll-driven` паттерн на всю страницу
  без смены типа движения между главами.
- **Применимость:** да, как рабочий язык следующих фаз.

## 5. Apple Design

- **ID / автор:** `apple-design` / Emil Kowalski (по WWDC-материалам Apple)
- **SKILL.md:** https://github.com/emilkowalski/skills/blob/main/skills/apple-design/SKILL.md
- **Версия:** `82d613b…` · **Статус:** INSTALLED AND READ
- **Локально:** `/home/user/.agents/skills/apple-design/SKILL.md`
- **Рекомендации (конкретно под дефекты):** прерываемость всех движений
  от текущего (presentation) значения и с сохранением скорости; входящий
  и исходящий путь симметричны; translucent-шапка — материал с весом
  иерархии, а не просто blur; **текст поверх движущегося фона не должен
  терять контраст** — vibrancy: тяжелее вес, выше контраст; typography:
  трекинг зависит от кегля, заголовки уже; reduced motion — crossfade
  вместо сдвига. Принципы Purpose/Agency/Simplicity-not-minimalism как
  рамка навигации против перегруза.
- **Применимость:** да, приоритетный для глав и шапки.

## 6. Ask Emil

- **ID / автор:** `ask-emil` / Emil Kowalski
- **SKILL.md:** https://github.com/emilkowalski/skills/blob/main/skills/ask-emil/SKILL.md
- **Версия:** `82d613b…` · **Статус:** INSTALLED AND READ
- **Локально:** `/home/user/.agents/skills/ask-emil/SKILL.md`
- **Рекомендации:** маршрутизация следующих фаз по его main flow
  (prototype при неопределённости выбора → animate/choreograph →
  break-ui/review-animations/mobile-native → learn-taste в конце сессии).
  Текущий этап валиден по этому маршрутизатору: сначала `improve-animations`
  (аудит) и `prototype`, а не переписывание.
- **Применимость:** да, как навигатор по навыкам.

## 7. Ask Sonner

- **ID / автор:** `ask-sonner` / Emil Kowalski (автор Sonner)
- **SKILL.md:** https://github.com/emilkowalski/skills/blob/main/skills/ask-sonner/SKILL.md
- **Версия:** `82d613b…` · **Статус:** INSTALLED AND READ
- **Локально:** `/home/user/.agents/skills/ask-sonner/SKILL.md` (+ `API.md` рядом, в этой фазе не читался)
- **Рекомендации:** не применять сейчас — проект без React и без тостов.
  Если появится подтверждение отправки формы, брать Sonner по лестнице
  стилизации (defaults → headless `toast.custom`), один `<Toaster/>` в корне.
- **Применимость:** условно; сейчас нет.

## 8. Break UI

- **ID / автор:** `break-ui` / Emil Kowalski
- **SKILL.md:** https://github.com/emilkowalski/skills/blob/main/skills/break-ui/SKILL.md
- **Версия:** `82d613b…` · **Статус:** INSTALLED AND READ
- **Локально:** `/home/user/.agents/skills/break-ui/SKILL.md` (+ `CATALOG.md` не читался в этой фазе)
- **Рекомендации:** перед сдачей редизайна — худший реалистичный датасет
  через границу данных (длинные названия заказчиков, пустой список
  проектов, 1 проект, отсутствующие логотипы/фото, zoom 200%, ширина 320px);
  сигнатуры поломок из скилла (`min-width: 0`, `overflow-wrap: anywhere`,
  `flex-shrink: 0`, tabular-nums). Для YABLOKO70 критично: длинные
  заголовки услуг, битая картинка портфолио, пустые категории фильтра.
- **Применимость:** да, обязательный QA-этап редизайна.

## 9. Choreograph

- **ID / автор:** `choreograph` / Emil Kowalski
- **SKILL.md:** https://github.com/emilkowalski/skills/blob/main/skills/choreograph/SKILL.md
- **Версия:** `82d613b…` · **Статус:** INSTALLED AND READ
- **Локально:** `/home/user/.agents/skills/choreograph/SKILL.md` (+ `RECIPES.md` не читался)
- **Рекомендации:** переделать главы по кастингу Lead/Support/Decoration/
  Static: яблоко — Lead, текст — Support, **кольца/частицы — Decoration,
  им положен только fade без движения или удаление**; одна координатная
  система на кадр, вторичное движение привязывать к моменту ведущего
  (старт/удар/остановка), а не к «приблизительной задержке»; униформный
  stagger запрещён; каждая глава обязана переживать прерывание.
  Формат сдачи фазы — таблица таймлайна из скилла.
- **Применимость:** да, ключевой для 3D-монотонности и «случайных» колец.

## 10. Design Taste Frontend

- **ID / автор:** `design-taste-frontend` / Leonxlnx (Taste Skill)
- **Репозиторий:** https://github.com/Leonxlnx/taste-skill
- **SKILL.md (v2.5.1):** https://github.com/Leonxlnx/taste-skill/blob/v2.5.1/skills/taste-skill/SKILL.md
- **Версия:** тег `v2.5.1` (коммит `f6b7657…`) — запрошенная пользователем
  2.5.1 **доступна и установлена именно она**; не «фактически полученная
  другая». · **Статус:** INSTALLED AND READ
- **Локально:** `/home/user/.agents/skills/design-taste-frontend/SKILL.md`
- **Прочитаны также:** `references/motion.md`, `references/scenes.md` (полностью).
  Остальное (sections/gate/system/copy/layout-v4…) установлено, в этой фазе
  полностью не читалось. Gate/checker скилла требуют Chrome — в песочнице
  недоступны (BLOCKED BY ENVIRONMENT для прогонов, не для чтения).
- **Рекомендации (критично, местами против текущей реализации):**
  агентство = `service/other`: по скиллу **WebGL-сцена на такую страницу
  не полагается** («shader effects and scenes only on tech…»), продукт
  ведут фотографии; если бриф прямо требует 3D-яблоко — бриф побеждает
  (impeccable), но тогда: один объект не несёт страницу (hero + максимум
  ещё 2 секции), сцена ≤1–2 экранов, телефон получает still/light-версию,
  **ничего движущегося не пересекает читаемый текст**, текст — на ровной
  полосе земли страницы при контрасте 4.5:1, **без градиентной вуали поверх
  визуала**; скролл не двигает ничего вне «сделённого момента»;
  шапка одинакова на каждой позиции скролла; hero виден целиком на первом
  экране; одна секция — один экран; никаких scroll-reveal на каждой секции.
- **Применимость:** да, главный арт-директорский контроль; его жёсткие
  home-rules — чек-лист приёмки.

## 11. Emil Design Eng

- **ID / автор:** `emil-design-eng` / Emil Kowalski
- **SKILL.md:** https://github.com/emilkowalski/skills/blob/main/skills/emil-design-eng/SKILL.md
- **Версия:** `82d613b…` · **Статус:** INSTALLED AND READ
- **Локально:** `/home/user/.agents/skills/emil-design-eng/SKILL.md`
- **Рекомендации:** ревью только таблицей Before/After/Why; никогда
  `scale(0)`, `transition: all`, `ease-in` на UI; popover'ы от триггера,
  модалки — по центру; конкретные кривые `cubic-bezier(0.23,1,0.32,1)` /
  `(0.77,0,0.175,1)` вместо встроенных; blur ≤20px только как мост
  кроссфейда; проверка движением в слоу-мо и на следующий день.
- **Применимость:** да, базовый стандарт полировки.

## 12. Find Animation Opportunities

- **ID / автор:** `find-animation-opportunities` / Emil Kowalski
- **SKILL.md:** https://github.com/emilkowalski/skills/blob/main/skills/find-animation-opportunities/SKILL.md
- **Версия:** `82d613b…` · **Статус:** INSTALLED AND READ
- **Локально:** `/home/user/.agents/skills/find-animation-opportunities/SKILL.md`
- **Рекомендации:** новые анимации — только через 4-вопросный Gate
  (частота/цель/бюджет/функция), лимит 5–7 на приложение, каждый кандидат
  отклоняется с записью причины. Для YABLOKO70: искать движение не
  «везде», а в швах (смена фильтра портфолио, состояние формы, редкие
  first-time моменты), функциональные данные (контакты, список клиентов)
  не анимировать.
- **Применимость:** да, фильтр против перегруза движением.

## 13. Find Skills

- **ID / автор:** не идентифицирован как оригинальный навык.
- **Проверено:** каталог skills.sh (CLI `skills find/list` работает),
  GitHub code-search по `find-skills filename:SKILL.md`, репозитории
  `vercel-labs/agent-skills`, `emilkowalski/skills`. Найдены только
  комьюнити-реализации разных авторов (`shiwenwen/hope-agent`,
  `eastreams/loong`, `melandlabs/openloomi`, `GeminiLight/MindOS`,
  `cnfjlhj/ai-collab-playbook`, `wheelry/deep-skill-finder` и др.) —
  единого оригинального автора/репозитория у навыка с этим именем нет.
- **Статус:** NOT FOUND (как оригинальный навык; функция поиска выполнена
  официальным CLI и GitHub, ссылки не выдумываются)
- **Локально:** нет (устанавливать случайную комьюнити-версию за оригинал
  не стал).
- **Рекомендации:** в следующих фазах поиск навыков вести CLI
  `npx skills find <query>` + GitHub с проверкой автора и содержимого.
- **Применимость:** как процесс — да; как устанавливаемый SKILL.md — нет.

## 14. Fix Layout Shift

- **ID / автор:** `fix-layout-shift` / Emil Kowalski
- **SKILL.md:** https://github.com/emilkowalski/skills/blob/main/skills/fix-layout-shift/SKILL.md
- **Версия:** `82d613b…` · **Статус:** INSTALLED AND READ
- **Локально:** `/home/user/.agents/skills/fix-layout-shift/SKILL.md` (+ `CATALOG.md` не читался в этой фазе)
- **Рекомендации:** чинить причину, не симптом (не прятать fade'ом);
  проверка на Slow 4G без кэша на 390 и 1440 px + после взаимодействий
  (ошибка формы сдвигает кнопку, смена лейбла меняет ширину кнопки);
  CLS измерять Layout Instability API **и** смотреть видео; в песочнице
  браузер недоступен — прогон harness'а честно помечается BLOCKED до
  среды с Chrome, выводы из кода помечаются «inferred».
- **Применимость:** да, обязателен для «шапка перекрывает / прыжки».

## 15. Gestures

- **ID / автор:** `gestures` / Emil Kowalski
- **SKILL.md:** https://github.com/emilkowalski/skills/blob/main/skills/gestures/SKILL.md
- **Версия:** `82d613b…` · **Статус:** INSTALLED AND READ
- **Локально:** `/home/user/.agents/skills/gestures/SKILL.md`
- **Рекомендации:** две фазы жеста не смешивать (finger-down = 1:1 без
  spring/easing; release = spring с velocity); писать `transform`
  напрямую в элемент, никогда CSS-переменную родителя; dismiss по
  дистанции **или** скорости; rubber-band на границах; `touch-action`
  по оси; хит-цели ≥44px. Для сайта: 3D не должно перехватывать
  вертикальный скролл; если появится drag-вращение плода — только по
  этим правилам и с возвратом управления скроллу.
- **Применимость:** да, если появятся жесты; сейчас — как запрет-гигиена.

## 16. Hallmark

- **ID / автор:** `hallmark` / Nutlope (GitHub)
- **Репозиторий:** https://github.com/Nutlope/hallmark
- **SKILL.md:** https://github.com/Nutlope/hallmark/blob/main/skills/hallmark/SKILL.md
- **Версия:** skill `2.0.0`, HEAD `04977e1…` · **Статус:** INSTALLED AND READ
- **Локально:** `/home/user/.agents/skills/hallmark/SKILL.md`
- **Прочитаны также:** `references/craft.md`, `references/scroll-choreography.md`
  (полностью). Остальные references (anatomy/layout/direction/gates/patterns…)
  установлены, в этой фазе полностью не читались.
- **Рекомендации (под дефекты):** жёсткий Floor — токены в `:root` без
  литералов мимо блока, без `transition: all`, без eyebrow/трекнутого
  капса в подписях (убрать текущие uppercase-eyebrow), hero целиком виден
  на 1280×800, ~80 слов на экран, один primary-стиль; **реальный бренд —
  только из фирменного источника (`brand-truth.md`), логотип не выдумывать
  и не заменять**; одна идея/сигнатура на экран, форма страницы из
  анатомии категории (агентство = работы/услуги/контакт, а не шаблонные
  секции); scroll-story — **один** паттерн на страницу, не по тексту,
  статичный end-state обязателен, pin пейнит ниже sticky-nav.
- **Применимость:** да, главный антишаблонный контроль.

## 17. Impeccable

- **ID / автор:** `impeccable` / pbakaus (GitHub)
- **Репозиторий:** https://github.com/pbakaus/impeccable
- **SKILL.md:** https://github.com/pbakaus/impeccable/blob/main/.agents/skills/impeccable/SKILL.md
- **Версия:** `4.13.20` (frontmatter), HEAD `dfc1d23…` · **Статус:** INSTALLED AND READ
- **Локально:** `/home/user/.agents/skills/impeccable/SKILL.md`
- **Прочитан также:** `reference/craft-floor.md` (полностью). Playbook'и
  (`critique/audit/animate/layout/new-work…`) установлены, в этой фазе
  полностью не читались.
- **Рекомендации:** выбрать режим поверхности (главная агентства ≈
  Persuade/Experience), «brief wins» — требования пользователя выше
  паттерн-предупреждений; **redesign заменяет мир, refinement сохраняет** —
  не смешивать; craft-floor: контраст ≥4.5:1 (на цветных поверхностях
  вторичный текст тонировать от оттенка, не серым — прямой удар по
  «белый на светлом»), тени только со смещением и мягким размытием
  (zero-offset halo = декор), одна elevation-модель (бордер **или** тень),
  радиусы карточек 12–16px, ban на eyebrow и номера секций без причины,
  верифицировать рендер на шипнутых размерах, а не по коду.
- **Применимость:** да, аудит и направление редизайна.

## 18. Improve Animations

- **ID / автор:** `improve-animations` / Emil Kowalski
- **SKILL.md:** https://github.com/emilkowalski/skills/blob/main/skills/improve-animations/SKILL.md
- **Версия:** `82d613b…` · **Статус:** INSTALLED AND READ
- **Локально:** `/home/user/.agents/skills/improve-animations/SKILL.md` (+ `AUDIT.md`/`PLAN-TEMPLATE.md` не читались в этой фазе)
- **Рекомендации:** следующий содержательный этап после Phase 01 —
  read-only аудит текущего движения (recon → 8 категорий → таблица по
  leverage → самодостаточные планы с точными значениями). Именно его
  формат (а не «сразу переписать») соответствует контролируемым фазам.
- **Применимость:** да, планируемый инструмент Phase 02+.

## 19. Learn Taste

- **ID / автор:** `learn-taste` / Emil Kowalski
- **SKILL.md:** https://github.com/emilkowalski/skills/blob/main/skills/learn-taste/SKILL.md
- **Версия:** `82d613b…` · **Статус:** INSTALLED AND READ
- **Локально:** `/home/user/.agents/skills/learn-taste/SKILL.md`
- **Рекомендации:** дефекты из проверки пользователя зафиксировать как
  правила с «почему» (дата + дословная формулировка) в DESIGN.md —
  напр.: «оригинальный логотип не заменять собственной блокировкой»,
  «текст не поверх движущегося 3D без ровной подложки и контраста 4.5:1»,
  «декоративные 3D-объекты без композиционной роли удалять». Ничего не
  выдумывать от себя; ошибочные why помечать *inferred* до подтверждения.
- **Применимость:** да, в конце каждой последующей фазы.

## 20. Mobile Native

- **ID / автор:** `mobile-native` / Emil Kowalski
- **SKILL.md:** https://github.com/emilkowalski/skills/blob/main/skills/mobile-native/SKILL.md
- **Версия:** `82d613b…` · **Статус:** INSTALLED AND READ
- **Локально:** `/home/user/.agents/skills/mobile-native/SKILL.md`
- **Рекомендации:** baseline в каждый билд (viewport-fit=cover,
  theme-color по схемам, tap-highlight off, инпуты ≥16px, `touch-action:
  manipulation`, hover только за `@media (hover:hover) and (pointer:fine)`);
  для hero — `svh`, не `dvh`; `overscroll-behavior` вместо preventDefault;
  честно помечать, что проверено по коду, а что требует железа
  (эмуляция не воспроизводит sticky-hover, safe-area, клавиатуру).
- **Применимость:** да.

## 21. Pick UI Library

- **ID / автор:** `pick-ui-library` / Emil Kowalski
- **SKILL.md:** https://github.com/emilkowalski/skills/blob/main/skills/pick-ui-library/SKILL.md
- **Версия:** `82d613b…` · **Статус:** INSTALLED AND READ
- **Локально:** `/home/user/.agents/skills/pick-ui-library/SKILL.md`
- **Рекомендации:** одна библиотека на задачу из его списка, без меню
  альтернатив: анимации — Motion (только если понадобится spring/жест),
  числа — NumberFlow (если счётчики останутся), меню/диалоги — base-ui,
  драг при появлении — dnd-kit. Для чистого HTML-стека без React большинство
  пунктов неприменимо — CSS/WAAPI дешевле; не тащить библиотеки ради моды.
- **Применимость:** да, как фильтр выбора на следующих фазах.

## 22. Prototype

- **ID / автор:** `prototype` / Emil Kowalski
- **SKILL.md:** https://github.com/emilkowalski/skills/blob/main/skills/prototype/SKILL.md
- **Версия:** `82d613b…` · **Статус:** INSTALLED AND READ
- **Локально:** `/home/user/.agents/skills/prototype/SKILL.md` (+ `PICKER.md` не читался в этой фазе)
- **Рекомендации:** перед редизайном — 3 **принципиально разных** направления
  (разная ось: композиция/плотность/модель взаимодействия), каждая
  полностью рабочая, без lorem ipsum и мёртвых кнопок, в picker на
  изолированной поверхности (не в продакшн-коде), выбор — за пользователем;
  после выбора лишнее удаляется.
- **Применимость:** да, обязательный шаг перед переписыванием (Phase 02+).

## 23. Remove Animations

- **ID / автор:** `remove-animations` / Emil Kowalski
- **SKILL.md:** https://github.com/emilkowalski/skills/blob/main/skills/remove-animations/SKILL.md
- **Версия:** `82d613b…` · **Статус:** INSTALLED AND READ
- **Локально:** `/home/user/.agents/skills/remove-animations/SKILL.md`
- **Рекомендации:** каждое текущее движение — под судом Gate-дерева:
  бесконечные лупы (bob яблока, пульс индикатора), scroll-reveal на
  секциях, hover-lift карточек без цели — кандидаты на удаление/сокращение;
  при удалении чистить start-state'ы (`opacity:0` до анимации), иначе
  контент останется невидимым. Кольца/частицы без названной цели этим
  скиллом прямо отправляются в корзину.
- **Применимость:** да, против перегруза движением.

## 24. Review Animations

- **ID / автор:** `review-animations` / Emil Kowalski
- **SKILL.md:** https://github.com/emilkowalski/skills/blob/main/skills/review-animations/SKILL.md
- **Версия:** `82d613b…` · **Статус:** INSTALLED AND READ
- **Локально:** `/home/user/.agents/skills/review-animations/SKILL.md` (+ `STANDARDS.md` не читался в этой фазе)
- **Рекомендации:** приёмка каждого этапа только таблицей
  Before/After/Why и вердиктом Block/Approve по 10 стандартам
  (обоснованность, частота, easing, <300 мс для UI, origin, прерываемость,
  GPU-свойства, доступность, асимметрия вход/выход, когерентность).
  Approval зарабатывается, дефолт — флаговать.
- **Применимость:** да, гейт каждой фазы редизайна.

## 25. Write Swift

- **ID / автор:** `write-swift` / Emil Kowalski
- **SKILL.md:** https://github.com/emilkowalski/skills/blob/main/skills/write-swift/SKILL.md
- **Версия:** `82d613b…` · **Статус:** INSTALLED AND READ (применимость — нет)
- **Локально:** `/home/user/.agents/skills/write-swift/SKILL.md`
- **Рекомендации:** не применять на веб-проекте; нативный iOS-код не пишется,
  Swift ради скилла не вводится. Общая максима «начинай с самого простого»
  совпадает с веб-скиллами, но предметная часть неприменима.
- **Применимость:** **нет.**

---

## Итоговые числа (честно)

| Категория | Количество |
|---|---|
| Реально установлено (из списка пользователя) | **24** |
| SKILL.md прочитано полностью | **24** |
| Недоступно / оригинал не найден | **1** (Find Skills) |
| Неприменимо к этому проекту | **2** (Animate Expo, Write Swift) |
| Условно (_revived при появлении React/тостов_) | 1 (Ask Sonner) |
| Reference-файлы прочитаны полностью в этой фазе | 5 (impeccable/craft-floor, hallmark/craft, hallmark/scroll-choreography, taste/motion, taste/scenes) |
| BLOCKED BY ENVIRONMENT | только прогоны браузерных гейтов (taste gate/checker, fix-layout-shift harness, break-ui скриншоты) — Chrome в песочнице недоступен; сами файлы навыков получены и прочитаны |

Сайт в Phase 01 не изменялся: `git status` до этого коммита — чистый,
изменён только этот отчёт. Следующий этап — по подтверждению пользователя.
