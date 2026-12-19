// Data layer. Two modes:
//  - Demo: placeholder Firebase config -> everything in localStorage (one phone).
//  - Live: real config -> Firebase Realtime Database + Google Auth, live sync.
// Both expose the same API and emit the same state shape:
//   { baseline: [{id, name}], week: [{id, name, qty, done, addedBy, ts}] }
(function () {
  'use strict';
  var Logic = window.GroceryLogic;
  var cfg = window.FIREBASE_CONFIG || {};
  var isLive = cfg.apiKey && cfg.apiKey.indexOf('YOUR_') !== 0;

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
  }
  function seedBaseline() {
    return Logic.DEFAULT_BASELINE.map(function (name) {
      return { id: uid() + Logic.itemKey(name).replace(/\s/g, ''), name: name };
    });
  }

  // ── Demo store (localStorage) ──────────────────────────────────────────────
  function DemoStore() {
    this.mode = 'demo';
    this.user = { displayName: 'You', email: null };
    var raw = null;
    try { raw = localStorage.getItem('family-groceries-v1'); } catch (e) {}
    this.state = raw ? JSON.parse(raw) : { baseline: seedBaseline(), week: [] };
    this._save();
  }
  DemoStore.prototype._save = function () {
    try { localStorage.setItem('family-groceries-v1', JSON.stringify(this.state)); } catch (e) {}
    if (this.onState) this.onState(this.state);
  };
  DemoStore.prototype.init = function (onState) {
    this.onState = onState;
    onState(this.state);
    return Promise.resolve(this.user);
  };
  DemoStore.prototype.addWeekItem = function (item) {
    this.state.week.push(item); this._save();
  };
  DemoStore.prototype.updateWeekItem = function (id, patch) {
    var it = this.state.week.find(function (x) { return x.id === id; });
    if (it) Object.assign(it, patch);
    this._save();
  };
  DemoStore.prototype.removeWeekItem = function (id) {
    this.state.week = this.state.week.filter(function (x) { return x.id !== id; });
    this._save();
  };
  DemoStore.prototype.addBaselineItem = function (item) {
    this.state.baseline.push(item); this._save();
  };
  DemoStore.prototype.removeBaselineItem = function (id) {
    this.state.baseline = this.state.baseline.filter(function (x) { return x.id !== id; });
    this._save();
  };
  DemoStore.prototype.addExpense = function () {};
  DemoStore.prototype.removeExpense = function () {};
  DemoStore.prototype.resetWeek = function () {
    this.state.week = []; this._save();
  };

  // ── Live store (Firebase) ──────────────────────────────────────────────────
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  var SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
  function LiveStore() {
    this.mode = 'live';
    this.user = null;
    this.state = { baseline: [], week: [], expenses: [] };
  }
  LiveStore.prototype.init = function (onState, onAuth) {
    var self = this;
    this.onState = onState;
    return loadScript(SDK + 'firebase-app-compat.js')
      .then(function () { return loadScript(SDK + 'firebase-auth-compat.js'); })
      .then(function () { return loadScript(SDK + 'firebase-database-compat.js'); })
      .then(function () {
        firebase.initializeApp(cfg);
        self.db = firebase.database();
        firebase.auth().onAuthStateChanged(function (user) {
          self.user = user
            ? { displayName: user.displayName || user.email, email: user.email }
            : null;
          if (onAuth) onAuth(self.user);
          if (user) self._listen();
          else {
            if (self.db) { self.db.ref('baseline').off(); self.db.ref('week').off(); self.db.ref('expenses').off(); }
            self._listening = false;
            self.state = { baseline: seedBaseline(), week: [], expenses: [] }; onState(self.state);
          }
        });
      });
  };
  LiveStore.prototype._listen = function () {
    if (this._listening) return;
    this._listening = true;
    var self = this;
    ['baseline', 'week', 'expenses'].forEach(function (node) {
      self.db.ref(node).on('value', function (snap) {
        var val = snap.val() || {};
        self.state[node] = Object.keys(val).map(function (id) {
          return Object.assign({ id: id }, val[id]);
        }).sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
        self.onState(self.state);
      });
    });
  };
  LiveStore.prototype.signIn = function () {
    var provider = new firebase.auth.GoogleAuthProvider();
    return firebase.auth().signInWithPopup(provider)
      .catch(function () { return firebase.auth().signInWithRedirect(provider); });
  };
  LiveStore.prototype.signOut = function () { return firebase.auth().signOut(); };
  LiveStore.prototype.addWeekItem = function (item) {
    var copy = Object.assign({}, item); delete copy.id;
    return this.db.ref('week/' + item.id).set(copy);
  };
  LiveStore.prototype.updateWeekItem = function (id, patch) {
    return this.db.ref('week/' + id).update(patch);
  };
  LiveStore.prototype.removeWeekItem = function (id) {
    return this.db.ref('week/' + id).remove();
  };
  LiveStore.prototype.addBaselineItem = function (item) {
    if (!this.user) return;
    return this.db.ref('baseline/' + item.id).set({ name: item.name, ts: Date.now() });
  };
  LiveStore.prototype.removeBaselineItem = function (id) {
    if (!this.user) return;
    return this.db.ref('baseline/' + id).remove();
  };
  LiveStore.prototype.addExpense = function (item) {
    var copy = Object.assign({}, item); delete copy.id;
    return this.db.ref('expenses/' + item.id).set(copy);
  };
  LiveStore.prototype.removeExpense = function (id) {
    return this.db.ref('expenses/' + id).remove();
  };
  LiveStore.prototype.resetWeek = function () {
    return this.db.ref('week').remove();
  };

  window.GroceryStore = isLive ? new LiveStore() : new DemoStore();
  window.GroceryStore.uid = uid;
})();
