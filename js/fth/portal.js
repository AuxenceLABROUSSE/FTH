/* FTH client area: API calls (/api/) and the signed-in user's keys.

   The private key of the user is kept as a NON-EXTRACTABLE CryptoKey in IndexedDB for the time of
   the session: pages of the client area (cabinet, tool opened from a project, workspace link) can use it
   without asking the password again, but no script can read its bytes. It is deleted at sign-out.
   Company keys stay in memory only. Needs js/fth/vault.js, js/fth/account.js, data/fth-keys.js. */
(function (root) {
  'use strict';
  var A = root.FTHAccount;
  var DB = 'fth-portal', STORE = 'keys';
  var me = null, companyKeys = {};

  function ApiError(status, body) { this.status = status; this.code = (body && body.error) || 'server'; this.field = body && body.field; this.message = this.code; }
  ApiError.prototype = Object.create(Error.prototype);

  function api(method, path, body) {
    var opt = { method: method, credentials: 'same-origin', headers: { Accept: 'application/json' } };
    if (method !== 'GET') { opt.headers['Content-Type'] = 'application/json'; opt.headers['X-FTH'] = '1'; opt.body = JSON.stringify(body || {}); }
    return fetch(path, opt).then(function (res) {
      var type = res.headers.get('content-type') || '';
      var parse = /json/.test(type) ? res.json() : res.text().then(function (t) { try { return JSON.parse(t); } catch (e) { return { error: res.status === 502 ? 'unavailable' : 'server' }; } });
      return parse.then(function (data) {
        if (!res.ok) { if (res.status === 401) me = null; throw new ApiError(res.status, data); }
        return data;
      });
    }, function () { throw new ApiError(0, { error: 'offline' }); });
  }

  /* ---------- key store (IndexedDB, non-extractable keys only) ---------- */
  function idb() {
    return new Promise(function (resolve, reject) {
      if (!root.indexedDB) return reject(new Error('noIdb'));
      var r = root.indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(STORE); };
      r.onsuccess = function () { resolve(r.result); };
      r.onerror = function () { reject(r.error); };
    });
  }
  function idbDo(mode, fn) {
    return idb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var t = db.transaction(STORE, mode), st = t.objectStore(STORE), out = fn(st);
        t.oncomplete = function () { db.close(); resolve(out && out.result); };
        t.onerror = function () { db.close(); reject(t.error); };
      });
    });
  }
  var memKey = null;   // fallback when IndexedDB is unavailable (private mode): this page only
  function saveKey(userId, fp, privateKey) {
    memKey = { userId: userId, fp: fp, key: privateKey };
    return idbDo('readwrite', function (st) { return st.put({ userId: userId, fp: fp, key: privateKey }, 'user'); }).catch(function () {});
  }
  function loadKey() {
    if (memKey) return Promise.resolve(memKey);
    return idbDo('readonly', function (st) { return st.get('user'); }).catch(function () { return null; });
  }
  function clearKeys() {
    memKey = null; companyKeys = {};
    return idbDo('readwrite', function (st) { return st.clear(); }).catch(function () {});
  }

  /* ---------- session ---------- */
  function refresh() {
    return api('GET', '/api/me').then(function (d) { me = d; return d; });
  }
  /* -> me, or null when signed out. me.unlocked tells whether the user key is available on this device. */
  function session() {
    return refresh().then(function (d) {
      if (!d.keys) { d.unlocked = !d.user.staffRole ? false : true; return d; }
      return loadKey().then(function (k) {
        d.unlocked = !!(k && k.userId === d.user.id && k.fp === d.keys.fingerprint);
        return d;
      });
    }).catch(function (e) { if (e.status === 401) return null; throw e; });
  }
  function unlockWith(d, encKey) {
    if (!d.keys) return Promise.resolve(d);
    return A.openUserKey(d.keys.privateWrapped, encKey).then(function (k) {
      return saveKey(d.user.id, d.keys.fingerprint, k);
    }).then(function () { d.unlocked = true; me = d; return d; });
  }
  function signIn(email, password) {
    return A.deriveLogin(email, password).then(function (der) {
      return api('POST', '/api/auth/login', { email: email, authKey: der.authKey }).then(function () {
        return refresh();
      }).then(function (d) { return unlockWith(d, der.encKey); });
    });
  }
  /* Signed in (cookie) but the key is not on this device: ask the password again. */
  function unlock(password) {
    return refresh().then(function (d) {
      return A.deriveLogin(d.user.email, password).then(function (der) {
        return unlockWith(d, der.encKey).catch(function () { throw new ApiError(400, { error: 'badPassword' }); });
      });
    });
  }
  function register(email, password, fullName, lang) {
    return A.deriveLogin(email, password).then(function (der) {
      return A.newUserKey(der.encKey).then(function (k) {
        return api('POST', '/api/auth/register', { email: email, authKey: der.authKey, fullName: fullName, lang: lang, userKey: { publicKey: k.publicKey, privateWrapped: k.privateWrapped } });
      });
    });
  }
  function resetPassword(token, email, password) {
    return A.deriveLogin(email, password).then(function (der) {
      return A.newUserKey(der.encKey).then(function (k) {
        return api('POST', '/api/auth/reset', { token: token, email: email, authKey: der.authKey, userKey: { publicKey: k.publicKey, privateWrapped: k.privateWrapped } });
      });
    });
  }
  function changePassword(current, next) {
    var email = me.user.email;
    return Promise.all([A.deriveLogin(email, current), A.deriveLogin(email, next)]).then(function (r) {
      var wrapped = me.keys ? A.rewrapUserKey(me.keys.privateWrapped, r[0].encKey, r[1].encKey).catch(function () { throw new ApiError(400, { error: 'badCurrentPassword' }); }) : Promise.resolve(undefined);
      return wrapped.then(function (w) {
        return api('POST', '/api/me/password', { currentAuthKey: r[0].authKey, authKey: r[1].authKey, privateWrapped: w });
      });
    }).then(function () { return refresh(); });
  }
  function signOut() {
    return api('POST', '/api/auth/logout').catch(function () {}).then(clearKeys).then(function () { me = null; });
  }

  /* ---------- companies and their keys ---------- */
  function privateKey() {
    return loadKey().then(function (k) { if (!k || !me || k.userId !== me.user.id) throw new ApiError(0, { error: 'locked' }); return k.key; });
  }
  function companyKey(companyId) {
    if (companyKeys[companyId]) return Promise.resolve(companyKeys[companyId]);
    var co = me && me.companies.filter(function (c) { return c.id === companyId; })[0];
    if (!co || co.keyState !== 'ok' || !co.wrapped) return Promise.reject(new ApiError(0, { error: co && co.keyState === 'lost' ? 'keyLost' : 'keyPending' }));
    return privateKey().then(function (pk) { return A.unwrapForUser(co.wrapped, pk, companyId); }).then(function (raw) { companyKeys[companyId] = raw; return raw; });
  }
  function createCompany(name, edrpou) {
    var id = root.crypto.randomUUID();
    return A.newCompanyKey(me.keys.publicKey, id, root.FTH_KEYS).then(function (ck) {
      companyKeys[id] = ck.raw;
      return api('POST', '/api/companies', { id: id, name: name, edrpou: edrpou || '', memberWrap: ck.memberWrap, escrow: ck.escrow });
    }).then(function (r) { return refresh().then(function () { return r.company; }); });
  }
  /* Owners hand the company key to members who never had it (accepted invitations). Members who lost
     it after a password reset are NOT served here: that recovery goes through FTH only. */
  function grantPending(companyId, members) {
    var todo = members.filter(function (m) { return m.keyState === 'none' && m.publicKey; });
    if (!todo.length) return Promise.resolve(0);
    return companyKey(companyId).then(function (raw) {
      return todo.reduce(function (p, m) {
        return p.then(function () { return A.wrapForUser(raw, m.publicKey, companyId); })
          .then(function (w) { return api('POST', '/api/companies/' + companyId + '/keys', { userId: m.id, wrapped: w }); });
      }, Promise.resolve());
    }).then(function () { return todo.length; });
  }

  /* ---------- project files ---------- */
  function saveDraft(projectId, companyId, snapshot) {
    return companyKey(companyId).then(function (raw) { return A.sealDraft(snapshot, raw, projectId); })
      .then(function (env) { return api('POST', '/api/projects/' + projectId + '/documents', { kind: 'draft', filename: 'draft.json', envelope: env }); });
  }
  function download(docId) {
    return fetch('/api/documents/' + docId, { credentials: 'same-origin' }).then(function (res) {
      if (!res.ok) return res.json().catch(function () { return {}; }).then(function (b) { throw new ApiError(res.status, b); });
      return res.text();
    });
  }
  function loadDraft(projectId, companyId, docId) {
    return Promise.all([companyKey(companyId), download(docId)]).then(function (r) { return A.openDraft(JSON.parse(r[1]), r[0], projectId); });
  }
  function saveFile(name, text) {
    var url = URL.createObjectURL(new Blob([text], { type: 'application/json' })), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1000);
  }

  root.FTHPortal = {
    ApiError: ApiError, api: api, session: session, me: function () { return me; }, refresh: refresh,
    signIn: signIn, unlock: unlock, register: register, resetPassword: resetPassword, changePassword: changePassword, signOut: signOut,
    createCompany: createCompany, companyKey: companyKey, grantPending: grantPending,
    saveDraft: saveDraft, loadDraft: loadDraft, download: download, saveFile: saveFile
  };
})(window);
