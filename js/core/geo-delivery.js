'use strict';

const GeoDelivery = {
  centers: {
    sarajevo: [43.849,18.356], tuzla: [44.538,18.667], zenica: [44.202,17.904],
    banjaluka: [44.779,17.206], mostar: [43.343,17.808]
  },
  colors: { 1:'#79478a', 2:'#087d71', 3:'#aa5d18' },
  isPin: p => p?.[2] === 'geo' && Number.isFinite(p[0]) && Number.isFinite(p[1]),
  distance(a,b) {
    if (!this.isPin(a) || !this.isPin(b)) return Infinity;
    const rad = Math.PI/180;
    const h = Math.sin((b[0]-a[0])*rad/2)**2 + Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*Math.sin((b[1]-a[1])*rad/2)**2;
    return 12742*Math.asin(Math.sqrt(Math.min(1,h)));
  },
  cross(a,b,c) { return (b[1]-a[1])*(c[0]-a[0]) - (b[0]-a[0])*(c[1]-a[1]); },
  onEdge(a,b,p) {
    return Math.abs(this.cross(a,b,p)) < 1e-12 && [0,1].every(i=>p[i]>=Math.min(a[i],b[i])-1e-10 && p[i]<=Math.max(a[i],b[i])+1e-10);
  },
  contains(ring,p) {
    let inside = false;
    for (let i=0,j=ring.length-1; i<ring.length; j=i++) {
      const a=ring[j], b=ring[i];
      if (this.onEdge(a,b,p)) return true;
      if ((a[0]>p[0]) !== (b[0]>p[0]) && p[1] < a[1]+(b[1]-a[1])*(p[0]-a[0])/(b[0]-a[0])) inside = !inside;
    }
    return inside;
  },
  valid(ring) {
    if (ring.length < 3 || new Set(ring.map(p=>p.join(','))).size !== ring.length) return false;
    const origin=ring[0];
    if (Math.abs(ring.reduce((area,a,i)=>area+this.cross(origin,a,ring[(i+1)%ring.length]),0)) < 1e-10) return false;
    for (let i=0; i<ring.length; i++) {
      const a=ring[i], b=ring[(i+1)%ring.length];
      for (let j=i+2; j<ring.length; j++) {
        if (!i && j===ring.length-1) continue;
        const c=ring[j], d=ring[(j+1)%ring.length];
        if (this.onEdge(a,b,c) || this.onEdge(a,b,d) || this.onEdge(c,d,a) || this.onEdge(c,d,b)
          || (this.cross(a,b,c)*this.cross(a,b,d)<0 && this.cross(c,d,a)*this.cross(c,d,b)<0)) return false;
      }
    }
    return true;
  }
};

