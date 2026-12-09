# Позитивний тест — ще не діагноз

Explorable explanation про теорему Байєса і медичні тести: чому позитивний результат точного тесту часто виявляється хибною тривогою.

Сторінка: https://dmytrolysenko1.github.io/bayes-explorable/

## Запуск

```bash
npm install
npm run data
npm run dev
```

`npm test` запускає тести доменної моделі, `npm run build` збирає статичний сайт у `dist/`. Деплой на GitHub Pages виконує GitHub Actions (`.github/workflows/deploy.yml`) після push у `main`.

## Дані

`scripts/prepare_data.py` записує `public/data/tests.json` і `public/data/prevalence_by_age.json` з опублікованих показників:

- Dinnes et al., Cochrane 2022 (PMID 35866452) — швидкі антигенні тести на COVID-19;
- Lehman et al., Radiology 2017 (PMID 27918707) — скринінгова мамографія;
- Thompson et al., JAMA 2005 (PMID 15998892) — ПСА;
- Gil et al., Ultrasound Obstet Gynecol 2017 (PMID 28397325) — НІПТ;
- Morris et al., J Med Screen 2002 (PMID 11943789) — поширеність синдрому Дауна за віком матері.

## Структура

- `src/domain` — модель Байєса: сценарій, результати, натовп, невизначеність;
- `src/state` — спільний стан (Observable) для зв’язаних подань;
- `src/charts` — графіки D3 (Template Method `Chart`, стратегії осей);
- `src/sections` — розділи сторінки;
- `src/ui` — тема, форматування, повзунки, підказки.

## Внесок

Лисенко Дмитро (група ІК-9-23-Б1ІПЗ(4.0д)) — уся робота: дані, код, тексти, дизайн.
