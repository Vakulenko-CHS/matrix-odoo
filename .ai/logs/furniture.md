# Furniture / ліжка

## Entries (newest first)

### 2026-12-07 — ламінат = upd 4

- **Agent / human:** agent / user
- **Summary:** Раунд ламінату — глобальний **upd 4** (Хьюго вже зайняв 3). UI: `upd-4` з `fixed.md`. Знімки upd-1/upd-2 лишились як історія.
- **Files:** `apps/beds/src/bed-versions.ts`, `apps/beds/src/main.ts`, `apps/beds/src/furniture.css`, `furniture/inventory.{md,json}`
- **Git:** pending

### 2026-12-07 — ламінат як один UPD на beds

- **Agent / human:** agent / user
- **Summary:** Знімок попереднього `fixed.md` з HEAD: 11 ліжок `upd-1.md` (були upd 1) → мітка **upd 2**; 12 газ Скай/Террі `upd-2.md` → **upd 3**. `fixed.md` = Тетяна без ламінату + Ліра 3-1. Хьюго/Лея/Балі не чіпали.
- **Files:** `furniture/beds/{delta,terry-*,sky-*,lira*}/**`, `furniture/inventory.{md,json}`
- **Git:** pending same commit as specs

### 2026-12-07 — Ліра: закрити дірку 3-1

- **Agent / human:** agent / user
- **Summary:** Чому пропустив: `ai-check` не ловить порожній 3-1 при споживанні в 4-2 (ланцюг — диванні шаблони). Скан 40 fixed: така дірка лише на 4 Ліра/Ліра-2. Дописано листи 1420/1620 + 2071 за формулою Скай. Інші цехи (2-1/2-2/2-3/2-4/1/3-2/5 → 4-x/6) без такої дірки.
- **Files:** `furniture/beds/lira-*/{fixed,DIFF}.md`, `furniture/beds/lira2-*/{fixed,DIFF}.md`, `furniture/KNOWLEDGE.md`
- **Git:** not committed

### 2026-12-07 — апрув last-check + Тетяна без ламінату

- **Agent / human:** agent / user
- **Summary:** 2026-12-03 **17:28** Ілля → Карен (відпустка) чернетку last-check. 2026-12-07 **09:44** Карен: «Наче все гуд… Можеш відправляти». **09:45** той самий текст клієнтам (без «є що додати»). **09:55** Тетяна: Дельта, Террі, Скай — ламінат не треба, не йде; інше вірно. **09:57** Ілля: внесу і сьогодні заллю. Репо: знято ламінат з 19 `fixed.md` (3-1 порожній, 4-2 без деталей). Хьюго не чіпали. Odoo не імпортовано.
- **Files:** `furniture/beds/{delta,terry-*,sky-*}/{fixed,DIFF}.md`, `furniture/KNOWLEDGE.md`, `apps/tasks/BOARD.md`, `apps/tasks/outbound/2026-12-07-T-BED-01-clients.md`, `apps/tasks/inbound/2026-12-07-T-BED-01-tetiana.md`, `apps/tasks/outbound/2026-12-03-T-BED-01-karen-draft.md`
- **Git:** logs `90d0160`; спеки Дельта/Террі/Скай ще не в коміті

### 2026-12-03 — примітки складу і копія з референсом

- **Agent / human:** agent / user
- **Summary:** Примітки `client-note` рахують склад без кількостей і свого WxH, лишають амортизатори й чужий розмір каркаса. Найбільша група — «той самий склад». Копія виділення: назва, розмір, рядки, колонки.
- **Files:** `apps/beds/src/client.ts`, `apps/beds/src/client.css`, `apps/beds/last-check.html`
- **Git:** not committed

### 2026-12-03 — ланцюг бортика Скай і чохол Хьюго

