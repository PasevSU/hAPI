'use strict';
// Портали & файлове (единен модул, план 17 + API-01/02).
//
// Модел: порталът и файловете му са едно цяло.
//   1. Портали (таблица) → щракване отваря КОНТРОЛЕН ПАНЕЛ ПОД ПОРТАЛА:
//      настройки + API/QR (генерират се при създаване) + списък с файлове.
//   2. Файл (ред) → щракване отваря КОНТРОЛЕН ПАНЕЛ ПОД ФАЙЛА: 11 действия,
//      версии, метаданни, преименуване, достъп, споделяне/QR, изтриване.
//
// Режими:
//   • свързан (http/https → add-on/GUI през Ingress) — реални административни endpoints;
//   • демо (file://) — пълна функционалност в интерфейса, ясно надписана като демо.
(function () {
  // Иконите са вградени SVG (ui/icons.js) — един набор, еднакъв на всяка система,
  // оцветен с текущия цвят. `ICON` държи готовия markup, за да може да се вгражда
  // директно в шаблоните (${ICON.size}); действията пазят ИМЕ и се рисуват с ico().
  const ico = (name, extra) =>
    typeof window !== 'undefined' && window.HapiIcons ? window.HapiIcons.ico(name, extra) : '';
  // Икона от спрайта v4 с избран стил; непозната икона/стил пада към вградения набор,
  // за да не остане празно място, ако спрайтът не се е заредил (или при демо режим).
  const ico4 = (name, style, extra) => {
    const api = typeof window !== 'undefined' ? window.HapiIcons : null;
    const svg = api && typeof api.sprite === 'function' ? api.sprite(name, style) : '';
    return svg || ico(name, extra);
  };
  // Текст по ключ: картите на портала минават през речника (BG/EN/DE), както Настройки —
  // иначе немският и английският потребител виждат български надписи в преведения панел.
  // Липсващ ключ връща самото име, за да се види веднага при разработка.
  const T = (key, vars) =>
    typeof window !== 'undefined' && window.HapiI18n ? window.HapiI18n.t(key, vars) : String(key);
  const ACTIONS = [
    { id: 'preview', label: 'Преглед', icon: 'preview' },
    { id: 'download', label: 'Изтегли', icon: 'download' },
    { id: 'versions', label: 'Версии', icon: 'versions' },
    { id: 'metadata', label: 'Метаданни', icon: 'metadata' },
    { id: 'rename', label: 'Преименувай', icon: 'rename' },
    { id: 'move', label: 'Премести', icon: 'move' },
    { id: 'copy', label: 'Копирай', icon: 'copy' },
    { id: 'access', label: 'Достъп', icon: 'access' },
    { id: 'share', label: 'Сподели', icon: 'share' },
    { id: 'signedUrl', label: 'Подписан URL', icon: 'access' },
    { id: 'receipt', label: 'Разписка', icon: 'package' },
    { id: 'verifyReceipt', label: 'Провери разписка', icon: 'lock' },
    { id: 'delete', label: 'Изтрий', icon: 'delete' },
    { id: 'encrypt', label: 'Шифровай', icon: 'encrypt', info: 'Шифроването се избира при качване.' },
    { id: 'package', label: 'Пакет (ZIP)', icon: 'package' },
    { id: 'note', label: 'Бележка', icon: 'note' },
    // Метаданни и анализ по съдържание: маршрутите съществуваха, но нямаше бутон (G-42).
    { id: 'exif', label: 'EXIF', icon: 'metadata' },
    { id: 'forensic', label: 'Криминалистика', icon: 'shield' },
    // Отчетът за ТОЗИ файл стои в опциите му — обхватите „всичко“ са на таблото.
    { id: 'report', label: 'Отчет', icon: 'note' },
  ];
  // Допълнителни действия извън плана 17 §3.1: заключване на файла (икона lock в таблицата).
  const EXTRA_ACTIONS = [{ id: 'lock', label: 'Заключи / отключи', icon: 'lock' }];

  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = (m, k) => window.HapiUI && window.HapiUI.toast(m, k);
  /**
   * Освобождава blob адрес след `ms` — но таймерът НЕ държи процеса буден.
   *
   * В браузъра `setTimeout` връща число и `unref` няма (`t && t.unref?.()`), така че
   * поведението е същото. В тестовете обаче интерфейсът се пуска в Node и таймер от 60 s
   * задържаше процеса след последното твърдение: `gui-file-share` ставаше 62 s вместо 2 s,
   * а при две изтегляния матрицата можеше да закъснее с минути.
   */
  const revokeLater = (url, ms) => {
    const timer = setTimeout(() => URL.revokeObjectURL(url), ms);
    if (timer && typeof timer.unref === 'function') timer.unref();
    return timer;
  };
  const fmtSize = (n) => {
    const v = Number(n) || 0;
    if (v < 1024) return `${v} B`;
    if (v < 1048576) return `${(v / 1024).toFixed(1)} KB`;
    if (v < 1073741824) return `${(v / 1048576).toFixed(1)} MB`;
    return `${(v / 1073741824).toFixed(2)} GB`;
  };
  const fmtDate = (iso) => (iso ? String(iso).slice(0, 16).replace('T', ' ') : '—');
  // „1 файл / 2 файла“ — броячите в експлорера на папките.
  const plural = (n, one, many) => `${Number(n) || 0} ${Number(n) === 1 ? one : many}`;
  // Детерминирани дати за демо данните (за да има сортиране по дата).
  const demoDate = (i, hour) => new Date(Date.UTC(2026, 9, 20 - i * 3, hour || 9, 15, 0)).toISOString();
  const demoHash = (i, j) => {
    let h = '';
    for (let k = 0; k < 64; k += 1) h += '0123456789abcdef'[(i * 7 + j * 13 + k * 5) % 16];
    return h;
  };
  // Какво ВСЪЩИНСТВО прави backend-ът с портален токен, ако не се зададе нищо: без срок и без
  // лимит на отварянията (`routes/portal-tokens.js` → `normalizeTtl`/`normalizeMaxUses` връщат
  // null). Досега тук пишеше „168 часа / 10 използвания“ и панелът го показваше като факт за ключа.
  const tokenPolicy = (src) => ({ ttl_hours: null, max_uses: null, revocable: true, ...(src || {}) });

  // ── Икони за метаданните ────────────────────────────────────────────────
  // Вместо дълъг текст в таблицата: икона + кратка стойност, пълната е в title.
  // Един набор от емоджи-икони за ЦЕЛИЯ интерфейс — един и същ смисъл = една и съща икона.
  // Готов markup за вграждане в шаблоните (${ICON.size}). Изчислява се при ДОСТЪП,
  // за да е наличен спрайтът дори ако файловете се заредят в друг ред (или в тест без DOM).
  const ICON = {
    get id() {
      return ico('id');
    },
    get created() {
      return ico('calendar');
    },
    get uploaded() {
      return ico('uploadArrow');
    },
    get modified() {
      return ico('rename');
    },
    get hash() {
      return ico('hash');
    },
    get locked() {
      return ico('lock');
    },
    get unlocked() {
      return ico('unlock');
    },
    get eye() {
      return ico('eye');
    },
    get eyeOff() {
      return ico('eyeOff');
    },
    get topic() {
      return ico('note');
    },
    get size() {
      return ico('size');
    },
    get version() {
      return ico('versions');
    },
    get folder() {
      return ico('folder');
    },
    get copy() {
      return ico('copy');
    },
    get open() {
      return ico('openWindow');
    },
    get download() {
      return ico('download');
    },
    get refresh() {
      return ico('refresh');
    },
    get upload() {
      return ico('attachFile');
    },
    get filters() {
      return ico('filter');
    },
    get phone() {
      return ico('phone');
    },
    get mail() {
      return ico('mail');
    },
    get remove() {
      return ico('delete');
    },
  };
  /** Икона според типа на файла — заменя чекбокса и показва, че това е файлов блок. */
  function fileGlyph(f) {
    const name = String((f && f.name) || '').toLowerCase();
    const type = String((f && f.type) || '');
    // ЕДИН стил за всички икони: спрайтът v4 (`standard`), вграденият набор е резерва.
    const pick = (spriteName, legacy) =>
      (typeof ico4 === 'function' && ico4(spriteName, 'standard')) || ico(legacy);
    if (type === 'pdf' || name.endsWith('.pdf')) return pick('file-pdf', 'filePdf');
    if (['xlsx', 'xls', 'csv'].some((e) => name.endsWith(`.${e}`))) return pick('file-json', 'fileSheet');
    if (['docx', 'doc', 'odt', 'rtf'].some((e) => name.endsWith(`.${e}`))) return pick('file-unknown', 'fileDoc');
    if (['zip', '7z', 'tar', 'gz', 'rar'].some((e) => name.endsWith(`.${e}`))) return pick('file-unknown', 'fileArchive');
    if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp'].some((e) => name.endsWith(`.${e}`))) return pick('file-image', 'fileImage');
    if (type === 'text' || ['txt', 'md', 'json', 'xml', 'log'].some((e) => name.endsWith(`.${e}`))) return pick('file-json', 'fileText');
    return pick('file', 'file');
  }
  /**
   * Бадж „QR vN · N арх.“ в реда на портала. Данните идват със списъка (`p.qr`), за да няма
   * по една допълнителна заявка на портал при всяко рисуване. Прекратен QR е предупреждение,
   * не успех: по него вече не се публикува съдържание.
   */
  function qrBadge(x) {
    const q = x && x.qr;
    if (!q || !q.revisions) return '';
    const extra = q.archives ? ` · ${q.archives} арх.` : '';
    const title = q.blocked
      ? `QR е прекратен${q.blockReason ? ': ' + q.blockReason : ''} · ревизии ${q.revisions} · архиви ${q.archives}`
      : `Активен ${q.active || '—'} · ревизии ${q.revisions} · архиви ${q.archives}${q.manifestId ? ' · манифест ' + q.manifestId : ''}`;
    return `<span class="state-chip ${q.blocked ? 'warn' : 'ok'}" title="${esc(title)}">QR v${esc(
      String(q.seq),
    )}${esc(extra)}</span>`;
  }
  /** Една икона-плочка: икона + кратка стойност, пълна стойност в tooltip. */
  function chip(icon, label, value, shown) {
    const full = value == null || value === '' ? '—' : String(value);
    return `<span class="fm-ico" title="${esc(`${label}: ${full}`)}"><span class="fm-ico-g" aria-hidden="true">${icon}</span><span class="fm-ico-v">${esc(
      shown == null ? full : shown,
    )}</span></span>`;
  }
  /**
   * Икони за файл в реда на картата: SHA-256 · създаден · качен · промяна · id · заключване
   * (без обвивка — редът се определя от контекста). SHA-256 се съкращава до 12 знака,
   * id — до 8, за да се побират три плочки на ред.
   */
  function metaChips(f) {
    const sha = f.sha256 ? `${String(f.sha256).slice(0, 12)}…` : '—';
    const shortId8 = f.id ? String(f.id).slice(0, 8) : '—';
    return [
      chip(ICON.hash, 'SHA-256', f.sha256 || '—', sha),
      chip(ICON.created, 'Създаден', f.createdAt || '—', fmtDate(f.createdAt)),
      chip(ICON.uploaded, 'Качен', f.uploadedAt || '—', fmtDate(f.uploadedAt)),
      chip(ICON.modified, 'Последна промяна', f.modifiedAt || '—', fmtDate(f.modifiedAt)),
      chip(ICON.id, 'id на файла', f.id || '—', shortId8),
      chip(
        f.locked ? ICON.locked : ICON.unlocked,
        'Заключване',
        f.locked ? `заключен от ${f.lockedBy || 'admin'}` : 'не е заключен',
        f.locked ? 'заключен' : 'свободен',
      ),
    ].join('');
  }

  // Флагове на портала: видим маркер + цвят (не само текст).
  // Маркерите са ТЕКСТОВИ, защото се показват и в <option> на падащо меню (там SVG не се рисува).
  const FLAGS = [
    { id: 'none', label: 'без флаг', icon: '●', cls: '' },
    { id: 'info', label: 'информация', icon: 'ℹ', cls: 'warn' },
    { id: 'important', label: 'важно', icon: '★', cls: 'warn' },
    { id: 'urgent', label: 'спешно', icon: '!', cls: 'err' },
    { id: 'archive', label: 'архив', icon: '▣', cls: '' },
  ];
  const flagOf = (id) => FLAGS.find((x) => x.id === id) || FLAGS[0];

  let host = null;
  let mountEpoch = 0;
  const state = {
    portals: [],
    // Затворените портали (архив за съхранение): пазят се 6 месеца преди окончателно
    // изтриване и се връщат с едно натискане. Идват от `/admin/api/portals/archive`.
    archived: [],
    contacts: [],
    cases: [],
    portalIndex: 0,
    openPortal: null,
    newPortal: false,
    api: {},
    // Договорът за адресите, както го дава СЪРВЪРЪТ (`portal-links.js`): страница, API,
    // QR за всяко ниво, преглед. Пази се по id, за да се показва веднага след създаването —
    // без втора заявка и без панелът да си измисля адреси по свое правило.
    contracts: {},
    // Описанието на портала (`configuration.yaml`) по id: GET …/config връща data, effective,
    // hash (чекпойнт) и problems. Пази се, за да не се чете при всяко рисуване.
    config: {},
    selected: null,
    panel: 'actions',
    // След създаване на портал QR студиото се отваря само: кодът е първото, което човек
    // показва или печата, и дотук поповерът се вдигаше наготово — сега същото, но с четирите
    // раздела на глобалния прозорец.
    query: '',
    type: 'all',
    access: 'all',
    topic: 'all',
    category: 'all',
    sort: '-date',
    portalQuery: '',
    portalSort: '-date',
    notesOnly: false,
    selectedIds: new Set(),
    versions: null,
    issuedKey: '',
    hashes: null,
    // Експлорер на папките: дървото на storage_root за текущия портал.
    // `open` е пътят на ЕДИНСТВЕНАТА отворена папка ('' = коренът, null = всички затворени).
    // По подразбиране всичко е СВИТО — потребителят отваря само това, което му трябва.
    tree: { portalId: '', loaded: false, error: '', data: null, open: null },
    // Коментари към папки (ключът е път с водeщ „/“) и формата за нова папка.
    folderNotes: {},
    // Флагове на папките (видима / медийна / заключена) — ключът е път с водeщ „/“.
    folderMeta: {},
    // Панел с филтри (по подразбиране ИЗКЛ.) и отворено падащо меню gear (null = затворено).
    filters: false,
    gear: null,
    // Отворено падащо меню ⚙ на кой файл (id на файла; null = затворено).
    fileGear: null,
    // Сгъващи се блокове на портала. По подразбиране ВСИЧКИ са СГЪНАТИ: отворен портал
    // показва само заглавията си, а човекът разгъва това, което му трябва — иначе дългият
    // портал се отваря като стена от текст и трябва да се скролира до средата, за да се
    // стигне до файловете.
    controlOpen: false,
    foldersOpen: false,
    filesOpen: false,
  treeBlockOpen: false,
    newFolder: false,
    busy: false,
    error: '',
    lastAction: '',
    // Публичен адрес за API/QR (сървърна настройка limits.publicBaseUrl).
    publicBaseUrl: '',
    // Издадени подписани адреси за изтегляне (по id на файл) — важат 1 час.
    // Стойността е { url, expires }: адресът се помни до изтичането, за да не се
    // издава нов при всяко отваряне на панела „Сподели“.
    signed: {},
    // Файл, за който в момента се издава подписан адрес (за да не се пускат две заявки).
    signedInFlight: '',
    connectionLoaded: false,
  };

  // ── Данни ────────────────────────────────────────────────────────────────
  function seed() {
    const data = (window.HAPI_DATA && window.HAPI_DATA.portals) || [];
    // Контакти (директория): порталът може да сочи към съществуващ или нов контакт.
    state.contacts = ((window.HAPI_DATA && window.HAPI_DATA.contacts) || []).map((c) => normalizeContact(c));
    state.cases = ((window.HAPI_DATA && window.HAPI_DATA.cases) || []).map((c) => normalizeCase(c));
    state.portals = data.map((p, i) => ({
      id: String(p.id || p.slug || `portal-${i + 1}`),
      slug: String(p.slug || p.id || `portal-${i + 1}`),
      title: p.title || `Портал ${i + 1}`,
      visibility: p.visibility || 'private',
      description: p.description || '',
      access: p.access || (p.visibility === 'public' ? 'FREE' : 'KEY_REQUIRED'),
      storage_root: p.storage_root || '/share',
      token_policy: tokenPolicy(p.token_policy),
      flag: p.flag || ['important', 'none', 'urgent', 'archive'][i % 4],
      subject: p.subject || ['посещение на лице', 'доставка на документи', 'експертен доклад', 'публично оповестяване'][i % 4],
      contactId: p.contactId || '',
      caseId: p.caseId || '',
      createdAt: p.createdAt || demoDate(i, 9),
      notes: p.notes || '',
      files: (p.files || []).map((f, j) =>
        normalizeFile(
          Object.assign(
            {
              // Демо метаданни: създаден → качен → последна промяна.
              createdAt: demoDate(i, 8 + (j % 4)),
              uploadedAt: demoDate(i, 10 + (j % 8)),
              modifiedAt: demoDate(i, 13 + (j % 5)),
              sha256: demoHash(i, j),
              locked: j % 3 === 0,
              lockedBy: j % 3 === 0 ? 'admin' : '',
            },
            f,
            { uploadedAt: f.uploadedAt || demoDate(i, 10 + (j % 8)), notes: f.notes || '' },
          ),
        ),
      ),
    }));
  }

  function normalizeFile(f) {
    return {
      id: String(f.id || ''),
      name: String(f.name || 'file'),
      size: Number(f.size) || 0,
      sha256: String(f.sha256 || ''),
      uploadedAt: f.uploadedAt || '',
      createdAt: f.createdAt || f.uploadedAt || '',
      modifiedAt: f.modifiedAt || f.uploadedAt || '',
      locked: Boolean(f.locked),
      lockedBy: f.lockedBy || '',
      notes: f.notes || '',
      accessMode: f.accessMode || 'FREE',
      // Пътят в папката на портала: нужен е на QR студиото, за да отвори кода на ТОЗИ файл.
      storagePath: String(f.storagePath || '').replace(/^\/+/, ''),
      listed: f.listed !== false,
      encrypted: Boolean(f.encrypted),
      topic: f.topic || '',
      category: f.category || '',
      group: f.group || '',
      tags: Array.isArray(f.tags) ? f.tags : [],
      version: Number(f.version) || 1,
      versions: Array.isArray(f.versions) ? f.versions : [],
    };
  }

  const portal = () => {
    const open = state.openPortal ? state.portals.find((p) => p.id === state.openPortal) : null;
    return open || state.portals[state.portalIndex] || state.portals[0] || null;
  };
  const fileById = (id) => (portal() ? portal().files.find((f) => f.id === id) : null) || null;
  const current = () => fileById(state.selected);
  /** Контакт от директорията: приема и суров запис от /admin/api/directory. */
  function normalizeContact(c) {
    const f = (c && c.fields) || {};
    return {
      id: String((c && c.id) || ''),
      email: String((c && c.email) || ''),
      name: String((c && c.name) || f.name || ''),
      organization: String((c && c.organization) || f.organization || ''),
      department: String((c && c.department) || f.department || ''),
      phone: String((c && c.phone) || f.phone || ''),
      city: String((c && c.city) || f.city || ''),
      country: String((c && c.country) || f.country || ''),
      extras: Array.isArray(c && c.extras)
        ? c.extras.map((x) => ({ key: String(x.key || ''), value: String(x.value || '') })).filter((x) => x.key)
        : [],
    };
  }
  const contactOf = (id) => state.contacts.find((c) => c.id === id) || null;
  const contactLabel = (c) =>
    !c ? 'без контакт' : [c.name || c.email, c.organization].filter(Boolean).join(' · ') || c.email;

  // ── Контакт: избор от контактите или добавяне на нов ────────────────────
  const NEW_CONTACT = '__new__';
  function contactSelect(currentId) {
    return `<select name="contactId">
      <option value="">— без контакт —</option>
      <option value="${NEW_CONTACT}" ${currentId === NEW_CONTACT ? 'selected' : ''}>＋ нов контакт (попълни по-долу)</option>
      ${state.contacts
        .map(
          (c) =>
            `<option value="${esc(c.id)}" ${currentId === c.id ? 'selected' : ''}>${esc(contactLabel(c))}${c.email ? ` — ${esc(c.email)}` : ''
            }</option>`,
        )
        .join('')}
    </select>`;
  }
  function newContactFields() {
    return `<div class="pf-contact-new" hidden>
      <div class="u-grid u-grid-fields">
        <div class="field"><label>Име на контакта</label><input name="contact_name" maxlength="120" placeholder="напр. Мария Иванова" /></div>
        <div class="field"><label>Имейл (задължителен)</label><input name="contact_email" maxlength="190" placeholder="name@example.com" /></div>
        <div class="field"><label>Телефон</label><input name="contact_phone" maxlength="25" placeholder="+359 88 123 4567" /></div>
        <div class="field"><label>Организация</label><input name="contact_org" maxlength="120" /></div>
      </div>
      ${extrasEditor('contact', [])}
    </div>`;
  }
  const EMAIL_RE = /^[^\s@<>"]{1,64}@[a-z0-9.-]{1,190}\.[a-z]{2,}$/i;
  /** Връща id на контакта: съществуващ, новосъздаден или '' (без контакт). */
  async function ensureContact(form) {
    const sel = form.querySelector('[name="contactId"]');
    const val = sel ? sel.value : '';
    if (val !== NEW_CONTACT) return val || '';
    const get = (n) => {
      const el = form.querySelector(`[name="${n}"]`);
      return el ? String(el.value || '').trim() : '';
    };
    const email = get('contact_email').toLowerCase();
    if (!EMAIL_RE.test(email)) throw new Error('Имейлът на новия контакт е задължителен и трябва да е валиден');
    const fields = {
      name: get('contact_name').slice(0, 120),
      phone: get('contact_phone').slice(0, 25),
      organization: get('contact_org').slice(0, 120),
    };
    const extras = readExtras(form, 'contact');
    if (connected()) {
      const r = await api('/admin/api/directory/contacts', { method: 'POST', json: { email, fields, extras } });
      if (!r.ok) throw new Error(r.error || `HTTP ${r.status}`);
      state.contacts.push(normalizeContact(r.data));
      return r.data.id;
    }
    const existing = state.contacts.find((c) => c.email === email);
    if (existing) {
      // Допълваме липсващите полета/полетата по избор, вместо да губим въведеното.
      state.contacts = state.contacts.map((c) =>
        c.id === existing.id
          ? normalizeContact({
            ...c,
            name: c.name || fields.name,
            phone: c.phone || fields.phone,
            organization: c.organization || fields.organization,
            extras: [...c.extras, ...extras.filter((x) => !c.extras.some((y) => y.key === x.key))],
          })
          : c,
      );
      return existing.id;
    }
    const c = normalizeContact({ id: `demo-c-${Date.now()}`, email, fields, extras });
    state.contacts.push(c);
    return c.id;
  }
  async function loadContacts() {
    if (!connected()) return;
    const r = await api('/admin/api/directory');
    if (r.ok && r.data && Array.isArray(r.data.contacts)) state.contacts = r.data.contacts.map(normalizeContact);
  }

  // ── Дело (case): избор от делата или ново ───────────────────────────────
  const NEW_CASE = '__new_case__';
  function normalizeCase(c) {
    const src = c && typeof c === 'object' ? c : {};
    return {
      id: String(src.id || ''),
      number: String(src.number || ''),
      title: String(src.title || src.number || ''),
      category: String(src.category || ''),
      subject: String(src.subject || ''),
      contactId: String(src.contactId || ''),
      extras: Array.isArray(src.extras)
        ? src.extras.map((x) => ({ key: String(x.key || ''), value: String(x.value || '') })).filter((x) => x.key)
        : [],
    };
  }
  const caseOf = (id) => state.cases.find((c) => c.id === id) || null;
  const caseLabel = (c) => {
    if (!c) return 'без дело';
    if (!c.title || c.title === c.number) return c.number;
    return c.title.toLowerCase().includes(c.number.toLowerCase()) ? c.title : `${c.number} — ${c.title}`;
  };
  function caseSelect(currentId) {
    return `<select name="caseId">
      <option value="">— без дело —</option>
      <option value="${NEW_CASE}" ${currentId === NEW_CASE ? 'selected' : ''}>＋ ново дело (попълни по-долу)</option>
      ${state.cases
        .map(
          (c) =>
            `<option value="${esc(c.id)}" ${currentId === c.id ? 'selected' : ''}>${esc(caseLabel(c))}${c.category ? ` · ${esc(c.category)}` : ''
            }</option>`,
        )
        .join('')}
    </select>`;
  }
  function newCaseFields() {
    return `<div class="pf-case-new" hidden>
      <div class="u-grid u-grid-fields">
        <div class="field"><label>Номер на делото (задължителен)</label><input name="case_number" maxlength="80" placeholder="2026-114" /></div>
        <div class="field"><label>Заглавие на делото</label><input name="case_title" maxlength="160" placeholder="Дело 2026-114 — доказателства" /></div>
        <div class="field"><label>Категория на делото</label><input name="case_category" maxlength="120" placeholder="Правни дела" /></div>
        <div class="field"><label>Относно (дело)</label><input name="case_subject" maxlength="200" placeholder="посещение на лице" /></div>
      </div>
      ${extrasEditor('case', [])}
    </div>`;
  }
  async function ensureCase(form, contactId) {
    const sel = form.querySelector('[name="caseId"]');
    const val = sel ? sel.value : '';
    if (val !== NEW_CASE) return val || '';
    const get = (n) => {
      const el = form.querySelector(`[name="${n}"]`);
      return el ? String(el.value || '').trim() : '';
    };
    const number = get('case_number').slice(0, 80);
    if (!number) throw new Error('Номерът на новото дело е задължителен');
    const payload = {
      number,
      title: get('case_title').slice(0, 160),
      category: get('case_category').slice(0, 120),
      subject: get('case_subject').slice(0, 200),
      contactId: contactId || '',
      extras: readExtras(form, 'case'),
    };
    if (connected()) {
      const r = await api('/admin/api/cases', { method: 'POST', json: payload });
      if (!r.ok) throw new Error(r.error || `HTTP ${r.status}`);
      state.cases.push(normalizeCase(r.data));
      return r.data.id;
    }
    const existing = state.cases.find((c) => c.number.toLowerCase() === number.toLowerCase());
    if (existing) {
      // Допълваме липсващото, за да не се губи въведеното от формата.
      state.cases = state.cases.map((c) =>
        c.id === existing.id
          ? normalizeCase({
            ...c,
            title: c.title || payload.title || c.number,
            category: c.category || payload.category,
            subject: c.subject || payload.subject,
            contactId: c.contactId || payload.contactId,
            extras: [...c.extras, ...payload.extras.filter((x) => !c.extras.some((y) => y.key === x.key))],
          })
          : c,
      );
      return existing.id;
    }
    const c = normalizeCase(Object.assign({ id: `demo-k-${Date.now()}` }, payload));
    state.cases.push(c);
    return c.id;
  }
  async function loadCases() {
    if (!connected()) return;
    const r = await api('/admin/api/cases');
    if (r.ok && r.data && Array.isArray(r.data.cases)) state.cases = r.data.cases.map(normalizeCase);
  }

  // ── Полета по желание (extras) — за контакт и за дело ───────────────────
  function extrasRow(key, value) {
    return `<div class="pf-extra-row">
      <input data-extra-key placeholder="поле, напр. Съд" maxlength="60" value="${esc(key || '')}" />
      <input data-extra-value placeholder="стойност" maxlength="200" value="${esc(value || '')}" />
      <button type="button" class="btn btn-sm" data-extras-remove title="Премахни полето">${ICON.remove}</button>
    </div>`;
  }
  function extrasEditor(scope, list) {
    const rows = (list || []).map((x) => extrasRow(x.key, x.value)).join('');
    return `<div class="pf-extras" data-extras="${scope}">
      <div class="pf-extras-rows">${rows}</div>
      <div class="u-row u-row-1"><button type="button" class="btn btn-sm" data-extras-add="${scope}">＋ добави поле</button></div>
      <small class="hint">Полета по желание (име → стойност), до 20 реда.</small>
    </div>`;
  }
  function readExtras(form, scope) {
    const box = form.querySelector(`[data-extras="${scope}"]`);
    if (!box) return [];
    const out = [];
    box.querySelectorAll('.pf-extra-row').forEach((row) => {
      const k = row.querySelector('[data-extra-key]');
      const v = row.querySelector('[data-extra-value]');
      const key = k ? String(k.value || '').trim() : '';
      if (!key) return;
      out.push({ key: key.slice(0, 60), value: (v ? String(v.value || '') : '').trim().slice(0, 500) });
    });
    return out.slice(0, 20);
  }
  /**
   * Добавяне/премахване на редове „поле по желание“ във всяка форма.
   *
   * Слушателят е на КОНТЕЙНЕРА, а не на всеки бутон: новият ред се вмъква след рисуването
   * (`insertAdjacentHTML`) и бутонът му „✕“ нямаше слушател — тоест „＋ добави поле“ работеше,
   * а премахването на току-що добавеното поле не правеше нищо до следващо прерисуване.
   * Намери го `tests/gui-journeys.cjs` (J54), който натиска точно тези два бутона.
   */
  function wireExtras(root) {
    if (!root || !root.dataset || root.dataset.extrasWired) return;
    root.dataset.extrasWired = '1';
    root.addEventListener('click', (event) => {
      const target = event.target;
      if (!target || typeof target.closest !== 'function') return;
      const add = target.closest('[data-extras-add]');
      if (add) {
        const scope = add.dataset.extrasAdd;
        const box = root.querySelector(`[data-extras="${scope}"] .pf-extras-rows`);
        if (!box) return;
        if (box.children.length >= 20) return toast(T('fm.maxFields'), 'err');
        box.insertAdjacentHTML('beforeend', extrasRow('', ''));
        // Новодобавеният ред НЕ получава собствен слушател: той се добавя след
        // рисуването, а слушателите се слагат при него. Затова „✕“ се хваща от един
        // делегиран слушател на контейнера — същият, който добавя реда.
        const fresh = box.children[box.children.length - 1];
        const first = fresh ? fresh.querySelector('[data-extra-key]') : null;
        if (first && first.focus) first.focus();
        return;
      }
      const remove = target.closest('[data-extras-remove]');
      if (remove) {
        const row = remove.closest('.pf-extra-row');
        if (row) row.remove();
      }
    });
  }

  function ext(name) {
    const m = /\.([a-z0-9]{1,8})$/i.exec(String(name || ''));
    return m ? m[1].toLowerCase() : 'other';
  }
  function typeOf(f) {
    const e = ext(f.name);
    if (e === 'pdf') return 'pdf';
    if (['docx', 'doc'].includes(e)) return 'docx';
    if (['xlsx', 'xls', 'csv'].includes(e)) return 'xlsx';
    if (['json', 'txt', 'md', 'log'].includes(e)) return 'text';
    if (['zip', '7z', 'tar', 'gz'].includes(e)) return 'archive';
    return 'other';
  }
  /** Възел от дървото по относителен път ('' → коренът). */
  function treeNode(rel) {
    const root = state.tree.data && state.tree.data.tree;
    if (!root) return null;
    const key = String(rel || '').replace(/^\/+|\/+$/g, '');
    if (!key) return root;
    let node = root;
    for (const part of key.split('/')) {
      node = (node.folders || []).find((f) => f.name === part) || null;
      if (!node) return null;
    }
    return node;
  }

  /**
   * Файловете на избраната папка — това, което се показва в „Файлове в портала“.
   * Регистрираните в портала файлове се показват с пълната си карта; файловете,
   * които са само на диска в папката, се показват като карта „хранилище“.
   */
  /**
   * Свързва файловете от дървото на една папка с регистрираните в портала файлове.
   * Правило: ПЪРВО по път (`storagePath`); по име — само за запис БЕЗ път (преди 0.69.20).
   * Иначе едноименен файл от друга папка „краде“ картата и два документа изглеждат като един.
   */
  function bindFolderFiles(treeFiles, registered) {
    const norm = (v) => String(v == null ? '' : v)
      .replace(/\\/g, '/')
      .replace(/^\/+|\/+$/g, '')
      .toLowerCase();
    const byPath = new Map();
    const byName = new Map();
    for (const f of registered || []) {
      const stored = norm(f.storagePath);
      if (stored) {
        if (!byPath.has(stored)) byPath.set(stored, f);
        continue;
      }
      const k = String(f.name || '').toLowerCase();
      if (!byName.has(k)) byName.set(k, f);
    }
    const used = new Set();
    const entries = [];
    for (const tf of treeFiles || []) {
      const name = String(tf.name || '');
      const reg = byPath.get(norm(tf.path || name)) || byName.get(name.toLowerCase());
      if (reg) {
        used.add(reg.id);
        entries.push(Object.assign({}, reg, { storagePath: treePath(tf.path || name) }));
        continue;
      }
      entries.push({
        id: '',
        name,
        size: Number(tf.size) || 0,
        path: treePath(tf.path || name),
        uploadedAt: tf.modifiedAt || '',
        createdAt: tf.modifiedAt || '',
        modifiedAt: tf.modifiedAt || '',
        storage: true,
      });
    }
    return { entries, used };
  }

  function filesForFolder(rel) {
    const p = portal();
    if (!p) return [];
    const registered = p.files || [];
    const key = String(rel || '').replace(/^\/+|\/+$/g, '');
    const node = treeNode(key);
    const treeFiles = (node && node.files) || [];
    const { entries, used } = bindFolderFiles(treeFiles, registered);
    const out = entries.slice();
    // В корена: регистрирани файлове БЕЗ път (стари записи) и тези, чийто файл вече го няма
    // в дървото — иначе биха изчезнали от екрана. Файл, който е в папка, НЕ се показва тук.
    if (!key) {
      const onDisk = treeFilePaths();
      for (const f of registered) {
        if (used.has(f.id)) continue;
        const stored = String(f.storagePath || '').replace(/^\/+/, '').toLowerCase();
        if (!stored || !onDisk.has(stored)) out.push(f);
      }
    }
    return out;
  }

  /** Всички пътища на файловете в дървото — за да знаем дали регистриран файл още съществува. */
  function treeFilePaths() {
    const paths = new Set();
    const walk = (node) => {
      for (const f of node.files || []) paths.add(String(f.path || f.name).replace(/^\/+/, '').toLowerCase());
      for (const child of node.folders || []) walk(child);
    };
    const root = state.tree.data && state.tree.data.tree;
    if (root) walk(root);
    return paths;
  }

  function visibleFiles() {
    const q = state.query.trim().toLowerCase();
    let list = filesForFolder(state.tree.open || '').slice();
    if (q) {
      list = list.filter(
        (f) => f.name.toLowerCase().includes(q) || String(f.topic || '').toLowerCase().includes(q),
      );
    }
    if (state.type !== 'all') list = list.filter((f) => typeOf(f) === state.type);
    if (state.access !== 'all') list = list.filter((f) => !f.storage && f.accessMode === state.access);
    if (state.topic !== 'all') list = list.filter((f) => !f.storage && f.topic === state.topic);
    if (state.category !== 'all') list = list.filter((f) => !f.storage && f.category === state.category);
    const dir = state.sort.startsWith('-') ? -1 : 1;
    const key = state.sort.replace('-', '');
    list.sort((a, b) => {
      if (key === 'size') return (a.size - b.size) * dir;
      if (key === 'date') return String(a.uploadedAt || '').localeCompare(String(b.uploadedAt || '')) * dir;
      return a.name.localeCompare(b.name, 'bg') * dir;
    });
    return list;
  }

  /** Портална таблица: търсене по име/slug/бележки, само с бележки, сортиране по дата. */
  function visiblePortals() {
    const q = state.portalQuery.trim().toLowerCase();
    let list = state.portals.slice();
    if (q) {
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          String(p.notes || '').toLowerCase().includes(q),
      );
    }
    if (state.notesOnly) list = list.filter((p) => String(p.notes || '').trim());
    const dir = state.portalSort.startsWith('-') ? -1 : 1;
    const key = state.portalSort.replace('-', '');
    list.sort((a, b) =>
      key === 'title'
        ? a.title.localeCompare(b.title, 'bg') * dir
        : String(a.createdAt || '').localeCompare(String(b.createdAt || '')) * dir,
    );
    return list;
  }

  // Етикетите на състоянието минават през речника: дотук бяха български литерали, тоест
  // английската и немската версия показваха български думи (DEF-49).
  function stateOf(f) {
    if (f.accessMode === 'DISABLED') return { id: 'disabled', label: T('portal.fileState.disabled'), cls: 'err' };
    if (!f.listed) return { id: 'hidden', label: T(f.accessMode === 'KEY_REQUIRED' ? 'portal.fileState.hiddenKey' : 'portal.fileState.hidden'), cls: 'warn' };
    if (f.accessMode === 'KEY_REQUIRED') return { id: 'key', label: T('portal.fileState.key'), cls: 'warn' };
    return { id: 'public', label: T('portal.fileState.public'), cls: 'ok' };
  }

  // ── Връзка ───────────────────────────────────────────────────────────────
  // Адресът идва само от `api-base.js`: той пази и `hapi.apiBase`, и Ingress префикса
  // (`/api/hassio_ingress/<token>`). Собствено изчисление тук беше дубликат, който при
  // смяна на реда на зареждане връщаше адреса на Home Assistant.
  const defaultBase = () => (typeof window.hapiApiBase === 'function' ? window.hapiApiBase() : '');
  const base = () => (localStorage.getItem('hapi.apiBase') || defaultBase()).replace(/\/$/, '');
  // Адресът на САМИЯ документ идва САМО от `api-base.js` (`window.hapiApiBase` и
  // `window.hapiIngressPrefix`) — този файл не строи произход от `location` (вж.
  // `tests/files-manager.cjs`).
  //
  // Защо е нужно: `api.json` съдържа ПУБЛИЧНИЯ адрес (`https://<домейн>/api/v1/p/…`), а
  // панелът се отваря на произхода на Home Assistant (или на add-on-а). `fetch` към другия
  // произход се блокира от `Content-Security-Policy: connect-src 'self'` — точно това
  // виждаше човекът: `Connecting to 'https://pasev.asuscomm.com/api/v1/p/newportal2c'
  // violates …`. Затова заявката се обръща на ОТНОСИТЕЛЕН път: същият път, същият сървър,
  // но произходът е този на документа. Показваният и копираният адрес остава публичният.
  /** Публичен адрес → същият път на произхода на панела (иначе CSP я блокира). */
  function sameOrigin(url) {
    const raw = String(url || '');
    // Относителен адрес вече е на произхода на документа — не се пипа.
    if (!raw || !/^https?:\/\//i.test(raw)) return raw;
    let baseOrigin;
    try {
      baseOrigin = new URL(window.hapiApiBase() || '', 'http://localhost').origin;
    } catch {
      return raw;
    }
    if (!baseOrigin) return raw;
    try {
      const u = new URL(raw);
      // Същият произход като панела — адресът е верен такъв, какъвто е.
      if (u.origin === baseOrigin) return raw;
      const prefix = typeof window.hapiIngressPrefix === 'function' ? window.hapiIngressPrefix() : '';
      return prefix + u.pathname + u.search;
    } catch {
      return raw;
    }
  }
  // Адрес за ПУБЛИЧНИТЕ препратки (api.json, QR, подписан URL). При Home Assistant
  // Ingress адресът на интерфейса не е публичен — той иска вход в HA, затова се ползва
  // сървърната настройка `limits.publicBaseUrl`.
  //
  // Празен string означава „няма публичен адрес“ и НЕ се замества с примерен такъв —
  // така се получаваше връзка, която никога не се отваря. Тогава външна връзка не се
  // показва, а се казва какво липсва.
  const publicBase = () => String(state.publicBaseUrl || '').replace(/\/+$/, '');
  // Адрес за препратки, които важат и за администратор (QR, api.json, дървото):
  // публичният, а когато няма такъв — адресът на панела (работи само с вход в HA).
  const linkBase = () => publicBase() || base();
  // Къде на диска е папката на портала. Показва се, за да може човек да я намери в /share
  // (add-on-ът държи СВОИТЕ байтове в data директорията, а папката на портала е огледалото
  // с истинските имена — вж. `portal-folder.js`).
  function portalFolderPath(x) {
    const root = String((x && x.storage_root) || '/share').replace(/\/+$/, '');
    if (root === '/share' || root === '/media') return `${root}/${(x && x.slug) || ''}`;
    return root;
  }
  const token = () => sessionStorage.getItem('hapiAdminToken') || '';
  const connected = () => Boolean(base());
  /** Роля и публичен адрес от add-on-а (един път при монтиране). */
  async function loadConnection() {
    if (state.connectionLoaded || !connected()) return;
    state.connectionLoaded = true;
    const r = await api('/admin/api/connection');
    if (r.ok && r.data) {
      // `require_portal_token` (в add-on-а е включено от start.js): всеки адрес на портал
      // иска вход — тогава панелът не обещава работещ линк за външен получател.
      state.portalTokenRequired = r.data.requirePortalToken === true;
    }
    if (r.ok && r.data && r.data.publicBaseUrl) {
      state.publicBaseUrl = r.data.publicBaseUrl;
      // Препратките се строят наново с публичния адрес (иначе сочат към Ingress).
      state.portals.forEach((p) => generateApi(p, true, accessOf(p)));
    }
  }
  function askToken(force) {
    if (!force && token()) return token();
    const entered = (window.prompt('Админ токен (само за тази сесия):') || '').trim();
    if (entered) sessionStorage.setItem('hapiAdminToken', entered);
    return entered;
  }
  async function api(path, opts) {
    const o = opts || {};
    const headers = Object.assign({}, o.headers || {});
    if (token()) headers.Authorization = `Bearer ${token()}`;
    if (o.json !== undefined) headers['Content-Type'] = 'application/json';
    let res;
    try {
      res = await fetch(base() + path, {
        method: o.method || 'GET',
        headers,
        body: o.json !== undefined ? JSON.stringify(o.json) : o.body,
      });
    } catch (e) {
      return { ok: false, status: 0, error: e.message, data: null };
    }
    if (res.status === 401 && !o.retried) {
      if (!askToken(true)) return { ok: false, status: 401, error: 'Нужен е админ токен', data: null };
      return api(path, Object.assign({}, o, { retried: true }));
    }
    const type = res.headers.get('Content-Type') || '';
    let data = null;
    if (type.includes('application/json')) {
      try {
        data = await res.json();
      } catch {
        data = null;
      }
    }
    // Двоичен отговор (ZIP на избраните, ADR-0028): панелът го сваля като файл, а не го
    // парсва — затова `raw` връща `blob` и текстът за грешка остава в `error`.
    let blob = null;
    if (o.raw && res.ok) {
      try {
        blob = await res.blob();
      } catch {
        blob = null;
      }
    }
    return { ok: res.ok, status: res.status, error: res.ok ? '' : (data && data.error) || `HTTP ${res.status}`, data, blob };
  }
  /**
   * Проверява дали даден публичен адрес наистина се отваря (сървърът го вика DNS + HTTP).
   * Връща { ok, status, reason } — `reason` е с думи, готов за показване.
   */
  async function checkLink(link) {
    if (!link) return { ok: false, status: 0, reason: 'няма адрес за проверка' };
    const r = await api('/admin/api/links/check', { method: 'POST', json: { url: link } });
    if (!r.ok || !r.data) return { ok: false, status: 0, reason: r.error || 'проверката не мина' };
    return r.data;
  }
  const P = () => `/admin/api/portals/${encodeURIComponent(portal().id)}`;
  const FP = (f) => `${P()}/files/${encodeURIComponent(f.id)}`;
  /** Списък с портали от add-on-а (в свързан режим демо данните се заменят). */
  function portalFromApi(p) {
    return {
      id: String(p.id),
      slug: String(p.slug),
      title: p.title,
      visibility: p.visibility || 'private',
      description: p.description || '',
      category: p.category || '',
      subject: p.subject || '',
      flag: p.flag || 'none',
      notes: p.notes || '',
      contactId: p.contactId || '',
      caseId: p.caseId || '',
      createdAt: p.createdAt || '',
      access: p.access || (p.visibility === 'public' ? 'FREE' : 'KEY_REQUIRED'),
      storage_root: p.storage_root || '/share',
      // Подписан достъп за частен портал — издава го сървърът (`adminPortal`), за да се отварят
      // страницата, API-то и QR кодът; без него те връщат 404 (hapi_enterprise/portal-access.js).
      accessQuery: p.accessQuery || '',
      accessExpires: p.accessExpires || null,
      tokenRequired: Boolean(p.tokenRequired),
      token_policy: tokenPolicy(p.token_policy),
      files: (p.files || []).map(normalizeFile),
    };
  }


  async function loadPortals() {
    if (!connected()) return false;
    const all = await api('/admin/api/portals');
    if (!all.ok || !all.data || !Array.isArray(all.data.portals)) return false;
    const list = all.data.portals.map(portalFromApi);
    // Затворените се четат заедно със списъка: срокът им изтича на сървъра, затова
    // „остават N дни“ е истинското число, а не сметка в интерфейса.
    const arch = await api('/admin/api/portals/archive');
    state.archived = arch.ok && arch.data && Array.isArray(arch.data.portals) ? arch.data.portals : [];
    const previous = state.openPortal;
    state.portals = list;
    // Списъкът е изходното състояние: отворен остава само портал, който още съществува.
    if (!list.some((p) => p.id === previous)) state.openPortal = null;
    state.portalIndex = Math.max(0, list.findIndex((p) => p.id === previous));
    // API + QR се създават ЗАЕДНО с портала (на сървъра), затова препратките се
    // сглобяват веднага — няма нужда от бутон „Генерирай“.
    list.forEach((p) => {
      if (!state.api[p.id]) generateApi(p, true, accessOf(p));
    });
    return true;
  }

  async function reload() {
    if (!connected() || !portal()) return;
    const r = await api(P()); if (r.ok && r.data) {
      // Обновяваме ТОЧНО отворения портал (по id), а не по индекс — иначе при
      // отворен друг портал промените (напр. бележка) остават невидими.
      const currentId = portal() ? portal().id : '';
      const idx = state.portals.findIndex((x) => x.id === currentId);
      if (idx < 0) return;
      state.portals[idx] = Object.assign({}, state.portals[idx], {
        title: r.data.title || state.portals[idx].title,
        slug: r.data.slug || state.portals[idx].slug,
        visibility: r.data.visibility || state.portals[idx].visibility,
        description: r.data.description || '',
        category: r.data.category || '',
        subject: r.data.subject || '',
        flag: r.data.flag || 'none',
        notes: r.data.notes || '',
        contactId: r.data.contactId || state.portals[idx].contactId || '',
        caseId: r.data.caseId || state.portals[idx].caseId || '',
        createdAt: r.data.createdAt || state.portals[idx].createdAt,
        files: (r.data.files || []).map(normalizeFile),
      });
      if (state.selected && !fileById(state.selected)) state.selected = null;
      state.versions = null;
    } else if (r.status) {
      state.error = r.error;
    }
  }

  // ── QR и API ─────────────────────────────────────────────────────────────
  function qrSvg(text) {
    try {
      if (typeof window.qrcode !== 'function' || !text) return '';
      const q = window.qrcode(0, 'M');
      q.addData(text);
      q.make();
      return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
    } catch {
      return '';
    }
  }

  /**
   * Подписаният достъп, който сървърът дава за портала (`accessQuery`/`accessExpires` от
   * `adminPortal`). За публичен портал е празен; за частен без него адресите връщат 404.
   */
  const accessOf = (p) => ({ query: (p && p.accessQuery) || '', expires: (p && p.accessExpires) || null });

  /**
   * Подписаният достъп се слага ВЕДНЪЖ, на ЕДНО място. Договорът от сървъра вече го носи в
   * `page` и в `api`, а нивата на QR студиото минават през същата функция — вторият опит да се
   * добави даваше `?expires=…&sig=…&expires=…&sig=…` (същите стойности, но адрес, който човек
   * не може да прочете и сравни). Затова адрес, който вече го съдържа, се връща непокътнат.
   */
  function withAccessQuery(u, q) {
    if (typeof u !== 'string' || !u || !q) return u;
    if (u.includes(q)) return u;
    return u + (u.includes('?') ? '&' + q.slice(1) : q);
  }

  /**
   * Запомня договора за адресите, издаден от сървъра (страница · API · QR · преглед).
   * Панелът НЕ строи тези адреси сам: едно място (`hapi_enterprise/portal-links.js`), за да
   * не се разминават панелът и публичната страница. Спътникът „само за преглед“ влиза под
   * СВОЯ идентификатор, за да го намира картата му.
   */
  function rememberContract(id, contract) {
    if (!id || !contract || typeof contract !== 'object') return;
    // Обединяване, не презаписване: `api-info` и отговорът на създаването описват СЪЩИЯ
    // портал, но вторият носи и спътника „само за преглед“. Ако по-бедният отговор затрие
    // по-богатия, адресът на прегледа изчезва от екрана, макар да съществува.
    const prev = state.contracts[id];
    const merged = prev && prev.readOnly && !contract.readOnly ? { ...contract, readOnly: prev.readOnly } : contract;
    state.contracts[id] = merged;
    if (merged.readOnly && merged.readOnly.id) state.contracts[merged.readOnly.id] = merged.readOnly;
  }

  /**
   * Нивата за QR студиото: порталът, всяка папка и всеки файл от ЗАРЕДЕНОТО дърво.
   * Нивото носи готовите адреси (страница · API · изтегляне · само за преглед), за да не
   * строи прозорецът нищо сам — иначе адресите щяха да се разминат с тези на сървъра.
   */
  function qrStudioLevels(x) {
    const c = state.contracts[x.id] || {};
    const q = (x && x.accessQuery) || '';
    const withQ = (u) => withAccessQuery(u, q);
    const root = linkBase();
    const levels = [
      {
        rel: '',
        kind: 'portal',
        label: T('qr.level.portal'),
        page: withQ(c.page || `${root}/p/${encodeURIComponent(x.id)}`),
        api: withQ(c.api || ''),
        download: '',
        readOnly: c.readOnly && c.readOnly.page ? withQ(c.readOnly.page) : '',
        short: T('qr.level.portalShort'),
      },
    ];
    const tree = state.tree && state.tree.portalId === x.id ? (state.tree.data && state.tree.data.tree) || null : null;
    if (!tree) return levels;
    const folderPage = (rel) => withQ(`${root}/p/${encodeURIComponent(x.id)}?folder=${encodeURIComponent('/' + rel)}`);
    // Страницата на ФАЙЛ идва от ШАБЛОНА на договора (`file.page` = `/file.html:{slug}/{path}`),
    // не от втори литерал в панела: смени ли сървърът пътя, панелът го вижда без промяна.
    const fileTemplate = (c.file && c.file.page) || '/file.html:{slug}/{path}';
    const fillTemplate = (tpl, values) => String(tpl).replace(/\{(\w+)\}/g, (m, k) => (k in values ? values[k] : m));
    const filePage = (rel) => {
      const pagePath = fillTemplate(fileTemplate, {
        slug: encodeURIComponent(x.slug),
        path: String(rel).split('/').map(encodeURIComponent).join('/'),
      });
      // Шаблонът е относителен (`/file.html:…`) — базата на панела се добавя тук.
      return withQ(pagePath.startsWith('/') ? `${root}${pagePath}` : pagePath);
    };
    const walk = (node) => {
      for (const sub of node.folders || []) {
        levels.push({
          rel: sub.path,
          kind: 'folder',
          label: treePath(sub.path),
          page: folderPage(sub.path),
          api: '',
          download: '',
          readOnly: '',
          short: sub.name,
        });
        walk(sub);
      }
      for (const file of node.files || []) {
        levels.push({
          rel: file.path,
          kind: 'file',
          label: file.name,
          page: filePage(file.path),
          api: '',
          download: withQ(file.url || ''),
          readOnly: '',
          short: file.name,
        });
      }
    };
    walk(tree);
    return levels;
  }

  /** Временна връзка през административния API (срок · само за четене · парола · НИВО). */
  async function createShareLink(x, lv, opts) {
    const o = opts || {};
    const body = { readOnly: o.readOnly === true };
    if (o.ttlSeconds) body.ttlSeconds = Number(o.ttlSeconds);
    if (o.password) body.password = String(o.password);
    // Нивото влиза във връзката: код, издаден за папка или файл, трябва да води точно там,
    // а не в корена на портала.
    if (lv && lv.rel) {
      body.rel = String(lv.rel);
      body.kind = lv.kind === 'file' ? 'file' : 'folder';
    }
    const r = await api(`/admin/api/portals/${encodeURIComponent(x.id)}/links`, { method: 'POST', json: body });
    if (!r.ok || !r.data || !r.data.link) throw new Error((r.data && r.data.error) || T('qr.temp.failed'));
    const link = r.data.link;
    // Адресът се строи от базата на панела: `/x/<id>` е публичен път на СЪЩИЯ сървър.
    return {
      url: `${base()}${link.url}`,
      expiresAt: link.expiresAt,
      readOnly: link.readOnly,
      hasPassword: link.hasPassword,
      level: lv && lv.label,
    };
  }

  /**
   * Отваря ГЛОБАЛНОТО QR студио (`ui/qr-studio.js`) за портала. Едно място за всички нива:
   * обикновен код · само за преглед · временна връзка с парола и срок · списък на папки и файлове.
   * `rel` отваря прозореца НАПРАВО на това ниво — така брошката до папка или файл води там,
   * за където е натисната, а не в корена на портала.
   */
  function openQrStudio(x, rel) {
    const studio = window.HapiQrStudio;
    if (!studio || typeof studio.open !== 'function') {
      toast(T('qr.missing'), 'err');
      return false;
    }
    const levels = qrStudioLevels(x);
    // `rel` и `levels[].rel` идват от ЕДНО място — `path` на възела в дървото (без наклонена
    // черта отпред; с наклонена е само ЕТИКЕТЪТ за екран). Затова сравнението е точно.
    const wanted = String(rel == null ? '' : rel);
    const found = wanted ? levels.findIndex((l) => l.rel === wanted) : 0;
    return studio.open({
      title: x.title || x.slug,
      levels,
      index: found >= 0 ? found : 0,
      qrSvg,
      createLink: (lv, opts) => createShareLink(x, lv, opts),
      // Списък и отмяна на издадените връзки — без тях „временен“ код не може да се спре.
      listLinks: async () => {
        const r = await api(`/admin/api/portals/${encodeURIComponent(x.id)}/links`);
        return r.ok && r.data && Array.isArray(r.data.links) ? r.data.links : [];
      },
      revokeLink: async (linkId) => {
        const r = await api(`/admin/api/portals/${encodeURIComponent(x.id)}/links/${encodeURIComponent(linkId)}`, {
          method: 'DELETE',
        });
        if (!r.ok) throw new Error((r.data && r.data.error) || T('qr.issued.revokeFailed'));
        return true;
      },
    });
  }

  function generateApi(p, quiet, access) {
    const spec = window.HapiApiSpec;
    if (!spec) {
      toast(T('fm.specMissing'), 'err');
      return null;
    }
    try {
      const portalObj = {
        slug: p.slug,
        id: p.id,
        title: p.title,
        files: p.files,
        visibility: p.visibility,
        access: p.access,
      };
      const record = spec.buildApiRecord(portalObj, { baseUrl: linkBase() });
      const openapi = spec.buildOpenApi(portalObj, { baseUrl: linkBase() });
      // Адресите идват от `buildReferences`, а НЕ от `record.references`: `buildApiRecord`
      // дава същите адреси на горно ниво (`apiUrl`, `manifest`, `files`, `storage`,
      // `landing`), а ключ `references` в записа НЯМА. До 0.69.137 това оставяше `refs`
      // празен обект: контролният панел показваше празни адреси (API, манифест, файлове,
      // хранилище, OpenAPI), а менюто „API ▾“ на картата не се рисуваше никога — тоест
      // трите му действия (копирай / отвори / изтегли) бяха недостъпни за човека.
      // Един източник (DEF-69): договорът от сървъра печели там, където го има
      // (`withContract`), а `buildReferences` допълва само липсващото.
      const refs = spec.withContract(state.contracts[p.id], spec.buildReferences(linkBase(), p.slug, p.id));
      // Подписаният достъп за частен портал ПРЕДИ адресите: без него `/p/<id>` и API-то
      // връщат 404 (вж. server.js → portalAuthorized / portal-access.js).
      const q = (access && access.query) || '';
      const withAccess = (u) => withAccessQuery(u, q);
      const qrUrl = withAccess(refs.qrUrl || `${linkBase()}/api/v1/p/${p.slug}/qr.svg`);
      // Втори копия на адресите НЕ се пазят: `refs`/`refsQ`/`landing`/`folderUrl` нямаха нито
      // един консуматор (картата чете `at`, QR блокът — `qrUrl`, панелите — `record`), а
      // подписаният достъп вече е в самите адреси на `record.links` (срв. DEF-69).
      state.api[p.id] = {
        record,
        openapi,
        qrUrl,
        accessQuery: q,
        accessExpires: (access && access.expires) || null,
        at: new Date().toISOString(),
      };
      if (!quiet) toast(T('fm.apiQrGenerated'), 'ok');
      return state.api[p.id];
    } catch (e) {
      toast(`${e.code || 'ГРЕШКА'}: ${e.message}`, 'err');
      return null;
    }
  }

  async function generateApiForPortal(p) {
    if (!connected()) {
      generateApi(p);
      render();
      return;
    }
    const r = await api(`/admin/api/v2/portals/${encodeURIComponent(p.slug)}/api`, { method: 'POST', json: {} });
    // Частен портал: сървърът дава подписан достъп, който се слага в показаните адреси.
    const info = await api(`/admin/api/portals/${encodeURIComponent(p.id)}/api-info`);
    const access = info.ok && info.data ? { query: info.data.accessQuery || '', expires: info.data.accessExpires || null } : null;
    if (info.ok && info.data && info.data.contract) rememberContract(p.id, info.data.contract);
    generateApi(p, true, access);
    if (!r.ok) toast(r.error || T('fm.apiNotSaved'), 'err');
    else toast(T('fm.apiWritten'), 'ok');
    render();
  }

  // ── Портални операции ────────────────────────────────────────────────────
  async function createPortal(form) {
    // Формата може да е <form> или контейнер с полета — взимаме стойностите устойчиво.
    const field = (name) => {
      const el = (form.elements && form.elements[name]) || form.querySelector(`[name="${name}"]`);
      return el ? String(el.value || '') : '';
    };
    const slug = field('slug').trim().toLowerCase();
    const title = field('title').trim();
    // По подразбиране достъпът е неограничен: без изричен избор порталът е `public`.
    const visibility = field('visibility') || 'public';
    // Папката на портала НЕ се избира от панела (0.69.210): адресът ѝ идва от add-on-а
    // (`paths.portalRootFor(slug)`), а сървърът отказва PATCH, който я мести. Полето се чете
    // само защото стари форми/демо режимът още го подават.
    const storageRoot = field('storage_root').trim().replace(/\/+$/, '');
    // Квадратчето е отметнато по подразбиране: при създаване на портал се създава и неговият
    // „само за преглед“ спътник със собствен QR (`hapi_enterprise/portal-view.js`).
    const readonlyWanted = Boolean(form.querySelector('[name="readonly_view"]') && form.querySelector('[name="readonly_view"]').checked);
    if (!/^[a-z0-9][a-z0-9-]{1,62}$/.test(slug)) return toast(T('fm.slugInvalid'), 'err');
    if (!title) return toast(T('fm.titleRequired'), 'err');
    // Срок и достъп — същите правила като `portal-term.js` на сървъра.
    const term = field('term') || 'unlimited';
    const termDays = field('termDays').trim();
    const access = field('access') || 'free';
    const password = field('password');
    if (!['unlimited', 'limited'].includes(term)) return toast(T('portal.create.err.term'), 'err');
    if (term === 'limited' && !/^\d{1,4}$/.test(termDays)) return toast(T('portal.create.err.days'), 'err');
    if (term === 'limited' && (Number(termDays) < 1 || Number(termDays) > 3650))
      return toast(T('portal.create.err.days'), 'err');
    if (!['free', 'locked'].includes(access)) return toast(T('portal.create.err.access'), 'err');
    if (access === 'locked' && password.length < 8) return toast(T('portal.create.err.password'), 'err');
    if (storageRoot && (!/^\/(share|media)(\/[^\\\r\n\0]*)?$/.test(storageRoot) || storageRoot.includes('..')))
      return toast(T('fm.folderOutsideRoots'), 'err');
    const foldered = folderFiles(form);
    let contactId;
    let caseId;
    try {
      contactId = await ensureContact(form);
      caseId = await ensureCase(form, contactId);
    } catch (e) {
      return toast(e.message, 'err');
    }
    if (!connected()) {
      if (state.portals.some((p) => p.slug === slug)) return toast(T('fm.slugExists'), 'err');
      const p = {
        id: `demo-${Date.now()}`,
        slug,
        title,
        visibility,
        description: field('description').trim(),
        category: field('category').trim(),
        subject: field('subject').trim(),
        flag: field('flag') || 'none',
        notes: field('notes').trim(),
        contactId,
        caseId,
        createdAt: new Date().toISOString(),
        access: visibility === 'public' ? 'FREE' : 'KEY_REQUIRED',
        storage_root: storageRoot,
        token_policy: tokenPolicy(),
        files: [],
      };
      state.portals.push(p);
      state.portalIndex = state.portals.length - 1;
      state.openPortal = p.id;
      state.newPortal = false;
      state.selected = null;
      const added = await uploadFolderFiles(foldered);
      generateApi(p, true, accessOf(p)); // при изграждане на портал: API + QR веднага
      state.lastAction = `Създаден портал ${slug}${added ? ` · ${added} файла от папка` : ''} · API и QR (демо)`;
      toast(
        `Демо: порталът е създаден${added ? `, качени ${added} файла от папката` : ''}; API и QR са генерирани`,
        'ok',
      );
      return render();
    }
    const created = await api('/admin/api/portals', {
      method: 'POST',
      json: {
        slug,
        title,
        // Видимостта се решава ТУК — в същия запис. Дотук формата я имаше, но панелът я
        // изпращаше с втори PATCH след създаването: два записа за едно решение и прозорец,
        // в който порталът съществува частен, а вече е обявен за публичен.
        visibility,
        term,
        termDays: term === 'limited' ? Number(termDays) : undefined,
        access,
        password: access === 'locked' ? password : undefined,
        description: field('description'),
        category: field('category'),
        subject: field('subject'),
        flag: field('flag'),
        notes: field('notes'),
        storage_root: storageRoot || undefined,
        readonlyView: readonlyWanted,
        contactId,
        caseId,
      },
    });
    if (!created.ok) return toast(created.error, 'err');
    // Договорът идва ЗАЕДНО със създаването: страница, API, QR за всяко ниво и преглед са
    // налице, преди да е публикуван и един файл (искане на собственика, 0.69.219).
    rememberContract(created.data.id, created.data.contract);
    const all = await api('/admin/api/portals');
    if (all.ok && all.data && Array.isArray(all.data.portals)) {
      // Формата на портала се определя на ЕДНО място (`portalFromApi`) — тук имаше негово
      // копие, което не носеше подписания достъп: току-що създаден частен портал се отваряше
      // в QR студиото без `accessQuery`, тоест адресите на файловете и папките нямаха подпис.
      state.portals = all.data.portals.map(portalFromApi);
      state.portalIndex = Math.max(0, state.portals.findIndex((p) => p.id === created.data.id));
      state.openPortal = state.portals[state.portalIndex].id;
    }
    state.newPortal = false;
    state.selected = null;
    const added = await uploadFolderFiles(foldered);
    await generateApiForPortal(portal());
    // QR кодът се показва САМ: порталът е създаден с решена видимост, кодът вече съществува
    // и е точно това, което човек ще покаже/отпечата. Отваря се ГЛОБАЛНОТО студио — същият
    // прозорец, който брошката в главата на картата отваря по-късно.
    const fresh = portal();
    if (fresh) openQrStudio(fresh);
    // Новият портал вече има своето `configuration.yaml` (създава се с папката) — панелът го
    // прочита, за да покаже опциите и чекпойнта веднага, без второ отваряне.
    if (fresh) void loadConfig(fresh, true).then(render);
    toast(
      T(added ? 'portal.create.qrReadyFiles' : 'portal.create.qrReady', {
        slug,
        access: T(visibility === 'public' ? 'portal.create.public' : 'portal.create.private'),
        added,
      }),
      'ok',
    );
    render();
  }

  /** Избраните файлове от папка (input[webkitdirectory]) — без ограничение по тип. */
  function folderFiles(form) {
    const input = form.querySelector ? form.querySelector('#pf-folder') : null;
    return input && input.files ? Array.from(input.files) : [];
  }

  /**
   * Качва всички файлове от избраната папка в текущия портал.
   * Подпапките се записват като „група“ (metadata.group), името остава само файлът.
   */
  async function uploadFolderFiles(list) {
    if (!list || !list.length) return 0;
    if (list.length > 200) {
      toast(T('fm.tooManyFiles'), 'err');
      return 0;
    }
    let done = 0;
    for (const file of list) {
      const rel = String(file.webkitRelativePath || file.name);
      const parts = rel.split('/').filter(Boolean);
      const name = parts.length > 1 ? parts[parts.length - 1] : file.name;
      const group = parts.length > 2 ? parts.slice(1, -1).join('/') : '';
      if (!connected()) {
        const now = new Date().toISOString();
        portal().files.push(
          normalizeFile({
            id: `demo-${Date.now()}-${done}`,
            name,
            size: file.size,
            group,
            createdAt: now,
            uploadedAt: now,
            modifiedAt: now,
          }),
        );
        done += 1;
        continue;
      }
      const buffer = await file.arrayBuffer();
      const r = await api(`${P()}/files`, {
        method: 'POST',
        body: buffer,
        headers: {
          'X-File-Name': encodeURIComponent(name),
          'X-File-Encrypt': '0',
          'Content-Type': 'application/octet-stream',
        },
      });
      if (!r.ok) {
        toast(`Пропуснат ${name}: ${r.error}`, 'err');
        continue;
      }
      if (group && r.data && r.data.id) {
        await api(`${P()}/files/${r.data.id}/metadata`, { method: 'PATCH', json: { group } });
      }
      done += 1;
    }
    // Качените файлове се ПРЕЧИТАТ от сървъра, преди панелът да каже „качени N“.
    // До 0.69.115 тук само се броеше: съобщението казваше „качени 2 файла“, а списъкът
    // оставаше празен до ръчно обновяване (намира го `tests/gui-journeys.cjs`).
    if (done && connected()) await reload();
    return done;
  }

  async function savePortal(form) {
    const p = portal();
    let contactId;
    let caseId;
    try {
      contactId = await ensureContact(form);
      caseId = await ensureCase(form, contactId);
    } catch (e) {
      return toast(e.message, 'err');
    }
    // Папката НЕ е част от payload-а: панелът не я променя, а сървърът връща 403 при опит.
    const payload = {
      title: String(form.title.value || '').trim(),
      description: String(form.description.value || '').trim(),
      notes: String((form.notes && form.notes.value) || '').trim().slice(0, 2000),
      category: String((form.category && form.category.value) || '').trim(),
      subject: String((form.subject && form.subject.value) || '').trim(),
      flag: (form.flag && form.flag.value) || 'none',
      contactId,
      caseId,
      visibility: form.visibility.value,
      slug: String(form.slug.value || '').trim().toLowerCase(),
    };
    if (!connected()) {
      return demoMutate('настройките на портала са обновени', () => {
        Object.assign(p, payload);
      });
    }
    const r = await api(P(), { method: 'PATCH', json: payload });
    if (!r.ok) return toast(r.error, 'err');
    await reload();
    // След промяна на slug/видимост старите адреси сочат към нищо: slug-ът участва в API
    // адреса, а смяната public↔private сменя дали е нужен подписан достъп. Затова
    // препратките се строят НАНОВО от обновения портал и от новия подпис от сървъра —
    // иначе в картата остава адрес, който вече връща 404 (точно това изглежда като
    // „порталът не работи“, след като човек е сменил името или видимостта).
    const fresh = state.portals.find((x) => x.id === p.id) || p;
    const info = await api(`/admin/api/portals/${encodeURIComponent(p.id)}/api-info`);
    const access = info.ok && info.data
      ? { query: info.data.accessQuery || '', expires: info.data.accessExpires || null }
      : accessOf(fresh);
    generateApi(fresh, true, access);
    toast(T('fm.portalUpdated'), 'ok');
    render();
  }

  // ── Опции на портала (`configuration.yaml`) ──────────────────────────────
  /** Събира `opt.*` полетата във вид, който договорът приема (bool/число/низ). */
  function configPatch(form) {
    const patch = {};
    for (const el of form.querySelectorAll('[name]')) {
      const name = String(el.name || el.getAttribute('name') || '');
      if (!name.startsWith('opt.')) continue;
      const key = name.slice(4);
      if (!key) continue;
      const type = String(el.type || el.getAttribute('type') || '').toLowerCase();
      if (type === 'checkbox') patch[key] = el.checked === true;
      else if (type === 'number' || key === 'ui_columns') patch[key] = Number(el.value);
      else patch[key] = String(el.value);
    }
    return patch;
  }

  function configNode(selector) {
    return host ? host.querySelector(selector) : null;
  }

  function configOut(text, kind) {
    const p = portal();
    const cfg = p && state.config[p.id];
    if (cfg) cfg.notice = { text, kind: kind || '' };
    const out = configNode('#pf-config-out');
    if (!out) return toast(text, kind);
    out.textContent = text;
    out.className = 'pf-security-out ' + (kind || '');
  }

  /**
   * Записва описанието през ЕДИНСТВЕНИЯ маршрут (PUT …/config) с чекпойнта от последното
   * четене. `409` не се презаписва на сляпо: презарежда се файлът и човекът вижда, че нещо
   * друго го е променило (два отворени таба, ръчна редакция през Samba).
   */
  async function saveConfig(form) {
    const p = portal();
    const cfg = p && state.config[p.id];
    if (!p) return;
    if (!connected()) return demoMutate(T('pc.options.demo'), () => { state.lastAction = T('pc.options.demo'); });
    if (!cfg || cfg.error) return configOut(cfg && cfg.error ? cfg.error : T('pc.options.loading'), 'err');
    const r = await api(`/admin/api/portals/${encodeURIComponent(p.id)}/config`, {
      method: 'PUT',
      json: { config: configPatch(form), expectHash: cfg.hash || null },
    });
    if (!r.ok) {
      if (r.status === 409) {
        await loadConfig(p, true);
        configOut(T('pc.options.conflict'), 'err');
        return render();
      }
      return configOut(r.error || `HTTP ${r.status}`, 'err');
    }
    state.config[p.id] = r.data;
    await reload();
    await loadConfig(portal(), true);
    toast(T('pc.options.saved', { revision: r.data.revision }), 'ok');
    render();
  }

  /** Сверка на `files[]` с диска — същият маршрут, който показва „липсващ/излишен/променен“. */
  async function verifyConfig() {
    const p = portal();
    if (!p) return;
    if (!connected()) return configOut(T('pc.options.clean'), 'ok');
    const r = await api(`/admin/api/portals/${encodeURIComponent(p.id)}/config/verify`, { method: 'POST' });
    if (!r.ok) { configOut(r.error || `HTTP ${r.status}`, 'err'); return render(); }
    if (r.data.ok) { configOut(T('pc.options.clean'), 'ok'); return render(); }
    configOut(
      T('pc.options.diff', {
        missing: (r.data.missing || []).length,
        extra: (r.data.extra || []).length,
        changed: (r.data.changed || []).length,
      }),
      'err',
    );
    render();
  }

  /** Показва файла ТОЧНО както е на диска (export.yaml), без панелът да го сглобява сам. */
  async function showConfigFile() {
    const p = portal();
    if (!p) return;
    if (!connected()) {
      const cfg = state.config[p.id];
      if (cfg) cfg.preview = T('pc.options.noFile');
      return render();
    }
    const res = await fetch(`${base()}/admin/api/portals/${encodeURIComponent(p.id)}/config/export.yaml`, {
      headers: { Authorization: `Bearer ${token()}` },
    });
    if (!res.ok) return configOut(`HTTP ${res.status}`, 'err');
    const text = await res.text();
    // Разпечатката живее в СЪСТОЯНИЕТО, не само във възела: всяко следващо рисуване
    // (напр. обновен чекпойнт) иначе триеше показания файл.
    const cfg = state.config[p.id];
    if (cfg) cfg.preview = text;
    render();
  }

  // ── Файлови операции ─────────────────────────────────────────────────────
  function demoMutate(message, fn) {
    fn();
    state.lastAction = message;
    toast(`Демо: ${message} (само в интерфейса)`, '');
    closePanel();
    render();
  }

  async function runAction(id) {
    const f = current();
    if (id === 'upload') {
      state.selected = null;
      state.panel = 'upload';
      return render();
    }
    if (!f) return toast(T('fm.chooseFile'), 'err');
    if (id === 'preview') return preview(f);
    if (id === 'download') return download(f);
    if (id === 'versions') return openVersions(f);
    if (id === 'metadata' || id === 'rename' || id === 'share' || id === 'access' || id === 'note') {
      state.panel = id;
      state.issuedKey = '';
      state.hashes = null;
      render();
      openPanelModal();
      // Подписаният адрес се издава ТУК, а не при рисуването на панела: иначе всяко
      // прерисуване пуска нова заявка и адресът в полето изглежда че не се зарежда.
      if (id === 'share' && (f.accessMode || 'FREE') === 'FREE') void ensureSigned(f);
      return undefined;
    }
    if (id === 'signedUrl' || id === 'receipt' || id === 'verifyReceipt') {
      state.panel = id;
      render();
      return openPanelModal();
    }
    if (id === 'delete') return removeFile(f);
    if (id === 'lock') return toggleLock(f);
    if (id === 'package') return buildPackage();
    // Отчетът вече е с ЕДНО натискане (ADR-0028): обхватът е файлът, а резултатът е линк.
    if (id === 'report') return oneClickReport({ type: 'selection', fileIds: [f.id] });
    if (id === 'move' || id === 'copy') return startTransfer(f, id);
    if (id === 'exif') return showExif(f);
    if (id === 'forensic') return showForensic(f);
    if (id === 'encrypt') return toast('Шифроването се избира при качване на нов файл или версия', '');
    return undefined;
  }

  /** Панел с това, което сървърът връща за файла (EXIF или анализ по съдържание). */
  async function showJsonPanel(title, path, f) {
    const r = await api(path);
    if (!r.ok) return toast(r.error || 'HTTP ' + r.status, 'err');
    const body = r.data && typeof r.data === 'object' ? r.data : { value: r.data };
    return showModal(title + ' · ' + f.name, { html: `<pre>${esc(JSON.stringify(body, null, 2))}</pre>` });
  }

  function showExif(f) {
    return showJsonPanel('EXIF', `${FP(f)}/exif?gps=1`, f);
  }

  function showForensic(f) {
    return showJsonPanel('FORENSIC', `${FP(f)}/forensic`, f);
  }

  // ── Пакет с файловете на портала ────────────────────────────────────────
  // Пакетът е ZIP с PACKAGE_INDEX.json, hashes/sha256sum.txt, manifest и оригиналите.
  // Дали се подписва с PGP се задава еднократно в „Настройки“ (автоподписване),
  // затова тук не се пита — add-on-ът прилага запазената настройка.
  /**
   * Създава пакет и го изтегля.
   * opts.includeStorage — взима всичко от папката на портала (storage_root), не само
   * регистрираните файлове; opts.portalId — порталът, ако не е отворен панел.
   */
  async function buildPackage(opts) {
    const o = opts || {};
    const p = (o.portalId && state.portals.find((x) => x.id === o.portalId)) || portal();
    if (!p) return toast('Отвори портал', 'err');
    if (!connected()) return toast('Демо: пакетът се създава от add-on-а (свързан режим)', '');
    state.busy = true;
    if (o.includeStorage) toast('Създавам пакет от цялото хранилище…', '');
    const r = await api('/admin/api/packages', { method: 'POST', json: { portalId: p.id, includeStorage: o.includeStorage === true } });
    state.busy = false;
    if (!r.ok) return toast(r.error || `HTTP ${r.status}`, 'err');
    state.lastAction = `Пакет ${r.data.fileName}`;
    const extra = r.data.storageFiles ? ` · ${r.data.storageFiles} от хранилището` : '';
    const signed = r.data.hasSignature ? ' · подписан' : '';
    toast(`Пакет ${r.data.fileName} · ${r.data.files} файла${extra} · ${fmtSize(r.data.size)}${signed}`, 'ok');
    render();
    await downloadUrl(`${base()}/admin/api/packages/${r.data.id}/download`, r.data.fileName);
    if (r.data.hasSignature) await downloadUrl(`${base()}/admin/api/packages/${r.data.id}/signature`, `${r.data.fileName}.asc`);
  }

  /**
   * Видимост на файла в публичния каталог (икона eye / eye-off на картата) — същият флаг
   * `listed`, който ползва и политиката за достъп. Скрит файл → 404 в публичния API.
   */
  async function toggleListed(fileId) {
    const f = fileById(fileId);
    if (!f) return toast('Файлът не е намерен', 'err');
    const listed = f.listed === false;
    if (!connected()) {
      return demoMutate(listed ? `${f.name} е видим в каталога` : `${f.name} е скрит от каталога`, () => {
        f.listed = listed;
      });
    }
    const r = await api(`${FP(f)}/metadata`, { method: 'PATCH', json: { listed } });
    if (!r.ok) return toast(r.error || `HTTP ${r.status}`, 'err');
    await reload();
    toast(listed ? 'Файлът е видим в публичния каталог' : 'Файлът е скрит от публичния каталог', 'ok');
    render();
  }

  /** Заключване на файл (само администратор) — показва се като икона lock в таблицата. */
  async function toggleLock(f) {
    const locked = !f.locked;
    const r = await api(`${FP(f)}/lock`, { method: 'PATCH', json: { locked, by: 'admin' } });
    if (!r.ok) return toast(r.error || `HTTP ${r.status}`, 'err');
    await reload();
    toast(locked ? 'Файлът е заключен' : 'Файлът е отключен', 'ok');
    render();
  }

  /**
   * Прехвърляне между портали (F2-10 / F2-11). Целта се ИЗБИРА, не се гадае, и отказът се
   * показва с причината от сървъра — там са и проверките (доказателство, ключалка, версии),
   * защото интерфейсът не е мястото, където се решава какво е допустимо.
   */
  async function startTransfer(f, mode) {
    const p = portal();
    const targets = state.portals.filter((x) => !p || x.id !== p.id);
    const verb = mode === 'move' ? 'Премести' : 'Копирай';
    if (!targets.length) return toast('Няма друг портал, към който да се прехвърли файлът', 'err');
    if (!connected()) {
      // Демо режим: състоянието се мести в паметта, за да се види ефектът в списъка.
      const target = targets[0];
      return demoMutate(
        `файлът е ${mode === 'move' ? 'преместен' : 'копиран'} в „${target.title || target.slug}“`,
        () => {
          const from = p ? p.files.indexOf(f) : -1;
          if (mode === 'move' && from >= 0) p.files.splice(from, 1);
          target.files.push(mode === 'move' ? f : Object.assign({}, f, { id: `${f.id}-copy` }));
        },
      );
    }
    const options = targets
      .map((x) => `<option value="${esc(x.id)}">${esc(x.title || x.slug)}</option>`)
      .join('');
    const hint =
      mode === 'move'
        ? 'Файлът се маха от този портал само след успешен запис при целта и сверка по SHA-256. Доказателства (в QR манифест), заключени файлове и файлове с версии не се местят — за тях ползвай „Копирай“.'
        : 'Копието получава свой идентификатор и свой QR в целевия портал. Оригиналът остава непокътнат.';
    const m = showModal(`${verb} · ${f.name}`, {
      html: `<form id="fm-transfer-form">
        <label class="fm-field"><span>Целеви портал</span>
          <select name="targetPortalId" required>${options}</select>
        </label>
        <p class="hint">${esc(hint)}</p>
        <div class="fm-actions"><button type="submit" class="btn btn-primary">${verb}</button></div>
      </form>`,
    });
    const form = m.querySelector('#fm-transfer-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = form.querySelector('button[type=submit]');
      if (btn) btn.disabled = true;
      const r = await api(`${FP(f)}/transfer`, {
        method: 'POST',
        json: { mode, targetPortalId: form.targetPortalId.value },
      });
      if (!r.ok) {
        if (btn) btn.disabled = false;
        return toast(r.error || `HTTP ${r.status}`, 'err');
      }
      m.hidden = true;
      await reload();
      render();
      const short = String((r.data && r.data.sha256) || '').slice(0, 12);
      toast(`${verb === 'Премести' ? 'Преместено' : 'Копирано'} · сверено ${short}…`, 'ok');
    });
  }

  /**
   * Какво може да се рисува в iframe: само типове, които НЕ изпълняват скрипт.
   * SVG, HTML и XML са ДОКУМЕНТИ — blob адресът им наследява произхода на панела, тоест
   * скрипт вътре в тях стига до `sessionStorage` с администраторския токен. Затова те не
   * се рисуват, а се предлага изтегляне (P-01, 0.69.216).
   */
  const SAFE_FRAME = /^(application\/pdf|image\/(png|jpeg|gif|webp))$/;

  async function preview(f) {
    state.lastAction = `Преглед на ${f.name}`;
    if (!connected()) {
      return showModal(`VIEW · ${f.name}`, {
        html: '<p class="hint">Демо: прегледът изисква свързан add-on (Ingress). В свързан режим файлът се отваря в този прозорец.</p>',
      });
    }
    const res = await fetch(base() + `${FP(f)}/preview`, { headers: { Authorization: `Bearer ${token()}` } });
    if (res.status === 401) {
      if (!askToken(true)) return toast('Нужен е админ токен', 'err');
      return preview(f);
    }
    if (!res.ok) return toast(`HTTP ${res.status}`, 'err');
    const blob = await res.blob();
    if (modalBlob) URL.revokeObjectURL(modalBlob);
    modalBlob = URL.createObjectURL(blob);
    const type = blob.type || '';
    if (/^(text\/|application\/(json|xml))/.test(type) && blob.size < 200000) {
      const text = await blob.text();
      return showModal(`VIEW · ${f.name}`, { html: `<pre>${esc(text)}</pre>`, downloadName: f.name });
    }
    // Само безопасните типове стигат до iframe; всичко останало (вкл. SVG) — съобщение.
    if (!SAFE_FRAME.test(type.split(';')[0].trim().toLowerCase())) {
      return showModal(`VIEW · ${f.name}`, { html: `<p class="hint">${esc(T('fm.preview.unsafe'))}</p>`, downloadName: f.name });
    }
    showModal(`VIEW · ${f.name}`, { url: modalBlob, downloadName: f.name });
  }

  async function download(f) {
    if (!connected()) {
      state.lastAction = `Изтегляне на ${f.name}`;
      return toast('Демо: изтеглянето изисква свързан add-on', '');
    }
    const doFetch = async (retry) => {
      const res = await fetch(base() + `${FP(f)}/download`, { headers: { Authorization: `Bearer ${token()}` } });
      if (res.status === 401 && !retry) {
        if (!askToken(true)) return null;
        return doFetch(true);
      }
      return res;
    };
    const res = await doFetch(false);
    if (!res) return toast('Нужен е админ токен', 'err');
    if (!res.ok) return toast(`HTTP ${res.status}`, 'err');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = f.name;
    a.rel = 'noopener';
    a.click();
    revokeLater(url, 60000);
    state.lastAction = `Изтеглен ${f.name}`;
    toast('Изтеглянето започна', 'ok');
  }

  async function openVersions(f) {
    state.panel = 'versions';
    state.versions = null;
    render();
    openPanelModal();
    if (!connected()) {
      state.versions = { current: { version: f.version, size: f.size, sha256: f.sha256 }, versions: [], demo: true };
      return refreshPanel();
    }
    const r = await api(`${FP(f)}/versions`);
    state.versions = r.ok ? r.data : { error: r.error, versions: [] };
    render();
    refreshPanel();
  }

  async function removeFile(f) {
    if (!window.confirm(`Изтриване на „${f.name}“? Действието е необратимо.`)) return;
    if (!connected()) {
      return demoMutate(`изтрит ${f.name}`, () => {
        portal().files = portal().files.filter((x) => x.id !== f.id);
        state.selected = null;
        state.panel = 'actions';
      });
    }
    const r = await api(FP(f), { method: 'DELETE' });
    if (!r.ok) return toast(r.error, 'err');
    state.selected = null;
    closePanel();
    await reload();
    toast('Файлът е изтрит', 'ok');
    render();
  }

  async function saveRename(name) {
    const f = current();
    const value = String(name || '').trim();
    if (!value) return toast('Име не може да е празно', 'err');
    if (!connected()) {
      return demoMutate(`преименуван на ${value}`, () => {
        f.name = value;
        state.panel = 'actions';
      });
    }
    const r = await api(FP(f), { method: 'PATCH', json: { name: value } });
    if (!r.ok) return toast(r.error, 'err');
    await reload();
    closePanel();
    toast('Преименувано', 'ok');
    render();
  }

  /**
   * Бележка към файла — добавяне или редактиране. Пази се в същите метаданни
   * (`PATCH …/files/{id}/metadata` с `notes`), затова е отделно, кратко действие.
   */
  function notePane(f) {
    return `
      <form id="fm-note-form">
        <div class="field"><label>Бележка към файла (до 2000 знака)</label>
          <textarea name="notes" rows="4" maxlength="2000" placeholder="Напр. какво съдържа файлът, кой го е подписал, къде е оригиналът">${esc(
      f.notes || '',
    )}</textarea>
          <small class="hint">${f.notes ? 'Бележката се показва под картата на файла.' : 'Файлът още няма бележка — добави я тук.'
      }</small>
        </div>
        <div class="u-row u-row-2">
          <button type="submit" class="btn btn-sm btn-primary">${f.notes ? 'Запази бележката' : 'Добави бележка'}</button>
          <button type="button" class="btn btn-sm" id="fm-note-clear" ${f.notes ? '' : 'disabled'}>Изчисти бележката</button>
        </div>
      </form>`;
  }

  /** Записва (или изчиства) бележката на файла. */
  async function saveNote(text) {
    const f = current();
    if (!f) return;
    const notes = String(text == null ? '' : text)
      .trim()
      .slice(0, 2000);
    if (!connected()) {
      return demoMutate(notes ? 'бележката е запазена' : 'бележката е изчистена', () => {
        f.notes = notes;
        f.modifiedAt = new Date().toISOString();
        state.panel = 'actions';
      });
    }
    const r = await api(`${FP(f)}/metadata`, { method: 'PATCH', json: { notes } });
    if (!r.ok) return toast(r.error || `HTTP ${r.status}`, 'err');
    await reload();
    closePanel();
    toast(notes ? 'Бележката е запазена' : 'Бележката е изчистена', 'ok');
    render();
  }

  async function saveMetadata(form) {
    const f = current();
    const payload = {
      topic: form.topic.value.trim(),
      category: form.category.value.trim(),
      group: form.group.value.trim(),
      notes: String((form.notes && form.notes.value) || '').trim().slice(0, 2000),
      tags: form.tags.value.split(',').map((t) => t.trim()).filter(Boolean),
    };
    if (!connected()) {
      return demoMutate('метаданните са обновени', () => {
        Object.assign(f, payload);
        f.modifiedAt = new Date().toISOString();
        state.panel = 'actions';
      });
    }
    const r = await api(`${FP(f)}/metadata`, { method: 'PATCH', json: payload });
    if (!r.ok) return toast(r.error, 'err');
    await reload();
    closePanel();
    toast('Метаданните са запазени', 'ok');
    render();
  }

  async function saveAccess(mode, listed) {
    const f = current();
    if (!connected()) {
      return demoMutate(`политика ${mode}`, () => {
        f.accessMode = mode;
        f.listed = listed;
        state.panel = 'actions';
      });
    }
    const r = await api(`${FP(f)}/access`, { method: 'PATCH', json: { mode, listed } });
    if (!r.ok) return toast(r.error, 'err');
    await reload();
    closePanel();
    toast('Политиката е запазена', 'ok');
    render();
  }

  async function createKey() {
    const f = current();
    if (!connected()) {
      state.issuedKey = 'fk_demo_key_not_real';
      state.lastAction = 'Демо ключ (не е валиден)';
      return renderAll();
    }
    const r = await api(`${FP(f)}/access-keys`, { method: 'POST', json: {} });
    if (!r.ok) return toast(r.error, 'err');
    state.issuedKey = r.data.key;
    toast('Ключът е издаден — показва се само веднъж', 'ok');
    renderAll();
  }

  async function uploadVersion(input, note) {
    const f = current();
    const file = input.files && input.files[0];
    if (!file) return toast('Избери файл', 'err');
    if (!connected()) {
      return demoMutate(`нова версия на ${f.name}`, () => {
        f.version = (f.version || 1) + 1;
        f.size = file.size;
        f.uploadedAt = new Date().toISOString();
        f.modifiedAt = f.uploadedAt;
        state.panel = 'actions';
      });
    }
    const buffer = await file.arrayBuffer();
    const r = await api(`${FP(f)}/versions`, {
      method: 'POST',
      body: buffer,
      // Бележката НЕ може да влезе в заглавка както е: HTTP заглавките са байтове и
      // браузърът отказва кирилица с „Cannot convert argument to a ByteString“ — тоест
      // „Качи версия“ с бележка на български не правеше нищо освен неясна грешка. Затова
      // бележката се кодира като процентно-кодиран низ (както `X-File-Name` по-горе), а
      // сървърът я декодира.
      headers: { 'X-Version-Note': encodeURIComponent(String(note || '').slice(0, 200)) },
    });
    if (!r.ok) return toast(r.error, 'err');
    await reload();
    closePanel();
    toast(`Нова версия ${r.data && r.data.version ? r.data.version : ''}`, 'ok');
    render();
  }

  async function restoreVersion(vn) {
    const f = current();
    if (!connected()) return demoMutate(`възстановена версия ${vn}`, () => { state.panel = 'actions'; });
    const r = await api(`${FP(f)}/versions/${vn}/restore`, { method: 'POST', json: {} });
    if (!r.ok) return toast(r.error, 'err');
    await reload();
    closePanel();
    toast(`Възстановена версия ${vn}`, 'ok');
    render();
  }

  async function uploadFile(form) {
    const file = form.input.files && form.input.files[0];
    if (!file) return toast('Избери файл', 'err');
    const name = (form.name.value || file.name).trim();
    const mode = form.access.value;
    const encrypt = form.encrypt.checked;
    if (!connected()) {
      const now = new Date().toISOString();
      portal().files.push(
        normalizeFile({
          id: `demo-${Date.now()}`,
          name,
          size: file.size,
          accessMode: mode,
          encrypted: encrypt,
          createdAt: now,
          uploadedAt: now,
          modifiedAt: now,
        }),
      );
      state.panel = 'actions';
      return demoMutate(`качен ${name}`, () => { });
    }
    const buffer = await file.arrayBuffer();
    const r = await api(`${P()}/files`, {
      method: 'POST',
      body: buffer,
      headers: {
        'X-File-Name': encodeURIComponent(name),
        'X-File-Encrypt': encrypt ? '1' : '0',
        'Content-Type': 'application/octet-stream',
      },
    });
    if (!r.ok) return toast(r.error, 'err');
    const created = r.data;
    await reload();
    if (created && created.id) {
      const saved = await api(`${P()}/files/${created.id}/access`, { method: 'PATCH', json: { mode, listed: mode !== 'DISABLED' } });
      if (!saved.ok) toast(saved.error, 'err');
    }
    state.panel = 'actions';
    toast('Файлът е качен', 'ok');
    render();
  }

  async function applyBulk(mode) {
    const ids = [...state.selectedIds];
    if (!ids.length) return toast('Не са избрани файлове', 'err');
    if (!window.confirm(`Приложи политика ${mode} към ${ids.length} файл(а)?`)) return;
    if (!connected()) {
      return demoMutate(`политика ${mode} за ${ids.length} файла`, () => {
        portal().files.forEach((f) => {
          if (ids.includes(f.id)) f.accessMode = mode;
        });
        state.selectedIds.clear();
      });
    }
    const r = await api(`${P()}/files/bulk-access`, { method: 'POST', json: { fileIds: ids, mode, dryRun: false } });
    if (!r.ok) return toast(r.error, 'err');
    state.selectedIds.clear();
    await reload();
    toast(`Обновени ${r.data && r.data.count ? r.data.count : ids.length} файла`, 'ok');
    render();
  }

  // Адресът, който панелът ПОКАЗВА, трябва да се отваря в браузър. Затова:
  //   • FREE файл → подписан адрес (sig + expires), който не иска заглавки;
  //   • защитен файл → администраторски адрес (изисква вход в панела).
  // Пътят на публичния gateway (`/api/public/…`) иска ключ и в браузър дава 403 — затова
  // вече не се показва като „публичен адрес“.
  const signedLink = (f) => {
    // Защитен файл не ползва подписан адрес: сървърът издава такъв само за FREE и стар
    // кеширан адрес след смяна на политиката щеше да води до 404.
    if ((f.accessMode || 'FREE') !== 'FREE') return '';
    const issued = state.signed[f.id];
    if (!issued) return '';
    const url = typeof issued === 'string' ? issued : issued.url || '';
    const expires = typeof issued === 'string' ? 0 : Number(issued.expires) || 0;
    // Изтекъл адрес не се показва: иначе човек го копира и получателят вижда 403.
    if (expires && expires * 1000 <= Date.now() + 5000) return '';
    return url;
  };
  function webLink(f) {
    const signed = signedLink(f);
    if (signed) return signed;
    if ((f.accessMode || 'FREE') === 'FREE') return '';
    return `${base()}/admin/api/portals/${encodeURIComponent(portal().id)}/files/${encodeURIComponent(f.id)}/download`;
  }
  /**
   * Издава подписан адрес за FREE файл и връща адреса.
   *
   * Издаденият адрес се помни до изтичането му (`state.signed[id].expires`), за да не се
   * издава нов при всяко отваряне на панела „Сподели“: дотук панелът викаше тази функция
   * при самото рисуване, а тя не опресняваше отворения модал — адресът изглеждаше че не се
   * зарежда и човек издаваше нов ключ. `force` издава нов адрес нарочно.
   */
  async function ensureSigned(f, force) {
    if (!connected() || (f.accessMode || 'FREE') !== 'FREE') return '';
    const cached = signedLink(f);
    if (cached && !force) return cached;
    if (state.signedInFlight === f.id) return cached;
    state.signedInFlight = f.id;
    try {
      const r = await api(`${P()}/files/${f.id}/signed-url`, { method: 'POST', json: { ttlSeconds: 3600 } });
      if (!r.ok || !r.data || !r.data.path) {
        // Досега грешката се губеше и панелът оставаше на „издава се…“ завинаги.
        toast(r.error || `HTTP ${r.status}`, 'err');
        return '';
      }
      // Адресът се строи на ПУБЛИЧНИЯ базов адрес, не на адреса на панела: под Ingress
      // адресът на панела иска вход в Home Assistant и получателят няма да го отвори.
      state.signed[f.id] = { url: linkBase() + r.data.path, expires: Number(r.data.expires) || 0 };
      render();
      // Панелът е модал над страницата: без това той остава с първоначалния текст.
      if (state.selected === f.id && state.panel === 'share') refreshPanel();
      return state.signed[f.id].url;
    } finally {
      state.signedInFlight = '';
    }
  }
  // QR кодът в панела е ЕДИН — този на портала в блока „Връзка и QR код“ (portal-control.js).
  // Дотук всеки файл рисуваше свой код: той носеше подписан адрес с живот един час или, за
  // защитен файл, администраторски адрес, който иска вход в панела — тоест разпечатан беше мъртъв.
  const signedUntil = (f) => {
    const issued = state.signed[f.id];
    const expires = issued && typeof issued === 'object' ? Number(issued.expires) || 0 : 0;
    if (!expires) return '';
    return new Date(expires * 1000).toLocaleTimeString('bg-BG', { hour: '2-digit', minute: '2-digit' });
  };

  const QR_ONE_HINT = T('portal.qr.levelsHint');

  // ── Рендер ───────────────────────────────────────────────────────────────
  function render() {
    if (!host) return;
    if (!state.portals.length) {
      // Празното състояние също ТРЯБВА да има бутона, за който говори: до 0.69.115 тук
      // се рисуваше само подсказката „Създай първия с «Нов портал»“ — без самия бутон.
      // На чиста инсталация портал не можеше да се създаде от интерфейса изобщо
      // (намира го `tests/gui-journeys.cjs`).
      host.innerHTML = `
        <div class="page-title">
          <h1>Портали &amp; файлове</h1>
          <p>Портал → API и QR → списък с файлове → контролен панел под избрания файл</p>
        </div>
        <section class="panel">
          <div class="panel-head">
            <h2>Портали (0)</h2>
            <div class="u-row u-row-2">
              <button type="button" class="btn btn-sm btn-primary" id="pf-new">Нов портал</button>
              <button type="button" class="btn btn-sm" id="pf-test" title="${esc(base() || 'демо режим')}">Връзка</button>
            </div>
          </div>
          <div class="panel-body">
            ${state.newPortal ? newPortalForm() : '<p class="hint">Няма портали. Създай първия с „Нов портал“.</p>'}
            ${archiveSection()}
          </div>
        </section>`;
      // Бутоните в това състояние се свързват ТУК: пълният изглед вика `wire()` в края си,
      // а този клон излизаше преди него и „Нов портал“ оставаше мъртъв дори когато се вижда.
      wire();
      return;
    }
    const totalFiles = state.portals.reduce((n, x) => n + x.files.length, 0);
    // Отворен портал → показва се САМО той; иначе — списъкът с портали.
    const openP = state.openPortal ? state.portals.find((x) => x.id === state.openPortal) || null : null;
    const list = openP ? [openP] : visiblePortals();

    host.innerHTML = `
      <div class="page-title">
        <h1>Портали &amp; файлове</h1>
        <p>${openP
        ? 'Папки → файлове → контролен панел; в края на страницата се връщаш към списъка.'
        : 'Портал → API и QR → списък с файлове → контролен панел под избрания файл'
      }</p>
      </div>

      ${/* Линкът на отчета (ADR-0028) живее в КОРЕНА на панела, не в блок: отчет се иска
           и от картата на портала в списъка, където няма отворен портал и няма блокове. */ ''}
      <output class="pf-security-out" id="pf-report-out" aria-live="polite"></output>

      <section class="panel">
        <div class="panel-head">
          <h2>${openP
        ? `Портал: ${esc(openP.title)}`
        : `Портали (${state.portals.length}) · файлове: ${totalFiles}`
      }</h2>
          ${openP
        ? `<div class="u-row u-row-1">
                   <button type="button" class="btn btn-sm" id="pf-test" title="${esc(base() || 'демо режим')}">Връзка</button>
                 </div>`
        : `<div class="u-row u-row-2">
                   <button type="button" class="btn btn-sm btn-primary" id="pf-new">Нов портал</button>
                   <button type="button" class="btn btn-sm" id="pf-test" title="${esc(base() || 'демо режим')}">Връзка</button>
                 </div>`
      }
        </div>
        <div class="panel-body">
          ${!openP && state.newPortal ? newPortalForm() : ''}
          ${openP
        ? ''
        : `<div class="fm-toolbar u-mb">
            <input id="pf-search" placeholder="Търси портал по име, slug или бележка" value="${esc(state.portalQuery)}" />
            <select id="pf-sort">
              ${[
          ['-date', 'Дата ↓ (най-нови)'],
          ['date', 'Дата ↑ (най-стари)'],
          ['title', 'Име A→Я'],
          ['-title', 'Име Я→A'],
        ]
          .map(([v, l]) => `<option value="${v}" ${state.portalSort === v ? 'selected' : ''}>${l}</option>`)
          .join('')}
            </select>
            <label class="hint row-check"><input type="checkbox" id="pf-notes-only" ${state.notesOnly ? 'checked' : ''}/> само с бележки</label>
          </div>`
      }
          <div class="pf-portals u-mt">
            ${list.filter((x) => x.readonly !== true).length
        ? list
          .filter((x) => x.readonly !== true)
          .map((x) => portalCard(x, state.portals.indexOf(x), Boolean(openP)))
          .join('')
        : '<p class="hint">Няма портал по това търсене.</p>'
      }
          </div>
          ${openP ? '' : archiveSection()}
          ${openP
        ? `<div class="u-row u-row-1 u-mt">
                   <button type="button" class="btn btn-primary" data-close-portal>← Списък с портали</button>
                 </div>`
        : ''
      }
          ${state.error ? `<p class="err-list">${esc(state.error)}</p>` : ''}
        </div>
      </section>`;

    wire();
  }

  /** Една карта на портал: в списъка се разгъва, а в самостоятелен изглед е „страница“. */
  /** Спътник „само за преглед“ на портала: същият slug с наставка `-view`. */
  function companionOf(x) {
    if (!x || x.readonly === true) return null;
    const want = String(x.slug || '').replace(/-view$/, '') + '-view';
    return state.portals.find((y) => y.readonly === true && String(y.slug || '') === want) || null;
  }

  function portalCard(x, i, single) {
    const api = state.api[x.id];
    const ctc = contactOf(x.contactId);
    const kase = caseOf(x.caseId);
    return `<article class="pf-portal ${single ? 'pf-open pf-single' : ''}" data-portal="${i}">
                  <div class="pf-portal-head">
                    <div class="pf-portal-head-main">
                      ${single
        ? `<h3 class="pf-portal-title">${esc(x.title)}</h3>`
        : `<button type="button" class="link-btn pf-portal-name" data-open-portal="${i}">▸ ${esc(
          x.title,
        )}</button>`
      }
                      <span class="flag-badge ${flagOf(x.flag).cls}" title="Флаг: ${esc(flagOf(x.flag).label)}">${flagOf(x.flag).icon
      } ${esc(flagOf(x.flag).label)}</span>
                      <span class="chip ${x.visibility === 'public' ? 'ok' : ''}" title="Видимост">${esc(x.visibility)}</span>
                      ${x.readonly === true
        ? `<span class="chip ok pf-ro-badge" data-readonly="1" title="${esc(T('pc.ro.badge.title'))}">${ico('eye')} ${esc(T('pc.ro.badge'))}</span>`
        : companionOf(x)
          ? `<button type="button" class="chip ok pf-ro-badge" data-open-companion="${state.portals.indexOf(companionOf(x))}" title="${esc(T('pc.ro.badge.title'))}">${ico('eye')} ${esc(T('pc.ro.badge'))}</button>`
          : ''
      }
                      <code class="fm-code" title="Политика за достъп">${esc(x.access)}</code>
                      ${api
        ? `<span class="state-chip ok">API/QR</span><span class="chip">${esc(
          (api.at || '').slice(0, 16).replace('T', ' '),
        )}</span>`
        : '<span class="state-chip warn">няма API/QR</span>'
      }
                      ${qrBadge(x)}
                    </div>
                    <div class="pf-portal-head-actions">
                      <button type="button" class="fm-ico-btn pf-pkg-btn" data-pkg-portal="${i}" title="Изтегли пакета (ZIP с всички файлове от хранилището: ${esc(
        x.storage_root || '/share',
      )})" aria-label="Изтегли пакета">${ICON.download}</button>
                      <button type="button" class="fm-ico-btn pf-report-btn" data-report-portal="${i}" title="${esc(
        T('pc.report.portal.title'),
      )}" aria-label="${esc(T('pc.report.portal'))}">${ico('note')}</button>
                      <button type="button" class="fm-ico-btn pf-qr-btn" data-qr-portal="${i}" aria-haspopup="dialog" title="${esc(
        T('portal.qr.button'),
      )}" aria-label="${esc(T('portal.qr.button'))}">${ico4('qr', 'duotone')}</button>
                    </div>
                  </div>
                  <hr class="u-divider" />
                  <p class="fm-file-sub">${ICON.topic} категория: <code>${esc(
        x.category || 'без категория',
      )}</code> · <strong>Относно:</strong> ${esc(x.subject || 'не е посочено')}</p>
                  <p class="fm-file-sub">${ico('person')} <strong>Контакт:</strong> ${ctc
        ? `${esc(contactLabel(ctc))}${ctc.phone ? ` · ${ICON.phone} ${esc(ctc.phone)}` : ''}${ctc.email ? ` · ${ICON.mail} ${esc(ctc.email)}` : ''}`
        : '<span class="hint">без контакт — добави от настройките на портала</span>'
      }</p>
                  <p class="fm-file-sub">${ico('case')} <strong>Дело:</strong> ${kase
        ? `${esc(caseLabel(kase))}${kase.category ? ` · ${esc(kase.category)}` : ''}${kase.subject ? ` · Относно: ${esc(kase.subject)}` : ''
        }`
        : '<span class="hint">без дело — добави от настройките на портала</span>'
      }</p>
                  ${(ctc && ctc.extras.length) || (kase && kase.extras.length)
        ? `<div class="fm-ico-row u-grid u-grid-chips">${[...(ctc ? ctc.extras : []), ...(kase ? kase.extras : [])]
          .map((y) => chip('•', y.key, y.value, `${y.key}: ${y.value}`))
          .join('')}</div>`
        : ''
      }
                  <p class="fm-file-sub">${ICON.id} id: <code>${esc(x.id)}</code> · slug: <code>${esc(
        x.slug,
      )}</code> · ${ICON.size} файлове: ${x.files.length} · ${ICON.folder} папка на портала <code>${esc(
        portalFolderPath(x),
      )}</code> · ${ICON.folder} хранилище <code>${esc(x.storage_root || '/share')}</code></p>
                  <div class="fm-ico-row u-grid u-grid-chips">
                    ${chip(ICON.created, 'Дата на създаване', x.createdAt || '—', fmtDate(x.createdAt))}
                    ${x.notes ? chip(ICON.modified, 'Бележки', x.notes, 'има бележка') : ''}
                  </div>
                  ${x.notes ? `<p class="fm-file-notes">${ICON.modified} ${esc(x.notes)}</p>` : ''}
                  <hr class="u-divider" />
                  ${single
        ? ''
        : `<div class="u-row u-row-1">
                           <button type="button" class="btn btn-sm" data-open-portal="${i}">⚙ Отвори портала</button>
                         </div>`
      }
                  ${single ? `<div class="pf-panel-body">${portalDetail(x)}</div>` : ''}
                </article>`;
  }

  /**
   * Закрива портала: адресът спира да работи, данните отиват в архив за съхранение и се
   * пазят 6 месеца. Потвърждението е ЗАДЪЛЖИТЕЛНО — това е действието, което маха адреса,
   * който човек вече е раздал.
   */
  async function closePortal(id) {
    const target = state.portals.find((x) => x.id === id) || portal();
    if (!target) return;
    if (!connected()) return toast('Демо: закриването става от add-on-а (свързан режим)', 'err');
    const ok = window.confirm(`Да закрия ли портала „${target.title}“?\n\nАдресът му спира да работи, данните отиват в архив за съхранение и се пазят 6 месеца. През това време порталът се връща с едно натискане.`);
    if (!ok) return;
    const r = await api(`/admin/api/portals/${encodeURIComponent(target.id)}/close`, { method: 'POST' });
    if (!r.ok) return toast(r.error || `HTTP ${r.status}`, 'err');
    state.openPortal = null;
    state.portalIndex = 0;
    state.selected = null;
    state.selectedIds.clear();
    await loadPortals();
    render();
    const until = r.data && r.data.purgeAfter ? new Date(r.data.purgeAfter).toLocaleDateString('bg-BG') : '';
    toast(`Порталът е закрит и е в архив за съхранение${until ? ' до ' + until : ''}`, 'ok');
  }

  /** Връща закрит портал от архива — с файловете и с адреса му. */
  async function restorePortal(id) {
    if (!id) return;
    if (!connected()) return toast('Демо: връщането става от add-on-а (свързан режим)', 'err');
    const r = await api(`/admin/api/portals/archive/${encodeURIComponent(id)}/restore`, { method: 'POST' });
    if (!r.ok) return toast(r.error || `HTTP ${r.status}`, 'err');
    await loadPortals();
    render();
    toast(`Порталът „${(r.data && r.data.title) || ''}“ е върнат от архива`, 'ok');
  }

  /**
   * Премахва портала ОКОНЧАТЕЛНО — единственото действие в панела, което трие, а не архивира.
   * Потвърждението е двойно: човекът въвежда slug-а на ръка (иначе едно погрешно щракване
   * върху съседен бутон трие чужд портал) и `window.confirm` е последната дума.
   * Сървърът пази `EVIDENCE_NEVER_DELETED`: портал с архивирани QR ревизии се отказва с 409 и
   * тогава човекът решава ОТДЕЛНО дали да тръгне със `?force=1` — решението влиза в одита.
   */
  async function deletePortal(id) {
    const target = state.portals.find((x) => x.id === id) || portal();
    if (!target) return;
    if (!connected()) return toast('Демо: премахването става от add-on-а (свързан режим)', 'err');
    const field = host && host.querySelector('#pf-delete-confirm');
    const typed = (field ? field.value : '').trim();
    if (typed !== target.slug) {
      toast(`За потвърждение напиши точно slug-а „${target.slug}“ в полето до бутона`, 'err');
      if (field && typeof field.focus === 'function') field.focus();
      return;
    }
    const files = Array.isArray(target.files) ? target.files.length : 0;
    const ok = window.confirm(
      `Да ПРЕМАХНА ли портала „${target.title}“ окончателно?\n\n`
      + `Трият се ${files} файла, папката на портала в хранилището (${target.storage_root || '/share'}) `
      + 'и API папката. Това НЕ е архив — порталът не се връща.',
    );
    if (!ok) return;
    const url = `/admin/api/portals/${encodeURIComponent(target.id)}`;
    let r = await api(url, { method: 'DELETE' });
    // 409 = има архивирани QR ревизии. Второто решение е изрично: доказателствата се трият
    // само когато човекът го каже, а не защото е натиснал „Премахни“.
    let forced = false;
    if (!r.ok && r.status === 409) {
      const again = window.confirm(`${r.error}\n\nДа изтрия ли и архивите (EVIDENCE_NEVER_DELETED)? Това е необратимо.`);
      if (!again) return toast('Отказано: порталът остава, архивите са запазени', 'err');
      forced = true;
      r = await api(`${url}?force=1`, { method: 'DELETE' });
    }
    if (!r.ok) return toast(r.error || `HTTP ${r.status}`, 'err');
    state.openPortal = null;
    state.portalIndex = 0;
    state.selected = null;
    state.selectedIds.clear();
    state.versions = null;
    state.newFolder = false;
    await loadPortals();
    render();
    const purged = (r.data && Number(r.data.purgedArchives)) || 0;
    toast(
      `Порталът „${target.title}“ е премахнат${forced ? ` заедно с ${purged} архивирани QR ревизии` : ''}`,
      'ok',
    );
  }

  /**
   * „Затворени портали“ — порталите в архив за съхранение. Показват се и когато няма нито
   * един активен портал: иначе човек остава с празен екран и няма как да върне закрития.
   */
  function archiveSection() {
    if (!state.archived.length) return '';
    const days = state.archived[0].retentionDays || 183;
    return `<div class="pf-archive u-mt">
            <h3 class="pf-archive-head">Затворени портали (${state.archived.length})</h3>
            <p class="hint">Закритите портали се пазят ${esc(String(days))} дни в архив за съхранение и след това
              се изтриват окончателно. Дотогава всеки се връща с едно натискане, а адресът му казва
              „Порталът е закрит“.</p>
            ${state.archived.map(archiveCard).join('')}
          </div>`;
  }

  function archiveCard(x) {
    return `<article class="pf-archived">
            <div class="pf-archived-head">
              <strong>${esc(x.title || 'без заглавие')}</strong>
              <code class="fm-code">${esc(x.slug || '')}</code>
              <span class="chip">файлове: ${esc(String(x.files || 0))}</span>
              <span class="state-chip warn">остават ${esc(String(x.daysLeft || 0))} дни</span>
              <button type="button" class="btn btn-sm" data-archive-restore="${esc(x.id)}" title="Връща портала с файловете му и адреса">↩ Върни портала</button>
            </div>
            <p class="fm-file-sub">закрит на ${esc(fmtDate(x.closedAt))} · изтрива се на ${esc(fmtDate(x.purgeAfter))} · пази се в <code>archives/closed/${esc(x.id)}</code></p>
          </article>`;
  }

  function newPortalForm() {
    const cats = [...new Set(state.portals.map((x) => x.category).filter(Boolean))].sort();
    return `
      <div class="pf-form u-mb">
        <h4>Нов портал</h4>
        <div class="u-grid u-grid-fields">
          <div class="field"><label>slug</label><input name="slug" placeholder="project-a" maxlength="63" /></div>
          <div class="field"><label>Заглавие</label><input name="title" placeholder="Project A" maxlength="160" /></div>
          <div class="field"><label>Относно</label><input name="subject" placeholder="напр. посещение на лице" maxlength="200" /></div>
          <div class="field"><label>Категория</label><input name="category" placeholder="напр. Правни дела" maxlength="120" list="pf-cats" />
            <datalist id="pf-cats">${cats.map((c) => `<option value="${esc(c)}"></option>`).join('')}</datalist></div>
          <div class="field"><label>Флаг</label>
            <select name="flag">${FLAGS.map((f) => `<option value="${f.id}">${f.icon} ${esc(f.label)}</option>`).join('')}</select>
          </div>
          <div class="field"><label>Видимост</label>
            <select name="visibility">
              <option value="public" selected>${esc(T('portal.create.public'))}</option>
              <option value="private">${esc(T('portal.create.private'))}</option>
            </select>
            <small class="hint">${esc(T('portal.create.visibilityHint'))}</small>
          </div>
        </div>
        <div class="u-grid u-grid-fields">
          <div class="field"><label>${esc(T('portal.create.term'))}</label>
            <select name="term">
              <option value="unlimited">${esc(T('portal.create.term.unlimited'))}</option>
              <option value="limited">${esc(T('portal.create.term.limited'))}</option>
            </select>
            <small class="hint">${esc(T('portal.create.termHint'))}</small>
          </div>
          <div class="field"><label>${esc(T('portal.create.termDays'))}</label>
            <input name="termDays" type="number" min="1" max="3650" step="1" placeholder="30" />
            <small class="hint">${esc(T('portal.create.termDaysHint'))}</small>
          </div>
          <div class="field"><label>${esc(T('portal.create.access'))}</label>
            <select name="access">
              <option value="free">${esc(T('portal.create.access.free'))}</option>
              <option value="locked">${esc(T('portal.create.access.locked'))}</option>
            </select>
            <small class="hint">${esc(T('portal.create.accessHint'))}</small>
          </div>
          <div class="field"><label>${esc(T('portal.create.password'))}</label>
            <input name="password" type="password" minlength="8" maxlength="200" autocomplete="new-password" />
            <small class="hint">${esc(T('portal.create.passwordHint'))}</small>
          </div>
        </div>
        <div class="field"><label>${ico('person')} Контакт (от контактите или нов)</label>
          ${contactSelect('')}
          ${newContactFields()}
        </div>
        <div class="field"><label>${ico('case')} Дело (case: от делата или ново)</label>
          ${caseSelect('')}
          ${newCaseFields()}
        </div>
        <div class="field"><label>${ICON.folder} ${esc(T('portal.create.folder'))}</label>
          <code class="pf-fixed" data-pf-storage-root>add-on</code>
          <small class="hint">${esc(T('portal.create.folderHint'))}</small>
        </div>
        <div class="field"><label>${ico('lock')} ${esc(T('portal.create.readonly'))}</label>
          <label class="hint"><input type="checkbox" name="readonly_view" value="1" checked /> ${esc(T('portal.create.readonlyHint'))}</label>
        </div>
        <div class="field"><label>${ICON.folder} Качи файловете от папка на компютъра</label>
          <input type="file" id="pf-folder" webkitdirectory directory multiple />
          <small class="hint">Избери папка — всички файлове в нея се качват в новия портал (подпапките стават „група“).</small>
        </div>
        <div class="u-grid u-grid-fields">
          <div class="field"><label>Описание</label><textarea name="description" rows="2"></textarea></div>
          <div class="field"><label>Бележки</label><textarea name="notes" rows="2" maxlength="2000" placeholder="вътрешни бележки към портала"></textarea></div>
        </div>
        <div class="u-row u-row-2">
          <button type="button" class="btn btn-primary" id="pf-create">Създай и генерирай API + QR</button>
          <button type="button" class="btn" id="pf-cancel">Отказ</button>
        </div>
      </div>`;
  }

  // ── Папки на портала: скриващо се меню за всяка папка ─────────────────────
  /** Пътят на папката, нормализиран за URL (?path=/a/b). */
  const treePath = (rel) => `/${String(rel || '').replace(/^\/+|\/+$/g, '')}`;

  /** Собствен адрес (api.json) на папка — публичен при свързан режим. */
  function folderApiUrl(rel, suffix) {
    const p = portal();
    if (!p) return '';
    const demo = Boolean(state.tree.data && state.tree.data.demo);
    const tail = demo ? 'storage' : 'tree' + (suffix === false ? '' : '/api.json');
    return `${linkBase()}/api/v1/p/${encodeURIComponent(p.slug)}/${tail}?path=${encodeURIComponent(treePath(rel))}`;
  }

  /** Демо дърво: папките идват от метаданните (тема → категория → група). */
  function demoTreeData(p) {
    const st = window.HapiStorageTree;
    const vs = window.HapiVirtualStorage;
    let tree = null;
    try {
      if (st && vs) tree = st.normalize(vs.buildTree(p.files || []));
    } catch {
      tree = null;
    }
    if (!tree) tree = { type: 'folder', name: '/', path: '', folders: [], files: [], folderCount: 0, fileCount: 0, bytes: 0 };
    return {
      portal: { id: p.id, slug: p.slug, title: p.title },
      storageRoot: p.storage_root || '/share',
      exists: true,
      truncated: false,
      demo: true,
      folderCount: tree.folderCount,
      fileCount: tree.fileCount,
      bytes: tree.bytes,
      tree,
    };
  }

  /** Брояч на локалните записи по дървото: пази `loadTree` от остарели отговори. */
  let treeMetaEpoch = 0;

  /** Зарежда папките на портала (при свързан режим — от add-on-а). */
  async function loadTree(force) {
    const p = portal();
    if (!p) return;
    if (!force && state.tree.loaded && state.tree.portalId === p.id) return;
    const fresh = state.tree.portalId !== p.id;
    // Дървото се зарежда СВИТО (open: null) — отваря се само папка, която потребителят избере.
    const open = fresh ? null : state.tree.open;
    // Отговорът на четенето носи коментарите и флаговете КЪМ МОМЕНТА НА ЗАЯВКАТА. Ако междувременно
    // е записана бележка или флаг, този отговор е ОСТАРЯЛ и не бива да ги презаписва — иначе
    // „запазено“ изчезва от екрана до следващо обновяване (състезание, хванато от
    // `tests/ui-folder-note-race.cjs`, и причината за периодичния флейк на J53).
    const epoch = treeMetaEpoch;
    if (!connected()) {
      // Демо: коментарите живеят само в паметта на интерфейса.
      if (fresh) {
        state.folderNotes = {};
        state.folderMeta = {};
      }
      state.tree = { portalId: p.id, loaded: true, error: '', open, data: demoTreeData(p) };
      return;
    }
    const r = await api(`/admin/api/portals/${encodeURIComponent(p.id)}/tree`);
    // Междувременно е записан коментар или флаг — този отговор е преди записа и се изхвърля.
    if (epoch !== treeMetaEpoch) return;
    state.tree = {
      portalId: p.id,
      loaded: true,
      error: r.ok ? '' : r.error || `HTTP ${r.status}`,
      open,
      data: r.ok ? r.data : null,
    };
    // Коментарите и флаговете на папките идват заедно с дървото (ключът е път с водeщ „/“).
    state.folderNotes = (r.ok && r.data && r.data.folderNotes) || {};
    state.folderMeta = (r.ok && r.data && r.data.folderMeta) || {};
    // Всяка промяна на съдържанието вдига `revision` на описанието — чекпойнтът се обновява
    // заедно с дървото, иначе следващият запис на опции удря 409 без причина. Тук НЕ се
    // рисува: извикващият вече рисува, а излишен render между две действия триеше временния
    // изход на панела (напр. издадения токен, който се показва само веднъж).
    if (connected() && (force || !state.config[p.id])) void loadConfig(p, force);
  }

  /**
   * Чете описанието на портала (`GET …/config`). Пази се по id — панелът не пита при всяко
   * рисуване, а при отваряне на портала и след промяна. В демо режим няма файл: връща null и
   * блокът „Опции“ не се показва.
   */
  let configEpoch = 0;
  async function loadConfig(p, force) {
    if (!p || !connected()) return null;
    if (!force && state.config[p.id]) return state.config[p.id];
    const epoch = ++configEpoch;
    const r = await api(`/admin/api/portals/${encodeURIComponent(p.id)}/config`);
    if (epoch !== configEpoch) return null;
    state.config[p.id] = r.ok && r.data ? r.data : { error: r.error || `HTTP ${r.status}` };
    return state.config[p.id];
  }

  /** Флагове на папка: видима / медийна / заключена (по подразбиране: видима, не е медийна, отключена). */
  function folderFlags(rel) {
    const m = state.folderMeta[treePath(rel)] || null;
    return { visible: !m || m.visible !== false, media: Boolean(m && m.media), locked: Boolean(m && m.locked) };
  }

  /** Записва флаг на папка (свързан режим), после обновява дървото. */
  async function saveFolderFlag(rel, patch) {
    const p = portal();
    if (!p) return;
    if (!connected()) {
      const key = treePath(rel);
      treeMetaEpoch += 1;
      state.folderMeta = Object.assign({}, state.folderMeta);
      state.folderMeta[key] = Object.assign({ visible: true, media: false, locked: false }, state.folderMeta[key], patch);
      render();
      return toast('Демо: флагът е само в интерфейса', '');
    }
    const r = await api(`/admin/api/portals/${encodeURIComponent(p.id)}/tree/folder`, { method: 'PATCH', json: { path: rel, ...patch } });
    if (!r.ok) return toast(r.error || `HTTP ${r.status}`, 'err');
    const key = treePath(rel);
    treeMetaEpoch += 1;
    state.folderMeta = Object.assign({}, state.folderMeta, { [key]: { visible: r.data.visible, media: r.data.media, locked: r.data.locked } });
    render();
    const labels = { visible: 'Видимост', media: 'Медийна', locked: 'Заключване' };
    const [name, value] = Object.entries(patch)[0] || ['', ''];
    return toast(`${labels[name] || 'Флаг'}: ${value ? 'включено' : 'изключено'}`, 'ok');
  }

  /** Избрана ли е отметката „презапиши съществуващите“ (по подразбиране — не). */
  const overwriteChecked = () => {
    const box = typeof document !== 'undefined' ? document.getElementById('fm-overwrite') : null;
    return Boolean(box && box.checked);
  };

  /**
   * Прикачва файлове в папката на портала (storage_root), като пази относителните
   * пътища на избраната папка (webkitRelativePath). Връща броя качени файлове.
   *
   * От 0.69.214 качването минава ПРЕЗ ПРОЗОРЕЦА за напредък (`upload-progress.js`), а не
   * през `fetch` в цикъл: сървърът приема файла на парчета (по 1 MB), сверява SHA-256 на
   * всяко парче, после на целия файл и накрая чете записаното обратно. Затова напредъкът е
   * пристигнал байт, прекъсването може да продължи от същото място, а датите (`mtime`) се
   * връщат точно каквито са били. 409 от сървъра НЕ е повреда: той значи „файлът вече е
   * там“ (или папката е заключена) — затова се брои отделно от истинските грешки.
   */
  async function uploadToStorage(folderRel, fileList, opts) {
    const p = portal();
    const files = Array.from(fileList || []);
    if (!p || !files.length) return 0;
    if (!connected()) {
      toast(T('portal.upload.demo'), 'err');
      return 0;
    }
    const UP = window.HAPIUploadProgress;
    // Без модула качването НЕ бива да минава по стария път: тогава тестът и браузърът
    // виждат различни неща, а „цялостта“ се проверява само на едното място.
    if (!UP) {
      toast('Липсва upload-progress.js: качването минава само през прозореца за напредък', 'err');
      return 0;
    }
    const overwrite = Boolean(opts && opts.overwrite);
    const dirRel = String(folderRel || '').replace(/^\/+|\/+$/g, '');
    const items = [];
    for (const file of files) {
      const structure = String(file.webkitRelativePath || '').replace(/\\/g, '/').replace(/^\/+/, '');
      const rel = structure || String(file.name || '').replace(/\\/g, '/').replace(/^\/+/, '');
      if (!rel) continue;
      items.push({
        rel: dirRel ? `${dirRel}/${rel}` : rel,
        size: Number(file.size) || 0,
        lastModified: Number(file.lastModified) || 0,
        arrayBuffer: () => file.arrayBuffer(),
      });
    }
    if (!items.length) return 0;
    const where = treePath(dirRel);
    const finished = [];
    const progress = UP.create({
      api,
      translate: T,
      portalId: () => p.id,
      base: () => P(),
      onFinish: (results, all) => {
        for (const entry of all) finished.push(entry);
      },
    });
    await progress.open(items, {
      base: () => P(),
      overwrite,
      // `mkdir` се праща САМО когато се качва цяла папка: тогава се пази структурата ѝ.
      // Качване на файлове в избрана папка НЕ създава папки — липсваща е 404.
      mkdir: files.some((f) => f.webkitRelativePath),
    });
    const done = finished.filter((it) => it.status === 'done').length;
    const failed = finished.filter((it) => it.status === 'failed').map((it) => `${it.rel}: ${it.error}`);
    const skipped = failed.filter((line) => /409|съществува/i.test(line));
    await loadTree(true);
    render();
    if (failed.length && skipped.length < failed.length) {
      toast(T('portal.upload.mixed', { done, skipped: skipped.length, failed: failed.length - skipped.length, reason: failed[0] }), 'err');
    } else if (skipped.length) {
      toast(done ? T('portal.upload.exists', { done, skipped: skipped.length }) : T('portal.upload.allExists', { skipped: skipped.length }), done ? 'ok' : 'err');
    } else if (done) {
      toast(T('portal.upload.done', { done, where }), 'ok');
    }
    return done;
  }

  /** Изтегля пакет само за една папка от хранилището. */
  async function packageFolder(rel) {
    const p = portal();
    if (!p) return;
    if (!connected()) return toast('Демо: пакетът се създава от add-on-а (свързан режим)', '');
    const r = await api('/admin/api/packages', { method: 'POST', json: { portalId: p.id, storagePath: treePath(rel) } });
    if (!r.ok) return toast(r.error || `HTTP ${r.status}`, 'err');
    const signed = r.data.hasSignature ? ' · подписан' : '';
    toast(`Пакет ${r.data.fileName} · ${r.data.files} файла · ${fmtSize(r.data.size)}${signed}`, 'ok');
    await downloadUrl(`${base()}/admin/api/packages/${r.data.id}/download`, r.data.fileName);
    if (r.data.hasSignature) await downloadUrl(`${base()}/admin/api/packages/${r.data.id}/signature`, `${r.data.fileName}.asc`);
  }

  /** Създава папка в отворената папка (или в корена) през административното API. */
  async function createFolder(name) {
    const p = portal();
    if (!p) return;
    const value = String(name || '').trim();
    if (!value) return toast('Въведи име на папката', 'err');
    if (!connected()) return toast('Демо: папки се създават от add-on-а (свързан режим)', 'err');
    const parent = state.tree.open || '';
    const r = await api(`/admin/api/portals/${encodeURIComponent(p.id)}/tree/folder`, {
      method: 'POST',
      json: { parent, name: value },
    });
    if (!r.ok) return toast(r.error || `HTTP ${r.status}`, 'err');
    state.newFolder = false;
    state.tree.loaded = false;
    await loadTree(true);
    // Новата папка се отваря, за да се види веднага (отворена е само тя).
    state.tree.open = String((r.data && r.data.path) || '').replace(/^\/+/, '');
    render();
    toast(`Създадена е папка ${r.data.path || value}`, 'ok');
  }

  /**
   * Изтрива папка от хранилището на портала.
   * Празна папка се трие веднага (след потвърждение). Непразна НЕ се трие „на сляпо“:
   * сървърът връща 409 с броя файлове и чак тогава се пита за изтриване с содержимото.
   */
  async function deleteFolder(rel) {
    const p = portal();
    const key = String(rel || '').replace(/^\/+|\/+$/g, '');
    if (!p || !key) return toast('Кореновата папка не се трие', 'err');
    if (!connected()) return toast('Демо: папки се трият от add-on-а (свързан режим)', 'err');
    if (!window.confirm(`Изтриване на папката ${treePath(key)}?`)) return;
    const url = `/admin/api/portals/${encodeURIComponent(p.id)}/tree/folder?path=${encodeURIComponent('/' + key)}`;
    let r = await api(url, { method: 'DELETE' });
    if (r.status === 409) {
      const go = window.confirm(`${r.error || 'Папката не е празна'}\n\nДа изтрия ли папката ЗАЕДНО със съдържанието ѝ?`);
      if (!go) return;
      r = await api(`${url}&recursive=1`, { method: 'DELETE' });
    }
    if (!r.ok) return toast(r.error || `HTTP ${r.status}`, 'err');
    state.gear = null;
    if (state.tree.open === key || String(state.tree.open || '').startsWith(`${key}/`)) state.tree.open = '';
    state.tree.loaded = false;
    await loadTree(true);
    render();
    const dropped = Number(r.data && r.data.registeredFiles) || 0;
    toast(
      `Изтрита е папка ${treePath(key)}${dropped ? ` · ${dropped} ${dropped === 1 ? 'регистриран файл' : 'регистрирани файла'}` : ''}`,
      'ok',
    );
  }

  /** Коментар към папка: пази се към портала; празен текст го изтрива. */
  async function saveFolderComment(rel, text) {
    const p = portal();
    if (!p) return;
    const key = treePath(rel);
    const value = String(text == null ? '' : text);
    if (!connected()) {
      state.folderNotes = Object.assign({}, state.folderNotes);
      if (value.trim()) state.folderNotes[key] = { text: value.trim(), at: new Date().toISOString() };
      else delete state.folderNotes[key];
      treeMetaEpoch += 1;
      render();
      return toast('Демо: коментарът е само в интерфейса', '');
    }
    const r = await api(`/admin/api/portals/${encodeURIComponent(p.id)}/tree/comment`, {
      method: 'POST',
      json: { path: rel, comment: value },
    });
    if (!r.ok) return toast(r.error || `HTTP ${r.status}`, 'err');
    treeMetaEpoch += 1;
    state.folderNotes = (r.data && r.data.notes) || {};
    render();
    toast(value.trim() ? 'Коментарът е запазен' : 'Коментарът е изчистен', 'ok');
  }

  /** Контекст за трите контейнера на портала (контролен панел · папки · файлове). */
  function panelCtx(p) {
    const scope = state.tree.open || '';
    return {
      p,
      state,
      api: state.api[p.id] || null,
      config: state.config[p.id] || null,
      files: p.files || [],
      scope,
      scoped: filesForFolder(scope),
      visible: visibleFiles(),
      // помощни функции — едни и същи за всички контейнери
      esc,
      chip,
      metaChips,
      plural,
      fmtSize,
      fmtDate,
      ICON,
      FLAGS,
      fileGlyph,
      T,
      // Една и съща икона навсякъде: модулите викат ico('download') вместо свои глифове.
      ico,
      // Икона от спрайта v4 (йерархията в `icons-v4-map.json`): контролният панел я ползва за
      // функциите и за състоянието им. `ico4` пада към вградения набор, ако спрайтът липсва.
      ico4,
      treePath,
      folderApiUrl,
      apiMenu,
      qrSvg,
      connected,
      publicBase,
      folderFlags,
      stateOf,
      actionsPane,
      // Адресът на QR за ВСЕКИ възел (портал, папка, файл): сървърът строи SVG-то, панелът
      // само сочи към него. Така кодът в панела е същият, който вижда посетителят.
      // ПОДПИСЪТ СЕ ДОБАВЯ: за частен портал `/api/v1/p/...` без `?expires=&sig=` дава 404 и
      // дотук точно това чупеше изображенията („счупена картинка“ вместо код).
      qrLevel: (rel) => {
        const own = accessOf(p).query || '';
        const qs = 'path=' + encodeURIComponent('/' + String(rel || '')) + (own ? '&' + own.slice(1) : '');
        return `${linkBase()}/api/v1/p/${encodeURIComponent(p.id)}/tree/qr.svg?${qs}`;
      },
      // Списъкът с действия се ползва и от изскачащото меню ⚙ на файла.
      ACTIONS: ACTIONS.concat(EXTRA_ACTIONS),
      contactSelect,
      caseSelect,
      newContactFields,
      newCaseFields,
      uploadForm,
      // Отчети и архиви от панела „Дърво“ (ADR-0028): модулите не бива да строят свой fetch
      // с токен — подава се СЪЩИЯТ `api()`, който панелът ползва (`raw` за двоичен отговор).
      request: api,
      revokeLater,
    };
  }

  /** Един модул за контейнер (ако файлът не е зареден, блокът се пропуска). */
  function panel(mod, ctx) {
    return mod && typeof mod.render === 'function' ? mod.render(ctx) : '';
  }

  /**
   * Отвореният портал: ТРИ САМОСТОЯТЕЛНИ контейнера (всеки със собствена рамка):
   * контролен панел · папки на портала · файлове в портала. Всеки блок се рисува от
   * собствения си JS файл (ui/portal-control.js, ui/portal-folders.js, ui/portal-files.js).
   */
  /**
   * ОТЧЕТ С ЕДНО НАТИСКАНЕ (ADR-0028, стъпка 5): обхватът идва от МЯСТОТО на бутона —
   * портал (обектът функции), папка (ред в дървото) или файл (ред в списъка). Всеки отчет се
   * строи наново и получава адрес `/statik/<id>/<име>`; панелът го показва с „копирай“, защото
   * линкът е смисълът на отчета — изпраща се на проверяващ.
   */
  async function oneClickReport({ type, path: rel, fileIds }) {
    const p = portal();
    if (!p) return;
    // Елементът се търси и в КОРЕНА на панела, не само в документа: панелът може да е
    // монтиран в контейнер извън `document` (така го правят тестовете) и тогава
    // `getElementById` не го вижда, а резултатът изчезва безшумно.
    const out = document.getElementById('pf-report-out') || (host ? host.querySelector('#pf-report-out') : null);
    const say = (text, kind) => {
      if (!out) return;
      out.textContent = text;
      out.dataset.kind = kind || '';
    };
    if (!connected()) return say(T('pc.report.demo'), '');
    if (type === 'folder' && !String(p.storage_root || '')) {
      // Портал без собствена папка няма дърво — отчетът за папка щеше да опише чужди файлове.
      return say(T('pc.report.noFolder'), 'err');
    }
    say(T('pc.report.busy'), '');
    const body = { portal: p.id, type };
    if (Array.isArray(fileIds) && fileIds.length) body.fileIds = fileIds;
    else if (type === 'folder' || type === 'file') body.path = String(rel == null ? '' : rel);
    else if (type === 'selection') body.paths = Array.isArray(rel) ? rel : [];
    const r = await api('/admin/api/v2/reports/oneclick', { method: 'POST', json: body });
    if (!r.ok) {
      say(r.error || `HTTP ${r.status}`, 'err');
      return toast(r.error || `HTTP ${r.status}`, 'err');
    }
    const url = String((r.data && r.data.url) || '');
    if (out) {
      out.dataset.kind = 'ok';
      out.innerHTML = `${esc(T('pc.report.done'))} <a href="${esc(url)}" target="_blank" rel="noreferrer">${esc(url)}</a>
        <button type="button" class="btn btn-sm" data-report-copy="${esc(url)}">${esc(T('pc.report.copy'))}</button>`;
      const copy = out.querySelector('[data-report-copy]');
      if (copy) {
        copy.addEventListener('click', () => {
          const clip = window.navigator && window.navigator.clipboard;
          if (!clip || typeof clip.writeText !== 'function') return toast(T('pc.report.copyManual'), '');
          clip.writeText(url).then(() => toast(T('pc.report.copied'), 'ok')).catch(() => toast(T('pc.report.copyManual'), ''));
        });
      }
      // Линкът се показва ТАМ, КЪДЕТО Е ПОГЛЕДЪТ: изходът стои в корена на панела и иначе
      // остава под сгъвката, тоест отчетът „изчезва“, след като е готов.
      if (typeof out.scrollIntoView === 'function') out.scrollIntoView({ block: 'nearest' });
      if (copy && typeof copy.focus === 'function') copy.focus();
    }
    toast(T('pc.report.toast'), 'ok');
  }
  // Един вход за трите места, които го викат: обектът функции, редът на папката и редът на
  // файла. Модулите им нямат токен и не строят свои заявки — викат този обект.
  if (typeof window !== 'undefined') window.HapiOneClick = { run: (opts) => void oneClickReport(opts || {}) };

  function portalDetail(p) {
    const ctx = panelCtx(p);
    return `<div class="pf-panels">
        ${/* Изборът на файл/папка стои ИЗВЪН сгъваемите блокове: при акордеон тялото на
             блока се изтрива от документа и бутоните „един файл“/„цяла папка“ губеха
             своя input (щракването не правеше нищо). Скрити са, но носят име за четеца. */ ''}
        <input type="file" id="fm-file-input" class="u-hidden" aria-label="Избор на един файл за качване" />
        <input type="file" id="fm-dir-input" class="u-hidden" webkitdirectory directory multiple aria-label="Избор на папка за внасяне" />
        ${/* Линкът на отчета (ADR-0028) се рисува ВЕДНЪЖ, в корена на панела (вж. `render`):
             отчет се иска от портал, папка и файл, тоест от различни блокове и от списъка,
             а резултатът е един. Втори `#pf-report-out` тук би дал два елемента с едно id. */ ''}
        ${panel(window.HapiPortalControl, ctx)}
        ${panel(window.HapiPortalFolders, ctx)}
        ${panel(window.HapiPortalFiles, ctx)}
        ${panel(window.HapiPortalTree, ctx)}
      </div>`;
  }

  /**
   * След регистрация: QR кодът се появява САМ — без отделна стъпка „направи QR“. За всеки
   * нов файл се показва кодът на адреса му за изтегляне. Така „Регистрирай в портала“ Е и
   * публикуването на QR.
   */
  async function afterRegister(created, where, skippedCount) {
    const p = portal();
    await loadPortals();
    await loadTree(true);
    render();
    const out = document.getElementById('pf-qr-out');
    const qrBase = String((state.api[p.id] || {}).qrUrl || '');
    // DEF-31: в панела има ЕДИН QR — този на портала. Регистрацията не създава втори код,
    // а прави така, че СЪЩИЯТ код вече да води до новите файлове (те стават част от страницата).
    const figures = qrBase
      ? `<figure class="pf-reg-qr"><img src="${esc(qrBase)}" alt="QR на портала" width="128" height="128" /><figcaption>${esc(T('portal.qr.note'))}</figcaption></figure>`
      : '';
    if (out) {
      out.innerHTML = created.length
        ? `<p>${T('portal.reg.out', { n: created.length, where: esc(where) })}</p><div class="pf-reg-qrs">${figures}</div>` +
          (skippedCount ? `<p class="hint">${esc(T('portal.reg.skipped', { n: skippedCount }))}</p>` : '')
        : `<p>${esc(T('portal.reg.empty', { where }))}</p>`;
      out.dataset.kind = created.length ? 'ok' : '';
    }
    toast(created.length ? T('portal.reg.done', { n: created.length }) : T('portal.reg.none'), created.length ? 'ok' : '');
  }

  /**
   * Регистрира СПИСЪК пътища през същия маршрут като един файл
   * (`POST …/tree/register { path }`) — така няма втори сървърен клон за същото действие.
   * 409 значи „вече е регистриран“ и се брои като пропуснат, не като грешка.
   */
  async function registerStorageList(paths, where) {
    const p = portal();
    if (!p || !paths.length) return;
    if (!connected()) return toast(T('portal.reg.demo'), 'err');
    const created = [];
    let skipped = 0;
    for (const rel of paths) {
      const r = await api(`${P()}/tree/register`, { method: 'POST', json: { path: '/' + rel } });
      if (r.ok && r.data && r.data.id) created.push({ id: r.data.id, name: r.data.name });
      else if (r.status === 409) skipped += 1;
    }
    await afterRegister(created, where, skipped);
  }

  /** Пътищата на файловете от ТЕКУЩАТА папка (подпапките включени). */
  function storagePathsHere() {
    const root = state.tree.data && state.tree.data.tree;
    const folder = state.tree.open || '';
    const paths = [];
    const walk = (node) => {
      for (const f of node.files || []) {
        const rel = String(f.path || f.name).replace(/^\/+/, '');
        if (!folder || rel.startsWith(folder + '/')) paths.push(rel);
      }
      for (const child of node.folders || []) walk(child);
    };
    if (root) walk(root);
    return paths;
  }

  /** Регистрира ВСИЧКИ файлове от текущата папка (подпапките включени) — едно действие. */
  async function registerStorageFolder() {
    const paths = storagePathsHere();
    if (!paths.length) return toast(T('portal.reg.none'), '');
    await registerStorageList(paths, treePath(state.tree.open || ''));
  }

  /** Регистрира ИЗБРАНИТЕ с чекбокс файлове от папката. */
  async function registerStoragePicked(paths) {
    if (!paths.length) return toast(T('portal.reg.none'), '');
    await registerStorageList(paths, T('portal.reg.picked'));
  }

  /** Регистрира файл от папката на диска в портала (после картата става пълна). */
  async function registerStorageFile(rel) {
    const p = portal();
    if (!p || !rel) return;
    if (!connected()) return toast(T('portal.reg.demo'), 'err');
    const r = await api(`${P()}/tree/register`, { method: 'POST', json: { path: rel } });
    if (!r.ok) return toast(r.error || `HTTP ${r.status}`, 'err');
    await loadPortals();
    await loadTree(true);
    render();
    toast(`Файлът ${r.data.name} е регистриран в портала`, 'ok');
  }

  function filePane(f) {
    switch (state.panel) {
      case 'versions':
        return versionsPane(f);
      case 'metadata':
        return metadataForm(f);
      case 'rename':
        return renameForm(f);
      case 'access':
        return accessForm(f);
      case 'share':
        return sharePane(f);
      case 'note':
        return notePane(f);
      case 'signedUrl':
        return signedUrlPane();
      case 'receipt':
        return receiptPane();
      case 'verifyReceipt':
        return verifyReceiptPane();
      default:
        return actionsPane(f);
    }
  }

  // ── Подписан URL, разписка и проверка на разписка ─────────────────────
  // Три реални административни маршрута, които преди съществуваха само в API-то.
  function signedUrlPane() {
    return `<form class="fm-form" data-signed-url>
      <p class="hint">Подписан URL важи само за файлове с публичен достъп (FREE); за защитени файлове
        add-on-ът отказва с 403. Ключът за подпис се сменя от „Контролен панел → Сигурност“.</p>
      <div class="field"><label>Валидност (секунди, 1–86400)</label>
        <input name="ttlSeconds" type="number" min="1" max="86400" value="300" required />
      </div>
      <button type="submit" class="btn btn-primary">Издай подписан URL</button>
      <output class="fm-out" data-signed-url-out aria-live="polite"></output>
    </form>`;
  }

  function receiptPane() {
    return `<form class="fm-form" data-receipt>
      <p class="hint">Разписката е HMAC-SHA256 върху SHA-256 на файла и момента на издаване. Тя се
        проверява с текущия ключ на портала — смяна на ключа прави старите разписки непроверими.</p>
      <div class="u-row u-row-2">
        <button type="submit" class="btn btn-primary">Издай разписка</button>
      </div>
      <output class="fm-out" data-receipt-out aria-live="polite"></output>
    </form>`;
  }

  function verifyReceiptPane() {
    return `<form class="fm-form" data-verify-receipt>
      <p class="hint">Постави разписката (JSON или низ), за да провериш дали е издадена от този портал.</p>
      <div class="field"><label>Разписка</label>
        <textarea name="receipt" rows="5" required placeholder='{"fileId":"…","sha256":"…","issuedAt":"…","mac":"…"}'></textarea>
      </div>
      <button type="submit" class="btn btn-primary">Провери</button>
      <output class="fm-out" data-verify-receipt-out aria-live="polite"></output>
    </form>`;
  }

  /**
   * Менюто с действията върху адреса: копирай / отвори / изтегли `api.json`.
   *
   * `trigger` е съдържанието на бутона, който го отваря. До 0.69.151 на картата на портала
   * стоеше отделен бутон „API ▾“, а адресът — до него като обикновена табелка: две неща за
   * едно и също място. Сега човекът натиска САМИЯ адрес и получава същите три действия, а
   * в заглавния ред остава само линкът.
   */
  function apiMenu(url, label, extra, trigger, triggerClass) {
    if (!url) return '';
    return `<div class="fm-menu-wrap">
      <button type="button" class="${triggerClass || 'btn btn-sm'}" data-api-menu title="${esc(url)}" aria-haspopup="menu" aria-expanded="false">${trigger == null ? 'API ▾' : trigger}</button>
      <div class="fm-menu" hidden>
        <p class="hint u-mb">${esc(url)}</p>
        <button type="button" class="fm-menu-item" data-api-copy="${esc(url)}" title="Копирай адреса"><span aria-hidden="true">${ICON.copy}</span> <span class="fm-menu-label">Копирай</span></button>
        <button type="button" class="fm-menu-item" data-api-open="${esc(url)}" title="Отвори в изскачащ прозорец"><span aria-hidden="true">${ICON.open}</span> <span class="fm-menu-label">Отвори</span></button>
        <button type="button" class="fm-menu-item" data-api-dl="${esc(url)}" data-api-name="${esc(label || 'api.json')}" title="Изтегли файла"><span aria-hidden="true">${ICON.download}</span> <span class="fm-menu-label">Изтегли ${esc(extra || label || 'api.json')}</span></button>
      </div>
    </div>`;
  }

  // ── Изскачащ прозорец (преглед) — вътре в приложението ───────────────────
  let modalBlob = '';

  function ensureModal() {
    let m = document.getElementById('fm-modal');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'fm-modal';
    m.className = 'fm-modal';
    m.hidden = true;
    m.tabIndex = -1;
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.setAttribute('aria-labelledby', 'fm-modal-title');
    m.innerHTML = `<div class="fm-modal-box">
      <div class="fm-modal-head">
        <strong id="fm-modal-title">VIEW</strong>
        <span class="u-ml"></span>
        <button type="button" class="btn btn-sm" id="fm-modal-dl" title="Изтегли">Изтегли</button>
        <button type="button" class="btn btn-sm" id="fm-modal-close" title="Затвори">Затвори</button>
      </div>
      <div class="fm-modal-body" id="fm-modal-body"></div>
    </div>`;
    document.body.appendChild(m);
    m.addEventListener('click', (e) => {
      if (e.target === m) closeModal();
    });
    m.querySelector('#fm-modal-close').addEventListener('click', closeModal);
    m.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || m.hidden) return;
      const focusable = [...m.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])',
      )].filter((el) => !el.hidden && el.getAttribute('aria-hidden') !== 'true');
      if (!focusable.length) {
        e.preventDefault();
        m.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const outside = !m.contains(document.activeElement);
      if (outside || (e.shiftKey && document.activeElement === first)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
    return m;
  }
  function closeModal() {
    const m = document.getElementById('fm-modal');
    if (!m) return;
    const back = m._returnFocus;
    m.hidden = true;
    m.dataset.kind = '';
    m._returnFocus = null;
    m.querySelector('#fm-modal-body').innerHTML = '';
    if (modalBlob) {
      URL.revokeObjectURL(modalBlob);
      modalBlob = '';
    }
    // Затварянето на панел връща картата в основния изглед.
    if (state.panel !== 'actions') {
      state.panel = 'actions';
      state.versions = null;
      state.issuedKey = '';
      if (host) render();
    }
    if (back && back.isConnected && back.focus) back.focus();
    else {
      const view = document.getElementById('view');
      if (view && view.focus) view.focus();
    }
  }
  /** Показва HTML текст или URL (iframe) в модалния прозорец. */
  function showModal(title, opts) {
    const o = opts || {};
    const m = ensureModal();
    m.querySelector('#fm-modal-title').textContent = title;
    const body = m.querySelector('#fm-modal-body');
    body.innerHTML = o.html ? o.html : `<iframe src="${esc(o.url || 'about:blank')}" title="${esc(title)}"></iframe>`;
    const dl = m.querySelector('#fm-modal-dl');
    dl.hidden = !o.downloadName;
    dl.onclick = o.downloadName ? () => downloadFromModal(o.downloadName) : null;
    dl.dataset.name = o.downloadName || '';
    // Запомняме фокуса, за да го върнем при затваряне (достъпност).
    m._returnFocus = document.activeElement;
    m.hidden = false;
    const close = m.querySelector('#fm-modal-close');
    if (close) close.focus();
    return m;
  }
  /** Изтегляне от модала: ползва текущия blob (без препратки). */
  function downloadFromModal(name) {
    if (!modalBlob) return toast('Няма съдържание за изтегляне', 'err');
    const a = document.createElement('a');
    a.href = modalBlob;
    a.download = name || 'file';
    a.rel = 'noopener';
    a.click();
  }

  /** Затваря панела на действие (прозореца) без да пипа списъка. */
  function closePanel() {
    state.panel = 'actions';
    state.versions = null;
    state.issuedKey = '';
    const m = document.getElementById('fm-modal');
    if (m && m.dataset.kind === 'panel') {
      m.hidden = true;
      m.dataset.kind = '';
      m.querySelector('#fm-modal-body').innerHTML = '';
    }
  }

  // ── Панелите на действията се отварят в изскачащ прозорец ───────────────
  const PANEL_TITLES = {
    versions: 'Версии',
    metadata: 'Метаданни',
    rename: 'Преименувай',
    access: 'Достъп',
    share: 'Сподели',
    note: 'Бележка',
  };
  function openPanelModal() {
    const f = current();
    if (!f) return undefined;
    const m = showModal(`${PANEL_TITLES[state.panel] || 'Действия'} · ${f.name}`, {
      html: `<div class="fm-detail">${filePane(f)}</div>`,
    });
    m.dataset.kind = 'panel';
    // „Изтегли“ в заглавната лента тегли ТЕКУЩИЯ файл. Досега бутонът се показваше в
    // панелите (стилът на `.btn` надвишава `hidden`), но `onclick` беше `null` — тоест
    // видим и мъртъв. За преглед той ползва `modalBlob`, за панел — администраторския път.
    const dl = m.querySelector('#fm-modal-dl');
    if (dl) {
      dl.hidden = false;
      dl.title = `Изтегли ${f.name}`;
      dl.dataset.name = f.name;
      dl.onclick = () => {
        void download(f);
      };
    }
    wirePanelHandlers(m.querySelector('#fm-modal-body'));
    // Хешовете са част от стандартния изглед — зареждат се веднага.
    ensureHashes(f);
    return m;
  }
  /** Пречертава съдържанието на отворения панел (след запис/зареждане). */
  function refreshPanel() {
    const m = document.getElementById('fm-modal');
    const f = current();
    if (!m || m.hidden || m.dataset.kind !== 'panel' || !f) return;
    const body = m.querySelector('#fm-modal-body');
    body.innerHTML = `<div class="fm-detail">${filePane(f)}</div>`;
    wirePanelHandlers(body);
  }
  /** Пречертава списъка и (ако е отворен) панела в прозореца. */
  function renderAll() {
    render();
    refreshPanel();
  }

  /** Закача обработчиците на панела — ползва се и в картата, и в прозореца. */
  function wirePanelHandlers(root) {
    if (!root) return;
    const q = (s) => root.querySelector(s);
    if (q('#fm-meta-form')) {
      q('#fm-meta-form').addEventListener('submit', (e) => {
        e.preventDefault();
        saveMetadata(e.target);
      });
    }
    if (q('#fm-rename-form')) {
      q('#fm-rename-form').addEventListener('submit', (e) => {
        e.preventDefault();
        saveRename(e.target.name.value);
      });
    }
    if (q('#fm-note-form')) {
      q('#fm-note-form').addEventListener('submit', (e) => {
        e.preventDefault();
        void saveNote(e.target.notes.value);
      });
      if (q('#fm-note-clear')) q('#fm-note-clear').addEventListener('click', () => void saveNote(''));
    }
    if (q('#fm-access-form')) {
      q('#fm-access-form').addEventListener('submit', (e) => {
        e.preventDefault();
        saveAccess(e.target.mode.value, e.target.listed.checked);
      });
    }
    if (q('#fm-version-upload')) {
      q('#fm-version-upload').addEventListener('click', () =>
        uploadVersion(q('#fm-version-file'), q('#fm-version-note').value),
      );
    }
    root.querySelectorAll('[data-restore]').forEach((el) => {
      el.addEventListener('click', () => restoreVersion(Number(el.dataset.restore)));
    });
    if (q('#fm-copy-link')) {
      q('#fm-copy-link').addEventListener('click', () => copyText(webLink(current()), 'Адресът е копиран'));
    }
    if (q('#fm-create-key')) q('#fm-create-key').addEventListener('click', createKey);
    // „Нов адрес“ издава друг подписан адрес нарочно (изтекъл или изпратен до грешен човек).
    if (q('#fm-new-link')) {
      q('#fm-new-link').addEventListener('click', async () => {
        const f = current();
        if (!f) return;
        const url = await ensureSigned(f, true);
        toast(url ? 'Издаден е нов подписан адрес' : 'Адресът не е издаден', url ? 'ok' : 'err');
      });
    }
    // „Изтегли файла“ в панела ползва администраторския път — същинско изтегляне, не
    // празният бутон в ъгъла на прозореца, който чака прегледано съдържание.
    if (q('#fm-share-download')) {
      q('#fm-share-download').addEventListener('click', () => {
        const f = current();
        if (f) void download(f);
      });
    }
    // Подписан URL, разписка и проверка — трите реални маршрута под файла.
    if (q('[data-signed-url]')) {
      q('[data-signed-url]').addEventListener('submit', async (event) => {
        event.preventDefault();
        const f = current();
        const out = q('[data-signed-url-out]');
        const ttlSeconds = Number(event.target.ttlSeconds.value);
        if (!f) return;
        if (!Number.isInteger(ttlSeconds) || ttlSeconds < 1 || ttlSeconds > 86400) {
          out.textContent = 'Валидността трябва да е цяло число между 1 и 86400 секунди.';
          out.className = 'fm-out err';
          return;
        }
        out.textContent = 'Издавам…';
        out.className = 'fm-out';
        const r = await api(`${P()}/files/${encodeURIComponent(f.id)}/signed-url`, { method: 'POST', json: { ttlSeconds } });
        if (!r.ok) {
          out.textContent = r.error || `HTTP ${r.status}`;
          out.className = 'fm-out err';
          return;
        }
        const origin = linkBase();
        const link = `${origin}${r.data.path}`;
        out.textContent = link;
        out.className = 'fm-out ok';
        copyText(link, 'Подписаният URL е копиран');
        // Веднага се проверява дали адресът НАИСТИНА се отваря: верен подпис не значи
        // достъпен адрес (DNS, сертификат, затворен порт). Причината се изписва до връзката,
        // вместо човек да я разбере от получателя.
        out.textContent = `${link} · проверявам…`;
        const v = await checkLink(link);
        if (v.ok) {
          out.textContent = `${link} · проверен ${v.status} · ${v.latencyMs} ms`;
          return;
        }
        out.textContent = `${link} · НЕ СЕ ОТВАРЯ: ${v.reason}${publicBase() ? '' : ' (задай Публичен адрес в Настройки → Връзка)'}`;
        out.className = 'fm-out err';
      });
    }
    if (q('[data-receipt]')) {
      q('[data-receipt]').addEventListener('submit', async (event) => {
        event.preventDefault();
        const f = current();
        const out = q('[data-receipt-out]');
        if (!f) return;
        out.textContent = 'Издавам…';
        out.className = 'fm-out';
        const r = await api(`${P()}/files/${encodeURIComponent(f.id)}/sign`, { method: 'POST', json: {} });
        if (!r.ok) {
          out.textContent = r.error || `HTTP ${r.status}`;
          out.className = 'fm-out err';
          return;
        }
        const receipt = typeof r.data.receipt === 'string' ? r.data.receipt : JSON.stringify(r.data.receipt);
        out.textContent = receipt;
        out.className = 'fm-out ok';
        copyText(receipt, 'Разписката е копирана');
      });
    }
    if (q('[data-verify-receipt]')) {
      q('[data-verify-receipt]').addEventListener('submit', async (event) => {
        event.preventDefault();
        const f = current();
        const out = q('[data-verify-receipt-out]');
        if (!f) return;
        const raw = event.target.receipt.value.trim();
        if (!raw) return;
        let receipt = raw;
        try {
          receipt = JSON.parse(raw);
        } catch {
          /* оставяме низа — сървърът решава валиден ли е */
        }
        const r = await api(`${P()}/files/${encodeURIComponent(f.id)}/verify-signature`, { method: 'POST', json: { receipt } });
        if (!r.ok) {
          out.textContent = r.error || `HTTP ${r.status}`;
          out.className = 'fm-out err';
          return;
        }
        out.textContent = r.data.valid
          ? `Разписката е валидна · ключ ${r.data.keyId || '—'}`
          : `Разписката е НЕВАЛИДНА: ${r.data.reason || 'несъответствие'}`;
        out.className = 'fm-out ' + (r.data.valid ? 'ok' : 'err');
      });
    }
    wireHashHandlers(root);
    if (q('#fm-back')) {
      q('#fm-back').addEventListener('click', () => {
        state.panel = 'actions';
        state.versions = null;
        state.issuedKey = '';
        render();
      });
    }
  }

  /** Обработчици на блока с хешовете (ползват се и при частично пречертаване). */
  function wireHashHandlers(root) {
    if (!root) return;
    const q = (s) => root.querySelector(s);
    const hashesFor = (f) => (state.hashes && state.hashes.fileId === (f && f.id) ? state.hashes : null);
    if (q('#fm-hash-stack')) {
      q('#fm-hash-stack').addEventListener('click', () => {
        const f = current();
        if (f) void loadHashStack(f);
      });
    }
    // Копиране на целия пакет хешове и изтегляне като checksums.txt.
    if (q('#fm-hash-copy')) {
      q('#fm-hash-copy').addEventListener('click', () => {
        const f = current();
        const h = hashesFor(f);
        if (!f || !h || !h.hashes) return toast('Хешовете още не са изчислени', 'err');
        copyText(hashLines(h).join('\n'), 'Всички хешове са копирани');
      });
    }
    if (q('#fm-hash-file')) {
      q('#fm-hash-file').addEventListener('click', () => {
        const f = current();
        const h = hashesFor(f);
        if (!f || !h || !h.hashes) return toast('Хешовете още не са изчислени', 'err');
        downloadText(`checksums-${f.name.replace(/[^\w.-]+/g, '_')}.txt`, checksumsText(f, h));
      });
    }
  }

  // ── Делегирани менюта и действия (еднократно) ───────────────────────────
  let menusWired = false;
  async function openInModal(url, title) {
    if (!connected()) {
      return showModal(`OPEN · ${title || 'API'}`, {
        html: `<p class="hint">Демо: адресът е примерен.</p><pre>${esc(url)}</pre>`,
      });
    }
    try {
      const res = await fetch(sameOrigin(url), { headers: token() ? { Authorization: `Bearer ${token()}` } : {} });
      if (!res.ok) return toast(`HTTP ${res.status}`, 'err');
      const text = await res.text();
      showModal(`OPEN · ${title || 'API'}`, { html: `<pre>${esc(text.slice(0, 200000))}</pre>` });
    } catch (e) {
      toast(`Няма връзка: ${e.message}`, 'err');
    }
  }
  async function downloadUrl(url, name) {
    if (!connected()) return toast('Демо: изтеглянето изисква свързан add-on', '');
    try {
      const res = await fetch(sameOrigin(url), { headers: token() ? { Authorization: `Bearer ${token()}` } : {} });
      if (!res.ok) return toast(`HTTP ${res.status}`, 'err');
      const blob = await res.blob();
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = u;
      a.download = name || 'download';
      a.rel = 'noopener';
      a.click();
      revokeLater(u, 60000);
      toast('Изтеглено', 'ok');
    } catch (e) {
      toast(`Няма връзка: ${e.message}`, 'err');
    }
  }
  function wireMenus() {
    if (menusWired) return;
    menusWired = true;
    document.addEventListener(
      'click',
      (e) => {
        const t = e.target && e.target.closest ? e.target : null;
        if (!t) return;
        const copy = t.closest('[data-copy], [data-api-copy]');
        if (copy) {
          e.preventDefault();
          e.stopPropagation();
          document.querySelectorAll('.fm-menu').forEach((m) => {
            m.hidden = true;
          });
          copyText(copy.dataset.copy || copy.dataset.apiCopy);
          return;
        }
        const openBtn = t.closest('[data-api-open]');
        if (openBtn) {
          e.preventDefault();
          e.stopPropagation();
          document.querySelectorAll('.fm-menu').forEach((m) => {
            m.hidden = true;
          });
          openInModal(openBtn.dataset.apiOpen, openBtn.title || 'API');
          return;
        }
        const dl = t.closest('[data-api-dl]');
        if (dl) {
          e.preventDefault();
          e.stopPropagation();
          document.querySelectorAll('.fm-menu').forEach((m) => {
            m.hidden = true;
          });
          downloadUrl(dl.dataset.apiDl, dl.dataset.apiName);
          return;
        }
        const btn = t.closest('[data-api-menu]');
        if (btn) {
          e.preventDefault();
          e.stopPropagation();
          const wrap = btn.parentElement;
          const menu = wrap ? wrap.querySelector('.fm-menu') : null;
          if (!menu) return;
          const open = menu.hidden;
          document.querySelectorAll('.fm-menu').forEach((m) => {
            m.hidden = true;
            m.style.position = '';
            m.style.left = '';
            m.style.top = '';
          });
          menu.hidden = !open;
          btn.setAttribute('aria-expanded', String(open));
          if (open) {
            // Менюто е fixed; ширината му е процентна (CSS), тук само го пазим във viewport-а.
            const r = btn.getBoundingClientRect();
            menu.style.position = 'fixed';
            menu.style.maxHeight = `${window.innerHeight - 24}px`;
            menu.style.overflowY = 'auto';
            const w = menu.getBoundingClientRect().width;
            menu.style.left = `${Math.max(12, Math.min(r.left, window.innerWidth - w - 12))}px`;
            const h = menu.getBoundingClientRect().height;
            let top = r.bottom + 6;
            if (top + h > window.innerHeight - 12) top = r.top - 6 - h;
            top = Math.max(12, Math.min(top, window.innerHeight - h - 12));
            menu.style.top = `${Math.max(12, top)}px`;
          }
          return;
        }
        if (t.closest('.fm-menu')) return;
        document.querySelectorAll('.fm-menu').forEach((m) => {
          m.hidden = true;
        });
      },
      true,
    );
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const modal = document.getElementById('fm-modal');
      if (modal && !modal.hidden) return closeModal();
      document.querySelectorAll('.fm-menu').forEach((m) => {
        m.hidden = true;
      });
    });
  }

  function actionsPane(f) {
    const st = stateOf(f);
    // Действията са бутони (както в първоначалната версия); самите панели се отварят в прозорец.
    return `
      <div class="fm-actions">
        ${ACTIONS.concat(EXTRA_ACTIONS)
        .map(
          (a) =>
            `<button type="button" class="btn fm-action ${a.id === 'lock' && f.locked ? 'fm-action-on' : ''}" data-act="${a.id
            }" ${a.planned ? 'disabled title="Планирано (v2)"' : ''}><span aria-hidden="true">${ico(a.icon)}</span> ${esc(
              a.label,
            )}${a.planned ? ' <small>v2</small>' : ''}</button>`,
        )
        .join('')}
      </div>
      <div class="u-row u-row-2 u-mt">
        ${apiMenu(webLink(f), f.name, 'файл')}
      </div>
      <h4 class="u-mt">Пълни данни</h4>
      <dl class="fm-meta">
        <dt>Име</dt><dd>${esc(f.name)}</dd>
        <dt>id</dt><dd><code>${esc(f.id)}</code></dd>
        <dt>Размер</dt><dd>${fmtSize(f.size)} (${f.size} B)</dd>
        <dt>Версия</dt><dd>${f.version}</dd>
        <dt>Политика</dt><dd><code>${esc(f.accessMode)}</code></dd>
        <dt>Видим</dt><dd>${f.listed ? 'да — показва се в публичния каталог' : 'не — само с адрес/ключ'}</dd>
        <dt>Състояние</dt><dd><span class="state-chip ${st.cls}">${esc(st.label)}</span></dd>
        <dt>Шифрован</dt><dd>${f.encrypted ? 'да (AES-256-GCM)' : 'не'}</dd>
        <dt>Тема</dt><dd>${esc(f.topic || '—')}</dd>
        <dt>Категория</dt><dd>${esc(f.category || '—')}</dd>
        <dt>Група</dt><dd>${esc(f.group || '—')}</dd>
        <dt>Тагове</dt><dd>${esc(f.tags.length ? f.tags.join(', ') : '—')}</dd>
        <dt>Бележки</dt><dd>${esc(f.notes || '—')}</dd>
        <dt>${ICON.created} Създаден</dt><dd>${esc(f.createdAt || '—')}</dd>
        <dt>${ICON.uploaded} Качен</dt><dd>${esc(f.uploadedAt || '—')}</dd>
        <dt>${ICON.modified} Последна промяна</dt><dd>${esc(f.modifiedAt || '—')}</dd>
        <dt>${ICON.hash} SHA-256</dt><dd>${f.sha256 ? `<code class="fm-hash">${esc(f.sha256)}</code>` : '—'}</dd>
        <dt>${ICON.locked} Заключване</dt><dd>${f.locked ? `заключен от ${esc(f.lockedBy || 'admin')}` : 'не е заключен'
      }</dd>
        <dt>DL URL</dt><dd class="fm-url"><code>${esc(webLink(f))}</code><button type="button" class="fm-ico-btn fm-copy-btn" data-copy="${esc(
        webLink(f),
      )}" title="Копирай адреса" aria-label="Копирай адреса за изтегляне">${ICON.copy}</button></dd>
      </dl>
      ${hashStack(f)}
      ${state.lastAction ? `<p class="hint">Последно действие: ${esc(state.lastAction)}</p>` : ''}`;
  }

  function versionsPane(f) {
    const v = state.versions;
    return `
      ${!v
        ? '<p class="hint">Зареждане…</p>'
        : v.error
          ? `<p class="err-list">${esc(v.error)}</p>`
          : `<p class="hint">Текуща версия ${v.current ? v.current.version : f.version} · ${fmtSize(
            v.current ? v.current.size : f.size,
          )}${v.demo ? ' · демо' : ''}</p>
               <table class="grid">
                 <thead><tr><th>Версия</th><th>Размер</th><th>Дата</th><th></th></tr></thead>
                 <tbody>${(v.versions || [])
            .map(
              (x) => `<tr><td>v${x.version}</td><td>${fmtSize(x.size)}</td><td>${esc(fmtDate(x.uploadedAt))}</td>
                       <td><button type="button" class="btn btn-sm" data-restore="${x.version}">Възстанови</button></td></tr>`,
            )
            .join('') || '<tr><td colspan="4" class="hint">Няма предишни версии</td></tr>'}</tbody>
               </table>
               <h4 class="u-mt">Нова версия</h4>
               <div class="field"><label>Файл</label><input type="file" id="fm-version-file" /></div>
               <div class="field"><label>Бележка</label><input id="fm-version-note" maxlength="200" /></div>
               <button type="button" class="btn btn-primary" id="fm-version-upload">Качи версия</button>`
      }`;
  }

  // Пълен набор хешове: етикети и дължини (за да е видимо, че нищо не липсва).
  const HASH_LABELS = {
    sha256: 'SHA-256',
    sha512: 'SHA-512',
    sha384: 'SHA-384',
    'sha3-256': 'SHA3-256',
    blake2b512: 'BLAKE2b-512',
    sha1: 'SHA-1',
    md5: 'MD5',
  };
  const HASH_BITS = { sha256: 256, sha512: 512, sha384: 384, 'sha3-256': 256, blake2b512: 512, sha1: 160, md5: 128 };
  /** Хешовете на текущия файл като редове „етикет<TAB>стойност“ (за копиране/файл). */
  function hashLines(h) {
    if (!h || !h.hashes) return [];
    return Object.keys(h.hashes).map((a) => `${HASH_LABELS[a] || a}\t${h.hashes[a]}`);
  }
  /** Всички хешове като текст (checksums.txt) — за изтегляне/сверка извън приложението. */
  function checksumsText(f, h) {
    const head = [
      `# ${f.name}`,
      `# id: ${f.id}`,
      `# размер: ${h.size} B · изчислено: ${h.computedAt || ''}`,
      `# регистриран SHA-256 при качване: ${f.sha256 || '—'}`,
      `# съвпадение: ${h.match ? 'да' : 'НЕ'}`,
      '',
    ];
    return head.concat(hashLines(h)).join('\n') + '\n';
  }

  /** Пълен стек с хешове: SHA-2 (256/384/512), SHA3-256, SHA-1, MD5 — с копиране и файл. */
  function hashStack(f) {
    const h = state.hashes && state.hashes.fileId === f.id ? state.hashes : null;
    const loading = Boolean(h && h.loading);
    const values = h && h.hashes ? Object.keys(h.hashes) : [];
    const body = h && h.error
      ? `<p class="err-list">${esc(h.error)}</p>`
      : loading
        ? '<p class="hint">Изчисляване на хешовете…</p>'
        : h
          ? `<p class="hint">Изчислени от съдържанието${f.encrypted ? ' (след декриптиране)' : ''
          } · ${fmtSize(h.size)} (${h.size} B) · ${esc(fmtDate(h.computedAt))} · ${values.length} алгоритъма</p>
             <dl class="fm-meta">
               <dt>Регистриран SHA-256<br /><small class="hint">при качване</small></dt>
               <dd class="fm-url"><code class="fm-hash">${esc(f.sha256 || '—')}</code>${f.sha256
            ? `<button type="button" class="fm-ico-btn fm-copy-btn" data-copy="${esc(
              f.sha256,
            )}" title="Копирай регистрирания SHA-256" aria-label="Копирай регистрирания SHA-256">${ICON.copy}</button>`
            : ''
          }</dd>
               ${values
            .map(
              (a) =>
                `<dt>${esc(HASH_LABELS[a] || a)}<br /><small class="hint">${HASH_BITS[a] || ''} бита · ${(h.hashes[a] || '').length
                } hex</small></dt>
                      <dd class="fm-url"><code class="fm-hash">${esc(h.hashes[a])}</code><button type="button" class="fm-ico-btn fm-copy-btn" data-copy="${esc(
                  h.hashes[a],
                )}" title="Копирай ${esc(HASH_LABELS[a] || a)}" aria-label="Копирай ${esc(
                  HASH_LABELS[a] || a,
                )}">${ICON.copy}</button></dd>`,
            )
            .join('')}
             </dl>
             ${h.match
            ? '<p class="state-chip ok u-mt">SHA-256 съвпада с регистрирания при качване</p>'
            : `<p class="err-list">${esc(h.warning || 'SHA-256 не съвпада с регистрирания при качване')}</p>`
          }
             <div class="u-row u-row-3 u-mt">
               <button type="button" class="btn btn-sm" id="fm-hash-copy">${ICON.copy} Копирай всички</button>
               <button type="button" class="btn btn-sm" id="fm-hash-file">${ICON.download} checksums.txt</button>
               <button type="button" class="btn btn-sm" id="fm-hash-stack">${ICON.refresh} Изчисли отново</button>
             </div>`
          : `<p class="hint">Пълният набор хешове се изчислява от съдържанието на файла${f.encrypted ? ' (след декриптиране)' : ''
          }.</p>
             <div class="u-row u-row-1 u-mt">
               <button type="button" class="btn" id="fm-hash-stack">${ICON.refresh} Изчисли всички хешове</button>
             </div>`;
    return `
      <section class="fm-hash-block" data-hash-block="${esc(f.id)}">
        <hr class="u-divider strong" />
        <h4>Пълен пакет хешове</h4>
        ${body}
      </section>`;
  }

  /** Пречертава САМО блока с хешовете (в картата и в модала), без да пипа формата. */
  function paintHashes(f) {
    const html = hashStack(f);
    // Съдържанието се взима от вътрешността на <section>, за да не се влагат блокове.
    const inner = html.replace(/^[\s\S]*?<section[^>]*>/, '').replace(/<\/section>\s*$/, '');
    document.querySelectorAll('[data-hash-block]').forEach((el) => {
      if (el.dataset.hashBlock !== f.id) return;
      el.innerHTML = inner;
      wireHashHandlers(el);
    });
  }

  /** Зарежда пълния стек с хешове за текущия файл (веднъж на файл). */
  async function loadHashStack(f) {
    if (!f) return undefined;
    if (!connected()) {
      state.hashes = { fileId: f.id, error: 'Демо: хешовете се изчисляват от add-on-а (свързан режим).' };
      return paintHashes(f);
    }
    if (state.hashes && state.hashes.fileId === f.id && state.hashes.loading) return undefined;
    state.hashes = { fileId: f.id, loading: true };
    paintHashes(f);
    const r = await api(`${FP(f)}/hashes`);
    state.hashes = r.ok ? Object.assign({ fileId: f.id }, r.data) : { fileId: f.id, error: r.error || `HTTP ${r.status}` };
    return paintHashes(f);
  }

  /** Хешовете се зареждат автоматично при отваряне на файла — стандартният изглед. */
  function ensureHashes(f) {
    if (!f || !connected()) return;
    if (state.hashes && state.hashes.fileId === f.id && !state.hashes.error) return;
    void loadHashStack(f);
  }

  function metadataForm(f) {
    return `
      <form id="fm-meta-form">
        <div class="field"><label>Тема</label><input name="topic" value="${esc(f.topic)}" maxlength="120" /></div>
        <div class="field"><label>Категория</label><input name="category" value="${esc(f.category)}" maxlength="120" /></div>
        <div class="field"><label>Група</label><input name="group" value="${esc(f.group)}" maxlength="120" /></div>
        <div class="field"><label>Тагове (през запетая)</label><input name="tags" value="${esc(f.tags.join(', '))}" /></div>
        <div class="field"><label>Бележки</label><textarea name="notes" rows="2" maxlength="2000">${esc(f.notes || '')}</textarea></div>
        <button type="submit" class="btn btn-primary">Запази</button>
      </form>
      ${hashStack(f)}`;
  }

  function renameForm(f) {
    return `
      <form id="fm-rename-form">
        <div class="field"><label>Име на файла</label><input name="name" value="${esc(f.name)}" maxlength="240" /></div>
        <button type="submit" class="btn btn-primary">Преименувай</button>
      </form>`;
  }

  function accessForm(f) {
    return `
      <form id="fm-access-form">
        <div class="field"><label>Политика</label>
          <select name="mode">${['FREE', 'KEY_REQUIRED', 'DISABLED']
        .map((m) => `<option ${m === f.accessMode ? 'selected' : ''}>${m}</option>`)
        .join('')}</select>
        </div>
        <div class="checks"><label><input type="checkbox" name="listed" ${f.listed ? 'checked' : ''}/> Показва се в публичния каталог</label></div>
        <p class="hint">Порталната политика остава в сила: файлът не може да е по-достъпен от портала.</p>
        <button type="submit" class="btn btn-primary">Запази</button>
      </form>`;
  }

  function sharePane(f) {
    const isFree = (f.accessMode || 'FREE') === 'FREE';
    const link = webLink(f);
    const until = signedUntil(f);
    const label = isFree ? 'Подписан адрес за изтегляне' : 'Администраторски адрес за изтегляне';
    // Издаването НЕ е страничен ефект на рисуването: то се пуска от `runAction('share')`,
    // за да не тръгва нова заявка при всяко прерисуване на панела.
    const hint = !isFree
      ? 'Файлът е защитен: адресът е администраторски и иска вход в панела. За външен получател издай ключ и го подай в заглавка X-File-Key — браузърът сам не я праща, затова копиран адрес не стига.'
      : `Адресът е подписан${until ? ` и важи до ${until}` : ''} и се отваря в браузър без вход. „Нов адрес“ издава друг, когато този изтече.${
        publicBase() ? '' : ' Публичният адрес не е зададен (Настройки → Връзка), затова адресът сочи панела и иска вход в Home Assistant.'
      }`;
    return `
      <div class="field"><label>${label}</label><input readonly value="${esc(link || (isFree ? 'издава се…' : '—'))}" /></div>
      <div class="u-row u-row-2">
        <button type="button" class="btn btn-sm" id="fm-copy-link" ${link ? '' : 'disabled'}>${ICON.copy} Копирай адреса</button>
        ${isFree
        ? '<button type="button" class="btn btn-sm" id="fm-new-link">Нов адрес</button>'
        : '<button type="button" class="btn btn-sm" id="fm-create-key">Нов ключ</button>'
      }
      </div>
      <div class="u-row u-row-2 u-mt">
        <button type="button" class="btn btn-sm" id="fm-share-download">${ICON.download} Изтегли файла</button>
      </div>
      <p class="hint">${QR_ONE_HINT}</p>
      ${state.issuedKey
        ? `<div class="field"><label>Ключ (показва се само веднъж)</label><input readonly value="${esc(
          state.issuedKey,
        )}" /></div><p class="hint">Подава се като <code>X-File-Key</code> в заглавката на заявката към адреса на файла.</p>`
        : ''
      }
      <p class="hint">${hint}</p>`;
  }

  function uploadForm() {
    return `
      <form id="fm-upload-form">
        <div class="field"><label>Файл</label><input type="file" name="input" /></div>
        <div class="field"><label>Име (по избор)</label><input name="name" placeholder="остави празно за оригиналното име" maxlength="240" /></div>
        <div class="field"><label>Политика</label>
          <select name="access"><option>FREE</option><option>KEY_REQUIRED</option><option>DISABLED</option></select>
        </div>
        <div class="checks"><label><input type="checkbox" name="encrypt" /> Шифровай съдържанието (AES-256-GCM)</label></div>
        <div class="u-row u-row-2">
          <button type="submit" class="btn btn-primary">Качи</button>
          <button type="button" class="btn" id="fm-back">← Затвори</button>
        </div>
      </form>`;
  }

  function wire() {
    const q = (sel) => host.querySelector(sel);
    // ── Обектът на функциите на портала ────────────────────────────────────
    // Редовете идват от `HapiPortalControl.FUNCTIONS` (portal-control.js), а изпълнението —
    // оттук: така бутон без обработчик не съществува, а „Изпълни избраните“ минава през
    // СЪЩИТЕ функции, а не през втори код. Състоянието се маркира с икона от йерархията
    // (Избор и състояния), не само с цвят.
    const FN = (window.HapiPortalControl && window.HapiPortalControl.FUNCTIONS) || [];
    const FN_HANDLERS = {};
    const FN_STATE_ICON = { ok: 'success', fail: 'failure', busy: 'loading' };
    // Ключовете стоят ЛИТЕРАЛНО в таблица, а не се сглобяват с `'pc.fn.state.' + state`:
    // `tests/ui-i18n.cjs` брои кой ключ някой модул ползва и сглобен ключ изглежда неизползван.
    const FN_STATE_TEXT = { ok: 'pc.fn.state.ok', fail: 'pc.fn.state.fail', busy: 'pc.fn.state.busy' };
    const fnKinds = {};
    let fnActive = '';
    /** Изходът на течащата функция: `say`/`sayToken`/`sayQr` казват какво е станало. */
    const noteFn = (kind) => {
      if (fnActive) fnKinds[fnActive] = kind === 'err' ? 'fail' : 'ok';
    };
    const markFn = (id, state) => {
      // Панелът може да е пре-рисуван, докато функцията тече (навигация, опресняване) — тогава
      // няма къде да се отбележи и това не е грешка.
      if (!host) return;
      const cell = q('[data-fn-state="' + id + '"]');
      if (!cell) return;
      cell.dataset.state = state || '';
      cell.innerHTML = state ? ico4(FN_STATE_ICON[state] || 'info', 'standard') : '';
      cell.title = FN_STATE_TEXT[state] ? T(FN_STATE_TEXT[state]) : '';
    };
    const runFn = async (id) => {
      const handler = FN_HANDLERS[id];
      if (!handler) return false;
      fnActive = id;
      fnKinds[id] = 'ok';
      markFn(id, 'busy');
      try {
        await handler();
      } catch (e) {
        fnKinds[id] = 'fail';
        say(String((e && e.message) || e), 'err');
      }
      fnActive = '';
      markFn(id, fnKinds[id]);
      return fnKinds[id] === 'ok';
    };
    const bindFn = (id, handler) => {
      FN_HANDLERS[id] = handler;
      const btn = q('#pf-' + id);
      if (btn) btn.addEventListener('click', () => void runFn(id));
    };
    // „Нов портал“ съществува само в списъка (при отворен портал го няма).
    if (q('#pf-new')) {
      q('#pf-new').addEventListener('click', () => {
        state.newPortal = !state.newPortal;
        render();
      });
    }
    if (q('#pf-test')) q('#pf-test').addEventListener('click', testConnection);
    if (q('#pf-create')) {
      q('#pf-create').addEventListener('click', () => {
        const form = q('.pf-form');
        createPortal(form);
      });
    }
    if (q('#pf-cancel')) {
      q('#pf-cancel').addEventListener('click', () => {
        state.newPortal = false;
        render();
      });
    }
    [
      ['contactId', '.pf-contact-new', NEW_CONTACT],
      ['caseId', '.pf-case-new', NEW_CASE],
    ].forEach(([name, boxSelector, newValue]) => {
      host.querySelectorAll(`[name="${name}"]`).forEach((sel) => {
        const field = sel.closest('.field');
        const box = field ? field.querySelector(boxSelector) : null;
        if (!box) return;
        const sync = () => {
          box.hidden = sel.value !== newValue;
        };
        sel.addEventListener('change', sync);
        sync();
      });
    });
    // Полетата по желание („＋ добави поле“ / „✕“) се срещат във формите на портала,
    // на контакта и на делото — всички те са `.pf-form`, затова един делегиран слушател
    // стига. Редът се добавя СЛЕД рисуването, тоест „✕“ на новия ред няма как да има
    // собствен слушател; затова слушателят е на контейнера, не на бутона.
    host.querySelectorAll('.pf-form, #pf-settings').forEach(wireExtras);
    // Щракване върху портал отваря САМО него (списъкът се крие), а в края на
    // страницата има бутон „← Списък с портали“.
    // „Отвори портала“ в контролния панел идва с ИД, а не с индекс: блокът не знае
    // позицията си в списъка и не бива да я гадае. Отваря се в СЪЩИЯ раздел — под HA
    // Ingress нов таб губи сесията и адреса на add-on-а.
    host.querySelectorAll('[data-open-portal], [data-open-portal-id]').forEach((el) => {
      el.addEventListener('click', () => {
        const byId = el.dataset.openPortalId;
        const i = byId ? state.portals.findIndex((x) => x.id === byId) : Number(el.dataset.openPortal);
        const target = state.portals[i];
        if (!target) return;
        state.portalIndex = i;
        state.openPortal = target.id;
        state.selected = null;
        state.panel = 'actions';
        state.selectedIds.clear();
        state.versions = null;
        state.newFolder = false;
        state.folderNotes = {};
        // Всеки портал има API + QR: в демо режим се изчисляват при отваряне.
        if (!connected() && !state.api[target.id]) generateApi(target, true, accessOf(target));
        // Дървото на папките е за конкретен портал — при смяна се чете наново.
        if (state.tree.portalId !== target.id) void loadTree().then(render);
        // Описанието (опциите) се чете при отваряне: блокът „Опции“ показва ефективните
        // стойности и чекпойнта, а не ги гадае от картата.
        if (connected() && !state.config[target.id]) void loadConfig(target).then(render);
        render();
      });
    });
    host.querySelectorAll('[data-close-portal]').forEach((el) => {
      el.addEventListener('click', () => {
        state.openPortal = null;
        state.selected = null;
        state.selectedIds.clear();
        state.newFolder = false;
        render();
      });
    });
    // Закриване, връщане и окончателно премахване на портал: действията, които местят
    // портала между активния списък и архива за съхранение — или го трият за постоянно.
    host.querySelectorAll('[data-close-portal-submit]').forEach((el) => {
      el.addEventListener('click', () => void closePortal(el.dataset.closePortalSubmit || ''));
    });
    host.querySelectorAll('[data-archive-restore]').forEach((el) => {
      el.addEventListener('click', () => void restorePortal(el.dataset.archiveRestore || ''));
    });
    // Окончателното премахване: единственият път в панела, който трие вместо да архивира.
    host.querySelectorAll('[data-delete-portal]').forEach((el) => {
      el.addEventListener('click', () => void deletePortal(el.dataset.deletePortal || ''));
    });
    host.querySelectorAll('[data-pkg-portal]').forEach((el) => {
      el.addEventListener('click', () => {
        const i = Number(el.dataset.pkgPortal);
        const target = state.portals[i];
        if (!target) return;
        state.portalIndex = i;
        void buildPackage({ portalId: target.id, includeStorage: true });
      });
    });
    // Отчет за портала от картата: отваря портала и иска отчета с едно натискане
    // (ADR-0028). „Рекурсивен отчет“ вече не съществува — обхватът е порталът, а папките
    // от хранилището влизат в отчета за папка/избрани.
    host.querySelectorAll('[data-report-portal]').forEach((el) => {
      el.addEventListener('click', () => {
        const target = state.portals[Number(el.dataset.reportPortal)];
        if (!target) return;
        state.portalIndex = Number(el.dataset.reportPortal);
        void oneClickReport({ type: 'portal' });
      });
    });
    // Всеки блок на портала се сгъва/разгъва от заглавието си — и е АКОРДЕОН: отваря се
    // САМО един, а затварянето не оставя нищо отворено (началното състояние). Дотук трите
    // блока можеха да са отворени едновременно и страницата ставаше на дълга стена от текст.
    const BLOCK_FLAGS = [
      ['[data-pf-control-tog]', 'controlOpen'],
      ['[data-pf-folders-tog]', 'foldersOpen'],
      ['[data-pf-files-tog]', 'filesOpen'],
      ['[data-pf-tree-tog]', 'treeBlockOpen'],
    ];
    for (const [selector, flag] of BLOCK_FLAGS) {
      host.querySelectorAll(selector).forEach((el) => {
        el.addEventListener('click', () => {
          const willOpen = state[flag] !== true;
          for (const [, other] of BLOCK_FLAGS) state[other] = false;
          state[flag] = willOpen;
          render();
        });
      });
    }
    // Отвореният раздел е ПРОЗОРЕЦ: затваря се и с Escape, и с клик върху тъмния фон.
    // Селекторът е по КЛАС, а състоянието се проверява в JS: тестовият DOM не разбира `:not()`.
    host.querySelectorAll('.pf-block').forEach((opened) => {
      if (opened.classList.contains('pf-collapsed')) return;
      opened.addEventListener('click', (e) => {
        if (e.target !== opened) return;
        for (const [, other] of BLOCK_FLAGS) state[other] = false;
        render();
      });
    });
    if (!state.blockEscWired) {
      state.blockEscWired = true;
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (!BLOCK_FLAGS.some(([, flag]) => state[flag] === true)) return;
        for (const [, other] of BLOCK_FLAGS) state[other] = false;
        render();
      });
    }
    // QR кодът е БУТОН в главата на картата (горе вдясно, до другите брошки) и отваря
    // ГЛОБАЛНОТО QR студио: един прозорец с четири раздела, който важи за всяко ниво —
    // портала, всяка папка и всеки файл. Дотук тук имаше поповер с един код и отделна
    // мрежа „QR за всяко ниво“ в блока с папките; двете казваха едно и също по два начина.
    // Брошката „комплект“ отваря СПЪТНИКА по същия път като „Отвори портала“ (един код).
    host.querySelectorAll('[data-open-companion]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
        const target = state.portals[Number(btn.dataset.openCompanion)];
        if (!target) return;
        state.portalIndex = state.portals.indexOf(target);
        state.openPortal = target.id;
        state.selected = null;
        state.panel = 'actions';
        render();
      });
    });
    host.querySelectorAll('[data-qr-portal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.qrPortal);
        const target = state.portals[i];
        if (target) openQrStudio(target);
      });
    });
    if (q('#pf-settings')) {
      q('#pf-settings').addEventListener('submit', (e) => {
        e.preventDefault();
        savePortal(e.target);
      });
    }
    // Опциите на портала (`configuration.yaml`): запис с чекпойнт, сверка с диска, показване
    // на самия файл. Всичките минават през маршрутите на `routes/portal-config.js`.
    if (q('#pf-config-form')) {
      q('#pf-config-form').addEventListener('submit', (e) => {
        e.preventDefault();
        void saveConfig(e.target);
      });
    }
    if (q('#pf-config-verify')) bindFn('config-verify', () => verifyConfig());
  // Отчет за ЦЕЛИЯ портал от обекта функции (ADR-0028): един бутон, готов линк.
  if (q('#pf-report-portal')) bindFn('report-portal', () => oneClickReport({ type: 'portal' }));
  // Отчет за папка (ред в дървото) и за регистриран файл (ред в списъка) — същият вход.
  host.querySelectorAll('[data-report-folder]').forEach((el) => {
    el.addEventListener('click', () => void oneClickReport({ type: 'folder', path: el.dataset.reportFolder || '' }));
  });
  host.querySelectorAll('[data-report-file]').forEach((el) => {
    el.addEventListener('click', () => void oneClickReport({ type: 'selection', fileIds: [el.dataset.reportFile] }));
  });
    if (q('#pf-config-show')) q('#pf-config-show').addEventListener('click', () => void showConfigFile());
    // API/QR се създават заедно с портала — няма бутон „Генерирай“. Панелът НЕ изрежда
    // техническите адреси: остава само QR кодът, който отваря портала, и действията по него.
    // ── Вход към портала ────────────────────────────────────────────────────
    // Входът е ЕДИН: връзката върху QR кода в главата на картата (горе вдясно). Тя е
    // истински `<a href>` към ПУБЛИЧНИЯ адрес на портала — работи с десен бутон, „Отвори
    // в нов раздел“ и клавиатура, без слушател, който да води към API-то.
    // Дотук тук стояха „Отвори портала“, „Обнови достъпа“, „Свали QR“, „Печат на QR“ и
    // „Отвори папката“ в отделния блок „Достъп и QR код“. Блокът отпадна, а с него и
    // действията: мъртви бутони не се оставят — иначе панелът пак расте с текстове.
    // Сигурност на портала: ротация на ключа и проверка за цялост (реални административни
    // маршрути; без тях функциите съществуваха само в API).
    const securityOut = q('#pf-security-out');
    const say = (text, kind) => {
      noteFn(kind);
      if (!securityOut) return toast(text, kind);
      securityOut.textContent = text;
      securityOut.className = 'pf-security-out ' + (kind || '');
    };
    if (q('#pf-rotate-key')) {
      bindFn('rotate-key', async () => {
        const p = portal();
        if (!p) return;
        if (!connected()) return say('Демо: смяната на ключа става от add-on-а', 'err');
        if (!window.confirm(`Да обновя ли ключа за подпис на „${p.title}“? Всички издадени досега подписани URL-и спират да важат.`)) return;
        const r = await api(`${P()}/signing-key`, { method: 'POST', json: {} });
        if (!r.ok) return say(r.error || `HTTP ${r.status}`, 'err');
        say('Ключът е обновен — старите подписани URL-и са невалидни.', 'ok');
      });
    }
    if (q('#pf-integrity')) {
      bindFn('integrity', async () => {
        if (!connected()) return say('Демо: проверката се изпълнява от add-on-а', 'err');
        say('Проверявам SHA-256 на файловете…', '');
        const r = await api(`${P()}/integrity`);
        if (!r.ok) return say(r.error || `HTTP ${r.status}`, 'err');
        // Числата идват от присъдата на сървъра (`verdict`): преди панелът четеше `summary.mismatch`
        // при ключ `MISMATCH` и показваше „разминават се 0“ точно когато имаше подмяна.
        const judged = r.data.verdict || {};
        say(
          `Проверени ${judged.verified ?? 0} файла · проблемни ${judged.failed ?? 0} · предупреждения ${judged.warnings ?? 0}`,
          judged.ok === false ? 'err' : 'ok',
        );
      });
    }
    if (q('#pf-integrity-job')) {
      bindFn('integrity-job', async () => {
        if (!connected()) return say('Демо: фоновата проверка се пуска от add-on-а', 'err');
        const r = await api(`${P()}/integrity-jobs`, { method: 'POST', json: {} });
        if (!r.ok) return say(r.error || `HTTP ${r.status}`, 'err');
        const jobId = r.data.jobId || r.data.id || '';
        say(`Фоновата проверка е в опашката${jobId ? ` (задача ${jobId})` : ''}. Прогресът е в „Настройки → Задачи“.`, 'ok');
      });
    }
    // Публичен токен за ЕДИН портал (Stage D): без него адресът на частен портал при
    // `require_portal_token` не се отваря отвън. Токенът се показва ТУК и повече никъде —
    // в базата стои само отпечатък, затова няма „покажи отново“.
    const tokenOut = q('#pf-token-out');
    const sayToken = (html, kind) => {
      noteFn(kind);
      if (!tokenOut) return toast(String(html).replace(/<[^>]+>/g, ' '), kind);
      tokenOut.innerHTML = html;
      tokenOut.className = 'pf-security-out ' + (kind || '');
    };
    const tokenRow = (t) => {
      // Изчерпаният токен не е „активен без срок“: той вече не отваря нищо, докато не се издаде
      // нов. Затова състоянието се казва, вместо да се показва само брояч 2/2.
      const exhausted = t.maxUses != null && Number(t.uses || 0) >= Number(t.maxUses);
      const state = t.revokedAt ? 'отнет' : exhausted ? 'изчерпан' : t.expiresAt ? 'до ' + fmtDate(t.expiresAt) : 'без срок';
      // Броячът се вижда: без него „еднократен“ е обещание, което не можеш да провериш.
      const uses = t.maxUses == null ? `отворен ${Number(t.uses || 0)}× (без лимит)` : `отворен ${Number(t.uses || 0)}/${t.maxUses}×`;
      return `<li><code>${esc(t.label || t.id)}</code> · ${esc((t.scopes || []).join(', '))} · ${esc(state)} · ${esc(uses)}
        ${t.revokedAt ? '' : `<button type="button" class="btn btn-sm" data-token-revoke="${esc(t.id)}">Отнеми</button>`}</li>`;
    };
    const bindRevoke = () => {
      if (!tokenOut) return;
      tokenOut.querySelectorAll('[data-token-revoke]').forEach((btn) =>
        btn.addEventListener('click', async () => {
          const p = portal();
          if (!p) return;
          if (!window.confirm('Да отнема ли този токен? Всички сесии, отворени с него, спират веднага.')) return;
          const r = await api(`${P()}/tokens/${encodeURIComponent(btn.dataset.tokenRevoke)}`, { method: 'DELETE' });
          if (!r.ok) return sayToken(esc(r.error || `HTTP ${r.status}`), 'err');
          sayToken('Токенът е отнет — старите бисквитки вече не отварят портала.', 'ok');
        }),
      );
    };
    if (q('#pf-token-new')) {
      bindFn('token-new', async () => {
        const p = portal();
        if (!p) return;
        if (!connected()) return sayToken('Демо: токенът се издава от add-on-а', 'err');
        const hours = Number((q('#pf-token-ttl') || {}).value || 24);
        const maxUses = Number((q('#pf-token-max') || {}).value || 0);
        const body = { scopes: ['read', 'download'], label: p.slug };
        if (hours > 0) body.ttlSeconds = hours * 3600;
        // 0 в панела значи „без лимит“ — тогава полето не се праща изобщо.
        if (maxUses > 0) body.maxUses = maxUses;
        const r = await api(`${P()}/tokens`, { method: 'POST', json: body });
        if (!r.ok) return sayToken(esc(r.error || `HTTP ${r.status}`), 'err');
        const url = r.data.url || '';
        // QR кодът идва от СЪЩИЯ отговор и кодира СЪЩИЯ адрес — иначе сканираният код води
        // до общия адрес на портала, който за частен портал иска вход.
        const qrSvg = String(r.data.qrSvg || '');
        const qrImg = qrSvg
          ? `<img class="pf-token-qr" width="132" height="132" alt="${esc(T('portal.token.qrAlt'))}"
               src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrSvg)}" />`
          : '';
        sayToken(
          `<p><strong>Готово.</strong> Адресът се показва само сега — той отваря портала без вход.</p>
           <p class="pf-token-value">${esc(url)}</p>
           ${qrImg}
           ${qrImg ? `<p class="hint">${esc(T('portal.token.qrHint'))}</p>` : ''}
           <button type="button" class="btn btn-sm" id="pf-token-copy">${ICON.copy} Копирай адреса</button>`,
          'ok',
        );
        const copy = q('#pf-token-copy');
        if (copy) copy.addEventListener('click', () => copyText(url, 'Адресът с токена е копиран'));
      });
    }
    if (q('#pf-token-list')) {
      bindFn('token-list', async () => {
        const p = portal();
        if (!p) return;
        if (!connected()) return sayToken('Демо: списъкът идва от add-on-а', 'err');
        const r = await api(`${P()}/tokens`);
        if (!r.ok) return sayToken(esc(r.error || `HTTP ${r.status}`), 'err');
        const list = (r.data && r.data.tokens) || [];
        if (!list.length) return sayToken('Няма издадени токени за този портал.', '');
        sayToken(`<ul class="pf-token-list">${list.map(tokenRow).join('')}</ul>`, '');
        bindRevoke();
      });
    }

    // ── QR ревизии и архиви (един портал = един адрес = поредица от QR) ──────
    const sayQr = (html, kind) => {
      noteFn(kind);
      const out = q('#pf-qr-out');
      if (out) {
        out.innerHTML = html || '';
        out.dataset.kind = kind || '';
      }
    };
    if (q('#pf-qr-show')) {
      bindFn('qr-show', async () => {
        const p = portal();
        if (!p) return;
        if (!connected()) return sayQr('Демо: историята идва от add-on-а', 'err');
        const r = await api(`${P()}/qr`);
        if (!r.ok) return sayQr(esc(r.error || `HTTP ${r.status}`), 'err');
        const active = (r.data && r.data.active && r.data.active.id) || 'няма';
        const revisions = (r.data && r.data.revisions) || [];
        const archives = (r.data && r.data.archives) || [];
        const rows = revisions.map((rev) => `<li><code>${esc(rev.id)}</code> · ${esc(rev.createdAt)}` +
          (rev.archiveId ? ` · архив <code>${esc(rev.archiveId)}</code>` : '') +
          (rev.blockedAt ? ` · <strong>прекратен</strong>: ${esc(rev.blockReason || '')}` : '') + '</li>').join('');
        sayQr(`<p>Активен QR: <strong>${esc(active)}</strong> · архиви: <strong>${archives.length}</strong> · дълбочина: 3</p><ul class="pf-token-list">${rows}</ul>`, '');
      });
    }
    if (q('#pf-qr-archive')) {
      bindFn('qr-archive', async () => {
        const p = portal();
        if (!p) return;
        if (!connected()) return sayQr('Демо: архивът се прави от add-on-а', 'err');
        if (!window.confirm('Да архивира ли текущото съдържание? Създава се физически ZIP и се издава следващ QR.')) return;
        const r = await api(`${P()}/qr/archive`, { method: 'POST', json: { note: 'архив от панела' } });
        if (!r.ok) return sayQr(esc(r.error || `HTTP ${r.status}`), 'err');
        const ar = (r.data && r.data.archive) || {};
        sayQr(`<p><strong>Готово.</strong> Архив <code>${esc(ar.id || '')}</code> · ${esc(String(ar.size || 0))} B · SHA-256 <code>${esc(String(ar.sha256 || '').slice(0, 16))}…</code></p><p>Активен QR: <strong>${esc(String((r.data && r.data.active) || ''))}</strong></p>`, 'ok');
      });
    }
    if (q('#pf-qr-block')) {
      bindFn('qr-block', async () => {
        const p = portal();
        if (!p) return;
        const input = q('#pf-qr-reason');
        const reason = String((input && input.value) || '').trim();
        if (reason.length < 3) return sayQr('Основанието е задължително (поне 3 знака) — иначе прекратяването не е проверимо.', 'err');
        if (!connected()) return sayQr('Демо: прекратяването става от add-on-а', 'err');
        if (!window.confirm('Да прекрати ли активния QR? Историята и архивите остават, но печатът спира да отваря съдържание.')) return;
        const r = await api(`${P()}/qr/block`, { method: 'POST', json: { reason } });
        if (!r.ok) return sayQr(esc(r.error || `HTTP ${r.status}`), 'err');
        sayQr(`<p><strong>Прекратен:</strong> <code>${esc(String((r.data && r.data.blocked) || ''))}</code></p><p>Историята и архивите са запазени.</p>`, 'ok');
        if (input) input.value = '';
      });
    }
    if (q('#pf-qr-verify')) {
      bindFn('qr-verify', async () => {
        if (!portal()) return;
        if (!connected()) return sayQr('Демо: проверката се прави от add-on-а', 'err');
        const r = await api(`${P()}/qr/verify`, { method: 'POST', json: {} });
        if (!r.ok) return sayQr(esc(r.error || `HTTP ${r.status}`), 'err');
        const data = r.data || {};
        if (data.ok) {
          return sayQr(`<p><strong>Архивите са наред.</strong> Проверени: <strong>${esc(String(data.verified || 0))}</strong> от ${esc(String(data.archives || 0))} · ${esc(String(data.checkedAt || ''))}</p>`, 'ok');
        }
        const rows = (data.failed || []).map((f) => `<li><code>${esc(String(f.id || ''))}</code> — ${esc(String(f.reason || ''))}${f.detail ? ' (' + esc(String(f.detail)) + ')' : ''}</li>`).join('');
        sayQr(`<p><strong>Проверката се провали.</strong> Засегнати: <strong>${esc(String((data.failed || []).length))}</strong></p><ul class="pf-token-list">${rows}</ul>`, 'err');
      });
    }
    if (q('#pf-qr-restore')) {
      bindFn('qr-restore', async () => {
        if (!portal()) return;
        const input = q('#pf-qr-restore-id');
        const qrId = String((input && input.value) || '').trim().toUpperCase();
        if (!/^QR-\d{3}$/.test(qrId)) return sayQr('Посочи QR идентичност (напр. QR-001).', 'err');
        if (!connected()) return sayQr('Демо: възстановяването става от add-on-а', 'err');
        if (!window.confirm(`Да се върне ли състоянието от ${qrId}? Текущото съдържание първо се архивира, за да не се загуби.`)) return;
        const r = await api(`${P()}/qr/${encodeURIComponent(qrId)}/restore`, { method: 'POST', json: {} });
        if (!r.ok) return sayQr(esc(r.error || `HTTP ${r.status}`), 'err');
        const data = r.data || {};
        const extra = (data.keptExtra || []).length ? `<p>Останали извън архива (не са изтрити): <strong>${esc(String((data.keptExtra || []).length))}</strong></p>` : '';
        sayQr(`<p><strong>Възстановено от ${esc(String(data.restoredFrom || ''))}.</strong> Записани файлове: <strong>${esc(String(data.files || 0))}</strong> · предпазен архив: <code>${esc(String(data.safetyArchive || '—'))}</code> · активен QR: <strong>${esc(String(data.active || ''))}</strong></p>${extra}`, 'ok');
      });
    }

    // Договорът между списъка и изпълнението: ред без обработчик не се показва като работещ.
    // Така „нов ред във визията без код“ се вижда веднага, вместо да е мъртъв бутон.
    for (const fn of FN) {
      if (FN_HANDLERS[fn.id]) continue;
      const btn = q('#pf-' + fn.id);
      const box = q('[data-fn-check="' + fn.id + '"]');
      if (btn) btn.disabled = true;
      if (box) box.disabled = true;
    }

    // ── Изпълнение по чекбоксове ────────────────────────────────────────────
    // Един обект, един бутон: отметнатите функции вървят една след друга в реда на екрана.
    // Грешка в една НЕ спира останалите — иначе общото изпълнение става „всичко или нищо“ и
    // човек не знае кое от останалите също е сгрешено.
    const fnRun = q('#pf-fn-run');
    const fnOut = q('#pf-fn-out');
    const checkedFns = () =>
      host
        ? [...host.querySelectorAll('[data-fn-check]')].filter((box) => box.checked).map((box) => box.dataset.fnCheck)
        : [];
    const refreshRun = () => {
      if (!host || !fnRun) return;
      const count = checkedFns().length;
      fnRun.disabled = count === 0;
      const label = fnRun.querySelector('span');
      if (label) label.textContent = T('pc.fn.run', { count });
    };
    if (fnRun) {
      host.addEventListener('change', (e) => {
        const box = e.target;
        if (box && box.dataset && box.dataset.fnCheck) refreshRun();
      });
      fnRun.addEventListener('click', async () => {
        const ids = checkedFns();
        if (!ids.length) {
          if (fnOut) fnOut.textContent = T('pc.fn.nothing');
          return;
        }
        let done = 0;
        for (const id of ids) if (await runFn(id)) done += 1;
        if (fnOut) {
          fnOut.textContent = T('pc.fn.summary', { ok: done, total: ids.length, failed: ids.length - done });
          fnOut.className = 'pf-security-out ' + (done === ids.length ? 'ok' : 'err');
        }
        refreshRun();
      });
      refreshRun();
    }

    if (q('#fm-search')) {
      q('#fm-search').addEventListener('input', (e) => {
        const value = e.target.value;
        state.query = value;
        render();
        const el = host.querySelector('#fm-search');
        if (el) {
          el.focus();
          el.setSelectionRange(value.length, value.length);
        }
      });
      q('#fm-type').addEventListener('change', (e) => {
        state.type = e.target.value;
        render();
      });
      q('#fm-access').addEventListener('change', (e) => {
        state.access = e.target.value;
        render();
      });
      q('#fm-sort').addEventListener('change', (e) => {
        state.sort = e.target.value;
        render();
      });
    }
    if (q('#fm-upload')) q('#fm-upload').addEventListener('click', () => runAction('upload'));

    if (q('#fm-topic')) {
      q('#fm-topic').addEventListener('change', (e) => {
        state.topic = e.target.value;
        render();
      });
    }
    if (q('#fm-category')) {
      q('#fm-category').addEventListener('change', (e) => {
        state.category = e.target.value;
        render();
      });
    }
    if (q('#pf-search')) {
      q('#pf-search').addEventListener('input', (e) => {
        const value = e.target.value;
        state.portalQuery = value;
        render();
        const el = host.querySelector('#pf-search');
        if (el) {
          el.focus();
          el.setSelectionRange(value.length, value.length);
        }
      });
    }
    if (q('#pf-sort')) {
      q('#pf-sort').addEventListener('change', (e) => {
        state.portalSort = e.target.value;
        render();
      });
    }
    if (q('#pf-notes-only')) {
      q('#pf-notes-only').addEventListener('change', (e) => {
        state.notesOnly = e.target.checked;
        render();
      });
    }
    if (q('#fm-bulk-apply')) q('#fm-bulk-apply').addEventListener('click', () => applyBulk(q('#fm-bulk-mode').value));

    // Експлорер на папките: отваря се само една папка, обновяване и QR на папка.
    host.querySelectorAll('[data-folder]').forEach((el) => {
      el.addEventListener('click', () => {
        const rel = el.dataset.folder || '';
        // Щракване върху отворената папка я затваря; иначе всички останали се затварят.
        state.tree.open = state.tree.open === rel ? null : rel;
        render();
      });
    });
    if (q('#fm-new-folder')) {
      q('#fm-new-folder').addEventListener('click', () => {
        state.newFolder = !state.newFolder;
        render();
        const input = host.querySelector('#fm-new-folder-name');
        if (input) input.focus();
      });
    }
    if (q('#fm-new-folder-cancel')) {
      q('#fm-new-folder-cancel').addEventListener('click', () => {
        state.newFolder = false;
        render();
      });
    }
    if (q('#fm-new-folder-form')) {
      q('#fm-new-folder-form').addEventListener('submit', (e) => {
        e.preventDefault();
        void createFolder(q('#fm-new-folder-name') ? q('#fm-new-folder-name').value : '');
      });
    }
    host.querySelectorAll('[data-folder-comment-save]').forEach((el) => {
      el.addEventListener('click', () => {
        const rel = el.dataset.folderCommentSave || '';
        const box = host.querySelector(`[data-folder-comment="${CSS.escape(rel)}"]`);
        void saveFolderComment(rel, box ? box.value : '');
      });
    });
    host.querySelectorAll('[data-folder-comment-clear]').forEach((el) => {
      el.addEventListener('click', () => {
        const rel = el.dataset.folderCommentClear || '';
        void saveFolderComment(rel, '');
      });
    });
    if (q('#fm-tree-refresh')) {
      q('#fm-tree-refresh').addEventListener('click', async () => {
        await loadTree(true);
        render();
        toast(state.tree.error || 'Папките са прочетени наново', state.tree.error ? 'err' : 'ok');
      });
    }
    host.querySelectorAll('[data-folder-gear]').forEach((el) => {
      el.addEventListener('click', () => {
        const rel = el.dataset.folderGear || '';
        state.gear = state.gear === rel ? null : rel;
        render();
      });
    });
    host.querySelectorAll('[data-folder-comment-open]').forEach((el) => {
      el.addEventListener('click', () => {
        const rel = el.dataset.folderCommentOpen || '';
        state.gear = null;
        state.tree.open = rel;
        render();
        const box = host.querySelector(`[data-folder-comment="${CSS.escape(rel)}"]`);
        if (box) box.focus();
      });
    });
    host.querySelectorAll('[data-folder-flag-btn]').forEach((el) => {
      el.addEventListener('click', () => {
        const rel = el.dataset.folderFlagPath || '';
        const flag = el.dataset.folderFlagBtn || '';
        if (!flag) return;
        const current = folderFlags(rel);
        // Щракването върху точка от менюто го затваря (както контекстно меню).
        state.gear = null;
        void saveFolderFlag(rel, { [flag]: !current[flag] });
      });
    });
    // Прикачване: файл/папка отиват в избраната папка (по подразбиране отворената).
    const pickFiles = (folderRel) => {
      const input = q('#fm-file-input');
      if (!input) return;
      input.value = '';
      input.dataset.target = folderRel == null ? state.tree.open || '' : folderRel;
      input.click();
    };
    const pickDir = (folderRel) => {
      const input = q('#fm-dir-input');
      if (!input) return;
      input.value = '';
      input.dataset.target = folderRel == null ? state.tree.open || '' : folderRel;
      input.click();
    };
    host.querySelectorAll('[data-attach-file]').forEach((el) => el.addEventListener('click', () => pickFiles()));
    host.querySelectorAll('[data-new-folder-foot]').forEach((el) =>
      el.addEventListener('click', () => {
        state.newFolder = true;
        render();
      }),
    );
    host.querySelectorAll('[data-refresh-foot]').forEach((el) =>
      el.addEventListener('click', async () => {
        await loadTree(true);
        render();
      }),
    );
    host.querySelectorAll('[data-import-folder]').forEach((el) => el.addEventListener('click', () => pickDir()));
    host.querySelectorAll('[data-folder-upload]').forEach((el) =>
      el.addEventListener('click', () => pickFiles(el.dataset.folderUpload || '')),
    );
    host.querySelectorAll('[data-folder-pkg]').forEach((el) =>
      el.addEventListener('click', () => void packageFolder(el.dataset.folderPkg || '')),
    );
    // QR за ТАЗИ папка: отваря студиото направо на нивото на папката (един и същ прозорец
    // за портала, папките и файловете — различно е само кое ниво е избрано отначало).
    host.querySelectorAll('[data-folder-qr]').forEach((el) => {
      el.addEventListener('click', () => {
        const target = portal();
        if (target) openQrStudio(target, el.dataset.folderQr || '');
      });
    });
    // QR за ТОЗИ файл — същият прозорец, отворен направо на нивото на файла. Събитието не
    // се „покачва“ към реда на файла: иначе щракването би отворило и панела на файла.
    host.querySelectorAll('[data-file-qr]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
        const target = portal();
        if (target) openQrStudio(target, el.dataset.fileQr || '');
      });
    });
    // Изтриване на папка: пита веднъж; ако не е празна, сървърът отговаря 409 с броя
    // файлове и чак тогава се пита за рекурсивно изтриване (без „тихо“ триене).
    host.querySelectorAll('[data-folder-delete]').forEach((el) =>
      el.addEventListener('click', () => void deleteFolder(el.dataset.folderDelete || '')),
    );
    host.querySelectorAll('[data-register-file]').forEach((el) =>
      el.addEventListener('click', () => void registerStorageFile(el.dataset.registerFile || '')),
    );
    // Регистрация с ЕДНО действие: цялата папка или избраните с чекбокс файлове.
    host.querySelectorAll('[data-register-folder]').forEach((el) =>
      el.addEventListener('click', () => void registerStorageFolder()),
    );
    host.querySelectorAll('[data-register-picked]').forEach((el) =>
      el.addEventListener('click', () => {
        const paths = [...host.querySelectorAll('[data-pick-storage]:checked')].map((box) => box.dataset.pickStorage || '');
        void registerStoragePicked(paths.filter(Boolean));
      }),
    );
    host.querySelectorAll('[data-toggle-filters]').forEach((el) => {
      el.addEventListener('click', () => {
        state.filters = !state.filters;
        render();
      });
    });
    if (q('#fm-file-input')) {
      q('#fm-file-input').addEventListener('change', (e) => {
        // Прикачва се ТОЧНО един файл: изборът на много/цяла папка е другото копче
        // (`data-import-folder`), за да не качва „добави файл“ цяла директория.
        const files = Array.from(e.target.files || []).slice(0, 1);
        if (files.length) void uploadToStorage(e.target.dataset.target || '', files, { overwrite: overwriteChecked() });
        e.target.value = '';
      });
    }
    if (q('#fm-dir-input')) {
      q('#fm-dir-input').addEventListener('change', (e) => {
        const files = Array.from(e.target.files || []);
        e.target.value = '';
        if (!files.length) return;
        // Цяла папка се качва само след изрично потвърждение с броя файлове.
        const first = String((files[0] && files[0].webkitRelativePath) || '').split('/')[0] || T('portal.upload.folder');
        const target = e.target.dataset.target || '';
        const ok = window.confirm(
          T('portal.upload.confirm', { n: files.length, folder: first, where: treePath(target) }),
        );
        if (ok) void uploadToStorage(target, files, { overwrite: overwriteChecked() });
      });
    }

    // Икони на файла: eye / eye-off за видимост и lock / unlock за заключване.
    host.querySelectorAll('[data-file-listed]').forEach((el) => {
      el.addEventListener('click', () => void toggleListed(el.dataset.fileListed || ''));
    });
    host.querySelectorAll('[data-file-lock]').forEach((el) => {
      el.addEventListener('click', () => {
        const f = fileById(el.dataset.fileLock || '');
        if (!f) return toast('Файлът не е намерен', 'err');
        void toggleLock(f);
      });
    });
    // ⚙ на файла: изскачащо контекстно меню (като при папките) — отворено е най-много едно.
    host.querySelectorAll('[data-file-gear]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.dataset.fileGear || '';
        state.fileGear = state.fileGear === id ? null : id;
        render();
      });
    });
    // Ред от менюто: избира файла и изпълнява същото действие като плочката в панела.
    host.querySelectorAll('[data-file-act]').forEach((el) => {
      el.addEventListener('click', () => {
        const act = el.dataset.fileAct || '';
        const id = el.dataset.fileId || '';
        state.fileGear = null;
        if (!id || !act) return render();
        state.selected = id;
        state.panel = 'actions';
        void runAction(act);
      });
    });
    host.querySelectorAll('[data-open-file]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.dataset.openFile;
        state.selected = state.selected === id ? null : id;
        state.panel = 'actions';
        state.issuedKey = '';
        state.versions = null;
        render();
        // Отвореният файл показва и пълния пакет хешове (стандартен изглед).
        if (state.selected) ensureHashes(fileById(state.selected));
      });
    });
    host.querySelectorAll('[data-pick]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.dataset.pick;
        if (state.selectedIds.has(id)) state.selectedIds.delete(id);
        else state.selectedIds.add(id);
        render();
      });
    });
    host.querySelectorAll('[data-act]').forEach((el) => el.addEventListener('click', () => runAction(el.dataset.act)));
    wirePanelHandlers(host);
    if (q('#fm-upload-form')) {
      q('#fm-upload-form').addEventListener('submit', (e) => {
        e.preventDefault();
        uploadFile(e.target);
      });
    }
  }

  /** Изтегля произволен текстов файл (напр. checksums.txt) без сървър. */
  function downloadText(name, text, mime) {
    const blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    revokeLater(url, 10000);
  }

  /** Копиране в клипборда (без препратки и без нови табове). */
  async function copyText(text, okMessage) {
    const ok = okMessage || 'Копирано';
    try {
      if (navigator.clipboard && window.isSecureContext && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.className = 'u-hidden';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      toast(ok, 'ok');
    } catch {
      toast('Копирането не е позволено от браузъра', 'err');
    }
  }

  async function testConnection() {
    if (!connected()) {
      return toast('Демо режим: отвори GUI-я през add-on-а (Ingress), за да работи с реални данни', '');
    }
    try {
      const res = await fetch(base() + '/health');
      if (!res.ok) return toast(`HTTP ${res.status} от ${base()}`, 'err');
      await reload();
      render();
      toast(`Връзка: ${base()}`, 'ok');
    } catch (e) {
      toast(`Няма връзка: ${e.message}`, 'err');
    }
  }

  function mount(node) {
    host = node;
    const epoch = ++mountEpoch;
    wireMenus();
    // Менюто ⚙ се затваря при щракване извън него — като контекстно меню.
    if (!mount.gearBound) {
      mount.gearBound = true;
      document.addEventListener('click', (e) => {
        if (state.gear === null && state.fileGear === null) return;
        const target = e.target;
        if (
          target &&
          target.closest &&
          (target.closest('.fm-gear') || target.closest('[data-folder-gear]') || target.closest('[data-file-gear]'))
        ) {
          return;
        }
        state.gear = null;
        state.fileGear = null;
        render();
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && (state.gear !== null || state.fileGear !== null)) {
          state.gear = null;
          state.fileGear = null;
          render();
        }
      });
    }
    // Долната лента не бива да казва „ДЕМО“, когато има реална връзка.
    if (connected()) {
      const bar = document.getElementById('bar-center');
      if (bar) bar.textContent = `Свързан · ${base()}`;
    }
    if (connected()) {
      // Свързан режим: списъкът идва от add-on-а, демо данните не се смесват с реалните.
      loadContacts()
        .catch(() => { })
        .then(loadCases)
        .catch(() => { })
        .then(loadPortals)
        .catch(() => { })
        .then(reload)
        .catch(() => { })
        .then(loadConnection)
        .catch(() => { })
        .then(loadTree)
        .catch(() => { })
        .then(() => {
          const p = portal();
          return p ? loadConfig(p) : null;
        })
        .catch(() => { })
        .then(() => {
          if (epoch === mountEpoch && host === node) render();
        });
      return;
    }
    if (!state.portals.length) seed();
    // Изходно състояние е списъкът с портали (портал се отваря с щракване).
    state.portals.forEach((p) => {
      if (!state.api[p.id]) generateApi(p, true, accessOf(p));
    });
    render();
  }

  function unmount() {
    mountEpoch += 1;
    host = null;
  }

  const API = {
    ACTIONS,
    EXTRA_ACTIONS,
    ICON,
    FLAGS,
    mount,
    unmount,
    state,
    normalizeFile,
    normalizeContact,
    normalizeCase,
    // За тестовете: свързването „файл от дървото ↔ регистриран файл“ е чиста функция.
    bindFolderFiles,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.FilesManagerPanel = API;
})();
