/* FTH client area (/cabinet-ua, /cabinet). Builds every view in #cab; talks to /api/ through FTHPortal.
   Links from e-mails arrive as #verify=, #reset=, #invite= (in the fragment: never sent to a server log). */
(function () {
  'use strict';
  var P = window.FTHPortal, root = document.getElementById('cab');
  if (!P || !root) return;
  var UK = document.documentElement.lang === 'uk', LANG = UK ? 'uk' : 'en';
  var TOOL = UK ? '/ifrs-tool-ua' : '/ifrs-tool';

  var T = UK ? {
    signIn: 'Вхід', register: 'Реєстрація', email: 'E-mail', password: 'Пароль', passwordNew: 'Новий пароль', passwordAgain: 'Повторіть пароль',
    fullName: "Ім'я та прізвище", signInBtn: 'Увійти', registerBtn: 'Створити обліковий запис', forgot: 'Забули пароль?', back: 'Назад',
    pwHint: 'Щонайменше 10 символів. Пароль не передається на сервер: з нього у вашому браузері створюється ключ шифрування.',
    registered: function (e) { return 'Ми надіслали лист на ' + e + '. Перейдіть за посиланням у ньому, щоб підтвердити адресу (перевірте й «Спам»).'; },
    resend: 'Надіслати лист ще раз', resent: 'Якщо адреса зареєстрована й не підтверджена, лист надіслано.',
    forgotTitle: 'Відновлення пароля', forgotText: 'Вкажіть адресу облікового запису. Ми надішлемо посилання для нового пароля (дійсне 1 годину).', forgotBtn: 'Надіслати посилання',
    forgotSent: 'Якщо обліковий запис існує, лист уже в дорозі.',
    resetTitle: 'Новий пароль', resetText: 'Вкажіть адресу облікового запису та новий пароль.', resetBtn: 'Зберегти пароль',
    resetDone: 'Пароль змінено. Увійдіть з новим паролем.',
    verified: 'Адресу підтверджено. Увійдіть, щоб почати.',
    unlockTitle: 'Відкрийте зашифровані дані', unlockText: 'На цьому пристрої ключ ваших даних ще не відкрито. Введіть пароль облікового запису.', unlockBtn: 'Відкрити',
    hello: function (n) { return 'Вітаємо' + (n ? ', ' + n : ''); },
    signOut: 'Вийти', profile: 'Профіль', projects: 'Проєкти', team: 'Команда', company: 'Компанія',
    newCompanyTitle: 'Почнімо з компанії', newCompanyText: 'Проєкти, файли й доступ колег прив’язані до компанії. Її дані шифруються окремим ключем.',
    companyName: 'Назва компанії', edrpou: 'Код ЄДРПОУ', optional: '(необов’язково)', createCompany: 'Створити компанію', addCompany: '+ Компанія',
    newProject: 'Новий проєкт', projectTitle: 'Назва проєкту', projectTitlePh: 'Звітність за 2025 рік', period: 'Період', periodPh: '2025', create: 'Створити', cancel: 'Скасувати',
    noProjects: 'Ще немає проєктів. Створіть перший: далі ви завантажите ОСВ в інструменті МСФЗ.',
    updated: 'Оновлено', open: 'Відкрити',
    status: { draft: 'Чернетка', submitted: 'Передано FTH', in_progress: 'У роботі FTH', review: 'На перевірці FTH', released: 'Результати готові', closed: 'Закрито' },
    steps: ['Дані', 'Передано FTH', 'У роботі', 'Результати'],
    next: {
      draft: 'Завантажте ОСВ, перевірте мапінг і передайте пакет FTH. Інструмент зберігає роботу в проєкті.',
      submitted: 'FTH отримала ваш пакет. Ми повідомимо, коли розпочнемо роботу.',
      in_progress: 'Спеціаліст FTH працює над трансформацією.',
      review: 'Результати проходять перевірку перед випуском.',
      released: 'Завантажте файл результатів і відкрийте його пароль-фразою, яку спеціаліст FTH передав окремо.',
      closed: 'Проєкт закрито.'
    },
    openTool: 'Відкрити в інструменті МСФЗ', continueTool: 'Продовжити в інструменті МСФЗ',
    downloadResult: 'Завантажити результати (.fthres)', openResults: 'Відкрити результати',
    files: 'Файли', history: 'Історія', noFiles: 'Файлів ще немає.',
    kinds: { draft: 'Збережена робота (зашифровано)', package: 'Пакет для FTH (.fthpkg)', result: 'Результати FTH (.fthres)' },
    events: { created: 'Проєкт створено', draft_saved: 'Роботу збережено', package_sent: 'Пакет передано FTH', status: 'Статус', released: 'Результати випущено', assigned: 'Призначено спеціаліста FTH' },
    allProjects: '← Усі проєкти', deleteProject: 'Видалити проєкт', confirmDelete: 'Видалити цей проєкт і його чернетку?',
    members: 'Учасники', roleLabel: 'Роль', role: { owner: 'Власник', editor: 'Редактор', viewer: 'Перегляд' },
    roleHelp: 'Власник керує учасниками; редактор працює з проєктами; перегляд лише читає.',
    invite: 'Запросити', inviteTitle: 'Запросити колегу', inviteSent: function (e) { return 'Запрошення надіслано на ' + e + '.'; },
    pendingInv: 'Очікують прийняття', revoke: 'Відкликати', remove: 'Прибрати', leave: 'Вийти з компанії', you: 'ви',
    keyPendingMember: 'чекає доступу до даних', keyLostMember: 'відновлює доступ',
    confirmRemove: function (n) { return 'Прибрати ' + n + ' з компанії?'; },
    inviteTitleAccept: 'Запрошення', inviteAccept: function (c, r) { return 'Вас запрошено до компанії «' + c + '» з роллю «' + r + '».'; },
    inviteSignIn: function (e) { return 'Увійдіть або зареєструйтеся з адресою ' + e + ', щоб прийняти запрошення.'; },
    acceptBtn: 'Прийняти', accepted: function (c) { return 'Ви тепер у компанії «' + c + '».'; },
    keyPending: 'Власник компанії ще не відкрив вам доступ до зашифрованих чернеток. Це станеться автоматично, щойно він увійде до кабінету.',
    keyLost: 'Після відновлення пароля збережені чернетки цієї компанії недоступні: вони зашифровані попереднім ключем. Спеціаліст FTH може відновити доступ після перевірки вашої особи.',
    keyLostBtn: 'Запросити відновлення через FTH',
    recoveryPending: function (fp) { return 'Запит на відновлення надіслано. Спеціаліст FTH зателефонує вам і попросить назвати відбиток вашого ключа: ' + fp + '. Доступ відновлюється не раніше ніж через 24 години після запиту, усіх власників компанії повідомлено.'; },
    recoveryCancel: 'Скасувати запит', recoveryRequested: 'Запит надіслано.',
    profileTitle: 'Профіль', position: 'Посада', phone: 'Телефон', language: 'Мова листів', save: 'Зберегти', saved: 'Збережено.',
    changePw: 'Змінити пароль', currentPw: 'Поточний пароль', pwChanged: 'Пароль змінено. Інші сеанси завершено.',
    keyFp: 'Відбиток вашого ключа', keyFpHelp: 'Спеціаліст FTH попросить назвати його, якщо колись знадобиться відновити доступ.',
    security: 'Безпека', staffNote: 'Ви увійшли як спеціаліст FTH. Робочий кабінет: ',
    err: {
      badCredentials: 'Неправильний e-mail або пароль.', notVerified: 'Спершу підтвердьте адресу: перейдіть за посиланням з листа.',
      locked: 'Забагато невдалих спроб. Спробуйте пізніше або відновіть пароль.', weakPassword: 'Пароль має містити щонайменше 10 символів.',
      mismatch: 'Паролі не збігаються.', badToken: 'Посилання недійсне або застаріло. Запросіть нове.', badInvitation: 'Запрошення недійсне, відкликане або вже використане.',
      otherEmail: 'Ця адреса не відповідає посиланню.', invalid: 'Перевірте поле', alreadyMember: 'Ця людина вже в компанії.', lastOwner: 'У компанії має залишитися хоча б один власник.',
      forbidden: 'Недостатньо прав.', badPassword: 'Неправильний пароль.', badCurrentPassword: 'Поточний пароль неправильний.', offline: 'Немає з’єднання. Перевірте інтернет.',
      unavailable: 'Сервіс тимчасово недоступний. Спробуйте за кілька хвилин.', alreadyRequested: 'Запит уже надіслано.', notDraft: 'Видалити можна лише чернетку.',
      keyPending: 'Доступ до даних компанії ще не відкрито.', keyLost: 'Доступ до чернеток потрібно відновити.', server: 'Сталася помилка. Спробуйте ще раз.'
    },
    fields: { email: 'e-mail', fullName: "ім'я", name: 'назва', edrpou: 'код ЄДРПОУ (8–10 цифр)', title: 'назва', period: 'період', phone: 'телефон', position: 'посада' }
  } : {
    signIn: 'Sign in', register: 'Register', email: 'E-mail', password: 'Password', passwordNew: 'New password', passwordAgain: 'Repeat the password',
    fullName: 'Full name', signInBtn: 'Sign in', registerBtn: 'Create my account', forgot: 'Forgot your password?', back: 'Back',
    pwHint: 'At least 10 characters. Your password is never sent to the server: your browser turns it into an encryption key.',
    registered: function (e) { return 'We sent an e-mail to ' + e + '. Follow its link to confirm your address (check the spam folder too).'; },
    resend: 'Send the e-mail again', resent: 'If the address is registered and not yet confirmed, the e-mail was sent.',
    forgotTitle: 'Password reset', forgotText: 'Enter the address of your account. We will send a link to set a new password (valid for 1 hour).', forgotBtn: 'Send the link',
    forgotSent: 'If the account exists, the e-mail is on its way.',
    resetTitle: 'New password', resetText: 'Enter the address of your account and a new password.', resetBtn: 'Save the password',
    resetDone: 'Password changed. Sign in with your new password.',
    verified: 'Address confirmed. Sign in to get started.',
    unlockTitle: 'Open your encrypted data', unlockText: 'The key to your data is not open on this device yet. Enter your account password.', unlockBtn: 'Open',
    hello: function (n) { return 'Welcome' + (n ? ', ' + n : ''); },
    signOut: 'Sign out', profile: 'Profile', projects: 'Projects', team: 'Team', company: 'Company',
    newCompanyTitle: 'Start with your company', newCompanyText: 'Projects, files and your colleagues’ access belong to a company. Its data is encrypted with its own key.',
    companyName: 'Company name', edrpou: 'EDRPOU code', optional: '(optional)', createCompany: 'Create the company', addCompany: '+ Company',
    newProject: 'New project', projectTitle: 'Project name', projectTitlePh: 'Financial statements 2025', period: 'Period', periodPh: '2025', create: 'Create', cancel: 'Cancel',
    noProjects: 'No project yet. Create the first one: you will then upload the trial balance in the IFRS tool.',
    updated: 'Updated', open: 'Open',
    status: { draft: 'Draft', submitted: 'Sent to FTH', in_progress: 'In progress at FTH', review: 'In review at FTH', released: 'Results ready', closed: 'Closed' },
    steps: ['Data', 'Sent to FTH', 'In progress', 'Results'],
    next: {
      draft: 'Upload the trial balance, check the mapping and send the package to FTH. The tool saves your work in the project.',
      submitted: 'FTH received your package. We will let you know when work starts.',
      in_progress: 'An FTH specialist is working on the transformation.',
      review: 'The results are being reviewed before release.',
      released: 'Download the results file and open it with the passphrase your FTH specialist sent you separately.',
      closed: 'This project is closed.'
    },
    openTool: 'Open in the IFRS tool', continueTool: 'Continue in the IFRS tool',
    downloadResult: 'Download the results (.fthres)', openResults: 'Open the results',
    files: 'Files', history: 'History', noFiles: 'No file yet.',
    kinds: { draft: 'Saved work (encrypted)', package: 'Package for FTH (.fthpkg)', result: 'FTH results (.fthres)' },
    events: { created: 'Project created', draft_saved: 'Work saved', package_sent: 'Package sent to FTH', status: 'Status', released: 'Results released', assigned: 'FTH specialist assigned' },
    allProjects: '← All projects', deleteProject: 'Delete the project', confirmDelete: 'Delete this project and its draft?',
    members: 'Members', roleLabel: 'Role', role: { owner: 'Owner', editor: 'Editor', viewer: 'Viewer' },
    roleHelp: 'Owners manage members; editors work on projects; viewers read only.',
    invite: 'Invite', inviteTitle: 'Invite a colleague', inviteSent: function (e) { return 'Invitation sent to ' + e + '.'; },
    pendingInv: 'Waiting for acceptance', revoke: 'Revoke', remove: 'Remove', leave: 'Leave the company', you: 'you',
    keyPendingMember: 'waiting for data access', keyLostMember: 'recovering access',
    confirmRemove: function (n) { return 'Remove ' + n + ' from the company?'; },
    inviteTitleAccept: 'Invitation', inviteAccept: function (c, r) { return 'You are invited to “' + c + '” as ' + r + '.'; },
    inviteSignIn: function (e) { return 'Sign in or register with ' + e + ' to accept the invitation.'; },
    acceptBtn: 'Accept', accepted: function (c) { return 'You are now a member of “' + c + '”.'; },
    keyPending: 'An owner of the company has not opened the encrypted drafts to you yet. It happens automatically the next time they sign in.',
    keyLost: 'Since your password was reset, the saved drafts of this company cannot be read: they are encrypted with your previous key. An FTH specialist can restore access after checking your identity.',
    keyLostBtn: 'Ask FTH to restore access',
    recoveryPending: function (fp) { return 'Request sent. An FTH specialist will call you and ask you to read out your key fingerprint: ' + fp + '. Access is restored no sooner than 24 hours after the request; every owner of the company has been told.'; },
    recoveryCancel: 'Cancel the request', recoveryRequested: 'Request sent.',
    profileTitle: 'Profile', position: 'Position', phone: 'Phone', language: 'E-mail language', save: 'Save', saved: 'Saved.',
    changePw: 'Change the password', currentPw: 'Current password', pwChanged: 'Password changed. Other sessions were signed out.',
    keyFp: 'Your key fingerprint', keyFpHelp: 'An FTH specialist will ask for it if your access ever needs to be restored.',
    security: 'Security', staffNote: 'You are signed in as FTH staff. Workspace: ',
    err: {
      badCredentials: 'Wrong e-mail or password.', notVerified: 'Confirm your address first: follow the link in the e-mail.',
      locked: 'Too many failed attempts. Try later or reset your password.', weakPassword: 'The password needs at least 10 characters.',
      mismatch: 'The passwords differ.', badToken: 'This link is invalid or expired. Ask for a new one.', badInvitation: 'This invitation is invalid, revoked or already used.',
      otherEmail: 'This address does not match the link.', invalid: 'Check the field', alreadyMember: 'This person is already a member.', lastOwner: 'The company needs at least one owner.',
      forbidden: 'You do not have the rights for this.', badPassword: 'Wrong password.', badCurrentPassword: 'The current password is wrong.', offline: 'No connection. Check your internet access.',
      unavailable: 'The service is temporarily unavailable. Try again in a few minutes.', alreadyRequested: 'The request was already sent.', notDraft: 'Only a draft can be deleted.',
      keyPending: 'Access to the company data is not open yet.', keyLost: 'Access to the drafts needs to be restored.', server: 'Something went wrong. Please try again.'
    },
    fields: { email: 'e-mail', fullName: 'name', name: 'name', edrpou: 'EDRPOU code (8–10 digits)', title: 'name', period: 'period', phone: 'phone', position: 'position' }
  };

  /* ---------- DOM helpers ---------- */
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (v === true) e.setAttribute(k, '');
      else e.setAttribute(k, v);
    });
    [].concat(kids || []).forEach(function (c) { if (c !== null && c !== undefined && c !== false) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  var uid = 0;
  function field(label, attrs, hint) {
    var id = 'cab-f' + (++uid);
    var input = h(attrs.tag || 'input', Object.assign({ id: id, class: 'cab-input' }, attrs, { tag: null }));
    var lab = h('label', { class: 'cab-field', for: id }, [h('span', { class: 'cab-label', text: label }), input, hint ? h('small', { class: 'cab-hint', text: hint }) : null]);
    lab.input = input;
    return lab;
  }
  function select(label, options, value) {
    var id = 'cab-f' + (++uid), s = h('select', { id: id, class: 'cab-input' });
    Object.keys(options).forEach(function (k) { var o = h('option', { value: k, text: options[k] }); if (k === value) o.selected = true; s.appendChild(o); });
    var lab = h('label', { class: 'cab-field', for: id }, [h('span', { class: 'cab-label', text: label }), s]);
    lab.input = s; return lab;
  }
  function status() { return h('p', { class: 'cab-status', role: 'status', 'aria-live': 'polite' }); }
  function say(el, msg, kind) { el.textContent = msg || ''; el.className = 'cab-status' + (kind ? ' is-' + kind : ''); }
  function errText(e) {
    var code = e && e.code || 'server', base = T.err[code] || T.err.server;
    if (code === 'invalid' && e.field) return base + ': ' + (T.fields[e.field] || e.field) + '.';
    return base;
  }
  function busy(btn, on) { btn.disabled = on; btn.setAttribute('aria-busy', on ? 'true' : 'false'); }
  function form(children, onsubmit) {
    var f = h('form', { class: 'cab-form', novalidate: true }, children);
    f.addEventListener('submit', function (ev) { ev.preventDefault(); onsubmit(f); });
    return f;
  }
  function date(s) { return s ? new Date(s).toLocaleDateString(UK ? 'uk-UA' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; }
  function dateTime(s) { return s ? new Date(s).toLocaleString(UK ? 'uk-UA' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''; }
  function show(view) { root.textContent = ''; root.appendChild(view); var t = root.querySelector('h2, h1'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: false }); } }
  function card(title, kids, cls) { return h('section', { class: 'cab-card' + (cls ? ' ' + cls : '') }, [title ? h('h2', { class: 'cab-h2', text: title }) : null].concat(kids)); }
  function setQuery(params) {
    var q = Object.keys(params).filter(function (k) { return params[k]; }).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&');
    history.replaceState(null, '', location.pathname + (q ? '?' + q : ''));
  }
  function query(name) { var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search); return m ? decodeURIComponent(m[1]) : ''; }

  /* ---------- hash actions from e-mails ---------- */
  var hash = /^#(verify|reset|invite)=([A-Za-z0-9_-]{32,64})$/.exec(location.hash);
  // a link from an e-mail opened in a tab already on this page: only the fragment changes
  window.addEventListener('hashchange', function () { if (/^#(verify|reset|invite)=/.test(location.hash)) location.reload(); });
  if (hash) history.replaceState(null, '', location.pathname + location.search);
  var pendingInvite = null, notice = null;

  /* ---------- signed out ---------- */
  function authView(tab, msg, email) {
    var tabs = h('div', { class: 'cab-tabs', role: 'tablist' });
    [['signin', T.signIn], ['register', T.register]].forEach(function (t) {
      tabs.appendChild(h('button', { type: 'button', role: 'tab', class: 'cab-tab', 'aria-selected': String(t[0] === tab), onclick: function () { authView(t[0], null, emailF.input.value); } , text: t[1] }));
    });
    var st = status(), emailF = field(T.email, { type: 'email', autocomplete: 'email', required: true, value: email || (pendingInvite && pendingInvite.email) || '' });
    var body;
    if (tab === 'signin') {
      var pw = field(T.password, { type: 'password', autocomplete: 'current-password', required: true });
      var btn = h('button', { type: 'submit', class: 'btn btn-green', text: T.signInBtn });
      body = form([emailF, pw, btn, h('button', { type: 'button', class: 'cab-link', text: T.forgot, onclick: function () { forgotView(emailF.input.value); } }), st], function () {
        busy(btn, true); say(st, '');
        P.signIn(emailF.input.value.trim(), pw.input.value).then(function () { pw.input.value = ''; return afterSignIn(); })
          .catch(function (e) { say(st, errText(e), 'error'); if (e.code === 'notVerified') st.appendChild(resendLink(emailF.input.value)); })
          .then(function () { busy(btn, false); });
      });
    } else {
      var name = field(T.fullName, { type: 'text', autocomplete: 'name', maxlength: 120, required: true });
      var p1 = field(T.password, { type: 'password', autocomplete: 'new-password', minlength: 10, required: true }, T.pwHint);
      var p2 = field(T.passwordAgain, { type: 'password', autocomplete: 'new-password', required: true });
      var rb = h('button', { type: 'submit', class: 'btn btn-green', text: T.registerBtn });
      body = form([name, emailF, p1, p2, rb, st], function () {
        if (p1.input.value.length < 10) return say(st, T.err.weakPassword, 'error');
        if (p1.input.value !== p2.input.value) return say(st, T.err.mismatch, 'error');
        busy(rb, true); say(st, '');
        var em = emailF.input.value.trim();
        P.register(em, p1.input.value, name.input.value.trim(), LANG).then(function () {
          show(card(T.register, [h('p', { class: 'cab-lead', text: T.registered(em) }), resendLink(em), h('button', { type: 'button', class: 'cab-link', text: T.back, onclick: function () { authView('signin', null, em); } })]));
        }).catch(function (e) { say(st, errText(e), 'error'); }).then(function () { busy(rb, false); });
      });
    }
    var lead = [];
    if (pendingInvite) lead.push(h('p', { class: 'cab-note', text: T.inviteAccept(pendingInvite.company, T.role[pendingInvite.role]) + ' ' + T.inviteSignIn(pendingInvite.email) }));
    if (msg) lead.push(h('p', { class: 'cab-note is-ok', text: msg }));
    show(h('div', { class: 'cab-auth' }, [card(null, lead.concat([tabs, body]))]));
  }
  function resendLink(email) {
    var st = status();
    var b = h('button', { type: 'button', class: 'cab-link', text: T.resend, onclick: function () {
      P.api('POST', '/api/auth/resend-verification', { email: email }).then(function () { say(st, T.resent, 'ok'); }).catch(function (e) { say(st, errText(e), 'error'); });
    } });
    return h('div', {}, [b, st]);
  }
  function forgotView(email) {
    var st = status(), em = field(T.email, { type: 'email', autocomplete: 'email', value: email || '' }), b = h('button', { type: 'submit', class: 'btn btn-green', text: T.forgotBtn });
    show(h('div', { class: 'cab-auth' }, [card(T.forgotTitle, [h('p', { class: 'cab-lead', text: T.forgotText }), form([em, b, st, h('button', { type: 'button', class: 'cab-link', text: T.back, onclick: function () { authView('signin', null, em.input.value); } })], function () {
      busy(b, true);
      P.api('POST', '/api/auth/forgot', { email: em.input.value.trim() }).then(function () { say(st, T.forgotSent, 'ok'); }).catch(function (e) { say(st, errText(e), 'error'); }).then(function () { busy(b, false); });
    })])]));
  }
  function resetView(token) {
    var st = status(), em = field(T.email, { type: 'email', autocomplete: 'username' });
    var p1 = field(T.passwordNew, { type: 'password', autocomplete: 'new-password', minlength: 10 }, T.pwHint), p2 = field(T.passwordAgain, { type: 'password', autocomplete: 'new-password' });
    var b = h('button', { type: 'submit', class: 'btn btn-green', text: T.resetBtn });
    show(h('div', { class: 'cab-auth' }, [card(T.resetTitle, [h('p', { class: 'cab-lead', text: T.resetText }), form([em, p1, p2, b, st], function () {
      if (p1.input.value.length < 10) return say(st, T.err.weakPassword, 'error');
      if (p1.input.value !== p2.input.value) return say(st, T.err.mismatch, 'error');
      busy(b, true);
      P.resetPassword(token, em.input.value.trim(), p1.input.value).then(function () { authView('signin', T.resetDone, em.input.value.trim()); })
        .catch(function (e) { say(st, errText(e), 'error'); busy(b, false); });
    })])]));
  }
  function unlockView(me) {
    var st = status(), pw = field(T.password, { type: 'password', autocomplete: 'current-password' }), b = h('button', { type: 'submit', class: 'btn btn-green', text: T.unlockBtn });
    show(h('div', { class: 'cab-auth' }, [card(T.unlockTitle, [h('p', { class: 'cab-lead', text: T.unlockText }), h('p', { class: 'cab-muted', text: me.user.email }), form([pw, b, st, h('button', { type: 'button', class: 'cab-link', text: T.signOut, onclick: signOut })], function () {
      busy(b, true);
      P.unlock(pw.input.value).then(function () { pw.input.value = ''; return afterSignIn(); }).catch(function (e) { say(st, errText(e), 'error'); busy(b, false); });
    })])]));
  }
  function signOut() { P.signOut().then(function () { authView('signin'); }); }

  /* ---------- signed in ---------- */
  var current = { company: null, view: 'projects' };
  function afterSignIn() {
    var inv = pendingInvite;
    if (inv) {
      pendingInvite = null;
      return P.api('POST', '/api/invitations/accept', { token: inv.token }).then(function (r) {
        notice = { text: T.accepted(r.company.name), kind: 'ok' }; current.company = r.company.id;
      }).catch(function (e) { notice = { text: errText(e), kind: 'error' }; }).then(function () { return P.refresh(); }).then(home);
    }
    return P.refresh().then(home);
  }
  function home() {
    var me = P.me();
    if (me.user.staffRole) {
      return show(card(T.hello(me.user.fullName), [h('p', {}, [T.staffNote, h('a', { href: UK ? '/workspace-ua' : '/workspace', text: UK ? '/workspace-ua' : '/workspace' })]), h('button', { type: 'button', class: 'btn btn-outline', text: T.signOut, onclick: signOut })]));
    }
    var cos = me.companies;
    if (!cos.length) return newCompanyView(true);
    var wanted = current.company || query('c');
    var co = cos.filter(function (c) { return c.id === wanted; })[0] || cos[0];
    current.company = co.id;
    var pid = query('p');
    if (pid && current.view === 'projects') { current.view = 'project'; current.project = pid; }
    render();
  }
  function shell(co, main) {
    var me = P.me();
    var sw = null;
    if (me.companies.length > 1) {
      var opts = {}; me.companies.forEach(function (c) { opts[c.id] = c.name; });
      sw = select(T.company, opts, co.id);
      sw.classList.add('cab-switch');
      sw.input.addEventListener('change', function () { current.company = sw.input.value; current.view = 'projects'; render(); });
    }
    var tabs = h('nav', { class: 'cab-nav', 'aria-label': T.company }, [['projects', T.projects], ['team', T.team], ['profile', T.profile]].map(function (t) {
      var active = current.view === t[0] || (t[0] === 'projects' && current.view === 'project');
      return h('button', { type: 'button', class: 'cab-navbtn' + (active ? ' is-active' : ''), 'aria-current': active ? 'page' : null, text: t[1], onclick: function () { current.view = t[0]; render(); } });
    }));
    var top = h('div', { class: 'cab-top' }, [
      h('div', { class: 'cab-who' }, [h('p', { class: 'cab-over', text: T.hello(me.user.fullName) }), sw || h('h1', { class: 'cab-company', text: co.name })]),
      h('div', { class: 'cab-top-actions' }, [h('button', { type: 'button', class: 'cab-link', text: T.addCompany, onclick: function () { newCompanyView(false); } }), h('button', { type: 'button', class: 'cab-link', text: T.signOut, onclick: signOut })])
    ]);
    var kids = [top, tabs];
    if (notice) { kids.push(h('p', { class: 'cab-note is-' + notice.kind, role: 'status', text: notice.text })); notice = null; }
    kids.push(keyBanner(co));
    kids.push(main);
    return h('div', { class: 'cab-shell' }, kids);
  }
  function keyBanner(co) {
    if (co.keyState === 'ok') return null;
    if (co.keyState === 'none') return h('p', { class: 'cab-note', text: T.keyPending });
    var st = status(), me = P.me();
    if (co.recovery) {
      return h('div', { class: 'cab-note is-warn' }, [h('p', { text: T.recoveryPending(me.user.keyFingerprint) }), st]);
    }
    var b = h('button', { type: 'button', class: 'btn btn-green', text: T.keyLostBtn, onclick: function () {
      busy(b, true);
      P.api('POST', '/api/companies/' + co.id + '/recovery').then(function () { return P.refresh(); }).then(function () { render(); })
        .catch(function (e) { say(st, errText(e), 'error'); busy(b, false); });
    } });
    return h('div', { class: 'cab-note is-warn' }, [h('p', { text: T.keyLost }), b, st]);
  }
  function companyOf(id) { return P.me().companies.filter(function (c) { return c.id === id; })[0]; }
  function render() {
    var co = companyOf(current.company);
    if (!co) return home();
    setQuery({ c: co.id, p: current.view === 'project' ? current.project : '' });
    if (current.view === 'team') return teamView(co);
    if (current.view === 'profile') return profileView(co);
    if (current.view === 'project') return projectView(co, current.project);
    return projectsView(co);
  }

  function newCompanyView(first) {
    var st = status(), n = field(T.companyName, { type: 'text', autocomplete: 'organization', maxlength: 160 }), ed = field(T.edrpou + ' ' + T.optional, { type: 'text', inputmode: 'numeric', maxlength: 10, pattern: '[0-9]{8,10}' });
    var b = h('button', { type: 'submit', class: 'btn btn-green', text: T.createCompany });
    var kids = [h('p', { class: 'cab-lead', text: T.newCompanyText }), form([n, ed, h('div', { class: 'cab-actions' }, [b, first ? null : h('button', { type: 'button', class: 'btn btn-outline', text: T.cancel, onclick: render })]), st], function () {
      busy(b, true);
      P.createCompany(n.input.value.trim(), ed.input.value.trim()).then(function (c) { current.company = c.id; current.view = 'projects'; render(); })
        .catch(function (e) { say(st, errText(e), 'error'); busy(b, false); });
    })];
    show(h('div', { class: 'cab-shell' }, [first ? h('p', { class: 'cab-over', text: T.hello(P.me().user.fullName) }) : null, card(T.newCompanyTitle, kids), first ? h('button', { type: 'button', class: 'cab-link', text: T.signOut, onclick: signOut }) : null]));
  }

  function statusPill(s) { return h('span', { class: 'cab-pill is-' + s, text: T.status[s] || s }); }
  function projectsView(co) {
    var list = h('div', { class: 'cab-list', 'aria-busy': 'true' });
    var canEdit = co.role !== 'viewer';
    var formBox = h('div', {});
    var addBtn = canEdit ? h('button', { type: 'button', class: 'btn btn-green', text: T.newProject, onclick: function () { addBtn.hidden = true; formBox.appendChild(newProjectForm(co, function () { addBtn.hidden = false; formBox.textContent = ''; })); } }) : null;
    show(shell(co, h('section', { class: 'cab-section' }, [h('div', { class: 'cab-section-head' }, [h('h2', { class: 'cab-h2', text: T.projects }), addBtn]), formBox, list])));
    P.api('GET', '/api/companies/' + co.id + '/projects').then(function (r) {
      list.removeAttribute('aria-busy');
      if (!r.projects.length) { list.appendChild(h('p', { class: 'cab-empty', text: T.noProjects })); return; }
      var ul = h('ul', { class: 'cab-projects' });
      r.projects.forEach(function (p) {
        ul.appendChild(h('li', {}, [h('button', { type: 'button', class: 'cab-project', onclick: function () { current.view = 'project'; current.project = p.id; render(); } }, [
          h('span', { class: 'cab-project-title', text: p.title }),
          h('span', { class: 'cab-project-meta', text: [p.period, T.updated + ' ' + date(p.updatedAt)].filter(Boolean).join(' · ') }),
          statusPill(p.status)
        ])]));
      });
      list.appendChild(ul);
    }).catch(function (e) { list.removeAttribute('aria-busy'); list.appendChild(h('p', { class: 'cab-status is-error', text: errText(e) })); });
  }
  function newProjectForm(co, done) {
    var st = status(), t = field(T.projectTitle, { type: 'text', maxlength: 160, placeholder: T.projectTitlePh }), pr = field(T.period, { type: 'text', maxlength: 60, placeholder: T.periodPh });
    var b = h('button', { type: 'submit', class: 'btn btn-green', text: T.create });
    var f = form([h('div', { class: 'cab-row' }, [t, pr]), h('div', { class: 'cab-actions' }, [b, h('button', { type: 'button', class: 'btn btn-outline', text: T.cancel, onclick: done })]), st], function () {
      busy(b, true);
      P.api('POST', '/api/companies/' + co.id + '/projects', { title: t.input.value.trim(), period: pr.input.value.trim() }).then(function (r) {
        current.view = 'project'; current.project = r.project.id; render();
      }).catch(function (e) { say(st, errText(e), 'error'); busy(b, false); });
    });
    f.classList.add('cab-inline-form');
    setTimeout(function () { t.input.focus(); }, 0);
    return f;
  }

  function projectView(co, id) {
    var box = h('div', { 'aria-busy': 'true' });
    show(shell(co, h('section', { class: 'cab-section' }, [h('button', { type: 'button', class: 'cab-link', text: T.allProjects, onclick: function () { current.view = 'projects'; render(); } }), box])));
    P.api('GET', '/api/projects/' + id).then(function (r) {
      box.removeAttribute('aria-busy');
      var p = r.project, docs = r.documents, canEdit = p.role !== 'viewer';
      var draft = docs.filter(function (d) { return d.kind === 'draft'; })[0];
      var result = docs.filter(function (d) { return d.kind === 'result'; })[0];
      // progress
      var idx = { draft: 0, submitted: 1, in_progress: 2, review: 2, released: 3, closed: 3 }[p.status];
      var steps = h('ol', { class: 'cab-steps' }, T.steps.map(function (s, i) { return h('li', { class: i < idx ? 'is-done' : i === idx ? 'is-current' : '', 'aria-current': i === idx ? 'step' : null, text: s }); }));
      // next action
      var actions = [];
      var toolUrl = TOOL + '?project=' + encodeURIComponent(p.id);
      if (p.status === 'released' && result) {
        var st = status();
        actions.push(h('button', { type: 'button', class: 'btn btn-green', text: T.downloadResult, onclick: function () {
          P.download(result.id).then(function (txt) { P.saveFile(result.filename || 'FTH-results.fthres', txt); }).catch(function (e) { say(st, errText(e), 'error'); });
        } }));
        actions.push(h('a', { class: 'btn btn-outline', href: TOOL + '#fthpResults', text: T.openResults }));
        actions.push(st);
      }
      if (canEdit && p.status !== 'closed' && co.keyState === 'ok') actions.push(h('a', { class: p.status === 'draft' ? 'btn btn-green' : 'btn btn-outline', href: toolUrl, text: draft ? T.continueTool : T.openTool }));
      var head = h('div', { class: 'cab-project-head' }, [h('div', {}, [h('h2', { class: 'cab-h2', text: p.title }), h('p', { class: 'cab-muted', text: [p.period, T.updated + ' ' + date(p.updatedAt)].filter(Boolean).join(' · ') })]), statusPill(p.status)]);
      var next = h('div', { class: 'cab-next' }, [h('p', { text: T.next[p.status] })].concat([h('div', { class: 'cab-actions' }, actions)]));
      // files
      var files = docs.length ? h('ul', { class: 'cab-files' }, docs.map(function (d) {
        return h('li', {}, [h('span', { text: T.kinds[d.kind] || d.kind }), h('span', { class: 'cab-muted', text: dateTime(d.created_at) })]);
      })) : h('p', { class: 'cab-empty', text: T.noFiles });
      var hist = h('ul', { class: 'cab-history' }, r.events.map(function (e) {
        var label = T.events[e.kind] || e.kind;
        if (e.kind === 'status' && e.data && e.data.status) label += ': ' + (T.status[e.data.status] || e.data.status);
        return h('li', {}, [h('span', { text: label }), h('span', { class: 'cab-muted', text: dateTime(e.at) + (e.actor ? ' · ' + e.actor : '') })]);
      }));
      var del = null;
      if (p.role === 'owner' && p.status === 'draft') {
        var dst = status();
        del = h('div', {}, [h('button', { type: 'button', class: 'cab-link is-danger', text: T.deleteProject, onclick: function () {
          if (!window.confirm(T.confirmDelete)) return;
          P.api('DELETE', '/api/projects/' + p.id).then(function () { current.view = 'projects'; render(); }).catch(function (e) { say(dst, errText(e), 'error'); });
        } }), dst]);
      }
      box.appendChild(h('div', {}, [head, steps, next, h('div', { class: 'cab-cols' }, [h('div', {}, [h('h3', { class: 'cab-h3', text: T.files }), files]), h('div', {}, [h('h3', { class: 'cab-h3', text: T.history }), hist])]), del]));
    }).catch(function (e) { box.removeAttribute('aria-busy'); box.appendChild(h('p', { class: 'cab-status is-error', text: errText(e) })); });
  }

  function teamView(co) {
    var box = h('div', { 'aria-busy': 'true' });
    show(shell(co, h('section', { class: 'cab-section' }, [h('h2', { class: 'cab-h2', text: T.members }), h('p', { class: 'cab-muted', text: T.roleHelp }), box])));
    var me = P.me();
    P.api('GET', '/api/companies/' + co.id).then(function (r) {
      var owner = r.company.role === 'owner';
      // hand the company key to members who just joined (owner's browser, automatic)
      var granting = owner && co.keyState === 'ok' ? P.grantPending(co.id, r.members).catch(function () { return 0; }) : Promise.resolve(0);
      return granting.then(function (n) { return n ? P.api('GET', '/api/companies/' + co.id) : r; });
    }).then(function (r) {
      box.removeAttribute('aria-busy');
      var owner = r.company.role === 'owner', st = status();
      var ul = h('ul', { class: 'cab-members' });
      r.members.forEach(function (m) {
        var self = m.id === me.user.id;
        var info = h('div', {}, [h('strong', { text: (m.fullName || m.email) + (self ? ' (' + T.you + ')' : '') }), h('span', { class: 'cab-muted', text: m.email + (m.position ? ' · ' + m.position : '') }),
          m.keyState === 'none' ? h('span', { class: 'cab-muted', text: T.keyPendingMember }) : m.keyState === 'lost' ? h('span', { class: 'cab-muted', text: T.keyLostMember }) : null]);
        var ctl;
        if (owner && !self) {
          var sel = select(T.role.owner, T.role, m.role); sel.classList.add('cab-compact');
          sel.input.setAttribute('aria-label', (m.fullName || m.email));
          sel.input.addEventListener('change', function () {
            P.api('PATCH', '/api/companies/' + co.id + '/members/' + m.id, { role: sel.input.value }).then(function () { say(st, T.saved, 'ok'); }).catch(function (e) { say(st, errText(e), 'error'); sel.input.value = m.role; });
          });
          ctl = h('div', { class: 'cab-member-ctl' }, [sel.input, h('button', { type: 'button', class: 'cab-link is-danger', text: T.remove, onclick: function () {
            if (!window.confirm(T.confirmRemove(m.fullName || m.email))) return;
            P.api('DELETE', '/api/companies/' + co.id + '/members/' + m.id).then(function () { teamView(co); }).catch(function (e) { say(st, errText(e), 'error'); });
          } })]);
        } else {
          ctl = h('div', { class: 'cab-member-ctl' }, [h('span', { class: 'cab-pill', text: T.role[m.role] }), self ? h('button', { type: 'button', class: 'cab-link', text: T.leave, onclick: function () {
            if (!window.confirm(T.leave + '?')) return;
            P.api('DELETE', '/api/companies/' + co.id + '/members/' + m.id).then(function () { current.company = null; return P.refresh(); }).then(home).catch(function (e) { say(st, errText(e), 'error'); });
          } }) : null]);
        }
        ul.appendChild(h('li', {}, [info, ctl]));
      });
      var kids = [ul, st];
      if (owner) {
        if (r.invitations.length) {
          kids.push(h('h3', { class: 'cab-h3', text: T.pendingInv }));
          kids.push(h('ul', { class: 'cab-members' }, r.invitations.map(function (i) {
            return h('li', {}, [h('div', {}, [h('strong', { text: i.email }), h('span', { class: 'cab-muted', text: T.role[i.role] + ' · ' + date(i.expiresAt) })]),
              h('button', { type: 'button', class: 'cab-link is-danger', text: T.revoke, onclick: function () { P.api('DELETE', '/api/companies/' + co.id + '/invitations/' + i.id).then(function () { teamView(co); }); } })]);
          })));
        }
        var ist = status(), em = field(T.email, { type: 'email', autocomplete: 'off' }), role = select(T.roleLabel, T.role, 'editor');
        var ib = h('button', { type: 'submit', class: 'btn btn-green', text: T.invite });
        kids.push(card(T.inviteTitle, [form([h('div', { class: 'cab-row' }, [em, role]), ib, ist], function () {
          busy(ib, true);
          var addr = em.input.value.trim();
          P.api('POST', '/api/companies/' + co.id + '/invitations', { email: addr, role: role.input.value, lang: LANG }).then(function () { notice = { text: T.inviteSent(addr), kind: 'ok' }; teamView(co); })
            .catch(function (e) { say(ist, errText(e), 'error'); busy(ib, false); });
        })], 'cab-card-flat'));
      }
      kids.forEach(function (k) { box.appendChild(k); });
    }).catch(function (e) { box.removeAttribute('aria-busy'); box.appendChild(h('p', { class: 'cab-status is-error', text: errText(e) })); });
  }

  function profileView(co) {
    var me = P.me(), u = me.user, st = status();
    var n = field(T.fullName, { type: 'text', autocomplete: 'name', maxlength: 120, value: u.fullName });
    var pos = field(T.position, { type: 'text', autocomplete: 'organization-title', maxlength: 120, value: u.position });
    var ph = field(T.phone, { type: 'tel', autocomplete: 'tel', maxlength: 40, value: u.phone });
    var lg = select(T.language, { uk: 'Українська', en: 'English' }, u.lang);
    var b = h('button', { type: 'submit', class: 'btn btn-green', text: T.save });
    var prof = card(T.profileTitle, [h('p', { class: 'cab-muted', text: u.email }), form([n, h('div', { class: 'cab-row' }, [pos, ph]), lg, b, st], function () {
      busy(b, true);
      P.api('PATCH', '/api/me', { fullName: n.input.value.trim(), position: pos.input.value.trim(), phone: ph.input.value.trim(), lang: lg.input.value })
        .then(function () { return P.refresh(); }).then(function () { say(st, T.saved, 'ok'); }).catch(function (e) { say(st, errText(e), 'error'); }).then(function () { busy(b, false); });
    })]);
    var pst = status(), c0 = field(T.currentPw, { type: 'password', autocomplete: 'current-password' });
    var p1 = field(T.passwordNew, { type: 'password', autocomplete: 'new-password', minlength: 10 }, T.pwHint), p2 = field(T.passwordAgain, { type: 'password', autocomplete: 'new-password' });
    var pb = h('button', { type: 'submit', class: 'btn btn-outline', text: T.changePw });
    var sec = card(T.security, [
      h('div', { class: 'cab-fp' }, [h('span', { class: 'cab-label', text: T.keyFp }), h('code', { class: 'cab-mono', text: u.keyFingerprint || '—' }), h('small', { class: 'cab-hint', text: T.keyFpHelp })]),
      form([c0, h('div', { class: 'cab-row' }, [p1, p2]), pb, pst], function () {
        if (p1.input.value.length < 10) return say(pst, T.err.weakPassword, 'error');
        if (p1.input.value !== p2.input.value) return say(pst, T.err.mismatch, 'error');
        busy(pb, true);
        P.changePassword(c0.input.value, p1.input.value).then(function () { [c0, p1, p2].forEach(function (f) { f.input.value = ''; }); say(pst, T.pwChanged, 'ok'); })
          .catch(function (e) { say(pst, errText(e), 'error'); }).then(function () { busy(pb, false); });
      })
    ]);
    show(shell(co, h('div', { class: 'cab-cols' }, [prof, sec])));
  }

  /* ---------- start ---------- */
  function start() {
    var first = Promise.resolve();
    if (hash && hash[1] === 'verify') {
      first = P.api('POST', '/api/auth/verify', { token: hash[2] }).then(function (r) { return P.signOut().then(function () { return { msg: T.verified, email: r.user.email }; }); })
        .catch(function (e) { return { msg: null, err: errText(e) }; });
    } else if (hash && hash[1] === 'reset') {
      return resetView(hash[2]);
    } else if (hash && hash[1] === 'invite') {
      first = P.api('POST', '/api/invitations/preview', { token: hash[2] }).then(function (r) { pendingInvite = { token: hash[2], company: r.company, role: r.role, email: r.email }; })
        .catch(function (e) { notice = { text: errText(e), kind: 'error' }; });
    }
    first.then(function (out) {
      return P.session().then(function (me) {
        if (!me) {
          if (out && out.err) { authView('signin'); root.querySelector('.cab-card').insertBefore(h('p', { class: 'cab-note is-error', text: out.err }), root.querySelector('.cab-tabs')); return; }
          return authView(pendingInvite ? 'register' : 'signin', out && out.msg || (notice && notice.text), out && out.email);
        }
        if (!me.unlocked) return unlockView(me);
        return afterSignIn();
      });
    }).catch(function (e) {
      root.textContent = ''; root.appendChild(h('p', { class: 'cab-status is-error', text: errText(e) }));
    });
  }
  start();
})();
