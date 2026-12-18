/* klopa.ba Floor Engine — reservation dialog + settings dialog */
window.FE = window.FE || {};

FE.dialogs = {
  dlg() { return document.getElementById('dlg'); },
  open(html, cls) {
    const d = this.dlg();
    d.className = cls || '';
    d.innerHTML = html;
    if (!d.open) d.showModal();
    return d;
  },
  close() { const d = this.dlg(); if (d.open) d.close(); },

  timeOptions(selected, { from, to } = FE.openRange(), keepSelected = true) {
    const step = FE.store.data.settings.step;
    const opts = [];
    let hasSel = false;
    for (let m = Math.ceil(from/step)*step; m < to; m += step) { opts.push(m); if (m === selected) hasSel = true; }
    if (keepSelected && selected != null && !hasSel) { opts.push(selected); opts.sort((a, b) => a - b); }
    return opts.map(m => `<option value="${m}" ${m === selected ? 'selected' : ''}>${FE.hm(m)}${m >= 1440 ? ' (+1)' : ''}</option>`).join('');
  },

  /** open the reservation editor. res = existing reservation or null; preset = { tableIds, start, date } */
  reservation(res, preset) {
    const st = FE.store, t = FE.t, s = st.data.settings;
    const isNew = !res;
    const integrated = Boolean(FE.embed?.saveReservation);
    const readOnly = integrated && res && !['pending','booked'].includes(res.status);
    const r = res ? FE.clone(res) : Object.assign({
      id: FE.uid('r'), tableIds: [], date: st.ui.viewDate, name: '', phone: '', guests: 2, note: '', status: 'booked',
      start: Math.ceil(FE.viewTime() / s.step) * s.step, duration: s.defaultDuration
    }, preset || {});

    const floorsHtml = st.data.floors.map(f => {
      const groups = new Map();
      f.tables.slice().sort((a, b) => String(a.num).localeCompare(String(b.num), undefined, { numeric: true })).forEach(tb => {
        const sec = FE.sectionOf(f, tb); const key = sec ? sec.name : '—';
        if (!groups.has(key)) groups.set(key, { color: sec ? sec.color : '#94a3b8', items: [] });
        groups.get(key).items.push(tb);
      });
      return `<div class="tp-floor"><div class="tp-floor-name">${FE.esc(f.name)}</div>` + [...groups.entries()].map(([name, g]) =>
        `<div class="tp-group"><span class="tp-sec"><i style="background:${g.color}"></i>${FE.esc(name)}</span>
          <div class="tp-chips">${g.items.map(tb => `<button type="button" class="tchip ${r.tableIds.includes(tb.id) ? 'on' : ''}" data-tid="${FE.esc(tb.id)}" ${integrated && tb.reservable===false?'disabled':''}>${FE.esc(tb.num)}<small>${tb.seats}</small></button>`).join('')}</div></div>`).join('') + '</div>';
    }).join('');

    const d = this.open(`
      <form method="dialog" class="dlg-form" novalidate>
        <div class="dlg-head"><h3>${t('reservation')}</h3><button type="button" class="btn icon ghost" data-x>✕</button></div>
        <div class="dlg-body">
          <div class="grid2">
            <label class="field"><span>${t('guestName')}</span><input name="name" value="${FE.esc(r.name)}" autocomplete="off" required></label>
            <label class="field"><span>${t('phone')}</span><input name="phone" type="tel" value="${FE.esc(r.phone)}" autocomplete="off"></label>
          </div>
          <div class="grid4">
            <label class="field"><span>${t('guests')}</span><input name="guests" type="number" min="1" max="200" value="${r.guests}"></label>
            <label class="field"><span>${t('date')}</span><input name="date" type="date" value="${r.date}"></label>
            <label class="field"><span>${t('time')}</span><select name="start">${this.timeOptions(r.start)}</select></label>
            <label class="field"><span>${t('duration')}</span><input name="duration" type="number" min="15" step="15" value="${r.duration}"></label>
          </div>
          <div class="field"><span>${t('tablesJoin')}</span><div class="table-picker">${floorsHtml}</div></div>
          <label class="field"><span>${t('note')}</span><textarea name="note" rows="2">${FE.esc(r.note)}</textarea></label>
          ${isNew ? '' : `<label class="field"><span>${t('status')}</span><select name="status">${(integrated ? (readOnly?[r.status]:r.status==='pending'?['pending','booked']:['booked']) : ['booked','seated','done','noshow','cancelled']).map(x => `<option value="${x}" ${r.status === x ? 'selected' : ''}>${t('rs_' + x)}</option>`).join('')}</select></label>`}
          <div class="warn-box" hidden></div>
        </div>
        <div class="dlg-foot">
          ${isNew || readOnly ? '<span></span>' : `<button type="button" class="btn danger ghost" data-del>${t(integrated?'cancelBooking':'deleteRes')}</button>`}
          <div class="btn-row"><button type="button" class="btn" data-x>${t(readOnly?'close':'cancel')}</button>${readOnly?'':`<button type="submit" class="btn primary">${t('save')}</button>`}</div>
        </div>
      </form>`, 'dlg-res');

    const form = d.querySelector('form');
    const warn = d.querySelector('.warn-box');
    const dateField=form.elements.date, timeField=form.elements.start;
    if (readOnly) form.querySelectorAll('input, select, textarea, .tchip').forEach(field=>field.disabled=true);
    let sending=false;
    const error = text => { warn.hidden=false; warn.textContent=text; };
    const reply = text => {
      if (!form.isConnected || !d.open) return;
      sending=false;
      if (text) error(text); else this.close();
    };
    const read = () => {
      const fd = new FormData(form);
      return Object.assign({}, r, {
        name: fd.get('name').trim(), phone: fd.get('phone').trim(), guests: Math.max(1, parseInt(fd.get('guests'), 10) || 1),
        date: fd.get('date') || r.date, start: parseInt(fd.get('start'), 10), duration: Math.max(15, parseInt(fd.get('duration'), 10) || s.defaultDuration),
        note: fd.get('note').trim(), status: fd.get('status') || r.status,
        tableIds: [...d.querySelectorAll('.tchip.on')].map(b => b.dataset.tid)
      });
    };
    const check = () => {
      const x = read(), msgs = [];
      if (x.tableIds.length) {
        const seats = FE.seatsOf(x.tableIds);
        if (x.guests > seats) msgs.push(t('capacityWarn', { g: x.guests, s: seats }));
        if (['booked', 'seated'].includes(x.status)) {
          FE.conflicts(x).forEach(c => msgs.push(t('conflictWarn', { t: c.tableIds.filter(id => x.tableIds.includes(id)).map(FE.tableLabel).join(', ') }) + ` (${FE.hm(c.start)} ${FE.esc(c.name)})`));
        }
      }
      warn.hidden = !msgs.length;
      warn.innerHTML = msgs.map(m => '⚠ ' + m).join('<br>');
    };
    d.querySelectorAll('.tchip').forEach(b => b.onclick = () => { b.classList.toggle('on'); check(); });
    form.addEventListener('input', check);
    form.addEventListener('change', check);
    if (integrated && !readOnly) {
      const loadHours=()=>{
        const date=dateField.value;
        if (!date) return;
        timeField.disabled=true;
        FE.embed.bookingHours(date,range=>{
          if (!form.isConnected || dateField.value!==date) return;
          const selected=Number(timeField.value);
          timeField.innerHTML=this.timeOptions(selected,range,!isNew && date===r.date);
          timeField.disabled=false;
          check();
        });
      };
      dateField.addEventListener('change',loadHours);
      loadHours();
    }
    check();
    d.querySelectorAll('[data-x]').forEach(b => b.onclick = () => this.close());
    const del = d.querySelector('[data-del]');
    if (del) del.onclick = () => {
      if (integrated) {
        if (del.dataset.confirm!== 'yes') { del.dataset.confirm='yes'; del.textContent=t('confirmCancelBooking'); return; }
        if (!sending) { sending=true; FE.embed.cancelReservation(r.id,reply); }
        return;
      }
      if (!confirm(t('confirmDeleteRes'))) return;
      st.data.reservations = st.data.reservations.filter(x => x.id !== r.id);
      this.close(); st.changed();
    };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (readOnly || sending || timeField.disabled) return;
      const x = read();
      if (integrated) {
        if (!x.name) return error(t('nameRequired'));
        if (!x.tableIds.length) return error(t('pickAtLeastOneTable'));
        sending=true;
        FE.embed.saveReservation(x,res || null,reply);
        return;
      }
      if (!x.name) { alert(t('nameRequired')); return; }
      if (!x.tableIds.length) { alert(t('pickAtLeastOneTable')); return; }
      const i = st.data.reservations.findIndex(o => o.id === x.id);
      if (i >= 0) st.data.reservations[i] = x; else st.data.reservations.push(x);
      this.close(); st.changed();
    });
    setTimeout(() => { const n = form.querySelector('[name=name]'); if (isNew && n && !('ontouchstart' in window)) n.focus(); }, 30);
  },

  settings() {
    const st = FE.store, t = FE.t, s = st.data.settings;
    const hourOpts = (sel, start, end) => {
      let o = '';
      for (let m = start; m <= end; m += 30) { const v = FE.pad(Math.floor(m / 60)) + ':' + FE.pad(m % 60); o += `<option value="${v}" ${v === sel ? 'selected' : ''}>${m >= 1440 && m !== 1440 ? FE.hm(m) + ' (+1)' : v}</option>`; }
      return o;
    };
    const d = this.open(`
      <form method="dialog" class="dlg-form">
        <div class="dlg-head"><h3>⚙ ${t('settings')}</h3><button type="button" class="btn icon ghost" data-x>✕</button></div>
        <div class="dlg-body">
          <div class="grid2">
            <label class="field"><span>${t('venueName')}</span><input name="venueName" value="${FE.esc(s.venueName)}"></label>
            <label class="field"><span>${t('language')}</span><select name="lang"><option value="bs" ${s.lang === 'bs' ? 'selected' : ''}>Bosanski</option><option value="en" ${s.lang === 'en' ? 'selected' : ''}>English</option></select></label>
          </div>
          <div class="grid2">
            <label class="field"><span>${t('openFrom')}</span><select name="openFrom">${hourOpts(s.openFrom, 0, 1410)}</select></label>
            <label class="field"><span>${t('openTo')}</span><select name="openTo">${hourOpts(s.openTo, 30, 1680)}</select></label>
          </div>
          <div class="grid2">
            <label class="field"><span>${t('slotStep')}</span><select name="step">${[5, 10, 15, 30, 60].map(v => `<option ${+s.step === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
            <label class="field"><span>${t('defaultDuration')}</span><input name="defaultDuration" type="number" min="15" step="15" value="${s.defaultDuration}"></label>
          </div>
          <div class="grid2">
            <label class="field"><span>${t('soonWindow')}</span><input name="soonMinutes" type="number" min="0" step="5" value="${s.soonMinutes}"></label>
            <label class="field"><span>${t('gridSize')}</span><select name="gridSize">${[5, 10, 20, 25].map(v => `<option ${+s.gridSize === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
          </div>
          <h4>${t('data')}</h4>
          <div class="btn-row wrap">
            <button type="button" class="btn" data-a="export">⭳ ${t('exportJson')}</button>
            <label class="btn">⭱ ${t('importJson')}<input type="file" accept="application/json,.json" hidden data-a="import"></label>
            <button type="button" class="btn" data-a="demo">${t('loadDemo')}</button>
            <button type="button" class="btn danger" data-a="reset">${t('resetAll')}</button>
          </div>
          <p class="muted small">${t('savedLocal')} · klopa.ba Floor Engine v1.0</p>
        </div>
        <div class="dlg-foot"><span></span><div class="btn-row"><button type="button" class="btn" data-x>${t('cancel')}</button><button type="submit" class="btn primary">${t('save')}</button></div></div>
      </form>`, 'dlg-settings');
    const form = d.querySelector('form');
    d.querySelectorAll('[data-x]').forEach(b => b.onclick = () => this.close());
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      Object.assign(s, {
        venueName: fd.get('venueName').trim() || s.venueName, lang: fd.get('lang'),
        openFrom: fd.get('openFrom'), openTo: fd.get('openTo'),
        step: +fd.get('step'), defaultDuration: Math.max(15, +fd.get('defaultDuration') || 120),
        soonMinutes: Math.max(0, +fd.get('soonMinutes') || 0), gridSize: +fd.get('gridSize')
      });
      this.close(); st.changed('settings');
    });
    d.querySelector('[data-a=export]').onclick = () => {
      const blob = new Blob([JSON.stringify(st.data, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'klopa-floor-' + FE.todayStr() + '.json';
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    d.querySelector('[data-a=import]').onchange = (e) => {
      const file = e.target.files[0]; if (!file) return;
      file.text().then(txt => {
        try { st.replaceData(JSON.parse(txt)); FE.canvas._fitted = {}; alert(t('importOk')); this.close(); st.emit('settings'); }
        catch (err) { alert(t('importFail')); }
      });
    };
    d.querySelector('[data-a=demo]').onclick = () => {
      if (!confirm(t('confirmDemo'))) return;
      const lang = s.lang; const demo = FE.buildDemo(); demo.settings.lang = lang;
      st.replaceData(demo); FE.canvas._fitted = {}; this.close(); st.emit('settings');
    };
    d.querySelector('[data-a=reset]').onclick = () => {
      if (!confirm(t('confirmReset'))) return;
      const e = FE.emptyData(); e.settings = Object.assign({}, s);
      st.replaceData(e); FE.canvas._fitted = {}; this.close(); st.emit('settings');
    };
  }
};
