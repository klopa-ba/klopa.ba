'use strict';
/* Business: delivery zones on the city map. Zones are only numbers: 1, 2 and 3. */

function geoZoneEditorMarkup(v) {
  const control = (key,label,cls='light') => `<button type="button" class="btn small ${cls}" data-geo-command="${key}" disabled>${t(label)}</button>`;
  return `<section id="geo-zone-editor" class="panel stack">
    <div><h2>${t('geo.title')} · ${esc(Venues.cityName(v))}</h2><p>${esc(v.address)} · <a class="link" target="_blank" rel="noopener noreferrer" href="https://www.openstreetmap.org/search?query=${encodeURIComponent(v.address + ', ' + Venues.cityName(v) + ', Bosnia and Herzegovina')}">${t('mix.findStreet')} ↗</a></p></div>
    <p class="sm muted">${t(v.liveDelivery?'geo.active':'geo.intro')}</p>
    ${UI.select(t('geo.zone'),'geo-zone',ZONES.map(n=>[n,t('zone.n',{n})]),1)}
    <div class="row wrap">${control('shop','geo.shop')}${control('draw','geo.draw')}${control('undo','zone.undo')}${control('finish','geo.finish')}${control('remove','geo.remove')}${control('test','geo.test')}</div>
    ${StreetMap.markup()}
    <div class="row between wrap"><small>${t('geo.priority')}</small>${control('publish','geo.publish','green')}</div>
  </section>`;
}

Mounted['business/delivery'] = () => {
  const editor=$('#geo-zone-editor');
  if (!editor) return;
  const v=myVenue(), original=JSON.stringify(v.liveDelivery || null);
  const draft=JSON.parse(original) || {shop:null,zones:{}};
  StreetMap.mount(v,(L,map)=>{
    const status=$('#street-map-status',editor);
    const paint=StreetMap.layers(L,map), sketch=L.layerGroup().addTo(map);
    const selected=()=>Number($('#f-geo-zone',editor).value);
    let mode='', points=[], testPin=null;
    const update = message => {
      paint(draft,testPin); sketch.clearLayers();
      if (points.length) {
        const path=points.map(p=>p.slice(0,2)), color=GeoDelivery.colors[selected()];
        L.polyline(path,{color,dashArray:'6 5',interactive:false}).addTo(sketch);
        path.forEach(p=>L.circleMarker(p,{radius:4,color,interactive:false}).addTo(sketch));
      }
      $$('[data-geo-command]',editor).forEach(button=>{
        const command=button.dataset.geoCommand;
        button.disabled=(command==='undo' && !points.length) || (command==='finish' && points.length<3) || (command==='remove' && !draft.zones[selected()]) || (command==='publish' && (!draft.shop || mode==='draw'));
        if (['shop','draw','test'].includes(command)) button.setAttribute('aria-pressed',String(mode===command));
      });
      if (message) status.textContent=message;
    };
    const question = key => update(t(key));
    map.on('click',({latlng})=>{
      const p=[latlng.lat,latlng.lng,'geo'];
      if (mode==='shop') { editor.dataset.dirty=''; draft.shop=p; mode=''; question('geo.shopSet'); }
      if (mode==='draw') {
        if (points.length>=100) return question('geo.maxPoints');
        editor.dataset.dirty=''; points.push(p); question('geo.drawHint');
      }
      if (mode==='test') {
        testPin=p;
        Store.pull();
        const zone=Venues.zoneAt({...myVenue(),liveDelivery:draft},p);
        update(zone ? `${t('zone.n',{n:zone.n})} · ${t('geo.fee')} ${km(zone.fee)} · ${t('venue.min',{n:km(zone.min)})}` : t('zone.notHere'));
      }
    });
    $('#f-geo-zone',editor).addEventListener('change',()=>{ points=[]; mode=''; question('geo.ready'); });
    editor.addEventListener('click',event=>{
      const command=event.target.closest('[data-geo-command]')?.dataset.geoCommand;
      if (!command) return;
      if (['shop','draw','test'].includes(command)) { mode=command; points=[]; question('geo.'+command+'Hint'); }
      if (command==='undo') { points.pop(); question('geo.drawHint'); }
      if (command==='finish') {
        if (!GeoDelivery.valid(points)) return question('geo.invalid');
        draft.zones[selected()]=points; points=[]; mode=''; question('geo.staged');
      }
      if (command==='remove') { editor.dataset.dirty=''; delete draft.zones[selected()]; points=[]; mode=''; question('geo.staged'); }
      if (command==='publish') {
        Store.pull();
        const current=myVenue();
        if (current.id!==v.id || current.city!==v.city || JSON.stringify(current.liveDelivery || null)!==original) return question('geo.changed');
        if (!draft.shop || mode==='draw') return;
        if (Object.values(draft.zones).flat().some(p=>GeoDelivery.distance(draft.shop,p)>state.settings.radius)) {
          return update(t('zone.tooFar',{n:state.settings.radius}));
        }
        current.liveDelivery=draft;
        Store.save(); render(); UI.toast(t('common.saved'));
      }
    });
    StreetMap.fit(map,draft);
    question('geo.ready');
  });
};

Pages.business.delivery = () => {
  const v=myVenue();
  return workTitle(t('biz.delivery'), '', moduleSwitch(v,'delivery')) +
    `<div class="grid-2 wide-left">${geoZoneEditorMarkup(v)}
    <form class="panel stack" data-form="zonePrices" novalidate><div><h2>${t('zone.prices')}</h2><p class="sm muted">${t('zone.pricesSub')}</p></div>${v.zones.map(z => `<fieldset class="zone-price"><legend><i class="zone-key z${z.n}">${z.n}</i>${t('zone.n', { n: z.n })} <small>${v.liveDelivery?.zones[z.n] ? t("geo.published") : t("zone.notDrawn")}</small></legend>${UI.money(t('zone.fee'), 'fee' + z.n, z.fee)}${UI.money(t('zone.min'), 'min' + z.n, z.min)}${UI.field(t('set.zoneMins'), 'mins' + z.n, z.mins, { type: 'number', attrs: 'min="0" max="120"' })}${UI.money(t('zone.free'), 'free' + z.n, z.free ?? '', { attrs: `placeholder="${t('zone.never')}"` })}</fieldset>`).join('')}${UI.error()}<div>${UI.submit(t('common.save'))}</div></form></div>`;
};
Forms.zonePrices = (d, form) => {
  const v = myVenue(), zones = ZONES.map(n => ({ n, fee: parseMoney(d['fee' + n]), min: parseMoney(d['min' + n]), mins: Number(d['mins' + n]), free: d['free' + n].trim() ? parseMoney(d['free' + n]) : null }));
  if (zones.some(z => !(z.fee >= 0) || !(z.min >= 0) || !(z.mins >= 0 && z.mins <= 120) || z.free !== null && !(z.free > 0))) return formError(form, t('error.zones'));
  const before = Alerts.offers(v); v.zones = zones; saved(Alerts.send(v, before));
};
