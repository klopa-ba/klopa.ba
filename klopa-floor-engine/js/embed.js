/* The embedded editor and picker use KLOPA's layout and availability. */
if (window.parent !== window && new URLSearchParams(location.search).has('embed')) {
  const mode = new URLSearchParams(location.search).get('embed');
  const localFile = location.protocol === 'file:';
  const targetOrigin = localFile ? '*' : location.origin;
  const send = (type, values = {}) => parent.postMessage({ floorEngine: type, ...values }, targetOrigin);
  const start = FE.app.init.bind(FE.app);
  let initialized = false;
  FE.embed = { mode, available: new Set(), selected: new Set(), pick: id => {
    if (FE.embed.available.has(id)) send('select', { id });
  } };
  FE.app.init = () => send('ready');
  FE.store.save = () => {};
  document.body.dataset.embed = mode;

  const setMode = FE.app.setMode.bind(FE.app);
  FE.app.setMode = () => {
    setMode(mode === 'edit' ? 'edit' : 'pick', true);
    if (mode === 'pick') FE.canvas.handler = {
      tap: (_, hit) => { if (hit?.kind === 'table') FE.embed.pick(hit.id); }
    };
  };
  const renderChrome = FE.app.renderChrome.bind(FE.app);
  FE.app.renderChrome = () => {
    renderChrome();
    const button = document.getElementById('settingsBtn');
    button.hidden = mode !== 'edit';
    if (mode === 'edit') {
      button.textContent = FE.store.data.settings.lang === 'bs' ? 'Sačuvaj raspored' : 'Save layout';
      button.title = button.textContent;
      button.onclick = () => send('save', { floors: FE.store.data.floors });
    }
  };

  addEventListener('message', event => {
    const sameOrigin = localFile ? ['null','file://'].includes(event.origin) : event.origin === location.origin;
    if (event.source !== parent || !sameOrigin) return;
    const message = event.data;
    if (message?.floorEngine === 'init' && !initialized) {
      initialized = true;
      FE.store.init = () => {
        FE.store.data = FE.migrate(message.plan);
        FE.store.ui.floorId = FE.store.data.floors[0].id;
      };
      FE.embed.available = new Set(message.available);
      FE.embed.selected = new Set(message.selected);
      start();
    }
    if (message?.floorEngine === 'selection' && initialized && mode === 'pick') {
      FE.embed.selected = new Set(message.selected);
      const focused = document.activeElement?.dataset.id;
      FE.canvas.render();
      if (focused) [...document.querySelectorAll('.tbl[tabindex]')].find(el=>el.dataset.id===focused)?.focus();
    }
  });
}