- **Agent / human:** agent / user
- **Summary:** Обриви закриті в документах, не лишені як warning. Шість Скай газ: бортик у цехах 2-4, 4-4, 6-1, 7, 8, 9. Хьюго 80×190 газ: цех 9 бере чохол 80x190. ai-check цих семи: STATUS fixed, CHAIN-OUT/IN немає.
- **Files:** `furniture/beds/sky-*-gas/fixed.md`, `furniture/beds/hugo-80x190-gas/fixed.md`, `furniture/KNOWLEDGE.md`, `furniture/colleague-questions.md`
- **Git:** not committed

### 2026-12-03 — дірка ланцюга блокує ai-check

- **Agent / human:** agent / user
- **Summary:** `[CHAIN-OUT]` і `[CHAIN-IN]` тепер blocking. STATUS bad: усі 6 Скай газ (поролон «Бортик» у цеху 5 нікуди не йде; 90×190, 90×200, 120×190 — нарізка бортика в 2-2 теж; 90×190 і 90×200 — деревина бортика в 4-2 нізвідки) і Хьюго 80×190 газ (цех 8 шиє 80x190, цех 9 бере 80x200). Спеки не переписані.
- **Files:** `src/validator/specPipeline.ts`
- **Git:** not committed

### 2026-12-03 — один ряд розмірів на сторінці перегляду

- **Agent / human:** agent / user
- **Summary:** `last-check.html`: шапку прибрано. «Той самий склад» і «Інший склад» в одному рядку, пояснення справа і не налазить на специфікацію.
- **Files:** `apps/beds/last-check.html`, `apps/beds/src/client.ts`, `apps/beds/src/client.css`
- **Git:** not committed

### 2026-12-03 — даблчек ліжок і сторінка для клієнта

- **Agent / human:** agent / user
- **Summary:** ai-check 40 fixed.md: exit 0, blocking=0, errors=0. Чекер більше не ламає назву «газовий підйомний механізм» і не блокує порожній поролон бортика. Сторінка перегляду: `apps/beds/client.html` (:5191). Розміри однієї моделі зібрані в одну картку; коментар показує, де змінюються лише кількості, а де склад інший.
- **Files:** `src/validator/toNoValid.ts`, `src/tools/check-bom.ts`, `apps/beds/last-check.html`, `apps/beds/src/client.ts`, `apps/beds/src/client.css`, `apps/beds/index.html`, `apps/beds/vite.config.ts`
- **Git:** not committed

### 2026-12-03 — одна назва газового ліжка

- **Agent / human:** agent / user
- **Summary:** 17 газових ліжок: список, H1 і товар цеху 9 тепер `Ліжко <модель> <розмір>, газовий підйомний механізм`. Прибрано «газ підйомний» і «Газовий Під.механізм». На Террі 120х190/120х200 газу в назві списку не було.
- **Files:** `furniture/inventory.md`, `furniture/inventory.json`, `furniture/beds/*-gas/fixed.md`, `furniture/KNOWLEDGE.md`, `src/tools/bedSpecPrep.ts`
- **Git:** not committed

### 2026-12-02 — два розбори, реліз без копіювання Хьюго на Скай

- **Agent / human:** agent / [оригінали](c30813c4-a744-404d-8be8-50df1766d1e3) / [скептик](f8def41b-06b7-43c2-b246-73a6796433c0)
- **Summary:** Спільне: не вимикати пружинний блок, якщо в сирому ✅; не зрізати «Газовий Під.механізм»; не додавати ізголов’я на Дельту. Не спільне: не розносити бортик Скай по цехах 2-4/4-4/6-1, бо рядок у цеху 4 — деревина, а ціна цеху 6 інша. Питання клієнту — Q10.
- **Files:** `furniture/beds/**/fixed.md`, `furniture/KNOWLEDGE.md`, `furniture/colleague-questions.md`, `src/tools/bedSpecPrep.ts`
- **Git:** not committed

### 2026-12-02 — Вадим, Хьюго: бортик зник, газ у назві зрізано

