/* IFRS tool <-> client area. Without ?project= this script makes NO request and stores nothing: the
   tool works anonymously as before (only a static "sign in to save" line is shown).
   With ?project=<id> (opened from the client area): restores the encrypted draft, adds a project bar
   with "Save", and a "Send to FTH through the client area" button in step 6. */
(function () {
  'use strict';
  var Tool = window.FTHTool, $ = function (id) { return document.getElementById(id); };
  if (!Tool || !$('fthpUpload')) return;
  var UK = Tool.lang === 'uk', CAB = UK ? '/cabinet-ua' : '/cabinet';
  var T = UK ? {
    hint: 'Хочете зберегти роботу й продовжити пізніше? ', hintLink: 'Увійдіть до кабінету клієнта', hintEnd: ' і відкрийте інструмент із проєкту.',
    project: 'Проєкт', save: 'Зберегти', saving: 'Збереження…', saved: function (t) { return 'Збережено о ' + t; }, back: 'До кабінету',
    restored: 'Відновлено збережену роботу проєкту.', nothing: 'Спершу завантажте ОСВ.',
    signIn: 'Увійдіть до кабінету, щоб працювати з проєктом.', locked: 'Відкрийте кабінет і введіть пароль, щоб розшифрувати дані проєкту.',
    keyLost: 'Збережену роботу не вдається розшифрувати після зміни пароля: запросіть відновлення доступу в кабінеті.',
    send: 'Надіслати FTH через кабінет', sending: 'Шифрування й передача…',
    sent: 'Пакет передано FTH. Статус проєкту видно в кабінеті.', viewer: 'У вас роль «Перегляд»: зберігати й надсилати не можна.',
    error: 'Не вдалося: ', unsaved: 'Є незбережені зміни.'
  } : {
    hint: 'Want to save your work and continue later? ', hintLink: 'Sign in to the client area', hintEnd: ' and open the tool from a project.',
    project: 'Project', save: 'Save', saving: 'Saving…', saved: function (t) { return 'Saved at ' + t; }, back: 'Client area',
    restored: 'Saved work of the project restored.', nothing: 'Upload a trial balance first.',
    signIn: 'Sign in to the client area to work on this project.', locked: 'Open the client area and enter your password to decrypt the project data.',
    keyLost: 'The saved work cannot be decrypted since your password changed: ask for access recovery in the client area.',
    send: 'Send to FTH through the client area', sending: 'Encrypting and sending…',
    sent: 'Package sent to FTH. Follow the project status in the client area.', viewer: 'You have the viewer role: saving and sending are disabled.',
    error: 'Failed: ', unsaved: 'You have unsaved changes.'
  };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }

  var m = /[?&]project=([0-9a-f-]{36})(?:&|$)/i.exec(location.search);
  if (!m) {
    // anonymous: a plain link, no request
    var p = el('p', 'fthp-signin'); p.appendChild(document.createTextNode(T.hint));
    var a = el('a', '', T.hintLink); a.href = CAB; p.appendChild(a); p.appendChild(document.createTextNode(T.hintEnd));
    var anchor = document.querySelector('#fthpUpload .fthp-results-link');
    if (anchor) anchor.parentNode.insertBefore(p, anchor.nextSibling);
    return;
  }

  var P = window.FTHPortal, projectId = m[1].toLowerCase(), project = null, dirty = false;
  var bar = el('div', 'fthp-projectbar'), inner = el('div', 'container'), label = el('p'), actions = el('div', 'cab-actions'), st = el('span', 'cab-status');
  st.setAttribute('role', 'status'); st.setAttribute('aria-live', 'polite');
  label.style.margin = '0';
  bar.setAttribute('aria-label', T.project);
  inner.appendChild(label); inner.appendChild(actions); bar.appendChild(inner);
  var tool = document.querySelector('.ifrs-tool'); tool.parentNode.insertBefore(bar, tool);   // under the page header (the site navbar is fixed)
  var back = el('a', 'btn btn-outline', T.back); back.href = CAB + '?p=' + projectId; actions.appendChild(back);
  function say(msg, kind) { st.textContent = msg || ''; st.className = 'cab-status' + (kind ? ' is-' + kind : ''); }
  actions.appendChild(st);

  function save() {
    var snap = Tool.snapshot();
    if (!snap) { say(T.nothing, 'error'); return Promise.reject(new Error('nothing')); }
    say(T.saving);
    return P.saveDraft(projectId, project.companyId, snap).then(function () {
      dirty = false;
      say(T.saved(new Date().toLocaleTimeString(UK ? 'uk-UA' : 'en-GB', { hour: '2-digit', minute: '2-digit' })), 'ok');
    }).catch(function (e) { say(T.error + (e.code || e.message), 'error'); throw e; });
  }

  P.session().then(function (me) {
    if (!me) { label.textContent = T.signIn; back.href = CAB; return; }
    if (!me.unlocked) { label.textContent = T.locked; return; }
    return P.api('GET', '/api/projects/' + projectId).then(function (r) {
      project = r.project;
      label.textContent = '';
      label.appendChild(document.createTextNode(T.project + ': '));
      label.appendChild(el('strong', '', project.title));
      label.appendChild(document.createTextNode(' · ' + project.companyName));
      if (project.role === 'viewer') { say(T.viewer); return; }
      var sb = el('button', 'btn btn-green', T.save); sb.type = 'button';
      sb.addEventListener('click', function () { sb.disabled = true; save().catch(function () {}).then(function () { sb.disabled = false; }); });
      actions.insertBefore(sb, back);
      // step 6: send through the client area (the package is sealed to FTH exactly as before)
      var send = el('button', 'btn btn-green', T.send); send.type = 'button';
      $('fthpSeal').classList.replace('btn-green', 'btn-outline');
      $('fthpSeal').parentNode.insertBefore(send, $('fthpSeal'));
      if (!$('fthpSendContact').value) $('fthpSendContact').value = me.user.fullName || '';
      if (!$('fthpSendEmail').value) $('fthpSendEmail').value = me.user.email;
      send.addEventListener('click', function () {
        var sealed = Tool.sealPackage();
        if (!sealed) return;
        send.disabled = true;
        Tool.say(T.sending, '');
        sealed.then(function (out) {
          return P.api('POST', '/api/projects/' + projectId + '/documents', { kind: 'package', filename: out.filename, envelope: out.envelope });
        }).then(function () { return save().catch(function () {}); }).then(function () {
          Tool.say(T.sent, 'ok');
        }).catch(function (e) { Tool.say(T.error + (e.code || e.message), 'error'); }).then(function () { send.disabled = false; });
      });
      document.addEventListener('change', function (e) { if (e.target.closest('#main') && !e.target.closest('.fthp-projectbar')) dirty = true; });
      window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = T.unsaved; } });
      var draft = r.documents.filter(function (d) { return d.kind === 'draft'; })[0];
      if (!draft) return;
      return P.loadDraft(projectId, project.companyId, draft.id).then(function (snap) {
        Tool.restore(snap, T.restored);
        dirty = false;
      }).catch(function (e) { say(e.code === 'keyLost' || e.message === 'draftLocked' || e.code === 'keyPending' ? T.keyLost : T.error + (e.code || e.message), 'error'); });
    });
  }).catch(function (e) { label.textContent = ''; say(T.error + (e.code || e.message), 'error'); });
})();
