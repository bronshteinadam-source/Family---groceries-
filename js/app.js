(function () {
  'use strict';
  var Logic = window.GroceryLogic;
  var store = window.GroceryStore;
  var state = { baseline: [], week: [] };
  var editingBaseline = false;

  var $ = function (id) { return document.getElementById(id); };
  var els = {
    badge: $('mode-badge'), footerMode: $('footer-mode'),
    authBar: $('auth-bar'), authStatus: $('auth-status'), authButton: $('auth-button'),
    weekList: $('week-list'), doneList: $('done-list'),
    weekEmpty: $('week-empty'), doneHeading: $('done-heading'),
    baselineList: $('baseline-list'),
    addForm: $('add-form'), addInput: $('add-input'), toast: $('toast'),
    baselineAddForm: $('baseline-add-form'), baselineAddInput: $('baseline-add-input'),
    editBaseline: $('edit-baseline'), resetWeek: $('reset-week')
  };

  function myName() {
    return (store.user && store.user.displayName) || 'You';
  }
  function toast(msg) {
    els.toast.textContent = msg;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { els.toast.textContent = ''; }, 2600);
  }
  function flashItem(id) {
    var li = document.querySelector('[data-week-id="' + id + '"]');
    if (!li) return;
    li.classList.remove('flash');
    void li.offsetWidth; // restart animation
    li.classList.add('flash');
    li.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // Add to this week unless a duplicate (any language/casing) already exists.
  function addToWeek(name) {
    var clean = String(name || '').trim().replace(/\s+/g, ' ');
    if (!clean) return false;
    var dup = Logic.findDuplicate(state.week, clean);
    if (dup) {
      toast('Already on the list: ' + dup.name);
      flashItem(dup.id);
      return false;
    }
    store.addWeekItem({
      id: store.uid(), name: clean, qty: 1, done: false,
      addedBy: myName(), ts: Date.now()
    });
    return true;
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function renderWeekItem(item) {
    var li = el('li', item.done ? 'bought' : '');
    li.dataset.weekId = item.id;

    var check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = !!item.done;
    check.setAttribute('aria-label', 'Bought: ' + item.name);
    check.addEventListener('change', function () {
      store.updateWeekItem(item.id, { done: check.checked });
    });
    li.appendChild(check);

    var name = el('span', 'item-name', item.name);
    name.dir = 'auto';
    li.appendChild(name);

    if (item.addedBy && item.addedBy !== myName()) {
      li.appendChild(el('span', 'added-by', item.addedBy.split(' ')[0]));
    }

    var qty = el('span', 'qty');
    var minus = el('button', '', '−');
    minus.type = 'button'; minus.setAttribute('aria-label', 'One less');
    minus.addEventListener('click', function () {
      if (item.qty > 1) store.updateWeekItem(item.id, { qty: item.qty - 1 });
    });
    var plus = el('button', '', '+');
    plus.type = 'button'; plus.setAttribute('aria-label', 'One more');
    plus.addEventListener('click', function () {
      store.updateWeekItem(item.id, { qty: Math.min(99, (item.qty || 1) + 1) });
    });
    qty.appendChild(minus);
    qty.appendChild(el('span', 'qty-value', '×' + (item.qty || 1)));
    qty.appendChild(plus);
    li.appendChild(qty);

    var remove = el('button', 'remove-btn', '×');
    remove.type = 'button';
    remove.setAttribute('aria-label', 'Remove ' + item.name);
    remove.addEventListener('click', function () { store.removeWeekItem(item.id); });
    li.appendChild(remove);
    return li;
  }

  function renderBaselineItem(item) {
    var li = el('li');
    var inWeek = Logic.findDuplicate(state.week, item.name);
    var check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = !!inWeek;
    check.setAttribute('aria-label', 'Add ' + item.name + ' to this week');
    check.addEventListener('change', function () {
      if (check.checked) addToWeek(item.name);
      else if (inWeek) store.removeWeekItem(inWeek.id);
    });
    li.appendChild(check);

    var name = el('span', 'item-name', item.name);
    name.dir = 'auto';
    li.appendChild(name);

    if (editingBaseline) {
      var remove = el('button', 'remove-btn', '×');
      remove.type = 'button';
      remove.setAttribute('aria-label', 'Remove ' + item.name + ' from baseline');
      remove.addEventListener('click', function () { store.removeBaselineItem(item.id); });
      li.appendChild(remove);
    }
    return li;
  }

  function render(next) {
    state = next;
    var open = state.week.filter(function (i) { return !i.done; });
    var done = state.week.filter(function (i) { return i.done; });
    els.weekList.replaceChildren.apply(els.weekList, open.map(renderWeekItem));
    els.doneList.replaceChildren.apply(els.doneList, done.map(renderWeekItem));
    els.weekEmpty.hidden = state.week.length > 0;
    els.doneHeading.hidden = done.length === 0;
    els.baselineList.replaceChildren.apply(
      els.baselineList, state.baseline.map(renderBaselineItem));
  }

  // ── Events ────────────────────────────────────────────────────────────────
  els.addForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (addToWeek(els.addInput.value)) els.addInput.value = '';
    els.addInput.focus();
  });
  els.baselineAddForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var clean = els.baselineAddInput.value.trim().replace(/\s+/g, ' ');
    if (!clean) return;
    var dup = Logic.findDuplicate(state.baseline, clean);
    if (dup) { toast('Already in the baseline: ' + dup.name); return; }
    store.addBaselineItem({ id: store.uid(), name: clean });
    els.baselineAddInput.value = '';
  });
  els.editBaseline.addEventListener('click', function () {
    editingBaseline = !editingBaseline;
    els.editBaseline.textContent = editingBaseline ? 'Done' : 'Edit';
    els.baselineAddForm.hidden = !editingBaseline;
    render(state);
  });
  els.resetWeek.addEventListener('click', function () {
    if (!state.week.length) { toast('This week is already empty.'); return; }
    if (confirm('Start a new week? This clears this week\'s list for everyone. The baseline stays.')) {
      store.resetWeek();
      toast('New week started.');
    }
  });

  // ── Mode / auth ───────────────────────────────────────────────────────────
  if (store.mode === 'demo') {
    els.badge.textContent = 'Demo';
    els.badge.classList.add('demo');
    els.footerMode.textContent = 'Demo mode — saved on this phone only. Add your Firebase config to share with the family.';
    store.init(render);
  } else {
    els.badge.textContent = 'Live';
    els.footerMode.textContent = 'Live — synced with the family.';
    els.authBar.hidden = false;
    els.authStatus.textContent = 'Sign in to see the shared list.';
    els.authButton.addEventListener('click', function () {
      if (store.user) store.signOut();
      else store.signIn().catch(function () { toast('Sign-in failed — try again.'); });
    });
    store.init(render, function (user) {
      els.authStatus.textContent = user
        ? 'Signed in as ' + user.displayName
        : 'Sign in to see the shared list.';
      els.authButton.textContent = user ? 'Sign out' : 'Sign in with Google';
    });
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
