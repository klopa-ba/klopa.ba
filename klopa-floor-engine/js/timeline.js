/* klopa.ba Floor Engine — evening timeline (one row per table, drag to move/resize) */
window.FE = window.FE || {};

FE.timeline = {
  el: null, LABEL_W: 132, _scrolledFor: null,

  init(el) { this.el = el; },

  x(min) { const { from } = FE.openRange(); return this.LABEL_W + (min - from) * FE.store.ui.tlZoom; },

  render() {
    const el = this.el; if (!el) return;
    const st = FE.store, ui = st.ui, t = FE.t, z = ui.tlZoom;
    const { from, to } = FE.openRange();
    const step = st.data.settings.step;
    const f = st.floor();
    const date = ui.viewDate;
    const width = this.LABEL_W + (to - from) * z;
    const prevScroll = el.querySelector('.tl-scroll') ? { l: el.querySelector('.tl-scroll').scrollLeft, t: el.querySelector('.tl-scroll').scrollTop } : null;

    // group tables by section
    const groups = [];
    f.sections.forEach(s => groups.push({ sec: s, tables: [] }));
    const none = { sec: null, tables: [] };
    f.tables.forEach(tb => {
      const s = FE.sectionOf(f, tb);
      (s ? groups.find(g => g.sec === s) : none).tables.push(tb);
    });
    if (none.tables.length) groups.push(none);
    groups.forEach(g => g.tables.sort((a, b) => String(a.num).localeCompare(String(b.num), undefined, { numeric: true })));

    let hours = '';
    for (let m = Math.ceil(from / 60) * 60; m <= to; m += 60) hours += `<div class="tl-hour" style="left:${(m - from) * z}px">${FE.hm(m)}</div>`;
    if (z >= 2) for (let m = Math.ceil(from / 30) * 30; m < to; m += 60) if (m % 60) hours += `<div class="tl-half" style="left:${(m - from) * z}px"></div>`;

    const trackBg = `background-image: repeating-linear-gradient(90deg, var(--tl-hour) 0 1px, transparent 1px ${60 * z}px), repeating-linear-gradient(90deg, var(--tl-step) 0 1px, transparent 1px ${step * z}px); background-position: ${((Math.ceil(from / 60) * 60 - from) * z)}px 0, ${((Math.ceil(from / step) * step - from) * z)}px 0;`;

    let rows = '';
    groups.forEach(g => {
      if (!g.tables.length) return;
      rows += `<div class="tl-group" style="width:${width}px"><div class="tl-group-name"><i style="background:${g.sec ? g.sec.color : '#94a3b8'}"></i>${FE.esc(g.sec ? g.sec.name : '—')}</div></div>`;
      g.tables.forEach(tb => {
        const list = st.data.reservations.filter(r => r.date === date && r.tableIds.includes(tb.id) && !['cancelled'].includes(r.status));
        const bars = list.map(r => {
          const left = (r.start - from) * z, w = Math.max(r.duration * z, 18);
          const conflict = ['booked', 'seated'].includes(r.status) && FE.conflicts(r).some(c => c.tableIds.includes(tb.id));
          const joined = r.tableIds.length > 1 ? `<span class="tl-join">⛓ ${r.tableIds.map(FE.tableLabel).join('+')}</span>` : '';
          return `<div class="tl-bar rs-${r.status}${conflict ? ' conflict' : ''}" data-res="${r.id}" data-tid="${tb.id}" style="left:${left}px;width:${w}px" title="${FE.esc(r.name)} · ${FE.hm(r.start)}–${FE.hm(FE.resEnd(r))} · ${r.guests} ${t('guestsShort')}">
            <span class="tl-bar-txt"><b>${FE.esc(r.name)}</b> <span>${r.guests}👤 ${FE.hm(r.start)}</span>${joined}</span>
            ${r.status === 'done' || r.status === 'noshow' ? '' : '<span class="tl-resize" data-resize="1"></span>'}
          </div>`;
        }).join('');
        rows += `<div class="tl-row" style="width:${width}px">
          <div class="tl-label"><b>${FE.esc(tb.num)}</b><span>${tb.seats} ${t('seatsShort')}</span></div>
          <div class="tl-track" data-tid="${tb.id}" style="width:${(to - from) * z}px;${trackBg}">${bars}</div>
        </div>`;
      });
    });
    if (!f.tables.length) rows = `<p class="muted pad">${t('noBookings')}</p>`;

    const ref = FE.refNow(date);
    const nowLine = isFinite(ref) && ref >= from && ref <= to ? `<div class="tl-now" style="left:${this.x(ref)}px"><span>${FE.hm(ref)}</span></div>` : '';
    const viewLine = ui.viewMin != null ? `<div class="tl-view" style="left:${this.x(ui.viewMin)}px"><span>${FE.hm(ui.viewMin)}</span></div>` : '';

    el.innerHTML = `
      <div class="tl-toolbar">
        <span class="muted small hide-sm">${t('tapToBook')}</span>
        <div class="btn-row">
          <button class="btn icon" data-z="-1" title="${t('zoomOut')}">−</button>
          <button class="btn icon" data-z="1" title="${t('zoomIn')}">＋</button>
          <button class="btn" data-act="new">＋ ${t('newReservation')}</button>
          <button class="btn soft" data-act="map">◎ ${t('showOnMap')}</button>
        </div>
      </div>
      <div class="tl-scroll">
        <div class="tl-inner" style="width:${width}px">
          <div class="tl-head" style="width:${width}px"><div class="tl-corner">${FE.esc(f.name)}</div><div class="tl-hours" style="width:${(to - from) * z}px">${hours}</div></div>
          ${rows}
          ${nowLine}${viewLine}
        </div>
      </div>`;

    const scroll = el.querySelector('.tl-scroll');
    const key = date + '|' + ui.floorId + '|' + z;
    if (prevScroll && this._scrolledFor === key) { scroll.scrollLeft = prevScroll.l; scroll.scrollTop = prevScroll.t; }
    else {
      const target = ui.viewMin != null ? ui.viewMin : (isFinite(ref) ? ref : from + 240);
      scroll.scrollLeft = Math.max(0, this.x(target) - this.LABEL_W - 120);
      this._scrolledFor = key;
    }

    el.querySelectorAll('[data-z]').forEach(b => b.onclick = () => {
      const zs = [0.75, 1, 1.5, 2, 3, 4, 6];
      const i = zs.indexOf(ui.tlZoom);
      ui.tlZoom = zs[FE.clamp((i < 0 ? 3 : i) + (+b.dataset.z), 0, zs.length - 1)];
      FE.store.save(); this.render();
    });
    el.querySelector('[data-act=new]').onclick = () => FE.dialogs.reservation(null, {});
    el.querySelector('[data-act=map]').onclick = () => FE.app.setMode('live');
    el.querySelector('.tl-hours').addEventListener('click', (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      const m = from + Math.round((e.clientX - r.left) / z / 5) * 5;
      ui.viewMin = FE.clamp(m, from, to);
      FE.store.emit('time');
    });
    this.bindDrag(scroll);
  },

  bindDrag(scroll) {
    const st = FE.store, ui = st.ui;
    const { from } = FE.openRange();
    scroll.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const bar = e.target.closest('.tl-bar');
      const track = e.target.closest('.tl-track');
      if (!track) return;
      const z = ui.tlZoom, step = st.data.settings.step;
      const sx = e.clientX, sy = e.clientY;
      if (!bar) {
        // tap on empty slot -> new booking (only if it was a tap, not a scroll)
        const up = (ev) => {
          window.removeEventListener('pointerup', up);
          if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) return;
          const r = track.getBoundingClientRect();
          const m = from + Math.floor((sx - r.left) / z / step) * step;
          FE.dialogs.reservation(null, { tableIds: [track.dataset.tid], start: m });
        };
        window.addEventListener('pointerup', up);
        return;
      }
      const res = st.data.reservations.find(r => r.id === bar.dataset.res);
      if (!res) return;
      e.preventDefault();
      const resize = !!e.target.closest('[data-resize]');
      const locked = res.status === 'done' || res.status === 'noshow';
      const d = { res, bar, fromTid: bar.dataset.tid, toTid: bar.dataset.tid, start: res.start, dur: res.duration, moved: false };
      bar.classList.add('dragging');
      const move = (ev) => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (!d.moved && Math.hypot(dx, dy) < 5) return;
        if (locked) return;
        d.moved = true;
        const dm = Math.round(dx / z / step) * step;
        if (resize) {
          d.dur = Math.max(step, res.duration + dm);
          bar.style.width = d.dur * z + 'px';
        } else {
          d.start = res.start + dm;
          bar.style.left = (d.start - from) * z + 'px';
          const under = document.elementFromPoint(ev.clientX, ev.clientY);
          const tr = under && under.closest('.tl-track');
          if (tr && tr.dataset.tid !== d.toTid && (tr.dataset.tid === d.fromTid || !res.tableIds.includes(tr.dataset.tid))) {
            d.toTid = tr.dataset.tid; tr.appendChild(bar);
          }
        }
        const lbl = bar.querySelector('.tl-bar-txt span');
        if (lbl) lbl.textContent = `${res.guests}👤 ${FE.hm(d.start)}${resize ? '–' + FE.hm(d.start + d.dur) : ''}`;
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        bar.classList.remove('dragging');
        if (!d.moved) { FE.dialogs.reservation(res); return; }
        res.start = d.start; res.duration = d.dur;
        if (d.toTid !== d.fromTid) res.tableIds = res.tableIds.map(id => id === d.fromTid ? d.toTid : id);
        st.changed();
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    });
  }
};
