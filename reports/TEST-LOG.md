# Дневник на всички тестове — hAPI Enterprise
> **Клас:** жив · **Собственик на факта:** тестове и проверки · **Проверен към:** 2026-11-18
> Пише се от `scripts/verify-runner.cjs`. Скриптът пуска **ВСЕКИ** тест от `tests/` — не
> пропуска нищо по зависимост, по време или по име — и запазва пълния изход на всеки тест в
> `reports/test-logs/<пуск>/<тест>.log`. Затова този файл е доказателството, а не обещание:
> редът на падането и целият разговор на теста се четат, без да се пуска нищо наново.
## Последен пълен пуск · 2026-11-18 20:02:54
- пуск: `20261118-204410` · отпечатък на дървото: `dcf86879074c0b56…`
- тестове: **469** · минали **449** · паднали **18** · не проверили нищо **2**
- време: **1123.0 s** · пълни логове: `reports/test-logs/20261118-204410/`
- присъда: **паднали 18**
## Проблеми в кода (16)
- **blackbox-security.cjs** · timeout · таймаут след 180000 ms → `reports/test-logs/20261118-204410/blackbox-security.cjs.log`
- **dist-folder.cjs** · fail · AssertionError [ERR_ASSERTION]: dist/ съществува — пусни `node scripts/build-release.cjs` → `reports/test-logs/20261118-204410/dist-folder.cjs.log`
- **docker-runtime.cjs** · fail · AssertionError [ERR_ASSERTION]: Dockerfile COPY липсва portal-flag.js → `reports/test-logs/20261118-204410/docker-runtime.cjs.log`
- **file-placement.cjs** · fail · throw new AssertionError(obj); → `reports/test-logs/20261118-204410/file-placement.cjs.log`
- **function-catalog.cjs** · fail · throw new AssertionError(obj); → `reports/test-logs/20261118-204410/function-catalog.cjs.log`
- **ha-compatibility.cjs** · fail · ✘ HA-C04 COPY покрива всички top-level модули               не се копират: portal-flag.js → `reports/test-logs/20261118-204410/ha-compatibility.cjs.log`
- **line-endings.cjs** · fail · AssertionError [ERR_ASSERTION]: в dist/ трябва да има сглобени артефакти за 0.69.244 (намерени 0) — пусни `node scripts/build-release.cjs` → `reports/test-logs/20261118-204410/line-endings.cjs.log`
- **network-storage.cjs** · fail · Error: EPERM: operation not permitted, symlink 'C:\Users\Pasev\AppData\Local\Temp\portal-network-vf15tA' -> 'C:\Users\Pasev\AppData\Local\Temp\portal-network-vf15tA\share\linked' → `reports/test-logs/20261118-204410/network-storage.cjs.log`
- **pgp-sign.cjs** · timeout · таймаут след 180000 ms → `reports/test-logs/20261118-204410/pgp-sign.cjs.log`
- **release-acceptance.cjs** · fail · AssertionError [ERR_ASSERTION]: липсва dist\hapi_enterprise-0.69.244.tar.gz — пусни node scripts/build-release.cjs → `reports/test-logs/20261118-204410/release-acceptance.cjs.log`
- **source-inventory.cjs** · fail · Error: Command failed: C:\nvm4w\nodejs\node.exe C:\dev\hAPI\scripts\source-inventory.cjs --check → `reports/test-logs/20261118-204410/source-inventory.cjs.log`
- **sqlite-snapshot-safety.cjs** · fail · Error: EPERM: operation not permitted, symlink 'C:\Users\Pasev\AppData\Local\Temp\portal-snapshot-safety-UuGf2G\do-not-touch.txt' -> 'C:\Users\Pasev\AppData\Local\Temp\portal-snapshot-safety-UuGf2G\db.json' → `reports/test-logs/20261118-204410/sqlite-snapshot-safety.cjs.log`
- **storage-migrate.cjs** · fail · Error: EPERM: operation not permitted, symlink 'C:\Users\Pasev\AppData\Local\Temp\portal-migrate-wAIanQ\src\files\sample.bin' -> 'C:\Users\Pasev\AppData\Local\Temp\portal-migrate-wAIanQ\bad\link' → `reports/test-logs/20261118-204410/storage-migrate.cjs.log`
- **storage-paths.cjs** · fail · Error: EPERM: operation not permitted, symlink 'C:\Users\Pasev\AppData\Local\Temp\portal-storage-OAneIM' -> 'C:\Users\Pasev\AppData\Local\Temp\portal-storage-OAneIM\unsafe' → `reports/test-logs/20261118-204410/storage-paths.cjs.log`
- **storage.cjs** · fail · Error: EPERM: operation not permitted, symlink 'C:\Users\Pasev\AppData\Local\Temp\portal-storage-0urqEn\external-marker' -> 'C:\Users\Pasev\AppData\Local\Temp\portal-storage-0urqEn\media\usb_disk\.portal-enterprise-storage' → `reports/test-logs/20261118-204410/storage.cjs.log`
- **ui-i18n-ratchet.cjs** · fail · AssertionError [ERR_ASSERTION]: taxonomy.data.js е нов модул без измерване — добави реда му в CEILING на този тест (и помисли дали текстът му не може да мине през t() от i18n.js) → `reports/test-logs/20261118-204410/ui-i18n-ratchet.cjs.log`
## Артефакти на изданието (2)
> Тези тестове проверяват `reports/test-matrix.json` / `reports/RELEASE-STATUS.md`, не кода.
> Паднал ред тук значи „матрицата е от преди промяната“: пусни `node scripts/test-matrix.cjs`,
> после пак дневника. Това не е пропуск — тестът е стартиран и е казал какво вижда.
- **matrix-freshness.cjs** · fail · throw new AssertionError(obj); → `reports/test-logs/20261118-204410/matrix-freshness.cjs.log`
- **release-status.cjs** · fail · throw new AssertionError(obj); → `reports/test-logs/20261118-204410/release-status.cjs.log`
## Не провериха нищо (2)
> Тестът сам е казал `SKIP` (липсва инструмент или артефакт). Изходът му е запазен в лога;
> такъв ред НЕ се брои за минал — вдигни средата, ако пускът трябва да брои за пълен.
- `haoss-in-sync.cjs` → `reports/test-logs/20261118-204410/haoss-in-sync.cjs.log`
- `pgp-gpg-interop.cjs` → `reports/test-logs/20261118-204410/pgp-gpg-interop.cjs.log`
## Всички тестове
| | тест | състояние | време | пълен лог | бележка |
| --- | --- | --- | --- | --- | --- |
| ✔ | `access-policy.cjs` | pass | 2798 ms | `reports/test-logs/20261118-204410/access-policy.cjs.log` |  |
| ✔ | `addon-changelog.cjs` | pass | 364 ms | `reports/test-logs/20261118-204410/addon-changelog.cjs.log` |  |
| ✔ | `addon-config.cjs` | pass | 194 ms | `reports/test-logs/20261118-204410/addon-config.cjs.log` |  |
| ✔ | `addon-defaults-startup.cjs` | pass | 4681 ms | `reports/test-logs/20261118-204410/addon-defaults-startup.cjs.log` |  |
| ✔ | `addon-image-pipeline.cjs` | pass | 171 ms | `reports/test-logs/20261118-204410/addon-image-pipeline.cjs.log` |  |
| ✔ | `addon-options-wired.cjs` | pass | 363 ms | `reports/test-logs/20261118-204410/addon-options-wired.cjs.log` |  |
| ✔ | `addon-translations.cjs` | pass | 120 ms | `reports/test-logs/20261118-204410/addon-translations.cjs.log` |  |
| ✔ | `admin-api-spec.cjs` | pass | 29211 ms | `reports/test-logs/20261118-204410/admin-api-spec.cjs.log` |  |
| ✔ | `admin-hierarchy.cjs` | pass | 107 ms | `reports/test-logs/20261118-204410/admin-hierarchy.cjs.log` |  |
| ✔ | `admin-throttle.cjs` | pass | 774 ms | `reports/test-logs/20261118-204410/admin-throttle.cjs.log` |  |
| ✔ | `admin-token-shape.cjs` | pass | 2453 ms | `reports/test-logs/20261118-204410/admin-token-shape.cjs.log` |  |
| ✔ | `analysis-claims.cjs` | pass | 364 ms | `reports/test-logs/20261118-204410/analysis-claims.cjs.log` |  |
| ✔ | `api-generation.cjs` | pass | 1161 ms | `reports/test-logs/20261118-204410/api-generation.cjs.log` |  |
| ✔ | `api-input-errors.cjs` | pass | 972 ms | `reports/test-logs/20261118-204410/api-input-errors.cjs.log` |  |
| ✔ | `api-json-links.cjs` | pass | 1703 ms | `reports/test-logs/20261118-204410/api-json-links.cjs.log` |  |
| ✔ | `api-reference.cjs` | pass | 479 ms | `reports/test-logs/20261118-204410/api-reference.cjs.log` |  |
| ✔ | `api-robustness.cjs` | pass | 5325 ms | `reports/test-logs/20261118-204410/api-robustness.cjs.log` |  |
| ✔ | `api-rules-connection.cjs` | pass | 2537 ms | `reports/test-logs/20261118-204410/api-rules-connection.cjs.log` |  |
| ✔ | `api-spec-coverage.cjs` | pass | 449 ms | `reports/test-logs/20261118-204410/api-spec-coverage.cjs.log` |  |
| ✔ | `apply-update-script.cjs` | pass | 307 ms | `reports/test-logs/20261118-204410/apply-update-script.cjs.log` |  |
| ✔ | `audit-chain.cjs` | pass | 2542 ms | `reports/test-logs/20261118-204410/audit-chain.cjs.log` |  |
| ✔ | `audit-events.cjs` | pass | 2264 ms | `reports/test-logs/20261118-204410/audit-events.cjs.log` |  |
| ✔ | `audit-export.cjs` | pass | 3155 ms | `reports/test-logs/20261118-204410/audit-export.cjs.log` |  |
| ✔ | `audit.cjs` | pass | 2927 ms | `reports/test-logs/20261118-204410/audit.cjs.log` |  |
| ✔ | `auth.cjs` | pass | 6154 ms | `reports/test-logs/20261118-204410/auth.cjs.log` |  |
| ✔ | `backup-api.cjs` | pass | 2984 ms | `reports/test-logs/20261118-204410/backup-api.cjs.log` |  |
| ✔ | `backup-mirror.cjs` | pass | 10717 ms | `reports/test-logs/20261118-204410/backup-mirror.cjs.log` |  |
| ✔ | `backup-restore.cjs` | pass | 1428 ms | `reports/test-logs/20261118-204410/backup-restore.cjs.log` |  |
| ✔ | `backup-schedule.cjs` | pass | 3060 ms | `reports/test-logs/20261118-204410/backup-schedule.cjs.log` |  |
| ✔ | `bad-code.cjs` | pass | 2112 ms | `reports/test-logs/20261118-204410/bad-code.cjs.log` |  |
| ✔ | `blackbox-api.cjs` | pass | 1590 ms | `reports/test-logs/20261118-204410/blackbox-api.cjs.log` |  |
| ⏱ | `blackbox-security.cjs` | timeout | 180047 ms | `reports/test-logs/20261118-204410/blackbox-security.cjs.log` | таймаут след 180000 ms |
| ✔ | `bulk-access.cjs` | pass | 1883 ms | `reports/test-logs/20261118-204410/bulk-access.cjs.log` |  |
| ✔ | `cabinet-merge-taxonomy.cjs` | pass | 2314 ms | `reports/test-logs/20261118-204410/cabinet-merge-taxonomy.cjs.log` |  |
| ✔ | `case-access.cjs` | pass | 343 ms | `reports/test-logs/20261118-204410/case-access.cjs.log` |  |
| ✔ | `cases.cjs` | pass | 201 ms | `reports/test-logs/20261118-204410/cases.cjs.log` |  |
| ✔ | `chaos-resilience.cjs` | pass | 2683 ms | `reports/test-logs/20261118-204410/chaos-resilience.cjs.log` |  |
| ✔ | `check-log-integration.cjs` | pass | 20703 ms | `reports/test-logs/20261118-204410/check-log-integration.cjs.log` |  |
| ✔ | `check-log.cjs` | pass | 192 ms | `reports/test-logs/20261118-204410/check-log.cjs.log` |  |
| ✔ | `cms-panel.cjs` | pass | 1558 ms | `reports/test-logs/20261118-204410/cms-panel.cjs.log` |  |
| ✔ | `concurrent-links.cjs` | pass | 1185 ms | `reports/test-logs/20261118-204410/concurrent-links.cjs.log` |  |
| ✔ | `config-profiles.cjs` | pass | 935 ms | `reports/test-logs/20261118-204410/config-profiles.cjs.log` |  |
| ✔ | `content-id.cjs` | pass | 1176 ms | `reports/test-logs/20261118-204410/content-id.cjs.log` |  |
| ✔ | `core-api-version.cjs` | pass | 958 ms | `reports/test-logs/20261118-204410/core-api-version.cjs.log` |  |
| ✔ | `core-container.cjs` | pass | 103 ms | `reports/test-logs/20261118-204410/core-container.cjs.log` |  |
| ✔ | `core-groups.cjs` | pass | 920 ms | `reports/test-logs/20261118-204410/core-groups.cjs.log` |  |
| ✔ | `core-hash.cjs` | pass | 225 ms | `reports/test-logs/20261118-204410/core-hash.cjs.log` |  |
| ✔ | `core-http.cjs` | pass | 138 ms | `reports/test-logs/20261118-204410/core-http.cjs.log` |  |
| ✔ | `core-migration.cjs` | pass | 880 ms | `reports/test-logs/20261118-204410/core-migration.cjs.log` |  |
| ✔ | `core-modules.cjs` | pass | 212 ms | `reports/test-logs/20261118-204410/core-modules.cjs.log` |  |
| ✔ | `core-orphan.cjs` | pass | 750 ms | `reports/test-logs/20261118-204410/core-orphan.cjs.log` |  |
| ✔ | `core-plugins.cjs` | pass | 195 ms | `reports/test-logs/20261118-204410/core-plugins.cjs.log` |  |
| ✔ | `core-profiles.cjs` | pass | 743 ms | `reports/test-logs/20261118-204410/core-profiles.cjs.log` |  |
| ✔ | `core-qr-file.cjs` | pass | 952 ms | `reports/test-logs/20261118-204410/core-qr-file.cjs.log` |  |
| ✔ | `core-repository.cjs` | pass | 138 ms | `reports/test-logs/20261118-204410/core-repository.cjs.log` |  |
| ✔ | `core-signer.cjs` | pass | 819 ms | `reports/test-logs/20261118-204410/core-signer.cjs.log` |  |
| ✔ | `core-store.cjs` | pass | 207 ms | `reports/test-logs/20261118-204410/core-store.cjs.log` |  |
| ✔ | `core-variables.cjs` | pass | 677 ms | `reports/test-logs/20261118-204410/core-variables.cjs.log` |  |
| ✔ | `corrupt-metadata.cjs` | pass | 178 ms | `reports/test-logs/20261118-204410/corrupt-metadata.cjs.log` |  |
| ✔ | `court-roles.cjs` | pass | 91 ms | `reports/test-logs/20261118-204410/court-roles.cjs.log` |  |
| ✔ | `court-whoami.cjs` | pass | 767 ms | `reports/test-logs/20261118-204410/court-whoami.cjs.log` |  |
| ✔ | `crypto-options.cjs` | pass | 1639 ms | `reports/test-logs/20261118-204410/crypto-options.cjs.log` |  |
| ✔ | `dashboard.cjs` | pass | 105 ms | `reports/test-logs/20261118-204410/dashboard.cjs.log` |  |
| ✔ | `data-settings.cjs` | pass | 995 ms | `reports/test-logs/20261118-204410/data-settings.cjs.log` |  |
| ✔ | `debug-ledger.cjs` | pass | 270 ms | `reports/test-logs/20261118-204410/debug-ledger.cjs.log` |  |
| ✔ | `decision-sensors.cjs` | pass | 737 ms | `reports/test-logs/20261118-204410/decision-sensors.cjs.log` |  |
| ✔ | `diag-package.cjs` | pass | 260 ms | `reports/test-logs/20261118-204410/diag-package.cjs.log` |  |
| ✔ | `diagnostics.cjs` | pass | 970 ms | `reports/test-logs/20261118-204410/diagnostics.cjs.log` |  |
| ✔ | `directory-contract.cjs` | pass | 274 ms | `reports/test-logs/20261118-204410/directory-contract.cjs.log` |  |
| ✔ | `directory-organizations.cjs` | pass | 1062 ms | `reports/test-logs/20261118-204410/directory-organizations.cjs.log` |  |
| ✔ | `directory-variables.cjs` | pass | 885 ms | `reports/test-logs/20261118-204410/directory-variables.cjs.log` |  |
| ✘ | `dist-folder.cjs` | fail | 103 ms | `reports/test-logs/20261118-204410/dist-folder.cjs.log` | AssertionError [ERR_ASSERTION]: dist/ съществува — пусни `node scripts/build-release.cjs` |
| ✔ | `doc-citations.cjs` | pass | 477 ms | `reports/test-logs/20261118-204410/doc-citations.cjs.log` |  |
| ✘ | `docker-runtime.cjs` | fail | 138 ms | `reports/test-logs/20261118-204410/docker-runtime.cjs.log` | AssertionError [ERR_ASSERTION]: Dockerfile COPY липсва portal-flag.js |
| ✔ | `docs-class.cjs` | pass | 750 ms | `reports/test-logs/20261118-204410/docs-class.cjs.log` |  |
| ✔ | `docs-consistency.cjs` | pass | 228 ms | `reports/test-logs/20261118-204410/docs-consistency.cjs.log` |  |
| ✔ | `docs-index.cjs` | pass | 764 ms | `reports/test-logs/20261118-204410/docs-index.cjs.log` |  |
| ✔ | `docs-manual.cjs` | pass | 241 ms | `reports/test-logs/20261118-204410/docs-manual.cjs.log` |  |
| ✔ | `docs-size.cjs` | pass | 179 ms | `reports/test-logs/20261118-204410/docs-size.cjs.log` |  |
| ✔ | `docx-pdf.cjs` | pass | 305 ms | `reports/test-logs/20261118-204410/docx-pdf.cjs.log` |  |
| ✔ | `dom-harness.cjs` | pass | 404 ms | `reports/test-logs/20261118-204410/dom-harness.cjs.log` |  |
| ✔ | `download-access.cjs` | pass | 97 ms | `reports/test-logs/20261118-204410/download-access.cjs.log` |  |
| ✔ | `download-stream.cjs` | pass | 180 ms | `reports/test-logs/20261118-204410/download-stream.cjs.log` |  |
| ✔ | `edge-runtime.cjs` | pass | 1281 ms | `reports/test-logs/20261118-204410/edge-runtime.cjs.log` |  |
| ✔ | `enterprise-lifecycle.cjs` | pass | 1802 ms | `reports/test-logs/20261118-204410/enterprise-lifecycle.cjs.log` |  |
| ✔ | `enterprise.cjs` | pass | 2002 ms | `reports/test-logs/20261118-204410/enterprise.cjs.log` |  |
| ✔ | `error-codes.cjs` | pass | 1020 ms | `reports/test-logs/20261118-204410/error-codes.cjs.log` |  |
| ✔ | `error-log.cjs` | pass | 1698 ms | `reports/test-logs/20261118-204410/error-log.cjs.log` |  |
| ✔ | `error-logging.cjs` | pass | 1624 ms | `reports/test-logs/20261118-204410/error-logging.cjs.log` |  |
| ✔ | `eslint-baseline.cjs` | pass | 25684 ms | `reports/test-logs/20261118-204410/eslint-baseline.cjs.log` |  |
| ✔ | `eslint-ratchet.cjs` | pass | 2670 ms | `reports/test-logs/20261118-204410/eslint-ratchet.cjs.log` |  |
| ✔ | `event-stream.cjs` | pass | 3302 ms | `reports/test-logs/20261118-204410/event-stream.cjs.log` |  |
| ✔ | `evidence-portal-info-qr.cjs` | pass | 117 ms | `reports/test-logs/20261118-204410/evidence-portal-info-qr.cjs.log` |  |
| ✔ | `evidence-portal-publish.cjs` | pass | 118 ms | `reports/test-logs/20261118-204410/evidence-portal-publish.cjs.log` |  |
| ✔ | `evidence-portal-qr.cjs` | pass | 70 ms | `reports/test-logs/20261118-204410/evidence-portal-qr.cjs.log` |  |
| ✔ | `evidence-portal-render.cjs` | pass | 864 ms | `reports/test-logs/20261118-204410/evidence-portal-render.cjs.log` |  |
| ✔ | `evidence-portal-root.cjs` | pass | 133 ms | `reports/test-logs/20261118-204410/evidence-portal-root.cjs.log` |  |
| ✔ | `evidence-portal.cjs` | pass | 634 ms | `reports/test-logs/20261118-204410/evidence-portal.cjs.log` |  |
| ✔ | `export-config.cjs` | pass | 103 ms | `reports/test-logs/20261118-204410/export-config.cjs.log` |  |
| ✔ | `export-manager.cjs` | pass | 126 ms | `reports/test-logs/20261118-204410/export-manager.cjs.log` |  |
| ✔ | `export-rules.cjs` | pass | 93 ms | `reports/test-logs/20261118-204410/export-rules.cjs.log` |  |
| ✔ | `export-tracked.cjs` | pass | 386 ms | `reports/test-logs/20261118-204410/export-tracked.cjs.log` |  |
| ✔ | `file-encryption.cjs` | pass | 710 ms | `reports/test-logs/20261118-204410/file-encryption.cjs.log` |  |
| ✔ | `file-link-works.cjs` | pass | 2076 ms | `reports/test-logs/20261118-204410/file-link-works.cjs.log` |  |
| ✘ | `file-placement.cjs` | fail | 560 ms | `reports/test-logs/20261118-204410/file-placement.cjs.log` | throw new AssertionError(obj); |
| ✔ | `file-transfer.cjs` | pass | 1336 ms | `reports/test-logs/20261118-204410/file-transfer.cjs.log` |  |
| ✔ | `files-manager.cjs` | pass | 194 ms | `reports/test-logs/20261118-204410/files-manager.cjs.log` |  |
| ✔ | `folder-delete.cjs` | pass | 1013 ms | `reports/test-logs/20261118-204410/folder-delete.cjs.log` |  |
| ✔ | `forensic-exif.cjs` | pass | 126 ms | `reports/test-logs/20261118-204410/forensic-exif.cjs.log` |  |
| ✔ | `format-scope.cjs` | pass | 3837 ms | `reports/test-logs/20261118-204410/format-scope.cjs.log` |  |
| ✔ | `full-journey-office.cjs` | pass | 1198 ms | `reports/test-logs/20261118-204410/full-journey-office.cjs.log` |  |
| ✔ | `full-journey-sensors.cjs` | pass | 3110 ms | `reports/test-logs/20261118-204410/full-journey-sensors.cjs.log` |  |
| ✔ | `full-journey.cjs` | pass | 1590 ms | `reports/test-logs/20261118-204410/full-journey.cjs.log` |  |
| ✘ | `function-catalog.cjs` | fail | 1704 ms | `reports/test-logs/20261118-204410/function-catalog.cjs.log` | throw new AssertionError(obj); |
| ✔ | `gateway-api.cjs` | pass | 136 ms | `reports/test-logs/20261118-204410/gateway-api.cjs.log` |  |
| ✔ | `gateway-server.cjs` | pass | 1021 ms | `reports/test-logs/20261118-204410/gateway-server.cjs.log` |  |
| ✔ | `generator-app.cjs` | pass | 1163 ms | `reports/test-logs/20261118-204410/generator-app.cjs.log` |  |
| ✔ | `gui-contract-single-source.cjs` | pass | 8474 ms | `reports/test-logs/20261118-204410/gui-contract-single-source.cjs.log` |  |
| ✔ | `gui-coverage.cjs` | pass | 194 ms | `reports/test-logs/20261118-204410/gui-coverage.cjs.log` |  |
| ✔ | `gui-csp-guard.cjs` | pass | 1350 ms | `reports/test-logs/20261118-204410/gui-csp-guard.cjs.log` |  |
| ✔ | `gui-csp-same-origin.cjs` | pass | 1507 ms | `reports/test-logs/20261118-204410/gui-csp-same-origin.cjs.log` |  |
| ✔ | `gui-debug-objects.cjs` | pass | 1796 ms | `reports/test-logs/20261118-204410/gui-debug-objects.cjs.log` |  |
| ✔ | `gui-file-share.cjs` | pass | 4893 ms | `reports/test-logs/20261118-204410/gui-file-share.cjs.log` |  |
| ✔ | `gui-journeys.cjs` | pass | 32728 ms | `reports/test-logs/20261118-204410/gui-journeys.cjs.log` |  |
| ✔ | `gui-monitoring.cjs` | pass | 4779 ms | `reports/test-logs/20261118-204410/gui-monitoring.cjs.log` |  |
| ✔ | `gui-only-guard.cjs` | pass | 114 ms | `reports/test-logs/20261118-204410/gui-only-guard.cjs.log` |  |
| ✔ | `gui-open-portal-link.cjs` | pass | 1120 ms | `reports/test-logs/20261118-204410/gui-open-portal-link.cjs.log` |  |
| ✔ | `gui-package.cjs` | pass | 4373 ms | `reports/test-logs/20261118-204410/gui-package.cjs.log` |  |
| ✔ | `gui-panels.cjs` | pass | 4373 ms | `reports/test-logs/20261118-204410/gui-panels.cjs.log` |  |
| ✔ | `gui-portal-create-contract.cjs` | pass | 8318 ms | `reports/test-logs/20261118-204410/gui-portal-create-contract.cjs.log` |  |
| ✔ | `gui-portal-refs.cjs` | pass | 182 ms | `reports/test-logs/20261118-204410/gui-portal-refs.cjs.log` |  |
| ✔ | `gui-portal-token.cjs` | pass | 1712 ms | `reports/test-logs/20261118-204410/gui-portal-token.cjs.log` |  |
| ✔ | `gui-sections.cjs` | pass | 5397 ms | `reports/test-logs/20261118-204410/gui-sections.cjs.log` |  |
| ✔ | `gui-starter-pyw.cjs` | pass | 6334 ms | `reports/test-logs/20261118-204410/gui-starter-pyw.cjs.log` |  |
| ✔ | `gui-upload-folder.cjs` | pass | 1892 ms | `reports/test-logs/20261118-204410/gui-upload-folder.cjs.log` |  |
| ✔ | `gui-upload-progress.cjs` | pass | 1779 ms | `reports/test-logs/20261118-204410/gui-upload-progress.cjs.log` |  |
| ✔ | `gui-upload-resume.cjs` | pass | 1884 ms | `reports/test-logs/20261118-204410/gui-upload-resume.cjs.log` |  |
| ✔ | `ha-admin-api-port.cjs` | pass | 1355 ms | `reports/test-logs/20261118-204410/ha-admin-api-port.cjs.log` |  |
| ✔ | `ha-auth-contract.cjs` | pass | 204 ms | `reports/test-logs/20261118-204410/ha-auth-contract.cjs.log` |  |
| ✔ | `ha-bridge.cjs` | pass | 274 ms | `reports/test-logs/20261118-204410/ha-bridge.cjs.log` |  |
| ✔ | `ha-compat.cjs` | pass | 225 ms | `reports/test-logs/20261118-204410/ha-compat.cjs.log` |  |
| ✘ | `ha-compatibility.cjs` | fail | 2721 ms | `reports/test-logs/20261118-204410/ha-compatibility.cjs.log` | ✘ HA-C04 COPY покрива всички top-level модули               не се копират: portal-flag.js |
| ✔ | `ha-config-flow-errors.cjs` | pass | 2985 ms | `reports/test-logs/20261118-204410/ha-config-flow-errors.cjs.log` |  |
| ✔ | `ha-diag-redaction.cjs` | pass | 1569 ms | `reports/test-logs/20261118-204410/ha-diag-redaction.cjs.log` |  |
| ✔ | `ha-integration-flow.cjs` | pass | 260 ms | `reports/test-logs/20261118-204410/ha-integration-flow.cjs.log` |  |
| ✔ | `ha-integration-import.cjs` | pass | 1307 ms | `reports/test-logs/20261118-204410/ha-integration-import.cjs.log` |  |
| ✔ | `ha-integration-proxy.cjs` | pass | 17582 ms | `reports/test-logs/20261118-204410/ha-integration-proxy.cjs.log` |  |
| ✔ | `ha-integration-python.cjs` | pass | 1711 ms | `reports/test-logs/20261118-204410/ha-integration-python.cjs.log` |  |
| ✔ | `ha-marketplace.cjs` | pass | 219 ms | `reports/test-logs/20261118-204410/ha-marketplace.cjs.log` |  |
| ✔ | `ha-path-prefix.cjs` | pass | 3186 ms | `reports/test-logs/20261118-204410/ha-path-prefix.cjs.log` |  |
| ✔ | `ha-portal-folder-page.cjs` | pass | 2841 ms | `reports/test-logs/20261118-204410/ha-portal-folder-page.cjs.log` |  |
| ✔ | `ha-range-bridge.cjs` | pass | 548 ms | `reports/test-logs/20261118-204410/ha-range-bridge.cjs.log` |  |
| ✔ | `ha-support-matrix.cjs` | pass | 317 ms | `reports/test-logs/20261118-204410/ha-support-matrix.cjs.log` |  |
| ✔ | `ha-translations.cjs` | pass | 230 ms | `reports/test-logs/20261118-204410/ha-translations.cjs.log` |  |
| ✔ | `ha-version-sensor.cjs` | pass | 210 ms | `reports/test-logs/20261118-204410/ha-version-sensor.cjs.log` |  |
| ✔ | `hacs-structure.cjs` | pass | 225 ms | `reports/test-logs/20261118-204410/hacs-structure.cjs.log` |  |
| ⊘ | `haoss-in-sync.cjs` | env-skip | 197 ms | `reports/test-logs/20261118-204410/haoss-in-sync.cjs.log` | haoss-in-sync SKIP: release/haoss не съществува в това копие |
| ✔ | `haoss-release.cjs` | pass | 763 ms | `reports/test-logs/20261118-204410/haoss-release.cjs.log` |  |
| ✔ | `hassfest-local.cjs` | pass | 270 ms | `reports/test-logs/20261118-204410/hassfest-local.cjs.log` |  |
| ✔ | `helper-contracts-2.cjs` | pass | 405 ms | `reports/test-logs/20261118-204410/helper-contracts-2.cjs.log` |  |
| ✔ | `helper-contracts-3.cjs` | pass | 528 ms | `reports/test-logs/20261118-204410/helper-contracts-3.cjs.log` |  |
| ✔ | `helper-contracts.cjs` | pass | 323 ms | `reports/test-logs/20261118-204410/helper-contracts.cjs.log` |  |
| ✔ | `html-assets.cjs` | pass | 360 ms | `reports/test-logs/20261118-204410/html-assets.cjs.log` |  |
| ✔ | `html-headers.cjs` | pass | 1724 ms | `reports/test-logs/20261118-204410/html-headers.cjs.log` |  |
| ✔ | `html-projects.cjs` | pass | 1939 ms | `reports/test-logs/20261118-204410/html-projects.cjs.log` |  |
| ✔ | `html-publish.cjs` | pass | 1944 ms | `reports/test-logs/20261118-204410/html-publish.cjs.log` |  |
| ✔ | `icons-v4-map.cjs` | pass | 199 ms | `reports/test-logs/20261118-204410/icons-v4-map.cjs.log` |  |
| ✔ | `icons-v4.cjs` | pass | 232 ms | `reports/test-logs/20261118-204410/icons-v4.cjs.log` |  |
| ✔ | `idempotency.cjs` | pass | 2008 ms | `reports/test-logs/20261118-204410/idempotency.cjs.log` |  |
| ✔ | `ingress-api-base.cjs` | pass | 1573 ms | `reports/test-logs/20261118-204410/ingress-api-base.cjs.log` |  |
| ✔ | `ingress-auth.cjs` | pass | 1396 ms | `reports/test-logs/20261118-204410/ingress-auth.cjs.log` |  |
| ✔ | `ingress-isolation.cjs` | pass | 1899 ms | `reports/test-logs/20261118-204410/ingress-isolation.cjs.log` |  |
| ✔ | `ingress-panel-load.cjs` | pass | 1798 ms | `reports/test-logs/20261118-204410/ingress-panel-load.cjs.log` |  |
| ✔ | `instance-lock-retry.cjs` | pass | 1305 ms | `reports/test-logs/20261118-204410/instance-lock-retry.cjs.log` |  |
| ✔ | `instance-lock.cjs` | pass | 3046 ms | `reports/test-logs/20261118-204410/instance-lock.cjs.log` |  |
| ✔ | `integration-portal-i18n.cjs` | pass | 324 ms | `reports/test-logs/20261118-204410/integration-portal-i18n.cjs.log` |  |
| ✔ | `integration-runtime-data.cjs` | pass | 189 ms | `reports/test-logs/20261118-204410/integration-runtime-data.cjs.log` |  |
| ✔ | `integrity-startup.cjs` | pass | 873 ms | `reports/test-logs/20261118-204410/integrity-startup.cjs.log` |  |
| ✔ | `integrity.cjs` | pass | 2062 ms | `reports/test-logs/20261118-204410/integrity.cjs.log` |  |
| ✔ | `internal.cjs` | pass | 2351 ms | `reports/test-logs/20261118-204410/internal.cjs.log` |  |
| ✔ | `interpolate.cjs` | pass | 1507 ms | `reports/test-logs/20261118-204410/interpolate.cjs.log` |  |
| ✔ | `job-manager.cjs` | pass | 1634 ms | `reports/test-logs/20261118-204410/job-manager.cjs.log` |  |
| ✔ | `job-persistence.cjs` | pass | 581 ms | `reports/test-logs/20261118-204410/job-persistence.cjs.log` |  |
| ✔ | `known-defects.cjs` | pass | 446 ms | `reports/test-logs/20261118-204410/known-defects.cjs.log` |  |
| ✔ | `layout.cjs` | pass | 1338 ms | `reports/test-logs/20261118-204410/layout.cjs.log` |  |
| ✔ | `legacy-logic-residue.cjs` | pass | 1458 ms | `reports/test-logs/20261118-204410/legacy-logic-residue.cjs.log` |  |
| ✘ | `line-endings.cjs` | fail | 3154 ms | `reports/test-logs/20261118-204410/line-endings.cjs.log` | AssertionError [ERR_ASSERTION]: в dist/ трябва да има сглобени артефакти за 0.69.244 (намерени 0) — пусни `node scripts/ |
| ✔ | `link-check-home-assistant.cjs` | pass | 908 ms | `reports/test-logs/20261118-204410/link-check-home-assistant.cjs.log` |  |
| ✔ | `link-check.cjs` | pass | 2806 ms | `reports/test-logs/20261118-204410/link-check.cjs.log` |  |
| ✔ | `links-contract.cjs` | pass | 1901 ms | `reports/test-logs/20261118-204410/links-contract.cjs.log` |  |
| ✔ | `lint-config.cjs` | pass | 41433 ms | `reports/test-logs/20261118-204410/lint-config.cjs.log` |  |
| ✔ | `live-stream-lifecycle.cjs` | pass | 278 ms | `reports/test-logs/20261118-204410/live-stream-lifecycle.cjs.log` |  |
| ✔ | `load-control.cjs` | pass | 256 ms | `reports/test-logs/20261118-204410/load-control.cjs.log` |  |
| ✔ | `logger.cjs` | pass | 446 ms | `reports/test-logs/20261118-204410/logger.cjs.log` |  |
| ✔ | `logic-audit-fresh.cjs` | pass | 7271 ms | `reports/test-logs/20261118-204410/logic-audit-fresh.cjs.log` |  |
| ✔ | `logic-audit.cjs` | pass | 2888 ms | `reports/test-logs/20261118-204410/logic-audit.cjs.log` |  |
| ✔ | `logic-boundaries.cjs` | pass | 594 ms | `reports/test-logs/20261118-204410/logic-boundaries.cjs.log` |  |
| ✔ | `logs-api.cjs` | pass | 1489 ms | `reports/test-logs/20261118-204410/logs-api.cjs.log` |  |
| ✔ | `manifest-schema.cjs` | pass | 721 ms | `reports/test-logs/20261118-204410/manifest-schema.cjs.log` |  |
| ✘ | `matrix-freshness.cjs` | fail | 580 ms | `reports/test-logs/20261118-204410/matrix-freshness.cjs.log` | throw new AssertionError(obj); |
| ✔ | `mirror-s3-wiring.cjs` | pass | 2368 ms | `reports/test-logs/20261118-204410/mirror-s3-wiring.cjs.log` |  |
| ✔ | `mirror-target-timeout.cjs` | pass | 1875 ms | `reports/test-logs/20261118-204410/mirror-target-timeout.cjs.log` |  |
| ✔ | `mirror-target.cjs` | pass | 1304 ms | `reports/test-logs/20261118-204410/mirror-target.cjs.log` |  |
| ✘ | `network-storage.cjs` | fail | 490 ms | `reports/test-logs/20261118-204410/network-storage.cjs.log` | Error: EPERM: operation not permitted, symlink 'C:\Users\Pasev\AppData\Local\Temp\portal-network-vf15tA' -> 'C:\Users\Pa |
| ✔ | `no-stubs.cjs` | pass | 398 ms | `reports/test-logs/20261118-204410/no-stubs.cjs.log` |  |
| ✔ | `node-runtime-gate.cjs` | pass | 207 ms | `reports/test-logs/20261118-204410/node-runtime-gate.cjs.log` |  |
| ✔ | `normalisation-backlog.cjs` | pass | 276 ms | `reports/test-logs/20261118-204410/normalisation-backlog.cjs.log` |  |
| ✔ | `office-processing.cjs` | pass | 411 ms | `reports/test-logs/20261118-204410/office-processing.cjs.log` |  |
| ✔ | `oidc-login.cjs` | pass | 2197 ms | `reports/test-logs/20261118-204410/oidc-login.cjs.log` |  |
| ✔ | `oneclick-reports.cjs` | pass | 3848 ms | `reports/test-logs/20261118-204410/oneclick-reports.cjs.log` |  |
| ✔ | `openapi-admin.cjs` | pass | 1811 ms | `reports/test-logs/20261118-204410/openapi-admin.cjs.log` |  |
| ✔ | `option-coverage.cjs` | pass | 603 ms | `reports/test-logs/20261118-204410/option-coverage.cjs.log` |  |
| ✔ | `option-effects.cjs` | pass | 477 ms | `reports/test-logs/20261118-204410/option-effects.cjs.log` |  |
| ✔ | `option-schema.cjs` | pass | 890 ms | `reports/test-logs/20261118-204410/option-schema.cjs.log` |  |
| ✔ | `option-secrets.cjs` | pass | 286 ms | `reports/test-logs/20261118-204410/option-secrets.cjs.log` |  |
| ✔ | `option-spec.cjs` | pass | 249 ms | `reports/test-logs/20261118-204410/option-spec.cjs.log` |  |
| ✔ | `options-reference.cjs` | pass | 597 ms | `reports/test-logs/20261118-204410/options-reference.cjs.log` |  |
| ✔ | `oracle-digest-chain.cjs` | pass | 3858 ms | `reports/test-logs/20261118-204410/oracle-digest-chain.cjs.log` |  |
| ✔ | `oracle-interpolate.cjs` | pass | 175 ms | `reports/test-logs/20261118-204410/oracle-interpolate.cjs.log` |  |
| ✔ | `oracle-lifecycle.cjs` | pass | 2492 ms | `reports/test-logs/20261118-204410/oracle-lifecycle.cjs.log` |  |
| ✔ | `oracle-manifest-rules.cjs` | pass | 233 ms | `reports/test-logs/20261118-204410/oracle-manifest-rules.cjs.log` |  |
| ✔ | `oracle-rbac-matrix.cjs` | pass | 2003 ms | `reports/test-logs/20261118-204410/oracle-rbac-matrix.cjs.log` |  |
| ✔ | `oracle-slug-and-paths.cjs` | pass | 1653 ms | `reports/test-logs/20261118-204410/oracle-slug-and-paths.cjs.log` |  |
| ✔ | `package-api.cjs` | pass | 2408 ms | `reports/test-logs/20261118-204410/package-api.cjs.log` |  |
| ✔ | `package-compression.cjs` | pass | 363 ms | `reports/test-logs/20261118-204410/package-compression.cjs.log` |  |
| ✔ | `package-encryption.cjs` | pass | 2216 ms | `reports/test-logs/20261118-204410/package-encryption.cjs.log` |  |
| ✔ | `package-scripts.cjs` | pass | 882 ms | `reports/test-logs/20261118-204410/package-scripts.cjs.log` |  |
| ✔ | `package-split.cjs` | pass | 2141 ms | `reports/test-logs/20261118-204410/package-split.cjs.log` |  |
| ✔ | `packaged-docs.cjs` | pass | 254 ms | `reports/test-logs/20261118-204410/packaged-docs.cjs.log` |  |
| ✔ | `packager.cjs` | pass | 317 ms | `reports/test-logs/20261118-204410/packager.cjs.log` |  |
| ✔ | `pagination.cjs` | pass | 1414 ms | `reports/test-logs/20261118-204410/pagination.cjs.log` |  |
| ✔ | `panel-framing.cjs` | pass | 1916 ms | `reports/test-logs/20261118-204410/panel-framing.cjs.log` |  |
| ✔ | `panel-registry.cjs` | pass | 222 ms | `reports/test-logs/20261118-204410/panel-registry.cjs.log` |  |
| ✔ | `paptresor.cjs` | pass | 177 ms | `reports/test-logs/20261118-204410/paptresor.cjs.log` |  |
| ✔ | `parallel-transfers.cjs` | pass | 12340 ms | `reports/test-logs/20261118-204410/parallel-transfers.cjs.log` |  |
| ✔ | `parse-json.cjs` | pass | 2853 ms | `reports/test-logs/20261118-204410/parse-json.cjs.log` |  |
| ✔ | `pdf-signature.cjs` | pass | 2107 ms | `reports/test-logs/20261118-204410/pdf-signature.cjs.log` |  |
| ✔ | `pgp-aead-interop.cjs` | pass | 2884 ms | `reports/test-logs/20261118-204410/pgp-aead-interop.cjs.log` |  |
| ✔ | `pgp-aead.cjs` | pass | 114 ms | `reports/test-logs/20261118-204410/pgp-aead.cjs.log` |  |
| ✔ | `pgp-bundle.cjs` | pass | 1205 ms | `reports/test-logs/20261118-204410/pgp-bundle.cjs.log` |  |
| ✔ | `pgp-engine.cjs` | pass | 1812 ms | `reports/test-logs/20261118-204410/pgp-engine.cjs.log` |  |
| ⊘ | `pgp-gpg-interop.cjs` | env-skip | 98 ms | `reports/test-logs/20261118-204410/pgp-gpg-interop.cjs.log` | pgp-gpg-interop SKIPPED (gpg не е инсталиран) |
| ✔ | `pgp-keyflags.cjs` | pass | 235 ms | `reports/test-logs/20261118-204410/pgp-keyflags.cjs.log` |  |
| ✔ | `pgp-keyring.cjs` | pass | 5022 ms | `reports/test-logs/20261118-204410/pgp-keyring.cjs.log` |  |
| ✔ | `pgp-mpi.cjs` | pass | 149 ms | `reports/test-logs/20261118-204410/pgp-mpi.cjs.log` |  |
| ✔ | `pgp-path-encryption.cjs` | pass | 9522 ms | `reports/test-logs/20261118-204410/pgp-path-encryption.cjs.log` |  |
| ⏱ | `pgp-sign.cjs` | timeout | 180028 ms | `reports/test-logs/20261118-204410/pgp-sign.cjs.log` | таймаут след 180000 ms |
| ✔ | `pgp-tools.cjs` | pass | 3569 ms | `reports/test-logs/20261118-204410/pgp-tools.cjs.log` |  |
| ✔ | `pgp-unknown-subkey.cjs` | pass | 108 ms | `reports/test-logs/20261118-204410/pgp-unknown-subkey.cjs.log` |  |
| ✔ | `pgp-v6.cjs` | pass | 135 ms | `reports/test-logs/20261118-204410/pgp-v6.cjs.log` |  |
| ✔ | `pgp-workdir-encryption.cjs` | pass | 5915 ms | `reports/test-logs/20261118-204410/pgp-workdir-encryption.cjs.log` |  |
| ✔ | `pgp.cjs` | pass | 585 ms | `reports/test-logs/20261118-204410/pgp.cjs.log` |  |
| ✔ | `policy-gui.cjs` | pass | 134 ms | `reports/test-logs/20261118-204410/policy-gui.cjs.log` |  |
| ✔ | `port-hygiene.cjs` | pass | 549 ms | `reports/test-logs/20261118-204410/port-hygiene.cjs.log` |  |
| ✔ | `portal-api-map.cjs` | pass | 843 ms | `reports/test-logs/20261118-204410/portal-api-map.cjs.log` |  |
| ✔ | `portal-api-qr.cjs` | pass | 862 ms | `reports/test-logs/20261118-204410/portal-api-qr.cjs.log` |  |
| ✔ | `portal-archive.cjs` | pass | 1764 ms | `reports/test-logs/20261118-204410/portal-archive.cjs.log` |  |
| ✔ | `portal-card-link.cjs` | pass | 1248 ms | `reports/test-logs/20261118-204410/portal-card-link.cjs.log` |  |
| ✔ | `portal-chain.cjs` | pass | 1377 ms | `reports/test-logs/20261118-204410/portal-chain.cjs.log` |  |
| ✔ | `portal-config-api.cjs` | pass | 1388 ms | `reports/test-logs/20261118-204410/portal-config-api.cjs.log` |  |
| ✔ | `portal-config-files.cjs` | pass | 204 ms | `reports/test-logs/20261118-204410/portal-config-files.cjs.log` |  |
| ✔ | `portal-config-format.cjs` | pass | 184 ms | `reports/test-logs/20261118-204410/portal-config-format.cjs.log` |  |
| ✔ | `portal-config-ids.cjs` | pass | 136 ms | `reports/test-logs/20261118-204410/portal-config-ids.cjs.log` |  |
| ✔ | `portal-config-registry.cjs` | pass | 189 ms | `reports/test-logs/20261118-204410/portal-config-registry.cjs.log` |  |
| ✔ | `portal-config-seed.cjs` | pass | 1215 ms | `reports/test-logs/20261118-204410/portal-config-seed.cjs.log` |  |
| ✔ | `portal-config-sync.cjs` | pass | 1202 ms | `reports/test-logs/20261118-204410/portal-config-sync.cjs.log` |  |
| ✔ | `portal-config-template.cjs` | pass | 781 ms | `reports/test-logs/20261118-204410/portal-config-template.cjs.log` |  |
| ✔ | `portal-config-ui.cjs` | pass | 1469 ms | `reports/test-logs/20261118-204410/portal-config-ui.cjs.log` |  |
| ✔ | `portal-create-qr.cjs` | pass | 1189 ms | `reports/test-logs/20261118-204410/portal-create-qr.cjs.log` |  |
| ✔ | `portal-creation-contract.cjs` | pass | 933 ms | `reports/test-logs/20261118-204410/portal-creation-contract.cjs.log` |  |
| ✔ | `portal-file-page.cjs` | pass | 728 ms | `reports/test-logs/20261118-204410/portal-file-page.cjs.log` |  |
| ✔ | `portal-folder-artifacts.cjs` | pass | 1148 ms | `reports/test-logs/20261118-204410/portal-folder-artifacts.cjs.log` |  |
| ✔ | `portal-folder-button.cjs` | pass | 912 ms | `reports/test-logs/20261118-204410/portal-folder-button.cjs.log` |  |
| ✔ | `portal-folder-contract.cjs` | pass | 1110 ms | `reports/test-logs/20261118-204410/portal-folder-contract.cjs.log` |  |
| ✔ | `portal-folder-copy.cjs` | pass | 2444 ms | `reports/test-logs/20261118-204410/portal-folder-copy.cjs.log` |  |
| ✔ | `portal-folder-count.cjs` | pass | 1454 ms | `reports/test-logs/20261118-204410/portal-folder-count.cjs.log` |  |
| ✔ | `portal-folder-lock.cjs` | pass | 1087 ms | `reports/test-logs/20261118-204410/portal-folder-lock.cjs.log` |  |
| ✔ | `portal-folder-portal.cjs` | pass | 1075 ms | `reports/test-logs/20261118-204410/portal-folder-portal.cjs.log` |  |
| ✔ | `portal-folder-refs.cjs` | pass | 768 ms | `reports/test-logs/20261118-204410/portal-folder-refs.cjs.log` |  |
| ✔ | `portal-folder.cjs` | pass | 1019 ms | `reports/test-logs/20261118-204410/portal-folder.cjs.log` |  |
| ✔ | `portal-greeting.cjs` | pass | 110 ms | `reports/test-logs/20261118-204410/portal-greeting.cjs.log` |  |
| ✔ | `portal-hash-verify.cjs` | pass | 88 ms | `reports/test-logs/20261118-204410/portal-hash-verify.cjs.log` |  |
| ✔ | `portal-hidden-flag.cjs` | pass | 897 ms | `reports/test-logs/20261118-204410/portal-hidden-flag.cjs.log` |  |
| ✔ | `portal-html-sandbox.cjs` | pass | 728 ms | `reports/test-logs/20261118-204410/portal-html-sandbox.cjs.log` |  |
| ✔ | `portal-i18n.cjs` | pass | 83 ms | `reports/test-logs/20261118-204410/portal-i18n.cjs.log` |  |
| ✔ | `portal-integrity.cjs` | pass | 1222 ms | `reports/test-logs/20261118-204410/portal-integrity.cjs.log` |  |
| ✔ | `portal-mobile.cjs` | pass | 128 ms | `reports/test-logs/20261118-204410/portal-mobile.cjs.log` |  |
| ✔ | `portal-monitoring.cjs` | pass | 1320 ms | `reports/test-logs/20261118-204410/portal-monitoring.cjs.log` |  |
| ✔ | `portal-no-links.cjs` | pass | 1237 ms | `reports/test-logs/20261118-204410/portal-no-links.cjs.log` |  |
| ✔ | `portal-order.cjs` | pass | 1269 ms | `reports/test-logs/20261118-204410/portal-order.cjs.log` |  |
| ✔ | `portal-page-contract.cjs` | pass | 1085 ms | `reports/test-logs/20261118-204410/portal-page-contract.cjs.log` |  |
| ✔ | `portal-page-lang.cjs` | pass | 1346 ms | `reports/test-logs/20261118-204410/portal-page-lang.cjs.log` |  |
| ✔ | `portal-page-render.cjs` | pass | 1475 ms | `reports/test-logs/20261118-204410/portal-page-render.cjs.log` |  |
| ✔ | `portal-page.cjs` | pass | 1357 ms | `reports/test-logs/20261118-204410/portal-page.cjs.log` |  |
| ✔ | `portal-partial-page.cjs` | pass | 3353 ms | `reports/test-logs/20261118-204410/portal-partial-page.cjs.log` |  |
| ✔ | `portal-policy-secret-links.cjs` | pass | 109 ms | `reports/test-logs/20261118-204410/portal-policy-secret-links.cjs.log` |  |
| ✔ | `portal-qr-archive.cjs` | pass | 1297 ms | `reports/test-logs/20261118-204410/portal-qr-archive.cjs.log` |  |
| ✔ | `portal-qr-badge.cjs` | pass | 1414 ms | `reports/test-logs/20261118-204410/portal-qr-badge.cjs.log` |  |
| ✔ | `portal-qr-levels.cjs` | pass | 1777 ms | `reports/test-logs/20261118-204410/portal-qr-levels.cjs.log` |  |
| ✔ | `portal-qr-restore.cjs` | pass | 1163 ms | `reports/test-logs/20261118-204410/portal-qr-restore.cjs.log` |  |
| ✔ | `portal-readonly.cjs` | pass | 1280 ms | `reports/test-logs/20261118-204410/portal-readonly.cjs.log` |  |
| ✔ | `portal-root-page.cjs` | pass | 953 ms | `reports/test-logs/20261118-204410/portal-root-page.cjs.log` |  |
| ✔ | `portal-rules-applied.cjs` | pass | 1189 ms | `reports/test-logs/20261118-204410/portal-rules-applied.cjs.log` |  |
| ✔ | `portal-skin.cjs` | pass | 1540 ms | `reports/test-logs/20261118-204410/portal-skin.cjs.log` |  |
| ✔ | `portal-storage-fixed.cjs` | pass | 1399 ms | `reports/test-logs/20261118-204410/portal-storage-fixed.cjs.log` |  |
| ✔ | `portal-term.cjs` | pass | 1625 ms | `reports/test-logs/20261118-204410/portal-term.cjs.log` |  |
| ✔ | `portal-tokens.cjs` | pass | 1896 ms | `reports/test-logs/20261118-204410/portal-tokens.cjs.log` |  |
| ✔ | `portal-tree-all.cjs` | pass | 910 ms | `reports/test-logs/20261118-204410/portal-tree-all.cjs.log` |  |
| ✔ | `portal-two-panels.cjs` | pass | 242 ms | `reports/test-logs/20261118-204410/portal-two-panels.cjs.log` |  |
| ✔ | `portal-unlock-page.cjs` | pass | 921 ms | `reports/test-logs/20261118-204410/portal-unlock-page.cjs.log` |  |
| ✔ | `portal-upload-409.cjs` | pass | 1014 ms | `reports/test-logs/20261118-204410/portal-upload-409.cjs.log` |  |
| ✔ | `portal-variants.cjs` | pass | 85 ms | `reports/test-logs/20261118-204410/portal-variants.cjs.log` |  |
| ✔ | `powershell-scripts.cjs` | pass | 5976 ms | `reports/test-logs/20261118-204410/powershell-scripts.cjs.log` |  |
| ✔ | `preview-unsafe-types.cjs` | pass | 908 ms | `reports/test-logs/20261118-204410/preview-unsafe-types.cjs.log` |  |
| ✔ | `preview.cjs` | pass | 679 ms | `reports/test-logs/20261118-204410/preview.cjs.log` |  |
| ✔ | `problem.cjs` | pass | 88 ms | `reports/test-logs/20261118-204410/problem.cjs.log` |  |
| ✔ | `process-guards.cjs` | pass | 480 ms | `reports/test-logs/20261118-204410/process-guards.cjs.log` |  |
| ✔ | `public-gateway.cjs` | pass | 119 ms | `reports/test-logs/20261118-204410/public-gateway.cjs.log` |  |
| ✔ | `public-package.cjs` | pass | 3306 ms | `reports/test-logs/20261118-204410/public-package.cjs.log` |  |
| ✔ | `public-rate-limit.cjs` | pass | 2888 ms | `reports/test-logs/20261118-204410/public-rate-limit.cjs.log` |  |
| ✔ | `public-route-allowlist.cjs` | pass | 963 ms | `reports/test-logs/20261118-204410/public-route-allowlist.cjs.log` |  |
| ✔ | `publish-script.cjs` | pass | 1659 ms | `reports/test-logs/20261118-204410/publish-script.cjs.log` |  |
| ✔ | `qr-dispatch.cjs` | pass | 1001 ms | `reports/test-logs/20261118-204410/qr-dispatch.cjs.log` |  |
| ✔ | `qr-leads-to-folder.cjs` | pass | 930 ms | `reports/test-logs/20261118-204410/qr-leads-to-folder.cjs.log` |  |
| ✔ | `qr-rollback.cjs` | pass | 108 ms | `reports/test-logs/20261118-204410/qr-rollback.cjs.log` |  |
| ✔ | `qr-share-links.cjs` | pass | 1657 ms | `reports/test-logs/20261118-204410/qr-share-links.cjs.log` |  |
| ✔ | `raspberrypi-compat.cjs` | pass | 119 ms | `reports/test-logs/20261118-204410/raspberrypi-compat.cjs.log` |  |
| ✔ | `rate-limit.cjs` | pass | 9023 ms | `reports/test-logs/20261118-204410/rate-limit.cjs.log` |  |
| ✔ | `rbac-default-matrix.cjs` | pass | 2437 ms | `reports/test-logs/20261118-204410/rbac-default-matrix.cjs.log` |  |
| ✔ | `rbac-sso.cjs` | pass | 927 ms | `reports/test-logs/20261118-204410/rbac-sso.cjs.log` |  |
| ✔ | `rbac.cjs` | pass | 2005 ms | `reports/test-logs/20261118-204410/rbac.cjs.log` |  |
| ✔ | `readiness-integrity.cjs` | pass | 2847 ms | `reports/test-logs/20261118-204410/readiness-integrity.cjs.log` |  |
| ✔ | `readiness.cjs` | pass | 876 ms | `reports/test-logs/20261118-204410/readiness.cjs.log` |  |
| ✔ | `real-journey.cjs` | pass | 3742 ms | `reports/test-logs/20261118-204410/real-journey.cjs.log` |  |
| ✔ | `regression-guards.cjs` | pass | 222 ms | `reports/test-logs/20261118-204410/regression-guards.cjs.log` |  |
| ✘ | `release-acceptance.cjs` | fail | 122 ms | `reports/test-logs/20261118-204410/release-acceptance.cjs.log` | AssertionError [ERR_ASSERTION]: липсва dist\hapi_enterprise-0.69.244.tar.gz — пусни node scripts/build-release.cjs |
| ✔ | `release-archive-ignored.cjs` | pass | 2615 ms | `reports/test-logs/20261118-204410/release-archive-ignored.cjs.log` |  |
| ✔ | `release-archive-paths.cjs` | pass | 101 ms | `reports/test-logs/20261118-204410/release-archive-paths.cjs.log` |  |
| ✔ | `release-notes.cjs` | pass | 549 ms | `reports/test-logs/20261118-204410/release-notes.cjs.log` |  |
| ✘ | `release-status.cjs` | fail | 2045 ms | `reports/test-logs/20261118-204410/release-status.cjs.log` | throw new AssertionError(obj); |
| ✔ | `release-tooling.cjs` | pass | 102 ms | `reports/test-logs/20261118-204410/release-tooling.cjs.log` |  |
| ✔ | `release-workflow-assets.cjs` | pass | 67 ms | `reports/test-logs/20261118-204410/release-workflow-assets.cjs.log` |  |
| ✔ | `render-sinks-global.cjs` | pass | 146 ms | `reports/test-logs/20261118-204410/render-sinks-global.cjs.log` |  |
| ✔ | `report-api.cjs` | pass | 966 ms | `reports/test-logs/20261118-204410/report-api.cjs.log` |  |
| ✔ | `report-manifest.cjs` | pass | 81 ms | `reports/test-logs/20261118-204410/report-manifest.cjs.log` |  |
| ✔ | `report-manifests.cjs` | pass | 92 ms | `reports/test-logs/20261118-204410/report-manifests.cjs.log` |  |
| ✔ | `report-package.cjs` | pass | 969 ms | `reports/test-logs/20261118-204410/report-package.cjs.log` |  |
| ✔ | `report-qr.cjs` | pass | 455 ms | `reports/test-logs/20261118-204410/report-qr.cjs.log` |  |
| ✔ | `report-render.cjs` | pass | 328 ms | `reports/test-logs/20261118-204410/report-render.cjs.log` |  |
| ✔ | `report-stamp.cjs` | pass | 416 ms | `reports/test-logs/20261118-204410/report-stamp.cjs.log` |  |
| ✔ | `report-studio-removed.cjs` | pass | 130 ms | `reports/test-logs/20261118-204410/report-studio-removed.cjs.log` |  |
| ✔ | `report-table-header-repeat.cjs` | pass | 450 ms | `reports/test-logs/20261118-204410/report-table-header-repeat.cjs.log` |  |
| ✔ | `report-tsa-e2e.cjs` | pass | 1484 ms | `reports/test-logs/20261118-204410/report-tsa-e2e.cjs.log` |  |
| ✔ | `respond.cjs` | pass | 129 ms | `reports/test-logs/20261118-204410/respond.cjs.log` |  |
| ✔ | `resume-transfer.cjs` | pass | 1729 ms | `reports/test-logs/20261118-204410/resume-transfer.cjs.log` |  |
| ✔ | `retention-audit-lines.cjs` | pass | 147 ms | `reports/test-logs/20261118-204410/retention-audit-lines.cjs.log` |  |
| ✔ | `retention-audit.cjs` | pass | 1145 ms | `reports/test-logs/20261118-204410/retention-audit.cjs.log` |  |
| ✔ | `retention-cost.cjs` | pass | 430 ms | `reports/test-logs/20261118-204410/retention-cost.cjs.log` |  |
| ✔ | `retention-evidence.cjs` | pass | 112 ms | `reports/test-logs/20261118-204410/retention-evidence.cjs.log` |  |
| ✔ | `retention.cjs` | pass | 913 ms | `reports/test-logs/20261118-204410/retention.cjs.log` |  |
| ✔ | `rfc3161-api.cjs` | pass | 883 ms | `reports/test-logs/20261118-204410/rfc3161-api.cjs.log` |  |
| ✔ | `rollback.cjs` | pass | 1110 ms | `reports/test-logs/20261118-204410/rollback.cjs.log` |  |
| ✔ | `rules-config.cjs` | pass | 180 ms | `reports/test-logs/20261118-204410/rules-config.cjs.log` |  |
| ✔ | `rules-declarations.cjs` | pass | 111 ms | `reports/test-logs/20261118-204410/rules-declarations.cjs.log` |  |
| ✔ | `rules-invalid.cjs` | pass | 935 ms | `reports/test-logs/20261118-204410/rules-invalid.cjs.log` |  |
| ✔ | `rules-parity.cjs` | pass | 97 ms | `reports/test-logs/20261118-204410/rules-parity.cjs.log` |  |
| ✔ | `runtime-config.cjs` | pass | 211 ms | `reports/test-logs/20261118-204410/runtime-config.cjs.log` |  |
| ✔ | `runtime-limits.cjs` | pass | 963 ms | `reports/test-logs/20261118-204410/runtime-limits.cjs.log` |  |
| ✔ | `scenario-matrix.cjs` | pass | 210 ms | `reports/test-logs/20261118-204410/scenario-matrix.cjs.log` |  |
| ✔ | `schema-reality.cjs` | pass | 147 ms | `reports/test-logs/20261118-204410/schema-reality.cjs.log` |  |
| ✔ | `sealed-vault.cjs` | pass | 117 ms | `reports/test-logs/20261118-204410/sealed-vault.cjs.log` |  |
| ✔ | `search-api.cjs` | pass | 980 ms | `reports/test-logs/20261118-204410/search-api.cjs.log` |  |
| ✔ | `secret-exposure.cjs` | pass | 994 ms | `reports/test-logs/20261118-204410/secret-exposure.cjs.log` |  |
| ✔ | `secret-links.cjs` | pass | 7637 ms | `reports/test-logs/20261118-204410/secret-links.cjs.log` |  |
| ✔ | `secret-lock.cjs` | pass | 490 ms | `reports/test-logs/20261118-204410/secret-lock.cjs.log` |  |
| ✔ | `secret-panel.cjs` | pass | 7833 ms | `reports/test-logs/20261118-204410/secret-panel.cjs.log` |  |
| ✔ | `secret-patterns.cjs` | pass | 2792 ms | `reports/test-logs/20261118-204410/secret-patterns.cjs.log` |  |
| ✔ | `secret-sweep.cjs` | pass | 294 ms | `reports/test-logs/20261118-204410/secret-sweep.cjs.log` |  |
| ✔ | `security-defaults.cjs` | pass | 1131 ms | `reports/test-logs/20261118-204410/security-defaults.cjs.log` |  |
| ✔ | `send.cjs` | pass | 3445 ms | `reports/test-logs/20261118-204410/send.cjs.log` |  |
| ✔ | `sensor-settings.cjs` | pass | 2657 ms | `reports/test-logs/20261118-204410/sensor-settings.cjs.log` |  |
| ✔ | `sensors-telemetry.cjs` | pass | 5702 ms | `reports/test-logs/20261118-204410/sensors-telemetry.cjs.log` |  |
| ✔ | `sensors.cjs` | pass | 1409 ms | `reports/test-logs/20261118-204410/sensors.cjs.log` |  |
| ✔ | `server-modules.cjs` | pass | 139 ms | `reports/test-logs/20261118-204410/server-modules.cjs.log` |  |
| ✔ | `server-structure.cjs` | pass | 95 ms | `reports/test-logs/20261118-204410/server-structure.cjs.log` |  |
| ✔ | `settings-defaults.cjs` | pass | 452 ms | `reports/test-logs/20261118-204410/settings-defaults.cjs.log` |  |
| ✔ | `settings-policies.cjs` | pass | 1469 ms | `reports/test-logs/20261118-204410/settings-policies.cjs.log` |  |
| ✔ | `share-links.cjs` | pass | 1150 ms | `reports/test-logs/20261118-204410/share-links.cjs.log` |  |
| ✔ | `shared-data-access.cjs` | pass | 778 ms | `reports/test-logs/20261118-204410/shared-data-access.cjs.log` |  |
| ✔ | `shared-data-burst.cjs` | pass | 3182 ms | `reports/test-logs/20261118-204410/shared-data-burst.cjs.log` |  |
| ✔ | `shared-data-lock.cjs` | pass | 531 ms | `reports/test-logs/20261118-204410/shared-data-lock.cjs.log` |  |
| ✔ | `shared-data-processes.cjs` | pass | 2902 ms | `reports/test-logs/20261118-204410/shared-data-processes.cjs.log` |  |
| ✔ | `shared-data.cjs` | pass | 352 ms | `reports/test-logs/20261118-204410/shared-data.cjs.log` |  |
| ✔ | `shared-mode-shutdown.cjs` | pass | 678 ms | `reports/test-logs/20261118-204410/shared-mode-shutdown.cjs.log` |  |
| ✔ | `signed-url-restart.cjs` | pass | 2688 ms | `reports/test-logs/20261118-204410/signed-url-restart.cjs.log` |  |
| ✔ | `signing-fallback.cjs` | pass | 904 ms | `reports/test-logs/20261118-204410/signing-fallback.cjs.log` |  |
| ✔ | `signing.cjs` | pass | 776 ms | `reports/test-logs/20261118-204410/signing.cjs.log` |  |
| ✔ | `single-source.cjs` | pass | 80 ms | `reports/test-logs/20261118-204410/single-source.cjs.log` |  |
| ✔ | `smoke.cjs` | pass | 1426 ms | `reports/test-logs/20261118-204410/smoke.cjs.log` |  |
| ✘ | `source-inventory.cjs` | fail | 213 ms | `reports/test-logs/20261118-204410/source-inventory.cjs.log` | Error: Command failed: C:\nvm4w\nodejs\node.exe C:\dev\hAPI\scripts\source-inventory.cjs --check |
| ✔ | `sqlite-backup.cjs` | pass | 215 ms | `reports/test-logs/20261118-204410/sqlite-backup.cjs.log` |  |
| ✔ | `sqlite-size.cjs` | pass | 190 ms | `reports/test-logs/20261118-204410/sqlite-size.cjs.log` |  |
| ✘ | `sqlite-snapshot-safety.cjs` | fail | 185 ms | `reports/test-logs/20261118-204410/sqlite-snapshot-safety.cjs.log` | Error: EPERM: operation not permitted, symlink 'C:\Users\Pasev\AppData\Local\Temp\portal-snapshot-safety-UuGf2G\do-not-t |
| ✔ | `sqlite-store.cjs` | pass | 220 ms | `reports/test-logs/20261118-204410/sqlite-store.cjs.log` |  |
| ✔ | `sse-ticket.cjs` | pass | 1347 ms | `reports/test-logs/20261118-204410/sse-ticket.cjs.log` |  |
| ✔ | `start-entrypoint.cjs` | pass | 1611 ms | `reports/test-logs/20261118-204410/start-entrypoint.cjs.log` |  |
| ✔ | `start-portal-open.cjs` | pass | 1793 ms | `reports/test-logs/20261118-204410/start-portal-open.cjs.log` |  |
| ✔ | `start-token-required.cjs` | pass | 3412 ms | `reports/test-logs/20261118-204410/start-token-required.cjs.log` |  |
| ✔ | `static-cache.cjs` | pass | 695 ms | `reports/test-logs/20261118-204410/static-cache.cjs.log` |  |
| ✔ | `static-etag.cjs` | pass | 741 ms | `reports/test-logs/20261118-204410/static-etag.cjs.log` |  |
| ✔ | `statik-links.cjs` | pass | 900 ms | `reports/test-logs/20261118-204410/statik-links.cjs.log` |  |
| ✔ | `storage-check.cjs` | pass | 968 ms | `reports/test-logs/20261118-204410/storage-check.cjs.log` |  |
| ✔ | `storage-default-location.cjs` | pass | 171 ms | `reports/test-logs/20261118-204410/storage-default-location.cjs.log` |  |
| ✘ | `storage-migrate.cjs` | fail | 109 ms | `reports/test-logs/20261118-204410/storage-migrate.cjs.log` | Error: EPERM: operation not permitted, symlink 'C:\Users\Pasev\AppData\Local\Temp\portal-migrate-wAIanQ\src\files\sample |
| ✔ | `storage-mirror.cjs` | pass | 1467 ms | `reports/test-logs/20261118-204410/storage-mirror.cjs.log` |  |
| ✘ | `storage-paths.cjs` | fail | 103 ms | `reports/test-logs/20261118-204410/storage-paths.cjs.log` | Error: EPERM: operation not permitted, symlink 'C:\Users\Pasev\AppData\Local\Temp\portal-storage-OAneIM' -> 'C:\Users\Pa |
| ✔ | `storage-roots.cjs` | pass | 2266 ms | `reports/test-logs/20261118-204410/storage-roots.cjs.log` |  |
| ✔ | `storage-tree-api.cjs` | pass | 4493 ms | `reports/test-logs/20261118-204410/storage-tree-api.cjs.log` |  |
| ✔ | `storage-tree.cjs` | pass | 219 ms | `reports/test-logs/20261118-204410/storage-tree.cjs.log` |  |
| ✘ | `storage.cjs` | fail | 110 ms | `reports/test-logs/20261118-204410/storage.cjs.log` | Error: EPERM: operation not permitted, symlink 'C:\Users\Pasev\AppData\Local\Temp\portal-storage-0urqEn\external-marker' |
| ✔ | `store-accessors.cjs` | pass | 657 ms | `reports/test-logs/20261118-204410/store-accessors.cjs.log` |  |
| ✔ | `store-migration.cjs` | pass | 389 ms | `reports/test-logs/20261118-204410/store-migration.cjs.log` |  |
| ✔ | `tag-version.cjs` | pass | 431 ms | `reports/test-logs/20261118-204410/tag-version.cjs.log` |  |
| ✔ | `taxonomy-contract.cjs` | pass | 97 ms | `reports/test-logs/20261118-204410/taxonomy-contract.cjs.log` |  |
| ✔ | `taxonomy.cjs` | pass | 1083 ms | `reports/test-logs/20261118-204410/taxonomy.cjs.log` |  |
| ✔ | `transfer-mirror.cjs` | pass | 1517 ms | `reports/test-logs/20261118-204410/transfer-mirror.cjs.log` |  |
| ✔ | `tsa-breaker.cjs` | pass | 851 ms | `reports/test-logs/20261118-204410/tsa-breaker.cjs.log` |  |
| ✔ | `tsa-client.cjs` | pass | 70 ms | `reports/test-logs/20261118-204410/tsa-client.cjs.log` |  |
| ✔ | `tsa-evidence.cjs` | pass | 858 ms | `reports/test-logs/20261118-204410/tsa-evidence.cjs.log` |  |
| ✔ | `tsa-insecure-url.cjs` | pass | 1924 ms | `reports/test-logs/20261118-204410/tsa-insecure-url.cjs.log` |  |
| ✔ | `ui-block-aria.cjs` | pass | 1018 ms | `reports/test-logs/20261118-204410/ui-block-aria.cjs.log` |  |
| ✔ | `ui-coverage.cjs` | pass | 92 ms | `reports/test-logs/20261118-204410/ui-coverage.cjs.log` |  |
| ✔ | `ui-css-split.cjs` | pass | 778 ms | `reports/test-logs/20261118-204410/ui-css-split.cjs.log` |  |
| ✔ | `ui-dialog-size.cjs` | pass | 71 ms | `reports/test-logs/20261118-204410/ui-dialog-size.cjs.log` |  |
| ✔ | `ui-field-labels.cjs` | pass | 108 ms | `reports/test-logs/20261118-204410/ui-field-labels.cjs.log` |  |
| ✔ | `ui-folder-note-race.cjs` | pass | 3061 ms | `reports/test-logs/20261118-204410/ui-folder-note-race.cjs.log` |  |
| ✘ | `ui-i18n-ratchet.cjs` | fail | 80 ms | `reports/test-logs/20261118-204410/ui-i18n-ratchet.cjs.log` | AssertionError [ERR_ASSERTION]: taxonomy.data.js е нов модул без измерване — добави реда му в CEILING на този тест (и по |
| ✔ | `ui-i18n.cjs` | pass | 330 ms | `reports/test-logs/20261118-204410/ui-i18n.cjs.log` |  |
| ✔ | `ui-icons.cjs` | pass | 71 ms | `reports/test-logs/20261118-204410/ui-icons.cjs.log` |  |
| ✔ | `ui-inline-style-csp.cjs` | pass | 80 ms | `reports/test-logs/20261118-204410/ui-inline-style-csp.cjs.log` |  |
| ✔ | `ui-layout-rules.cjs` | pass | 86 ms | `reports/test-logs/20261118-204410/ui-layout-rules.cjs.log` |  |
| ✔ | `ui-motion.cjs` | pass | 60 ms | `reports/test-logs/20261118-204410/ui-motion.cjs.log` |  |
| ✔ | `ui-nav-outside-click.cjs` | pass | 821 ms | `reports/test-logs/20261118-204410/ui-nav-outside-click.cjs.log` |  |
| ✔ | `ui-nav-symmetry.cjs` | pass | 98 ms | `reports/test-logs/20261118-204410/ui-nav-symmetry.cjs.log` |  |
| ✔ | `ui-navigation.cjs` | pass | 91 ms | `reports/test-logs/20261118-204410/ui-navigation.cjs.log` |  |
| ✔ | `ui-portal-functions.cjs` | pass | 1099 ms | `reports/test-logs/20261118-204410/ui-portal-functions.cjs.log` |  |
| ✔ | `ui-portal-tree.cjs` | pass | 1199 ms | `reports/test-logs/20261118-204410/ui-portal-tree.cjs.log` |  |
| ✔ | `ui-progress.cjs` | pass | 63 ms | `reports/test-logs/20261118-204410/ui-progress.cjs.log` |  |
| ✔ | `ui-report-buttons.cjs` | pass | 1429 ms | `reports/test-logs/20261118-204410/ui-report-buttons.cjs.log` |  |
| ✔ | `ui-settings-sections.cjs` | pass | 207 ms | `reports/test-logs/20261118-204410/ui-settings-sections.cjs.log` |  |
| ✔ | `ui-shell-nav.cjs` | pass | 1073 ms | `reports/test-logs/20261118-204410/ui-shell-nav.cjs.log` |  |
| ✔ | `ui-skin.cjs` | pass | 61 ms | `reports/test-logs/20261118-204410/ui-skin.cjs.log` |  |
| ✔ | `ui-spacing.cjs` | pass | 67 ms | `reports/test-logs/20261118-204410/ui-spacing.cjs.log` |  |
| ✔ | `ui-version.cjs` | pass | 75 ms | `reports/test-logs/20261118-204410/ui-version.cjs.log` |  |
| ✔ | `unfinished-register.cjs` | pass | 68 ms | `reports/test-logs/20261118-204410/unfinished-register.cjs.log` |  |
| ✔ | `update-repo.cjs` | pass | 1082 ms | `reports/test-logs/20261118-204410/update-repo.cjs.log` |  |
| ✔ | `upload-rollback-guard.cjs` | pass | 65 ms | `reports/test-logs/20261118-204410/upload-rollback-guard.cjs.log` |  |
| ✔ | `upload-sessions.cjs` | pass | 935 ms | `reports/test-logs/20261118-204410/upload-sessions.cjs.log` |  |
| ✔ | `verify-runner.cjs` | pass | 1939 ms | `reports/test-logs/20261118-204410/verify-runner.cjs.log` |  |
| ✔ | `verify-verdict.cjs` | pass | 210 ms | `reports/test-logs/20261118-204410/verify-verdict.cjs.log` |  |
| ✔ | `versioning.cjs` | pass | 1113 ms | `reports/test-logs/20261118-204410/versioning.cjs.log` |  |
| ✔ | `virtual-storage.cjs` | pass | 86 ms | `reports/test-logs/20261118-204410/virtual-storage.cjs.log` |  |
| ✔ | `visitor-sensors.cjs` | pass | 572 ms | `reports/test-logs/20261118-204410/visitor-sensors.cjs.log` |  |
| ✔ | `visitors-panel.cjs` | pass | 993 ms | `reports/test-logs/20261118-204410/visitors-panel.cjs.log` |  |
| ✔ | `webhook-events.cjs` | pass | 120 ms | `reports/test-logs/20261118-204410/webhook-events.cjs.log` |  |
| ✔ | `webhooks.cjs` | pass | 2691 ms | `reports/test-logs/20261118-204410/webhooks.cjs.log` |  |
| ✔ | `whitebox-invariants.cjs` | pass | 114 ms | `reports/test-logs/20261118-204410/whitebox-invariants.cjs.log` |  |
| ✔ | `whitebox-security.cjs` | pass | 400 ms | `reports/test-logs/20261118-204410/whitebox-security.cjs.log` |  |
| ✔ | `worm.cjs` | pass | 158 ms | `reports/test-logs/20261118-204410/worm.cjs.log` |  |
