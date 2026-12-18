/* The reservation workspace uses KLOPA's tables, bookings and storage. */
if (window.parent !== window && new URLSearchParams(location.search).has('embed')) {
  const mode = new URLSearchParams(location.search).get('embed');
  const workspace = mode === 'workspace';
  const localFile = location.protocol === 'file:';
  const send = (type, values = {}) => parent.postMessage({ floorEngine:type,...values }, localFile?'*':location.origin);
  const start = FE.app.init.bind(FE.app);
  let initialized=false, dirty=false, saving=false, saveStatus='', requestId=0;
  const requests = new Map();
  FE.embed = { mode, available:new Set(), selected:new Set(), pick(id) {
    if (FE.embed.available.has(id)) send('select',{id});
  } };
  FE.app.init = () => send('ready');
  FE.store.save = () => {};
  document.body.dataset.embed=mode;
  const theme=document.createElement('link');
  theme.rel='stylesheet'; theme.href='css/klopa.css'; document.head.append(theme);

  function showSaveStatus(text, error=false) {
    saveStatus=text;
    const field=document.getElementById('layoutSaveStatus');
    if (field) { field.textContent=text; field.classList.toggle('save-error',error); }
  }
  function saveLayout() {
    if (saving || !dirty) return;
    saving=true; dirty=false;
    showSaveStatus(FE.t('layoutSaving'));
    send('dirty');
    send('save',{request:++requestId,floors:FE.store.data.floors});
  }
  if (workspace) {
    const changed=FE.store.changed.bind(FE.store);
    FE.store.changed=what=>{
      changed(what);
      if (FE.store.ui.mode!=='edit') return;
      dirty=true;
      showSaveStatus(FE.t('layoutSaving'));
      saveLayout();
    };
    const booking=(action,values)=>send('booking',{action,...values});
    function submitBooking(action,values,reply) {
      const request=++requestId;
      requests.set(request,reply);
      booking(action,{...values,request});
    }
    FE.embed.reschedule=(res,start,duration,tableIds)=>booking('reschedule',{id:res.id,start,duration,tableIds,expected:res});
    FE.embed.saveReservation=(reservation,expected,reply)=>submitBooking('saveReservation',{reservation,expected},reply);
    FE.embed.cancelReservation=(id,reply)=>submitBooking('cancelReservation',{id},reply);
    FE.embed.bookingHours=(date,reply)=>{
      const request=++requestId;
      requests.set(request,reply);
      send('booking-hours',{request,date});
    };
    FE.live.seatWalkIn=(table,guests)=>booking('walkin',{id:table.id,guests});
    FE.live.seat=res=>{ if (res) booking('seat',{id:res.id}); };
    FE.live.finish=res=>{ if (res) booking('finish',{id:res.id}); };
    FE.live.setStatus=(res,status)=>{ if (res && status==='noshow') booking('noshow',{id:res.id}); };
    FE.live.finishMove=target=>{
      const ui=FE.store.ui, move=ui.moveFrom;
      ui.moveFrom=null; FE.store.emit('move');
      const res=FE.store.data.reservations.find(row=>row.id===move.resId);
      if (!res || res.tableIds.includes(target)) return;
      booking('move',{id:res.id,expected:res,tableIds:res.tableIds.map(id=>id===move.fromTableId?target:id)});
    };
  }

  const setMode=FE.app.setMode.bind(FE.app);
  FE.app.setMode=(next,first)=>{
    if (workspace && !['edit','live','timeline'].includes(next)) return;
    setMode(workspace?next:'pick',first);
    if (workspace) send('view',{view:next});
    else FE.canvas.handler={tap:(_,hit)=>{ if (hit?.kind==='table') FE.embed.pick(hit.id); }};
  };
  const renderChrome=FE.app.renderChrome.bind(FE.app);
  FE.app.renderChrome=()=>{
    const previousDate=FE.store.ui.viewDate;
    renderChrome();
    const settings=document.getElementById('settingsBtn'), ui=FE.store.ui;
    settings.hidden=!workspace || ui.mode!=='edit';
    if (!workspace) return;
    document.getElementById('timeTools').hidden=ui.mode!=='live';
    document.querySelectorAll('[data-lang]').forEach(button=>button.onclick=()=>{
      FE.store.data.settings.lang=button.dataset.lang; FE.store.emit('lang');
    });
    const dateControl=document.getElementById('dateCtl');
    for (const control of dateControl.querySelectorAll('button,input')) {
      const key=control.tagName==='INPUT'?'onchange':'onclick', handler=control[key];
      control[key]=event=>{
        handler?.(event);
        if (ui.viewDate!==previousDate) send('day',{date:ui.viewDate});
      };
    }
    let status=document.getElementById('layoutSaveStatus');
    if (!status) {
      status=document.createElement('span');
      status.id='layoutSaveStatus'; status.setAttribute('role','status');
      settings.before(status);
    }
    status.hidden=ui.mode!=='edit';
    status.textContent=saveStatus;
    settings.onclick=layoutTools;
  };

  function layoutTools() {
    const t=FE.t;
    const dialog=FE.dialogs.open(`<div class="dlg-head"><h3>${t('layoutTools')}</h3><button class="btn icon" data-close aria-label="${t('close')}">✕</button></div>
      <div class="dlg-body"><p>${t('layoutImportHint')}</p><div class="btn-row">
      <label class="btn">${t('importJson')}<input type="file" accept=".json,application/json" hidden></label>
      <button class="btn" data-export>${t('exportJson')}</button>
      <button class="btn primary" data-save>${t('save')}</button></div><p data-error role="status"></p></div>`);
    dialog.querySelector('[data-close]').onclick=()=>FE.dialogs.close();
    dialog.querySelector('[data-save]').onclick=()=>{ FE.dialogs.close(); dirty=true; saveLayout(); };
    dialog.querySelector('[data-export]').onclick=()=>{
      const file=new Blob([JSON.stringify({floors:FE.store.data.floors},null,2)],{type:'application/json'});
      const link=document.createElement('a');
      link.href=URL.createObjectURL(file); link.download='klopa-floor-plan.json'; link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    };
    dialog.querySelector('input').onchange=async event=>{
      const file=event.target.files[0];
      if (!file) return;
      try {
        if (file.size>2_000_000) throw Error('file too large');
        send('import',{floors:JSON.parse(await file.text()).floors});
      } catch { dialog.querySelector('[data-error]').textContent=t('importFail'); }
    };
  }

  addEventListener('message',event=>{
    const sameOrigin=localFile?['null','file://'].includes(event.origin):event.origin===location.origin;
    if (event.source!==parent || !sameOrigin) return;
    const message=event.data;
    if (message?.floorEngine==='init' && !initialized) {
      initialized=true;
      FE.store.init=()=>{
        FE.store.data=FE.migrate(message.plan);
        FE.store.ui.floorId=FE.store.data.floors[0].id;
        if (workspace) {
          FE.store.ui.mode=message.view || 'live';
          FE.store.ui.viewDate=message.day.date;
          FE.embed.blocks=message.day.blocks;
        }
      };
      FE.embed.available=new Set(message.available); FE.embed.selected=new Set(message.selected);
      start();
    }
    if (!initialized) return;
    if (message?.floorEngine==='mode' && workspace) FE.app.setMode(message.view);
    if (message?.floorEngine==='new-dialog' && workspace) FE.dialogs.reservation(null,{});
    if (message?.floorEngine==='layout-result' && workspace) {
      saving=false;
      if (message.error) { dirty=true; showSaveStatus(message.error,true); }
      else if (dirty) saveLayout();
      else showSaveStatus(message.notice);
    }
    if (message?.floorEngine==='layout-import' && workspace) {
      if (message.error) {
        const note=FE.dialogs.dlg().querySelector('[data-error]');
        if (note) note.textContent=message.error;
        return;
      }
      FE.dialogs.close();
      FE.store.checkpoint();
      FE.store.data.floors=message.floors;
      FE.store.ui.floorId=message.floors[0].id;
      FE.store.ui.selection=null; FE.canvas._fitted={};
      FE.store.changed('floor');
    }
    if (message?.floorEngine==='booking-result' && workspace) {
      requests.get(message.request)?.(message.error);
      requests.delete(message.request);
    }
    if (message?.floorEngine==='booking-hours' && workspace) {
      requests.get(message.request)?.(message.range);
      requests.delete(message.request);
    }
    if (message?.floorEngine==='refresh' && workspace && (message.changeDate || FE.store.ui.viewDate===message.day.date)) {
      if (message.changeDate) { FE.store.ui.viewDate=message.day.date; FE.store.ui.viewMin=null; }
      FE.store.data.reservations=message.day.reservations;
      Object.assign(FE.store.data.settings,message.day.settings);
      FE.embed.blocks=message.day.blocks;
      if (!FE.timeline._dragging && !FE.editor.drag && FE.store.ui.mode!=='edit') FE.store.emit('refresh');
    }
    if (message?.floorEngine==='selection' && mode==='pick') {
      FE.embed.selected=new Set(message.selected);
      const focused=document.activeElement?.dataset.id;
      FE.canvas.render();
      if (focused) [...document.querySelectorAll('.tbl[tabindex]')].find(el=>el.dataset.id===focused)?.focus();
    }
  });
}
