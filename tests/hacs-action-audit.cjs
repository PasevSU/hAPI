'use strict';

// Локален еквивалент на валидаторите, които `hacs/action` пуска за категория `integration`.
// Правилата са преписани от изтегления изходен код на `hacs/integration`:
//   action/action.py                  → CATEGORIES, отказ за частно/архивирано хранилище
//   validate/manager.py               → кой валидатор се пуска (категория / ignore / fork)
//   validate/hacsjson.py              → HACS_MANIFEST_JSON_SCHEMA, additionalProperties: PREVENT_EXTRA
//   validate/integration_manifest.py  → INTEGRATION_MANIFEST_JSON_SCHEMA, ALLOW_EXTRA
//   validate/integration_categories.py→ списък от HA core, максимум 3, без повторения
//   validate/brands.py                → custom_components/<dir>/brand/icon.png в дървото
//   validate/information.py           → readme/info файл в корена
//   repositories/integration.py       → точно една папка в custom_components/
// Метаданните на хранилището (archived / description / has_issues / topics / license) идват
// от GitHub API и се подават с `--meta=<json>` (изходът на `gh api repos/<owner>/<repo>`),
// за да остане проверката детерминирана и да минава без мрежа в общия тестов пакет.
//
//   node tests/hacs-action-audit.cjs
//   node tests/hacs-action-audit.cjs --root=<хранилище> --meta=<github-repo.json>

const { readdirSync, readFileSync, existsSync } = require('node:fs');
const { join, resolve } = require('node:path');

// Ключовете на hacs.json: схемата е с `additionalProperties: false`, затова всеки
// допълнителен ключ е провал (напр. `release_filter`, който НЕ е в схемата).
const HACS_ALLOWED_KEYS = [
  'content_in_root',
  'country',
  'filename',
  'hacs',
  'hide_default_branch',
  'homeassistant',
  'persistent_directory',
  'render_readme',
  'zip_release',
  'name',
];

// От custom_components/hacs/utils/integration_categories.py (hacs/integration), който се
// генерира от HA core. Вграден е, за да не се тегли мрежа при всяко пускане.
const HACS_INTEGRATION_CATEGORIES = [
  'ai_voice',
  'ai_voice.ai_models',
  'ai_voice.image_recognition',
  'ai_voice.speech',
  'ai_voice.voice_assistants',
  'appliances_cleaning',
  'appliances_cleaning.cleaning',
  'appliances_cleaning.cooking',
  'appliances_cleaning.laundry',
  'blinds_curtains',
  'buttons_remotes',
  'climate',
  'climate.air_purifiers_humidifiers',
  'climate.fans_ventilation',
  'climate.heat_pumps_air_conditioning',
  'climate.thermostats_heating',
  'climate.water_heaters',
  'computers_network',
  'computers_network.cloud_developer_tools',
  'computers_network.monitoring',
  'computers_network.nas_servers',
  'computers_network.printers',
  'computers_network.routers_network',
  'diy_makers',
  'diy_makers.boards_hardware',
  'diy_makers.web_data_connectors',
  'energy',
  'energy.backup_power',
  'energy.energy_prices',
  'energy.ev_charging',
  'energy.meters_monitoring',
  'energy.solar_batteries',
  'finance',
  'garden_plants',
  'health_wellbeing',
  'helpers',
  'helpers.calculate_value',
  'helpers.store_value',
  'hubs_protocols',
  'hubs_protocols.building_automation',
  'hubs_protocols.smart_home_hubs',
  'hubs_protocols.wireless_protocols',
  'lighting',
  'lighting.bulbs_lamps',
  'lighting.led_strips_controllers',
  'lighting.lighting_systems',
  'local_services',
  'media_entertainment',
  'media_entertainment.gaming',
  'media_entertainment.music_radio_services',
  'media_entertainment.speakers_audio',
  'media_entertainment.tv_streaming',
  'messaging_notifications',
  'messaging_notifications.chat_apps',
  'messaging_notifications.email_sms_calls',
  'messaging_notifications.push_notifications',
  'news_social_media',
  'other_ecosystems',
  'pets',
  'plugs_switches',
  'presence_location',
  'presence_location.network_presence',
  'presence_location.phones_companion_apps',
  'presence_location.trackers',
  'productivity_information',
  'productivity_information.calendars_todos',
  'productivity_information.documents_photos',
  'productivity_information.shopping_groceries',
  'security_safety',
  'security_safety.alarm_systems',
  'security_safety.cameras',
  'security_safety.doorbells_intercoms',
  'security_safety.locks_access',
  'security_safety.smoke_co_alarms',
  'sensors',
  'sensors.air_quality',
  'sensors.door_window',
  'sensors.motion_presence',
  'sensors.temperature_humidity',
  'vehicles_transport',
  'vehicles_transport.bikes_scooters',
  'vehicles_transport.cars_evs',
  'vehicles_transport.flights',
  'vehicles_transport.public_transport',
  'water',
  'water.meters_leak_detection',
  'water.pools_spas',
  'water.water_treatment',
  'weather_alerts',
  'weather_alerts.air_quality_pollen',
  'weather_alerts.forecasts',
  'weather_alerts.public_warnings',
];

