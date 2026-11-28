/* Firebase との通信をまとめたファイルです。画面側(app.js)は、ここの Backend だけを使います。 */
(function () {
  "use strict";
  var cfg = window.FIREBASE_CONFIG || {};
  var EMAIL_DOMAIN = "rugby-log.example.com";
  var toEmail = function (id) { return id + "@" + EMAIL_DOMAIN; };
  var auth = null, fs = null;

  var configured = !!cfg.apiKey && cfg.apiKey.indexOf("YOUR_") !== 0 && !!cfg.projectId && cfg.projectId.indexOf("YOUR_") !== 0;
  var status = !configured ? "noconfig" : (typeof firebase === "undefined" ? "nosdk" : "ok");

  var B = {
    status: status,
    onWriteError: null,
    onAuth: function (cb) { auth.onAuthStateChanged(function (u) { cb(u ? { uid: u.uid } : null); }); },
    loginId: function () {
      var u = auth && auth.currentUser;
      return u && u.email ? u.email.split("@")[0] : "";
    },
    login: function (id, password) { return auth.signInWithEmailAndPassword(toEmail(id), password); },
    logout: function () { return auth.signOut(); },
    /* 新規登録: アカウントを作ってから、自分のデータを作る。合言葉が違えば作ったアカウントを消す */
    register: function (o) {
      return auth.createUserWithEmailAndPassword(toEmail(o.id), o.password).then(function (cred) {
        return fs.doc("logs/" + cred.user.uid).set(o.doc).catch(function (e) {
          return cred.user["delete"]().catch(function () {}).then(function () { throw e; });
        });
      });
    },
    create: function (uid, doc) { return fs.doc("logs/" + uid).set(doc); },
    subscribe: function (cb, errCb) {
      return fs.collection("logs").onSnapshot(function (snap) {
        cb({ docs: snap.docs.map(function (d) { return { id: d.id, exists: true, data: function () { return d.data(); } }; }) });
      }, errCb);
    },
    /* patch の days / att は「日付ごと」に上書きする(他の日は消さない) */
    update: function (uid, patch) {
      var args = [];
      Object.keys(patch).forEach(function (k) {
        var v = JSON.parse(JSON.stringify(patch[k]));
        if ((k === "days" || k === "att") && v && typeof v === "object" && !Array.isArray(v)) {
          Object.keys(v).forEach(function (d) { args.push(new firebase.firestore.FieldPath(k, d), v[d]); });
        } else { args.push(k, v); }
      });
      if (!args.length) return Promise.resolve();
      var ref = fs.doc("logs/" + uid);
      /* 圏外でも止まらないよう、サーバーの返事は待たない(端末に保存され、電波が戻ると送られる) */
      ref.update.apply(ref, args).catch(function (e) { if (B.onWriteError) B.onWriteError(e); });
      return Promise.resolve();
    }
  };

  if (status === "ok") {
    firebase.initializeApp(cfg);
    auth = firebase.auth();
    fs = firebase.firestore();
    try { fs.settings({ experimentalAutoDetectLongPolling: true, merge: true }); } catch (e) {}
    try { fs.enablePersistence({ synchronizeTabs: true })["catch"](function () {}); } catch (e) {}
  }
  window.Backend = B;
})();
