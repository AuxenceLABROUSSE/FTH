/* Workspace <-> client area (FTH staff side). Runs only after the FTH key file is unlocked in this
   browser; the private key never leaves it. Adds to the workspace:
   - staff sign-in, the client projects (all for admins, assigned ones for specialists), assignment, status;
   - opening a client package / the latest working file straight from the server (ciphertext in transit);
   - saving the working file to the project, handing the signed release (.fthres) to the client;
   - access-recovery requests: identity check with the key fingerprint, 24 h wait, re-wrap of the company
     key with the FTH key, all journaled on the server. */
(function () {
  'use strict';
  var W = window.FTHWorkspace, P = window.FTHPortal, A = window.FTHAccount;
  var $ = function (id) { return document.getElementById(id); };
  if (!W || !P || !A || !$('fthwStart')) return;
  var UK = W.lang === 'uk';
  var T = UK ? {
    title: 'Проєкти з кабінету клієнтів', connect: 'Підключити кабінет клієнтів', connectText: 'Робочий простір працює й без мережі. Підключіться, щоб відкривати пакети клієнтів напряму з проєктів і передавати їм результати.', signInText: 'Увійдіть обліковим записом спеціаліста FTH, щоб бачити проєкти клієнтів.',
    email: 'E-mail', password: 'Пароль', signIn: 'Увійти', signOut: 'Вийти', notStaff: 'Цей обліковий запис не належить спеціалісту FTH.',
    refresh: 'Оновити', none: 'Немає переданих проєктів.', company: 'Компанія', project: 'Проєкт', status: 'Статус', assignee: 'Спеціаліст', received: 'Пакет',
    actions: 'Дії', openPkg: 'Відкрити пакет', openWork: 'Робочий файл', unassigned: '— не призначено —', mine: 'Мої', all: 'Усі',
    st: { submitted: 'Передано FTH', in_progress: 'У роботі', review: 'На перевірці', released: 'Результати готові', closed: 'Закрито' },
    linked: 'Проєкт кабінету', saveToPortal: 'Зберегти в кабінет', savedToPortal: 'Робочий файл збережено в проєкті.',
    handOver: 'Передати результат клієнту', handedOver: 'Результат передано: клієнт отримав лист. Пароль-фразу передайте окремим каналом.',
    prelimWarn: 'Це попередній випуск. Передати клієнту?', statusSaved: 'Статус оновлено.',
    recTitle: 'Запити на відновлення доступу', recNone: 'Немає відкритих запитів.', recAdminOnly: '',
    client: 'Клієнт', role: { owner: 'власник', editor: 'редактор', viewer: 'перегляд' }, requested: 'Запит', eligible: 'Можна відновити з',
    fp: 'Відбиток ключа клієнта', method: 'Як перевірено', methods: { phone: 'Дзвінок на відомий номер', video: 'Відеодзвінок', in_person: 'Особисто' },
    note: 'Нотатка (номер, дата, хто телефонував)', fpConfirm: function (fp) { return 'Клієнт назвав відбиток ' + fp + ', він збігається'; },
    needNote: 'Опишіть, як перевірено особу (номер, дата).', needFp: 'Позначте, що клієнт назвав відбиток і він збігається.',
    verify: 'Підтвердити особу', reject: 'Відхилити', rejectNote: 'Причина відхилення (від 3 символів):', recover: 'Відновити доступ',
    verifiedBy: function (who, m) { return 'Особу підтвердив(-ла) ' + who + ' (' + m + ').'; }, wait: function (d) { return 'Відновлення можливе після ' + d + '.'; },
    recovered: 'Доступ відновлено. Клієнт і власники компанії отримали лист.', fpMismatch: 'Ключ у запиті змінився: відновлення зупинено. Перевірте запит ще раз.',
    log: 'Журнал безпеки', err: 'Помилка: ', needKey: 'Ключ FTH на сайті не збігається з відкритим ключем: відновлення неможливе.',
    escrowFail: 'Резервну копію ключа не вдалося відкрити цим ключем FTH.'
  } : {
    title: 'Projects from the client area', connect: 'Connect the client area', connectText: 'The workspace also works offline. Connect to open client packages straight from their projects and hand them the results.', signInText: 'Sign in with an FTH staff account to see the client projects.',
    email: 'E-mail', password: 'Password', signIn: 'Sign in', signOut: 'Sign out', notStaff: 'This account is not an FTH staff account.',
    refresh: 'Refresh', none: 'No project sent yet.', company: 'Company', project: 'Project', status: 'Status', assignee: 'Specialist', received: 'Package',
    actions: 'Actions', openPkg: 'Open package', openWork: 'Working file', unassigned: '— unassigned —', mine: 'Mine', all: 'All',
    st: { submitted: 'Sent to FTH', in_progress: 'In progress', review: 'In review', released: 'Results ready', closed: 'Closed' },
    linked: 'Client-area project', saveToPortal: 'Save to the client area', savedToPortal: 'Working file saved in the project.',
    handOver: 'Hand the result to the client', handedOver: 'Result handed over: the client was e-mailed. Send the passphrase through another channel.',
    prelimWarn: 'This is a preliminary release. Hand it to the client?', statusSaved: 'Status updated.',
    recTitle: 'Access recovery requests', recNone: 'No open request.', recAdminOnly: '',
    client: 'Client', role: { owner: 'owner', editor: 'editor', viewer: 'viewer' }, requested: 'Requested', eligible: 'Can be restored from',
    fp: 'Client key fingerprint', method: 'How the identity was checked', methods: { phone: 'Call to a known number', video: 'Video call', in_person: 'In person' },
    note: 'Note (number, date, who called)', fpConfirm: function (fp) { return 'The client read out ' + fp + ' and it matches'; },
    needNote: 'Describe how the identity was checked (number, date).', needFp: 'Tick that the client read out the fingerprint and it matches.',
    verify: 'Confirm identity', reject: 'Decline', rejectNote: 'Reason for declining (3+ characters):', recover: 'Restore access',
    verifiedBy: function (who, m) { return 'Identity confirmed by ' + who + ' (' + m + ').'; }, wait: function (d) { return 'Can be restored after ' + d + '.'; },
    recovered: 'Access restored. The client and the company owners were e-mailed.', fpMismatch: 'The key in the request changed: recovery stopped. Check the request again.',
    log: 'Security log', err: 'Error: ', needKey: 'The site FTH key differs from the unlocked key: recovery is not possible.',
    escrowFail: 'The key backup could not be opened with this FTH key.'
  };

  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
    });
    [].concat(kids || []).forEach(function (c) { if (c !== null && c !== undefined && c !== false) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function when(s) { return s ? new Date(s).toLocaleString(UK ? 'uk-UA' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'; }
  function errMsg(e) { return T.err + (e && (e.code || e.message) || '?'); }
  function status(el, msg, kind) { el.textContent = msg || ''; el.className = 'fthp-status' + (kind ? ' is-' + kind : ''); }

  var me = null, panel = h('section', { class: 'fthw-portal', 'aria-labelledby': 'fthwPortalTitle' });
  var start = $('fthwStart');
  start.insertBefore(panel, start.querySelector('.fthw-starts'));

  /* ---------- sign-in ---------- */
  function signInForm() {
    var st = h('p', { class: 'fthp-status', role: 'status', 'aria-live': 'polite' });
    var em = h('input', { type: 'email', autocomplete: 'username', id: 'fthwPortalEmail' }), pw = h('input', { type: 'password', autocomplete: 'current-password', id: 'fthwPortalPass' });
    var b = h('button', { type: 'submit', class: 'btn btn-green', text: T.signIn });
    var f = h('form', { class: 'fthw-portal-form' }, [h('div', { class: 'fthp-form' }, [h('label', {}, [T.email, em]), h('label', {}, [T.password, pw])]), h('div', { class: 'fthp-actions' }, [b]), st]);
    f.addEventListener('submit', function (ev) {
      ev.preventDefault(); b.disabled = true; status(st, '…');
      P.signIn(em.value.trim(), pw.value).then(function (d) {
        pw.value = '';
        if (!d.user.staffRole) { status(st, T.notStaff, 'error'); return P.signOut(); }
        me = d; render();
      }).catch(function (e) { status(st, errMsg(e), 'error'); }).then(function () { b.disabled = false; });
    });
    return [h('p', { text: T.signInText }), f];
  }

  /* ---------- project list ---------- */
  var filter = null, connecting = false;   // admins start on every project, specialists on theirs
  function render() {
    panel.textContent = '';
    var head = h('div', { class: 'fthw-portal-head' }, [h('h2', { id: 'fthwPortalTitle', text: T.title })]);
    panel.appendChild(head);
    if (!me && !connecting) {
      panel.appendChild(h('p', { text: T.connectText }));
      panel.appendChild(h('div', { class: 'fthp-actions' }, [h('button', { type: 'button', class: 'btn btn-outline', id: 'fthwConnect', text: T.connect, onclick: function () {
        connecting = true;
        P.session().then(function (d) { me = d && d.user.staffRole ? d : null; render(); }).catch(function () { me = null; render(); });
      } })]));
      return;
    }
    if (!me) { signInForm().forEach(function (x) { panel.appendChild(x); }); return; }
    W.setUser(me.user.fullName || me.user.email);
    var isAdmin = me.user.staffRole === 'admin';
    head.appendChild(h('div', { class: 'fthw-portal-who' }, [h('span', { text: (me.user.fullName || me.user.email) + ' · ' + me.user.staffRole }),
      h('button', { type: 'button', class: 'btn btn-outline', text: T.refresh, onclick: render }),
      h('button', { type: 'button', class: 'btn btn-outline', text: T.signOut, onclick: function () { P.signOut().then(function () { me = null; render(); }); } })]));
    var st = h('p', { class: 'fthp-status', role: 'status', 'aria-live': 'polite' });
    var box = h('div', { 'aria-busy': 'true' });
    panel.appendChild(box); panel.appendChild(st);
    var specialists = isAdmin ? P.api('GET', '/api/staff/specialists').then(function (r) { return r.specialists; }) : Promise.resolve([]);
    Promise.all([P.api('GET', '/api/staff/projects'), specialists]).then(function (r) {
      box.removeAttribute('aria-busy');
      var list = r[0].projects;
      if (!filter) filter = isAdmin ? 'all' : 'mine';
      if (isAdmin) {
        var tabs = h('div', { class: 'fthw-portal-filter', role: 'group' }, [['mine', T.mine], ['all', T.all]].map(function (f) {
          return h('button', { type: 'button', class: 'btn ' + (filter === f[0] ? 'btn-green' : 'btn-outline'), 'aria-pressed': String(filter === f[0]), text: f[1], onclick: function () { filter = f[0]; render(); } });
        }));
        box.appendChild(tabs);
        if (filter === 'mine') list = list.filter(function (p) { return p.assignedTo === me.user.id; });
      }
      if (!list.length) { box.appendChild(h('p', { class: 'ifrs-hint', text: T.none })); }
      else {
        var ul = h('ul', { class: 'fthw-plist' });
        list.forEach(function (p) {
          var stSel = h('select', { 'aria-label': T.status + ': ' + p.title });
          ['submitted', 'in_progress', 'review', 'closed', 'released'].forEach(function (k) { var o = h('option', { value: k, text: T.st[k] }); if (k === 'released') o.disabled = true; if (k === p.status) o.selected = true; stSel.appendChild(o); });
          stSel.addEventListener('change', function () {
            P.api('POST', '/api/staff/projects/' + p.id + '/status', { status: stSel.value }).then(function () { status(st, T.statusSaved, 'ok'); }).catch(function (e) { status(st, errMsg(e), 'error'); stSel.value = p.status; });
          });
          var who;
          if (isAdmin) {
            who = h('select', { 'aria-label': T.assignee + ': ' + p.title });
            who.appendChild(h('option', { value: '', text: T.unassigned }));
            r[1].forEach(function (s) { var o = h('option', { value: s.id, text: s.fullName || s.email }); if (s.id === p.assignedTo) o.selected = true; who.appendChild(o); });
            who.addEventListener('change', function () {
              P.api('POST', '/api/staff/projects/' + p.id + '/assign', { userId: who.value || null }).then(function () { status(st, T.statusSaved, 'ok'); }).catch(function (e) { status(st, errMsg(e), 'error'); });
            });
          } else who = h('span', { text: p.assignee || '—' });
          var portal = { projectId: p.id, title: p.title, company: p.companyName };
          var acts = h('div', { class: 'fthw-portal-acts' }, [
            h('button', { type: 'button', class: 'btn btn-green', text: T.openPkg, disabled: !p.lastPackage, onclick: function () { openDoc(p.id, 'package', portal, st); } }),
            h('button', { type: 'button', class: 'btn btn-outline', text: T.openWork, onclick: function () { openDoc(p.id, 'working', portal, st); } })
          ]);
          ul.appendChild(h('li', {}, [
            h('div', { class: 'fthw-plist-info' }, [h('strong', { text: p.companyName }), h('span', { text: p.title + (p.period ? ' · ' + p.period : '') }), h('small', { text: T.received + ': ' + when(p.lastPackage) })]),
            h('label', { class: 'fthw-plist-field' }, [h('span', { text: T.status }), stSel]),
            h('label', { class: 'fthw-plist-field' }, [h('span', { text: T.assignee }), who]),
            acts]));
        });
        box.appendChild(ul);
      }
      if (isAdmin) recoveryPanel(box);
    }).catch(function (e) { box.removeAttribute('aria-busy'); status(st, errMsg(e), 'error'); if (e.status === 401) { me = null; render(); } });
  }

  function openDoc(projectId, kind, portal, st) {
    if (!W.needUser()) return;
    status(st, '…');
    P.api('GET', '/api/staff/projects/' + projectId).then(function (r) {
      var doc = r.documents.filter(function (d) { return d.kind === kind; })[0];   // newest first
      if (!doc) throw new Error(kind === 'working' ? 'noWorkingFile' : 'noPackage');
      return P.download(doc.id).then(function (txt) {
        var env = JSON.parse(txt);
        return (kind === 'package' ? W.openPackage(env, doc.filename, portal) : W.openWorking(env, doc.filename, portal)).then(function () {
          W.log('portal', (kind === 'package' ? 'package ' : 'working file ') + doc.sha256.slice(0, 16));
          status(st, '');
        });
      });
    }).catch(function (e) {
      if (e && e.message === 'noWorkingFile') return status(st, UK ? 'Робочого файлу в проєкті ще немає: відкрийте пакет.' : 'No working file in this project yet: open the package.', 'error');
      status(st, e && /^(notSealed|wrongKind|otherKey|tampered)$/.test(e.message) ? W.openError(e) : errMsg(e), 'error');
    });
  }

  /* ---------- recovery requests (admins) ---------- */
  function recoveryPanel(box) {
    var cards = h('div', { 'aria-busy': 'true' });
    var sec = h('section', { class: 'fthw-recovery', 'aria-labelledby': 'fthwRecTitle' }, [h('h3', { id: 'fthwRecTitle', text: T.recTitle }), cards]);
    box.appendChild(sec);
    P.api('GET', '/api/staff/recovery').then(function (r) {
      cards.removeAttribute('aria-busy');
      if (!r.requests.length) { cards.appendChild(h('p', { class: 'ifrs-hint', text: T.recNone })); return; }
      r.requests.forEach(function (q) { cards.appendChild(recoveryCard(q)); });
    }).catch(function (e) { cards.appendChild(h('p', { class: 'fthp-status is-error', text: errMsg(e) })); });
    var logBox = h('details', { class: 'fthw-details' }, [h('summary', { text: T.log })]);
    logBox.addEventListener('toggle', function () {
      if (!logBox.open || logBox.dataset.loaded) return;
      logBox.dataset.loaded = '1';
      P.api('GET', '/api/staff/security-log').then(function (r) {
        logBox.appendChild(h('ul', { class: 'fthw-seclog' }, r.entries.map(function (x) {
          return h('li', {}, [h('span', { text: when(x.at) }), h('strong', { text: x.action }), h('span', { text: [x.company, x.subject, x.actor && '← ' + x.actor].filter(Boolean).join(' · ') })]);
        })));
      }).catch(function (e) { logBox.appendChild(h('p', { class: 'fthp-status is-error', text: errMsg(e) })); });
    });
    sec.appendChild(logBox);
  }
  function recoveryCard(q) {
    var st = h('p', { class: 'fthp-status', role: 'status', 'aria-live': 'polite' });
    var card = h('article', { class: 'fthw-rec' }, [
      h('dl', { class: 'ifrs-params' }, [
        [T.client, (q.fullName || '—') + ' · ' + q.email + (q.phone ? ' · ' + q.phone : '') + (q.position ? ' · ' + q.position : '')],
        [T.company, q.companyName + (q.edrpou ? ' · ' + q.edrpou : '') + ' · ' + (T.role[q.role] || q.role || '—')],
        [T.requested, when(q.createdAt)], [T.eligible, when(q.eligibleAt)]
      ].map(function (x) { return h('div', {}, [h('dt', { text: x[0] }), h('dd', { text: x[1] })]); })),
      h('p', { class: 'fthw-rec-fp' }, [h('span', { text: T.fp }), h('code', { text: q.keyFingerprint })])
    ]);
    if (q.status === 'pending') {
      var method = h('select', { id: 'rm-' + q.id }); Object.keys(T.methods).forEach(function (k) { method.appendChild(h('option', { value: k, text: T.methods[k] })); });
      var note = h('textarea', { rows: '2', maxlength: '500', id: 'rn-' + q.id });
      var conf = h('input', { type: 'checkbox', id: 'rc-' + q.id });
      var vb = h('button', { type: 'button', class: 'btn btn-green', text: T.verify, onclick: function () {
        if (note.value.trim().length < 3) { status(st, T.needNote, 'error'); note.focus(); return; }
        if (!conf.checked) { status(st, T.needFp, 'error'); conf.focus(); return; }
        vb.disabled = true;
        P.api('POST', '/api/staff/recovery/' + q.id + '/verify', { method: method.value, note: note.value.trim(), fingerprintConfirmed: conf.checked })
          .then(render).catch(function (e) { status(st, errMsg(e), 'error'); vb.disabled = false; });
      } });
      card.appendChild(h('div', { class: 'fthp-form' }, [h('label', { for: method.id }, [T.method, method]), h('label', { class: 'fthp-wide', for: note.id }, [T.note, note]),
        h('label', { class: 'fthp-consent fthp-wide', for: conf.id }, [conf, ' ' + T.fpConfirm(q.keyFingerprint)])]));
      card.appendChild(h('div', { class: 'fthp-actions' }, [vb, rejectBtn(q, st)]));
    } else {
      card.appendChild(h('p', { text: T.verifiedBy(q.verifiedBy || '—', T.methods[q.verifyMethod] || q.verifyMethod) + (q.verifyNote ? ' ' + q.verifyNote : '') }));
      var ready = new Date(q.eligibleAt) <= new Date();
      var rb = h('button', { type: 'button', class: 'btn btn-green', text: T.recover, disabled: !ready, onclick: function () { rb.disabled = true; recover(q, st).catch(function () { rb.disabled = false; }); } });
      card.appendChild(h('div', { class: 'fthp-actions' }, [rb, rejectBtn(q, st)]));
      if (!ready) card.appendChild(h('p', { class: 'ifrs-hint', text: T.wait(when(q.eligibleAt)) }));
    }
    card.appendChild(st);
    return card;
  }
  function rejectBtn(q, st) {
    return h('button', { type: 'button', class: 'btn btn-outline', text: T.reject, onclick: function () {
      var why = window.prompt(T.rejectNote);
      if (!why || why.trim().length < 3) return;
      P.api('POST', '/api/staff/recovery/' + q.id + '/reject', { note: why.trim() }).then(render).catch(function (e) { status(st, errMsg(e), 'error'); });
    } });
  }
  function recover(q, st) {
    var keys = W.keys();
    if (!keys || !window.FTH_KEYS || keys.keyId !== window.FTH_KEYS.keyId) { status(st, T.needKey, 'error'); return Promise.reject(new Error('key')); }
    status(st, '…');
    return P.api('GET', '/api/staff/recovery/' + q.id + '/escrow').then(function (es) {
      // the key we re-wrap for must be the one whose fingerprint the client read out on the phone
      return A.fingerprint(es.publicKey).then(function (fp) {
        if (fp !== q.keyFingerprint || es.keyFingerprint !== q.keyFingerprint || es.companyId !== q.companyId) throw new Error('fpMismatch');
        return A.recoverForUser(es.escrow, keys, es.publicKey, es.companyId).catch(function () { throw new Error('escrow'); });
      });
    }).then(function (wrapped) {
      return P.api('POST', '/api/staff/recovery/' + q.id + '/complete', { wrapped: wrapped });
    }).then(function () { status(st, T.recovered, 'ok'); setTimeout(render, 2500); })
      .catch(function (e) { status(st, e.message === 'fpMismatch' ? T.fpMismatch : e.message === 'escrow' ? T.escrowFail : errMsg(e), 'error'); throw e; });
  }

  /* ---------- inside an engagement linked to a project ---------- */
  var bar = h('div', { class: 'fthw-portalbar', hidden: true });
  var app = $('fthwApp');
  app.insertBefore(bar, $('fthwAppStatus'));
  var lastRelease = null;
  function renderBar(eng) {
    bar.textContent = '';
    if (!eng || !eng.portal || !me) { bar.hidden = true; return; }
    bar.hidden = false;
    var st = h('span', { class: 'fthp-status', role: 'status', 'aria-live': 'polite' });
    var save = h('button', { type: 'button', class: 'btn btn-green', text: T.saveToPortal, onclick: function () {
      save.disabled = true;
      W.sealWorking('portal').then(function (out) {
        return P.api('POST', '/api/staff/projects/' + eng.portal.projectId + '/documents', { kind: 'working', filename: out.name, envelope: out.envelope });
      }).then(function () { W.markSaved(T.savedToPortal); }).catch(function (e) { status(st, errMsg(e), 'error'); }).then(function () { save.disabled = false; });
    } });
    var kids = [h('span', {}, [T.linked + ': ', h('strong', { text: eng.portal.title }), ' · ' + eng.portal.company]), save];
    if (lastRelease && lastRelease.portal && lastRelease.portal.projectId === eng.portal.projectId) {
      var hand = h('button', { type: 'button', class: 'btn btn-outline', text: T.handOver, onclick: function () {
        if (lastRelease.preliminary && !window.confirm(T.prelimWarn)) return;
        hand.disabled = true;
        P.api('POST', '/api/staff/projects/' + eng.portal.projectId + '/documents', { kind: 'result', filename: lastRelease.filename, envelope: lastRelease.envelope })
          .then(function () { W.log('portal', 'release handed over ' + lastRelease.sha256.slice(0, 16)); status(st, T.handedOver, 'ok'); lastRelease = null; })
          .catch(function (e) { status(st, errMsg(e), 'error'); hand.disabled = false; });
      } });
      kids.push(hand);
    }
    kids.push(st);
    kids.forEach(function (k) { bar.appendChild(k); });
  }
  document.addEventListener('fthw:view', function (e) { if (e.detail.view === 'fthwApp') renderBar(e.detail.engagement); if (e.detail.view === 'fthwStart' && me) render(); });
  document.addEventListener('fthw:released', function (e) { lastRelease = e.detail; renderBar(W.engagement()); });
  document.addEventListener('fthw:unlocked', function () { connecting = false; render(); });   // no request until the specialist connects
  // locking the workspace (button or 30 min idle) also ends the staff session
  document.addEventListener('fthw:locked', function () { if (me) { me = null; P.signOut(); } connecting = false; panel.textContent = ''; bar.hidden = true; });
})();
