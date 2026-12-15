# Промени в hAPI Enterprise

Тази версия: **0.69.247**. Пълната история е в [CHANGELOG.md](https://github.com/PasevSU/hAPI/blob/main/CHANGELOG.md).

## 0.69.247

- **Add-on-ът се инсталира и обновява отново.** `image:` в `hapi_enterprise/config.yaml`
  е премахнато: GitHub Actions спря заради билинг блокировка на акаунта („account is locked
  due to a billing issue“), затова `.github/workflows/addon-image.yml` не публикува таг в
  `ghcr.io` и Supervisor теглеше несъществуващ образ. Без `image:` store-ът строи образа на
  машината — измерено 129 s на Raspberry Pi 4.
- **Връщане назад е един ред.** След като Actions тръгнат и образът за версията е публикуван
  в `ghcr.io`, редът `image: "ghcr.io/pasevsu/{arch}-addon-hapi_enterprise"` се връща в
  `hapi_enterprise/config.yaml` (шаблонът е записан в коментара на същото място).
- **Проверките приемат и двете състояния.** `tests/ha-compatibility.cjs` (HA-M14) и
  `tests/addon-image-pipeline.cjs` вече не изискват `image:` — при липсата му проверяват
  само, че workflow-ът строи всички обявени архитектури и сваля owner-а до малки букви, а в
  изхода пишат „store-ът строи локално“. `scripts/sync-local-addon.ps1` не се проваля, когато
  няма какво да изключи в локалното копие.