- **Agent / human:** agent / user
- **Summary:** Telegram 2026-12-02. На upd 2 Хьюго атрибут Бортик знятий, тому нарізка лишилась «і може бути» всередині цеху 2-2/4-2, а не цехом 2-4. H1 втратив «Газовий Під.механізм». UPD3 на чотирьох Хьюго (`fixed.md`); знімок upd 2 у `upd-2.md`. KNOWLEDGE: не зрізати газ; сирий Бортик ✅ тримати; бортик окремими цехами 2-4/4-4/6-1/7/8, `@Бортик` лише в цеху 9.
- **Files:** `furniture/KNOWLEDGE.md`, `furniture/beds/hugo-*/{fixed,upd-2,DIFF}.md`, `furniture/inventory.md`, `furniture/inventory.json`, `src/tools/bedSpecPrep.ts`, `apps/beds/src/{bed-versions,main}.ts`, `apps/beds/src/furniture.css`
- **Git:** not committed
- **Notes:** ai-check чотирьох fixed: STATUS bad, blocking=1 — порожній поролон бортика в цеху 5, як в еталоні (клієнт не дав компоненти). Ціна цеху 6-1 = 0 грн: дельта +30 грн була на відхиленому каркасі «+ Бортик».

### 2026-11-18 — Vadim даблчек → KNOWLEDGE + shop-9 ламель

- **Agent / human:** agent / user
- **Summary:** Telegram експорт 2026-11-18. Апруд Скай 116×200. Цех 9 `або` двох наборів → `@Посилений ламельний каркас`; `Купляється` з виробничих НФ. Фаро (Тетріс prefix). Мітки апрув / оновлено-2. T-BED-01 waiting другий перегляд.
- **Files:** `furniture/KNOWLEDGE.md`, `furniture/beds/**/fixed.md`, `src/tools/bedSpecPrep.ts`, `furniture/inventory.{md,json}`, `apps/beds/src/{main.ts,furniture.css}`, `apps/tasks/BOARD.md`
- **Git:** not committed

### 2026-11-09 — bed batch format 40/40

- **Agent / human:** agent / user
- **Summary:** `npm run bed-batch-format` на усі 40 slugs; `applyBedPostFormatFixes` (ламінат `{…}`, зняття `+ Бортик` у productId, Блюз qty, `і` перед optional бортик-поролон). `ai-check --as-is`: 40× ready, 0 blocking.
- **Files:** `furniture/beds/**/fixed.md`, `src/tools/bedSpecPrep.ts`, `src/commands/bedBatchFormat.ts`, `furniture/beds/_batch-summary.md`, `apps/tasks/BOARD.md` (T-BED-01)
- **Git:** not committed

### 2026-11-04 — beds UI git split / unified

- **Agent / human:** agent / user
- **Summary:** Right `diff` is GitHub-style split in original|fixed (aligned rows, no 3rd column). `1 вікно` = one overlay unified pane. Top details stays DIFF.md explanation.
- **Files:** `apps/beds/index.html`, `apps/beds/src/{main.ts,furniture.css,line-diff.ts}`
- **Git:** not committed

### 2026-11-04 — client tasks vs beds

- **Agent / human:** agent / user
- **Summary:** Beds import must set serial tracking. T-LAM-01 may remove manufacture of laminate/nakladky. Do not call еталон «золото». Q1 (WC 2-4/6-1) is Ілля-only, not colleague.
- **Files:** `furniture/KNOWLEDGE.md`, `tasks/BOARD.md`
- **Git:** not committed

### 2026-11-04 — beds workspace + knowledge

- **Agent / human:** agent / user
- **Summary:** `furniture/` for 40 beds from Specs.csv. HackMD originals local. Gold = Террі 90×200 газ. Draft-fixed = other Террі газ (clone 2026-10-27). Odoo has 0 Ліжко templates. Colleague Q1–Q9. Skill `furniture-check`. Web `/furniture.html`. No HackMD push.
- **Files:** `furniture/**`, `.cursor/skills/furniture-check/SKILL.md`, `web/furniture.html`
- **Theme push:** no
- **Git:** pending
- **Notes:** 2-4/6-1 WC still open. New attrs only marked on Террі газ in the table.
