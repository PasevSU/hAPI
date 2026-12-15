# Промени в hAPI Enterprise

Тази версия: **0.69.248**. Пълната история е в [CHANGELOG.md](https://github.com/PasevSU/hAPI/blob/main/CHANGELOG.md).

## 0.69.248

- **Изданието е преизградено върху структура, която отговаря на HACS.** Спрямо 0.69.247 е
  добавена само проверяваща част, без промяна в работещия код на add-on-а и интеграцията
  (`git diff --stat v0.69.247..0.69.248`: `.github/workflows/hacs.yml`,
  `tests/hacs-action-audit.cjs`, `tests/hacs-structure.cjs`).
- **Нов workflow за валидация.** `.github/workflows/hacs.yml` пуска локалния одит на HACS
  структурата (14 проверки). `hacs.json` остава само с разрешените от HACS ключове —
  `tests/hacs-structure.cjs` вече не търси `release_filter`, а проверява `country`.
- **Версията е вдигната на 0.69.248 навсякъде.** `hapi_enterprise/config.yaml`,
  `custom_components/hapi_enterprise/manifest.json`, `hapi_enterprise/ui/data.js`,
  баджовете в `README.md`/`BG.md`/`DE.md`/`hapi_enterprise/README.md`, `package.json` и
  `package-lock.json` се сменят заедно от `node scripts/build-release.cjs --version 0.69.248`;
  `dist/` е преизградено за тази версия.