// Малкият набор в const.py, който HACS пропуска веднага, без да тегли SPDX списъка.
const HACS_LICENSES_FAST_PASS = new Set([
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'CC0-1.0',
  'CDDL-1.0',
  'EPL-2.0',
  'GPL-2.0',
  'GPL-3.0',
  'LGPL-2.1',
  'LGPL-3.0',
  'MIT',
  'MPL-2.0',
]);

// LOCALE в custom_components/hacs/const.py: за тези кодове присъствието е потвърдено.
const HACS_LOCALE_CONFIRMED = new Set(['BG']);

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function readArg(argv, name) {
  const hit = argv.find((a) => a.startsWith(`${name}=`));
  return hit ? hit.slice(name.length + 1) : '';
}

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isUrl(value) {
  if (typeof value !== 'string' || !/^https?:\/\//.test(value)) return false;
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

// Дървото на хранилището, както го вижда GitHub: без `.git` и без `node_modules`
// (последното не се качва и затова не е част от `treefiles` на HACS).
function walkTree(root, rel, out) {
  const abs = rel ? join(root, rel) : root;
  for (const entry of readdirSync(abs, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const childRel = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      out.dirs.add(childRel);
      walkTree(root, childRel, out);
    } else if (entry.isFile()) {
      out.files.add(childRel);
    }
  }
  return out;
}

function readJson(file) {
  try {
    return { value: JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')) };
  } catch (err) {
    return { error: err.message };
  }
}

function main() {
  const argv = process.argv.slice(2);
  const root = resolve(readArg(argv, '--root') || join(__dirname, '..'));
  const metaPath = readArg(argv, '--meta');
  const results = [];
  const record = (name, status, detail) => results.push({ name, status, detail });

  const tree = walkTree(root, '', { files: new Set(), dirs: new Set() });

  // repositories/integration.py: `custom_components` трябва да съдържа точно една папка,
  // иначе HACS хвърля AddonRepositoryException / „Repository structure is not compliant“.
  const integrationDirs = [...tree.dirs]
    .filter((d) => d.startsWith('custom_components/') && !d.slice('custom_components/'.length).includes('/'))
    .sort();
  const integrationPath = integrationDirs.length === 1 ? integrationDirs[0] : '';
  const integrationName = integrationPath ? integrationPath.split('/').pop() : '';
  if (integrationDirs.length === 1) {
    record('repository-structure', 'PASS', `${integrationPath} (единствена папка в custom_components/)`);
  } else {
    record(
      'repository-structure',
      'FAIL',
      `в custom_components/ има ${integrationDirs.length} папки (${integrationDirs.join(', ') || 'няма'}), HACS иска точно 1`
    );
  }

  // validate/information.py: в корена трябва да има readme / readme.md / info / info.md.
  const infoFiles = [...tree.files].filter((f) => !f.includes('/') && /^(readme|readme\.md|info|info\.md)$/i.test(f));
  if (infoFiles.length) {
    record('information', 'PASS', infoFiles.join(', '));
  } else {
    record('information', 'FAIL', 'липсва readme.md / readme / info / info.md в корена');
  }

  // validate/hacsjson.py
  const hacsPath = join(root, 'hacs.json');
  let hacs = null;
  if (!existsSync(hacsPath)) {
    record('hacsjson', 'FAIL', 'липсва hacs.json');
  } else {
    const parsed = readJson(hacsPath);
    if (parsed.error) {
      record('hacsjson', 'FAIL', `hacs.json е невалиден JSON: ${parsed.error}`);
    } else if (!isObject(parsed.value)) {
      record('hacsjson', 'FAIL', 'hacs.json не е обект');
    } else {
      hacs = parsed.value;
      const problems = [];
      const extra = Object.keys(hacs).filter((k) => !HACS_ALLOWED_KEYS.includes(k));
      if (extra.length) problems.push(`забранени ключове (схемата е PREVENT_EXTRA): ${extra.join(', ')}`);
      if (typeof hacs.name !== 'string' || !hacs.name.trim()) problems.push('липсва name');
      if ('content_in_root' in hacs && typeof hacs.content_in_root !== 'boolean')
        problems.push('content_in_root не е bool');
      if ('zip_release' in hacs && typeof hacs.zip_release !== 'boolean') problems.push('zip_release не е bool');
      if (hacs.zip_release === true && typeof hacs.filename !== 'string') problems.push('zip_release изисква filename');
      if ('filename' in hacs && typeof hacs.filename !== 'string') problems.push('filename не е string');
      if ('hacs' in hacs && typeof hacs.hacs !== 'string') problems.push('hacs не е string');
      if ('homeassistant' in hacs && typeof hacs.homeassistant !== 'string') problems.push('homeassistant не е string');
      if ('persistent_directory' in hacs && typeof hacs.persistent_directory !== 'string') {
        problems.push('persistent_directory не е string');
      }
      if ('hide_default_branch' in hacs && typeof hacs.hide_default_branch !== 'boolean') {
        problems.push('hide_default_branch не е bool');
      }
      if ('render_readme' in hacs && typeof hacs.render_readme !== 'boolean') problems.push('render_readme не е bool');
      if ('country' in hacs) {
        const list = Array.isArray(hacs.country) ? hacs.country : [hacs.country];
        if (!list.length) problems.push('country е празен');
        for (const code of list) {
          if (typeof code !== 'string' || !/^[A-Z]{2}$/.test(code)) {
            problems.push(`country "${code}" не е двубуквен код с главни букви`);
          } else if (!HACS_LOCALE_CONFIRMED.has(code)) {
            // Пълният LOCALE списък не е вграден; проверката е strict — кодът трябва да е
            // сред потвърдените, иначе се маркира като непроверен.
            problems.push(`country "${code}" не е сред потвърдените в LOCALE кодове`);
          }
        }
      }
      if (problems.length) {
        record('hacsjson', 'FAIL', problems.join('; '));
      } else {
        const countries = 'country' in hacs ? (Array.isArray(hacs.country) ? hacs.country : [hacs.country]) : [];
        record(
          'hacsjson',
          'PASS',
          `ключове: ${Object.keys(hacs).join(', ')}${countries.length ? ` (country: ${countries.join('/')})` : ''}`
        );
      }
    }
  }

  // validate/integration_manifest.py + repositories/integration.py (чете manifest.json от
  // custom_components/<dir>/manifest.json)
  let manifest = null;
  const manifestRel = integrationPath ? `${integrationPath}/manifest.json` : '';
  if (!manifestRel || !tree.files.has(manifestRel)) {
    record('integration_manifest', 'FAIL', `липсва ${manifestRel || 'custom_components/<dir>/manifest.json'}`);
  } else {
    const parsed = readJson(join(root, manifestRel));
    if (parsed.error || !isObject(parsed.value)) {
      record('integration_manifest', 'FAIL', `${manifestRel}: невалиден JSON (${parsed.error || 'не е обект'})`);
    } else {
      manifest = parsed.value;
      const problems = [];
      for (const key of ['codeowners', 'documentation', 'domain', 'issue_tracker', 'name', 'version']) {
        if (!(key in manifest)) problems.push(`липсва задължително поле ${key}`);
      }
      if (Array.isArray(manifest.codeowners)) {
        if (!manifest.codeowners.length) problems.push('codeowners е празен');
        for (const c of manifest.codeowners) {
          if (typeof c !== 'string' || !c.startsWith('@')) problems.push(`codeowners: "${c}" не е @потребител`);
        }
      } else if (manifest.codeowners !== undefined) problems.push('codeowners не е списък');
      if (manifest.documentation !== undefined && !isUrl(manifest.documentation)) {
        problems.push('documentation не е валиден URL');
      }
      if (manifest.issue_tracker !== undefined && !isUrl(manifest.issue_tracker)) {
        problems.push('issue_tracker не е валиден URL');
      }
      if (manifest.domain !== undefined && typeof manifest.domain !== 'string') problems.push('domain не е string');
      if (typeof manifest.domain === 'string' && integrationName && manifest.domain !== integrationName) {
        problems.push(`domain "${manifest.domain}" не съвпада с папката "${integrationName}"`);
      }
      if (manifest.name !== undefined && typeof manifest.name !== 'string') problems.push('name не е string');
      if (manifest.version !== undefined && !/^\d+\.\d+\.\d+([-.+][0-9A-Za-z.]+)?$/.test(String(manifest.version))) {
        problems.push(`version "${manifest.version}" не се разбира от AwesomeVersion`);
      }
      if (problems.length) {
        record('integration_manifest', 'FAIL', problems.join('; '));
      } else {
        record(
          'integration_manifest',
          'PASS',
          `${manifestRel} (domain ${manifest.domain}, version ${manifest.version})`
        );
      }
    }
  }

  // validate/integration_categories.py
  if (!manifest) {
    record('integration_categories', 'SKIP', 'няма manifest.json');
  } else if (!('categories' in manifest)) {
    record('integration_categories', 'PASS', 'няма categories (валидаторът само предупреждава)');
  } else {
    const cats = manifest.categories;
    const problems = [];
    if (!Array.isArray(cats)) {
      problems.push('categories не е списък');
    } else {
      if (!cats.length) problems.push('categories е празен');
      if (cats.length > 3) problems.push(`categories има ${cats.length} елемента (максимум 3)`);
      const unknown = cats.filter((c) => typeof c !== 'string' || !HACS_INTEGRATION_CATEGORIES.includes(c));
      if (unknown.length) problems.push(`непознати категории: ${unknown.join(', ')}`);
      if (new Set(cats).size !== cats.length) problems.push('categories съдържа повторения');
    }
    if (problems.length) record('integration_categories', 'FAIL', problems.join('; '));
    else record('integration_categories', 'PASS', `${cats.length}/3: ${cats.join(', ')}`);
  }

  // validate/brands.py: asset_path = [content.path.remote]/brand/icon.png в treefiles
  const contentInRoot = hacs ? hacs.content_in_root === true : false;
  const brandRel = contentInRoot ? 'brand/icon.png' : `${integrationPath}/brand/icon.png`;
  if (!integrationPath) {
    record('brands', 'FAIL', 'няма integration папка');
  } else if (tree.files.has(brandRel)) {
    record('brands', 'PASS', `${brandRel} присъства в дървото`);
  } else {
    record('brands', 'FAIL', `липсва ${brandRel} (и не е в списъка на brands.home-assistant.io)`);
  }

  // Собствени (не-HACS) проверки за съвместимост на пакета.
  if (tree.files.has('hapi_enterprise/config.yaml') && manifest && manifest.version) {
    const cfg = readFileSync(join(root, 'hapi_enterprise/config.yaml'), 'utf8');
    const hit = /^version:\s*"?([^"\s]+)"?/m.exec(cfg);
    const addonVersion = hit ? hit[1] : '';
    if (addonVersion === String(manifest.version)) {
      record('extra:version-parity', 'PASS', `manifest ${manifest.version} = add-on ${addonVersion}`);
    } else {
      record(
        'extra:version-parity',
        'FAIL',
        `manifest ${manifest.version} != add-on ${addonVersion || 'няма version'}`
      );
    }
  }

  if (integrationPath && tree.files.has(brandRel)) {
    const buf = readFileSync(join(root, brandRel));
    const magicOk = buf.length > PNG_MAGIC.length && buf.subarray(0, PNG_MAGIC.length).equals(PNG_MAGIC);
    if (magicOk && buf.length > 512) {
      record('extra:brand-png', 'PASS', `${brandRel} е валиден PNG, ${buf.length} B`);
    } else {
      record('extra:brand-png', 'FAIL', `${brandRel} не е валиден PNG (${buf.length} B)`);
    }
  }

  if (integrationPath) {
    const junk = [...tree.files].filter(
      (f) => f.startsWith(`${integrationPath}/`) && (/\.pyc$/.test(f) || f.includes('__pycache__'))
    );
    if (junk.length) record('extra:no-bytecode', 'FAIL', `в интеграцията има ${junk.join(', ')}`);
    else record('extra:no-bytecode', 'PASS', `няма __pycache__ / *.pyc в ${integrationPath}`);
  }

  // Метаданни от GitHub API (validate/archived.py, description.py, issues.py, topics.py,
  // license.py). Без `--meta` тези проверки са SKIP, а не „минали“.
  const metaNames = [
    'repository-not-archived',
    'repository-description',
    'repository-issues-enabled',
    'repository-topics',
    'repository-license',
  ];
  if (!metaPath || !existsSync(metaPath)) {
    for (const name of metaNames) record(name, 'SKIP', 'няма --meta=<github-repo.json>');
  } else {
    const parsed = readJson(metaPath);
    const meta = parsed.value;
    if (parsed.error || !isObject(meta)) {
      for (const name of metaNames) record(name, 'FAIL', `невалиден --meta файл (${parsed.error || 'не е обект'})`);
    } else {
      record(
        'repository-not-archived',
        meta.archived === false ? 'PASS' : 'FAIL',
        meta.archived === false ? 'archived = false' : `archived = ${meta.archived}`
      );
      const desc = typeof meta.description === 'string' ? meta.description.trim() : '';
      record('repository-description', desc ? 'PASS' : 'FAIL', desc ? `${desc.length} знака` : 'описанието е празно');
      record(
        'repository-issues-enabled',
        meta.has_issues === true ? 'PASS' : 'FAIL',
        meta.has_issues === true ? 'has_issues = true' : `has_issues = ${meta.has_issues}`
      );
      // topics.py: валидаторът изисква само непразен списък от topics.
      const topics = Array.isArray(meta.topics) ? meta.topics : [];
      const topicsDetail = topics.length
        ? `topics: ${topics.join(', ')}${topics.includes('integration') ? '' : ' (без "integration" — по избор)'}`
        : 'няма topics';
      record('repository-topics', topics.length ? 'PASS' : 'FAIL', topicsDetail);
      // license.py: липсващ license / празен SPDX / NOASSERTION → FAIL; известните
      // OSI лицензии минават веднага, останалите изискват онлайн списъка на SPDX.
      const spdx = isObject(meta.license) ? meta.license.spdx_id : undefined;
      if (typeof spdx !== 'string' || !spdx || spdx === 'NOASSERTION') {
        record('repository-license', 'FAIL', spdx ? `SPDX: ${spdx}` : 'липсва license в GitHub API');
      } else if (HACS_LICENSES_FAST_PASS.has(spdx)) {
        record('repository-license', 'PASS', `SPDX: ${spdx} (в списъка на валидатора)`);
      } else {
        record(
          'repository-license',
          'SKIP',
          `SPDX: ${spdx} — не е в списъка, онлайн проверката срещу SPDX не е направена`
        );
      }
    }
  }

  console.log(`== HACS action audit (категория: integration) ==`);
  console.log(`root: ${root}`);
  for (const r of results) console.log(`${r.status.padEnd(4)} ${r.name} — ${r.detail}`);
  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;
  const skipped = results.filter((r) => r.status === 'SKIP').length;
  console.log(`RESULT: ${passed}/${passed + failed} PASS, ${skipped} SKIP, ${failed} FAIL (общо ${results.length})`);
  process.exit(failed === 0 ? 0 : 1);
}

main();
