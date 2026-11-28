/* FTH account crypto: client area keys (WebCrypto only, no library). Works in browsers and Node >= 20.

   1. Password never leaves the browser.  master = PBKDF2-SHA-256(password, "fthadvisory.com/portal/v1:" + email,
      600 000 iterations). authKey = HKDF(master, "fth-portal auth v1") is what the server receives (and hashes
      with argon2id); encKey = HKDF(master, "fth-portal enc v1") stays in the browser.
   2. User key pair (ECDH P-384). The private key is stored on the server encrypted with encKey (AES-256-GCM).
   3. Company key (AES-256-GCM, one per company) encrypts the drafts. The server keeps it only wrapped:
        - for each member: ECDH with a one-time key + HKDF + AES-GCM to the member's public key ("fth-wrap");
        - once for FTH: sealed to the FTH public key (FTHVault.sealForFTH, kind "company-key"). After a
          password reset FTH can re-wrap it for the client's new key, from the workspace, after checking who
          the client is. The FTH private key never reaches the web server.
   4. Draft = tool state encrypted with the company key, project id bound as associated data ("fth-draft"). */
(function (root) {
  'use strict';
  var C = root.crypto || globalThis.crypto, subtle = C.subtle;
  var te = new TextEncoder(), td = new TextDecoder();
  var ITER = 600000, EC = { name: 'ECDH', namedCurve: 'P-384' };

  function b64(buf) {
    var bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf), s = '';
    for (var i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function unb64(s) { var bin = atob(s), out = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }
  function b64url(buf) { return b64(buf).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function rand(n) { var b = new Uint8Array(n); C.getRandomValues(b); return b; }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function pubJwk(j) { return { kty: 'EC', crv: j.crv, x: j.x, y: j.y }; }
  var EMPTY = new Uint8Array(0);

  function normEmail(e) { return String(e).trim().toLowerCase(); }

  /* ---------- 1. login ---------- */
  function deriveLogin(email, password) {
    return subtle.importKey('raw', te.encode(String(password).normalize('NFC')), 'PBKDF2', false, ['deriveBits']).then(function (k) {
      return subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('fthadvisory.com/portal/v1:' + normEmail(email)), iterations: ITER }, k, 256);
    }).then(function (master) {
      return subtle.importKey('raw', master, 'HKDF', false, ['deriveBits', 'deriveKey']);
    }).then(function (m) {
      return Promise.all([
        subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: EMPTY, info: te.encode('fth-portal auth v1') }, m, 256),
        subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: EMPTY, info: te.encode('fth-portal enc v1') }, m, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
      ]);
    }).then(function (r) { return { authKey: b64url(r[0]), encKey: r[1] }; });
  }

  /* ---------- 2. user key pair ---------- */
  function fingerprint(pub) {
    return subtle.digest('SHA-256', te.encode(['fth-user', pub.crv, pub.x, pub.y].join('|'))).then(function (h) {
      return hex(h).slice(0, 16).toUpperCase().replace(/(.{4})(?!$)/g, '$1-');
    });
  }
  /* -> {publicKey (JWK), privateWrapped (JSON), fingerprint, privateKey (CryptoKey, non-extractable copy)} */
  function newUserKey(encKey) {
    var pair, jwk;
    return subtle.generateKey(EC, true, ['deriveBits']).then(function (p) {
      pair = p; return subtle.exportKey('jwk', p.privateKey);
    }).then(function (j) {
      jwk = j; var iv = rand(12);
      return subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: te.encode('fth-user-key v1') }, encKey, te.encode(JSON.stringify(j))).then(function (ct) {
        return { format: 'fth-userkey', v: 1, iv: b64(iv), ct: b64(ct) };
      });
    }).then(function (wrapped) {
      return Promise.all([fingerprint(pubJwk(jwk)), subtle.importKey('jwk', jwk, EC, false, ['deriveBits'])]).then(function (r) {
        return { publicKey: pubJwk(jwk), privateWrapped: wrapped, fingerprint: r[0], privateKey: r[1] };
      });
    });
  }
  function openUserKey(wrapped, encKey) {
    return subtle.decrypt({ name: 'AES-GCM', iv: unb64(wrapped.iv), additionalData: te.encode('fth-user-key v1') }, encKey, unb64(wrapped.ct))
      .catch(function () { throw new Error('userKeyLocked'); })
      .then(function (pt) { return subtle.importKey('jwk', JSON.parse(td.decode(pt)), EC, false, ['deriveBits']); });
  }
  /* Same private key under a new password (password change while signed in: nothing is lost). */
  function rewrapUserKey(wrapped, oldEncKey, newEncKey) {
    return subtle.decrypt({ name: 'AES-GCM', iv: unb64(wrapped.iv), additionalData: te.encode('fth-user-key v1') }, oldEncKey, unb64(wrapped.ct)).then(function (pt) {
      var iv = rand(12);
      return subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: te.encode('fth-user-key v1') }, newEncKey, pt).then(function (ct) {
        return { format: 'fth-userkey', v: 1, iv: b64(iv), ct: b64(ct) };
      });
    });
  }

  /* ---------- 3. company key ---------- */
  function wrapKey(shared, salt, companyId, usage) {
    return subtle.importKey('raw', shared, 'HKDF', false, ['deriveKey']).then(function (k) {
      return subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: salt, info: te.encode('fth-portal company-key v1|' + companyId) }, k, { name: 'AES-GCM', length: 256 }, false, usage);
    });
  }
  /* raw company key (Uint8Array 32) -> envelope readable only with the member's private key */
  function wrapForUser(raw, userPub, companyId) {
    var eph, salt = rand(16), iv = rand(12);
    return Promise.all([subtle.importKey('jwk', pubJwk(userPub), EC, false, []), subtle.generateKey(EC, true, ['deriveBits'])]).then(function (r) {
      eph = r[1]; return subtle.deriveBits({ name: 'ECDH', public: r[0] }, eph.privateKey, 384);
    }).then(function (shared) { return wrapKey(shared, salt, companyId, ['encrypt']); })
      .then(function (k) {
        return Promise.all([subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: te.encode(companyId) }, k, raw), subtle.exportKey('jwk', eph.publicKey)]);
      }).then(function (r) {
        return { format: 'fth-wrap', v: 1, alg: 'ECDH-P384+HKDF-SHA256+AES-256-GCM', epk: pubJwk(r[1]), salt: b64(salt), iv: b64(iv), ct: b64(r[0]) };
      });
  }
  function unwrapForUser(env, privateKey, companyId) {
    return subtle.importKey('jwk', env.epk, EC, false, []).then(function (epk) {
      return subtle.deriveBits({ name: 'ECDH', public: epk }, privateKey, 384);
    }).then(function (shared) { return wrapKey(shared, unb64(env.salt), companyId, ['decrypt']); })
      .then(function (k) { return subtle.decrypt({ name: 'AES-GCM', iv: unb64(env.iv), additionalData: te.encode(companyId) }, k, unb64(env.ct)); })
      .catch(function () { throw new Error('companyKeyLocked'); })
      .then(function (raw) { return new Uint8Array(raw); });
  }
  /* New company: key + member wrap + FTH escrow (needs FTHVault and the FTH public keys). */
  function newCompanyKey(userPub, companyId, fthPublic) {
    var raw = rand(32);
    return Promise.all([
      wrapForUser(raw, userPub, companyId),
      root.FTHVault.sealForFTH({ companyId: companyId, key: b64(raw) }, fthPublic, 'company-key', { companyId: companyId })
    ]).then(function (r) { return { raw: raw, memberWrap: r[0], escrow: r[1] }; });
  }
  /* Workspace side: FTH opens the escrow and wraps the key again for the client's new public key. */
  function recoverForUser(escrow, fthKeys, userPub, companyId) {
    return root.FTHVault.openForFTH(escrow, fthKeys, 'company-key').then(function (p) {
      if (p.companyId !== companyId) throw new Error('wrongCompany');
      return wrapForUser(unb64(p.key), userPub, companyId);
    });
  }

  /* ---------- 4. drafts ---------- */
  function draftKey(raw, usage) { return subtle.importKey('raw', raw, 'AES-GCM', false, usage); }
  function sealDraft(state, raw, projectId) {
    var iv = rand(12);
    return draftKey(raw, ['encrypt']).then(function (k) {
      return subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: te.encode('fth-draft v1|' + projectId) }, k, te.encode(JSON.stringify(state)));
    }).then(function (ct) { return { format: 'fth-draft', v: 1, alg: 'AES-256-GCM', iv: b64(iv), ct: b64(ct) }; });
  }
  function openDraft(env, raw, projectId) {
    return draftKey(raw, ['decrypt']).then(function (k) {
      return subtle.decrypt({ name: 'AES-GCM', iv: unb64(env.iv), additionalData: te.encode('fth-draft v1|' + projectId) }, k, unb64(env.ct));
    }).catch(function () { throw new Error('draftLocked'); }).then(function (pt) { return JSON.parse(td.decode(pt)); });
  }

  root.FTHAccount = {
    ITER: ITER, deriveLogin: deriveLogin, fingerprint: fingerprint,
    newUserKey: newUserKey, openUserKey: openUserKey, rewrapUserKey: rewrapUserKey,
    wrapForUser: wrapForUser, unwrapForUser: unwrapForUser, newCompanyKey: newCompanyKey, recoverForUser: recoverForUser,
    sealDraft: sealDraft, openDraft: openDraft
  };
})(typeof window !== 'undefined' ? window : globalThis);
