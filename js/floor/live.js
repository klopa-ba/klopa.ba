/* KLOPA floor plan — live floor: status, staff actions, day list */
window.FE = window.FE || {};

FE.live = {
  isLiveNow() { const ui = FE.store.ui; return ui.viewMin == null && ui.viewDate === FE.todayStr(); },
  /** What staff may do with a booking right now. It follows the real clock, also when the time slider shows another time. */
  can(r) {
    const today = FE.store.ui.viewDate === FE.todayStr(), now = FE.nowMin(), booked = r && r.status === 'booked';
    return { seat: today && booked && r.start - now <= 60, noshow: today && booked && r.start <= now, finish: today && r && r.status === 'seated' };
  },
  now() { return FE.nowMin(); },

  /* ---------- canvas handler ---------- */
  pointerDown() { return false; },      // drag always pans in live mode
  tap(e, hit) {
    const ui = FE.store.ui;
    const tableHit = hit && hit.kind === 'table' ? hit.id : null;
    if (ui.moveFrom) {
      if (tableHit) this.finishMove(tableHit);
      return;
    }
    ui.selection = tableHit ? { kind: 'table', id: tableHit } : null;
    FE.store.emit('selection');
  },

  /* ---------- actions ---------- */
  seatWalkIn(table, guests) {
    const st = FE.store, now = this.now();
    const s = FE.tableStatus(table, st.ui.viewDate, now);
    let dur = st.data.settings.defaultDuration;
    if (s.next && s.next.start - now < dur) dur = Math.max(30, s.next.start - now);
    st.data.reservations.push({
      id: FE.uid('r'), tableIds: [table.id], date: st.ui.viewDate, start: now, duration: dur,
      name: FE.t('walkInName'), phone: '', guests, note: '', status: 'seated'
    });
    st.changed();
  },
  seat(res) {
    const now = this.now();
    if (now < res.start) { res.duration += res.start - now; res.start = now; }
    res.status = 'seated';
    FE.store.changed();
  },
  finish(res) {
    const now = this.now();
    res.status = 'done';
    res.duration = Math.max(1, now - res.start);
    FE.store.changed();
  },
  setStatus(res, status) { res.status = status; FE.store.changed(); },
  startMove(res, fromTableId) {
    FE.store.ui.moveFrom = { resId: res.id, fromTableId };
    FE.store.emit('move');
  },
  cancelMove() { FE.store.ui.moveFrom = null; FE.store.emit('move'); },
  finishMove(targetId) {
    const st = FE.store, mv = st.ui.moveFrom;
    const res = st.data.reservations.find(r => r.id === mv.resId);
    st.ui.moveFrom = null;
    if (!res || targetId === mv.fromTableId || res.tableIds.includes(targetId)) { st.emit('move'); return; }
    const test = Object.assign({}, res, { tableIds: res.tableIds.map(id => id === mv.fromTableId ? targetId : id) });
    if (res.status === 'seated') test.start = Math.max(res.start, this.now()); // only the rest of the stay matters
    const clash = FE.conflicts(test, res.id).filter(o => o.tableIds.includes(targetId));
    if (clash.length && !confirm(FE.t('tableBusy', { t: FE.tableLabel(targetId) }) + '\n' + clash.map(c => FE.hm(c.start) + ' ' + c.name).join('\n'))) { st.emit('move'); return; }
    res.tableIds = test.tableIds;
    st.ui.selection = { kind: 'table', id: targetId };
    st.changed();
  },

  /* ---------- panel ---------- */
  renderPanel(el) {
    const st = FE.store, ui = st.ui, t = FE.t;
    if (ui.moveFrom) {
      el.innerHTML = `<div class="move-banner"><p>${t('pickTargetTable')}</p><button type="button" class="fe-btn" data-act="cm">${t('cancelMove')}</button></div>`;
      el.querySelector('[data-act=cm]').onclick = () => this.cancelMove();
      return;
    }
    const table = ui.selection && ui.selection.kind === 'table' ? FE.findItem('table', ui.selection.id) : null;
    if (table) this.renderTable(el, table);
    else this.renderDay(el);
  },

  /** No-show before the booking time: grey, with the time from when it can be marked. */
  noShowLater(r) {
    const hint = FE.t('noShowFrom', { t: FE.hm(r.start) });
    return `<button type="button" class="fe-btn" disabled title="${hint}">${FE.t('noShow')}</button><span class="fe-muted small no-show-hint">${hint}</span>`;
  },

  resCard(r, opts) {
    const t = FE.t;
    const tables = FE.esc(r.tableIds.map(FE.tableLabel).join(' + '));
    return `<div class="res-card rs-${r.status}" data-res="${r.id}">
      <div class="res-top"><b>${FE.hm(r.start)}–${FE.hm(FE.resEnd(r))}</b><span class="fe-chip rs-${r.status}">${t('rs_' + r.status)}</span></div>
      <div class="res-name">${FE.esc(r.name)} <span class="fe-muted">· ${r.guests} ${t('guestsShort')}${opts && opts.showTables ? ' · ' + t('table') + ' ' + tables : (r.tableIds.length > 1 ? ' · ' + tables : '')}</span></div>
      ${r.phone ? `<div class="fe-muted small">☎ ${FE.esc(r.phone)}</div>` : ''}
      ${r.note ? `<div class="res-note">${FE.esc(r.note)}</div>` : ''}
      ${opts && opts.actions ? `<div class="btn-row">${opts.actions}</div>` : ''}
    </div>`;
  },

  renderTable(el, table) {
    const st = FE.store, ui = st.ui, t = FE.t;
    const date = ui.viewDate, T = FE.viewTime();
    const live = this.isLiveNow();
    const s = FE.tableStatus(table, date, T);
    const f = st.floor(), sec = FE.sectionOf(f, table);
    const all = FE.resForTable(table.id, date);
    const upcoming = all.filter(r => ['pending','booked'].includes(r.status) && r !== s.current && r.start > T);
    const stateLabel = { free: t('st_free'), occupied: t('st_occupied'), reserved: t('st_reserved') }[s.state];

    let html = `<div class="fe-panel-head">
        <h3>${t('table')} ${FE.esc(table.num)}</h3>
        <button type="button" class="fe-btn icon ghost" data-act="close" aria-label="${t('close')}">✕</button></div>
      <div class="fe-muted">${table.seats} ${t('seatsShort')}${sec ? ' · ' + FE.esc(sec.name) : ''}</div>
      <div class="status-line st-${s.state}"><span class="fe-dot"></span>${stateLabel}${s.label ? ' · ' + FE.esc(s.label) : ''}</div>`;
    if (ui.viewMin != null && date === FE.todayStr()) html += `<p class="preview-note">${t('previewNote', { t: FE.hm(T), now: FE.hm(FE.nowMin()) })} <button type="button" class="fe-btn sm" data-act="now">${t('now')}</button></p>`;

    if (s.current) {
      const r = s.current;
      let actions = '';
      const can = this.can(r);
      if (can.finish) actions += `<button type="button" class="fe-btn primary" data-act="finish">✓ ${t('freeTable')}</button>`;
      if (can.seat) actions += `<button type="button" class="fe-btn primary" data-act="seat">${t('seatBooking')}</button>`;
      if (can.noshow) actions += `<button type="button" class="fe-btn" data-act="noshow">${t('noShow')}</button>`;
      else if (can.seat) actions += this.noShowLater(r);
      if (r.status !== 'done') actions += `<button type="button" class="fe-btn" data-act="move">⇄ ${t('moveTable')}</button>`;
      actions += `<button type="button" class="fe-btn" data-act="edit">✎ ${t('edit')}</button>`;
      html += `<h4>${t('current')}</h4>` + this.resCard(r, { actions });
    } else if (live && table.reservable !== false) {
      const max = FE.embed?.mode==='workspace' ? table.seats : Math.max(table.seats + 2, 4);
      html += `<h4>${t('seatWalkIn')}</h4><p class="fe-muted small">${t('howManyGuests')}</p>
        <div class="guest-pick">${Array.from({ length: max }, (_, i) => `<button type="button" class="fe-btn ${i + 1 === table.seats ? 'soft' : ''}" data-walkin="${i + 1}">${i + 1}</button>`).join('')}</div>`;
    }
    html += `<div class="btn-row"><button type="button" class="fe-btn" data-act="new">＋ ${t('newReservation')}</button></div>`;

    if (upcoming.length) {
      html += `<h4>${t('upcoming')}</h4>` + upcoming.map(r => this.resCard(r, {
        actions: (!s.current && this.can(r).seat ? `<button type="button" class="fe-btn soft" data-seat-res="${r.id}">${t('seatBooking')}</button>` + this.noShowLater(r) : '') +
          `<button type="button" class="fe-btn" data-edit-res="${r.id}">✎ ${t('edit')}</button>`
      })).join('');
    }
    el.innerHTML = html;

    const on = (sel, fn) => { const b = el.querySelector(sel); if (b) b.onclick = fn; };
    on('[data-act=close]', () => { ui.selection = null; st.emit('selection'); });
    on('[data-act=now]', () => { ui.viewMin = null; st.emit('time'); });
    on('[data-act=finish]', () => this.finish(s.current));
    on('[data-act=seat]', () => this.seat(s.current));
    on('[data-act=noshow]', () => this.setStatus(s.current, 'noshow'));
    on('[data-act=move]', () => this.startMove(s.current, table.id));
    on('[data-act=edit]', () => FE.dialogs.reservation(s.current));
    on('[data-act=new]', () => FE.dialogs.reservation(null, { tableIds: [table.id], start: this.suggestStart(table) }));
    el.querySelectorAll('[data-walkin]').forEach(b => b.onclick = () => this.seatWalkIn(table, +b.dataset.walkin));
    el.querySelectorAll('[data-seat-res]').forEach(b => b.onclick = () => this.seat(st.data.reservations.find(r => r.id === b.dataset.seatRes)));
    el.querySelectorAll('[data-edit-res]').forEach(b => b.onclick = () => FE.dialogs.reservation(st.data.reservations.find(r => r.id === b.dataset.editRes)));
  },

  /** next free slot on a table, rounded to the time step */
  suggestStart(table) {
    const st = FE.store, step = st.data.settings.step;
    let T = Math.ceil(FE.viewTime() / step) * step;
    const list = FE.resForTable(table.id, st.ui.viewDate).filter(r => r.status !== 'done');
    for (const r of list) if (r.start <= T && T < FE.resEnd(r)) T = Math.ceil(FE.resEnd(r) / step) * step;
    return T;
  },

  renderDay(el) {
    const st = FE.store, ui = st.ui, t = FE.t;
    const list = st.data.reservations.filter(r => r.date === ui.viewDate && r.status !== 'cancelled').sort((a, b) => a.start - b.start);
    const T = FE.viewTime();
    const f = st.floor();
    const counts = { free: 0, occupied: 0, reserved: 0 };
    f.tables.forEach(tb => counts[FE.tableStatus(tb, ui.viewDate, T).state]++);
    const guestsIn = list.filter(r => r.status === 'seated').reduce((a, r) => a + r.guests, 0);
    let html = `<div class="fe-panel-head"><h3>${t('dayOverview')}</h3></div>
      <div class="stat-row">
        <div class="stat st-free"><b>${counts.free}</b><span>${t('st_free')}</span></div>
        <div class="stat st-occupied"><b>${counts.occupied}</b><span>${t('st_occupied')}</span></div>
        <div class="stat st-reserved"><b>${counts.reserved}</b><span>${t('st_reserved')}</span></div>
      </div>
      <div class="fe-muted small">${t('guests')}: ${guestsIn} · ${t('bookingsToday')}: ${list.filter(r => r.status === 'booked').length}</div>
      <div class="btn-row"><button type="button" class="fe-btn primary" data-act="new">＋ ${t('newReservation')}</button></div>
      <h4>${t('bookingsToday')}</h4>`;
    if (!list.length) html += `<p class="fe-muted">${t('noBookings')}</p>`;
    html += list.map(r => this.resCard(r, {
      showTables: true,
      actions: (this.can(r).seat ? `<button type="button" class="fe-btn soft" data-seat-res="${r.id}">${t('seatBooking')}</button>` : '') +
        (this.can(r).noshow ? `<button type="button" class="fe-btn" data-noshow-res="${r.id}">${t('noShow')}</button>` : '') +
        (this.can(r).finish ? `<button type="button" class="fe-btn soft" data-finish-res="${r.id}">✓ ${t('freeTable')}</button>` : '') +
        (FE.embed ? `<button type="button" class="fe-btn" data-edit-res="${r.id}">${t('edit')}</button>` : '') +
        `<button type="button" class="fe-btn" data-show="${r.id}">◎ ${t('showOnMap')}</button>`
    })).join('');
    el.innerHTML = html;
    el.querySelector('[data-act=new]').onclick = () => FE.dialogs.reservation(null, {});
    el.querySelectorAll('[data-seat-res]').forEach(b => b.onclick = () => this.seat(st.data.reservations.find(r => r.id === b.dataset.seatRes)));
    el.querySelectorAll('[data-edit-res]').forEach(b => b.onclick = () => FE.dialogs.reservation(st.data.reservations.find(r => r.id === b.dataset.editRes)));
    el.querySelectorAll('[data-noshow-res]').forEach(b => b.onclick = () => this.setStatus(st.data.reservations.find(r => r.id === b.dataset.noshowRes), 'noshow'));
    el.querySelectorAll('[data-finish-res]').forEach(b => b.onclick = () => this.finish(st.data.reservations.find(r => r.id === b.dataset.finishRes)));
    el.querySelectorAll('[data-show]').forEach(b => b.onclick = () => {
      const r = st.data.reservations.find(x => x.id === b.dataset.show);
      const fl = st.data.floors.find(fl => fl.tables.some(tb => tb.id === r.tableIds[0]));
      if (fl) ui.floorId = fl.id;
      ui.selection = { kind: 'table', id: r.tableIds[0] };
      st.emit('floor');
    });
    el.querySelectorAll('.res-card').forEach(c => c.addEventListener('dblclick', () => FE.dialogs.reservation(st.data.reservations.find(r => r.id === c.dataset.res))));
  }
};