const StreetMap = {
  library: null,
  active: null,
  markup: () => `<div id="street-map" class="live-street-map" aria-label="${esc(t('geo.title'))}">${t('geo.loading')}</div><p id="street-map-status" class="sm" aria-live="polite"></p>`,
  center(v) { return (v.liveDelivery?.shop || GeoDelivery.centers[v.city] || [44.15,17.78]).slice(0,2); },
  overview(v, host, message, showLauncher = false) {
    const [lat,lon]=this.center(v);
    const bounds=[lon-.065,lat-.03,lon+.065,lat+.03].join(',');
    const url=new URL('https://www.openstreetmap.org/export/embed.html');
    url.search=new URLSearchParams({bbox:bounds,layer:'mapnik'});
    if (v.liveDelivery?.shop) url.searchParams.set('marker',`${lat},${lon}`);
    const frame=document.createElement('iframe');
    frame.className='street-overview';
    frame.title=t('geo.overview');
    frame.src=url.href;
    host.replaceChildren(frame);
    const status=host.nextElementSibling;
    status.textContent=message;
    if (showLauncher) {
      const link=document.createElement('a');
      link.className='link';
      link.href='http://127.0.0.1:8000/#business/delivery';
      link.textContent=t('geo.openLocal');
      status.append(' ',link);
    }
  },
  load() {
    if (window.L) return Promise.resolve(window.L);
    if (!this.library) this.library = new Promise((resolve,reject)=>{
      const base='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/';
      const css=document.createElement('link'), script=document.createElement('script');
      css.rel='stylesheet'; css.href=base+'leaflet.css';
      css.integrity='sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY='; css.crossOrigin='anonymous';
      script.src=base+'leaflet.js'; script.integrity='sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo='; script.crossOrigin='anonymous';
      script.onload=()=>resolve(window.L);
      script.onerror=()=>{ script.remove(); css.remove(); this.library=null; reject(new Error('Leaflet')); };
      document.head.append(css,script);
    });
    return this.library;
  },
  async mount(v, setup) {
    const host=$('#street-map');
    this.active?.remove(); this.active=null;
    if (!/^https?:$/.test(location.protocol)) { this.overview(v,host,t('geo.server'),true); return; }
    try {
      const L=await this.load();
      if (!host.isConnected || host.closest('dialog:not([open])') || host!==$('#street-map')) return;
      host.textContent='';
      const map=this.active=L.map(host,{scrollWheelZoom:false}).setView(this.center(v), GeoDelivery.centers[v.city] || v.liveDelivery?.shop ? 13 : 8);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
        maxZoom:19, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        referrerPolicy:'strict-origin-when-cross-origin'
      }).on('tileerror',()=>{ if (host.isConnected) $('#street-map-status').textContent=t('geo.unavailable'); }).addTo(map);
      setup(L,map);
    } catch {
      if (!host.isConnected || host!==$('#street-map')) return;
      this.active?.remove(); this.active=null;
      this.overview(v,host,t('geo.unavailable'));
    }
  },
  layers(L,map) {
    const group=L.layerGroup().addTo(map);
    return (config,pin)=>{
      group.clearLayers();
      for (const n of [...ZONES].reverse()) {
        const ring=config.zones[n];
        if (ring?.length) L.polygon(ring.map(p=>p.slice(0,2)),{color:GeoDelivery.colors[n],fillOpacity:.2,interactive:false}).addTo(group);
      }
      if (config.shop) L.marker(config.shop.slice(0,2),{title:t('geo.shop'),interactive:false}).addTo(group);
      if (GeoDelivery.isPin(pin)) L.circleMarker(pin.slice(0,2),{radius:7,color:'#fff',fillColor:'#1b5483',fillOpacity:1,interactive:false}).addTo(group);
    };
  },
  fit(map,config,pin) {
    const points=[config.shop,...Object.values(config.zones).flat(),pin].filter(Boolean).map(p=>p.slice(0,2));
    if (points.length>1) map.fitBounds(points,{padding:[24,24],maxZoom:15});
    else if (points.length) map.setView(points[0],15);
  }
};
document.getElementById('modal').addEventListener('close',()=>{
  if (!$('#modal').open && StreetMap.active?.getContainer().closest('dialog')) {
    StreetMap.active.remove(); StreetMap.active=null;
  }
});
function openStreetPin(v, pin, onPick) {
  const config=v.liveDelivery || {shop:null,zones:{}};
  StreetMap.mount(v,(L,map)=>{
    const paint=StreetMap.layers(L,map);
    const show=()=>{
      paint(config,pin);
      const zone=GeoDelivery.isPin(pin) && v.liveDelivery && Venues.zoneAt(v,pin);
      $('#street-map-status').textContent=zone ? `${t('zone.n',{n:zone.n})} · ${km(zone.fee)} · ${t('venue.min',{n:km(zone.min)})}`
        : t(GeoDelivery.isPin(pin) && v.liveDelivery ? 'zone.notHere' : 'geo.pinHint');
    };
    if (onPick) map.on('click',({latlng})=>{ pin=[latlng.lat,latlng.lng,'geo']; onPick(pin); if ($('#modal').open) show(); });
    StreetMap.fit(map,config,GeoDelivery.isPin(pin)?pin:null);
    show();
  });
}
Actions.geoView = d => {
  const v=Venues.get(d.id);
  if (!v?.liveDelivery || !Venues.delivers(v)) return;
  UI.modal(t('geo.title'),StreetMap.markup(),{wide:true,sub:esc(v.name)});
  openStreetPin(v,Addresses.current(Customers.me(),v.city)?.pos);
};
