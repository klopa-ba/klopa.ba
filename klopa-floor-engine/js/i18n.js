/* klopa.ba Floor Engine — translations (Bosnian / English) */
window.FE = window.FE || {};

FE.I18N = {
  bs: {
    appName: 'Raspored sale',
    mode_edit: 'Uređivanje', mode_live: 'Uživo', mode_timeline: 'Vremenska linija',
    layoutSaving: 'Spremanje…', layoutTools: 'Postavke tlocrta', layoutImportHint: 'Uvezite JSON iz Floor Enginea. Postojeći stolovi sa istim brojem zadržavaju QR kod i rezervacije.', cancelBooking: 'Otkaži rezervaciju', confirmCancelBooking: 'Potvrdi otkazivanje',
    today: 'Danas', now: 'Sada', settings: 'Postavke', language: 'Jezik',
    floors: 'Spratovi', addFloor: 'Dodaj sprat', renameFloor: 'Preimenuj sprat', deleteFloor: 'Obriši sprat',
    newFloorName: 'Novi sprat', confirmDeleteFloor: 'Obrisati ovaj sprat sa svim stolovima?',
    cantDeleteLastFloor: 'Mora postojati barem jedan sprat.',
    // tools
    tool_select: 'Odaberi', tool_rect: 'Sekcija', tool_poly: 'Slobodna sekcija',
    add_square: 'Kvadratni sto', add_rect: 'Pravougaoni sto', add_round: 'Okrugli sto',
    add_wall: 'Zid', add_door: 'Vrata', add_window: 'Prozor', add_bar: 'Šank', add_plant: 'Biljka', add_text: 'Natpis',
    undo: 'Poništi', redo: 'Ponovi', snap: 'Mreža', fit: 'Prikaži sve', actualSize: 'Stvarna veličina', fullscreen: 'Cijeli ekran',
    tables: 'Stolovi', objects: 'Objekti', sections: 'Sekcije',
    polyHint: 'Kliknite tačke sekcije. Kliknite prvu tačku ili Enter za kraj, Esc za odustajanje.',
    rectHint: 'Povucite po platnu da nacrtate sekciju.',
    // properties
    properties: 'Svojstva', nothingSelected: 'Ništa nije odabrano',
    editHelp: 'Nacrtajte sekcije, zatim dodajte stolove i objekte. Povucite da pomjerite, ručice za veličinu i rotaciju. Prevucite tačke sekcije da promijenite oblik.',
    table: 'Sto', number: 'Broj', seats: 'Mjesta', shape: 'Oblik', width: 'Širina', height: 'Visina', rotation: 'Rotacija',
    shape_square: 'Kvadrat', shape_rect: 'Pravougaonik', shape_round: 'Krug',
    section: 'Sekcija', name: 'Naziv', color: 'Boja', points: 'Tačke', addPoint: 'Dodaj tačku', removePoint: 'Ukloni tačku',
    object: 'Objekat', type: 'Vrsta', label: 'Natpis',
    duplicate: 'Dupliraj', delete: 'Obriši', bringFront: 'Naprijed', sendBack: 'Nazad',
    obj_wall: 'Zid', obj_door: 'Vrata', obj_window: 'Prozor', obj_bar: 'Šank', obj_plant: 'Biljka', obj_text: 'Natpis',
    newSection: 'Nova sekcija', numberTaken: 'Broj stola je već zauzet.',
    reservable: 'Za rezervaciju',
    // statuses
    st_free: 'Slobodno', st_occupied: 'Zauzeto', st_reserved: 'Rezervisano',
    freeUntil: 'slobodno do {t}', next: 'sljedeća {t}', until: 'do {t}', late: 'kasni {m} min', overdue: 'prekoračeno {m} min',
    seatedFor: 'sjede {m} min',
    // live panel
    dayOverview: 'Pregled dana', bookingsToday: 'Rezervacije', noBookings: 'Nema rezervacija za ovaj dan.',
    guests: 'Gosti', guestsShort: 'os.', seatsShort: 'mj.',
    seatWalkIn: 'Gost bez rezervacije', seatBooking: 'Posjedni goste', freeTable: 'Oslobodi sto', newReservation: 'Nova rezervacija',
    moveTable: 'Premjesti na drugi sto', pickTargetTable: 'Dodirnite sto na koji premještate goste…', cancelMove: 'Odustani',
    noShow: 'Nisu došli', cancelBooking: 'Otkaži', edit: 'Uredi', current: 'Trenutno', upcoming: 'Slijedi',
    howManyGuests: 'Koliko gostiju?', walkInName: 'Bez rezervacije',
    viewingTime: 'Prikaz za {t}', backToNow: 'Nazad na sada',
    capacityWarn: 'Više gostiju ({g}) nego mjesta ({s}).',
    conflictWarn: 'Preklapanje sa drugom rezervacijom na stolu {t}.',
    tableBusy: 'Sto {t} je zauzet u tom terminu.',
    // reservation dialog
    reservation: 'Rezervacija', guestName: 'Ime gosta', phone: 'Telefon', date: 'Datum', time: 'Vrijeme', duration: 'Trajanje (min)',
    tablesJoin: 'Stolovi (više stolova = spajanje)', note: 'Napomena', status: 'Status', save: 'Sačuvaj', cancel: 'Odustani', close: 'Zatvori',
    rs_pending: 'Čeka potvrdu', blockedTime: 'Blokirano vrijeme', rs_booked: 'Rezervisano', rs_seated: 'Sjede', rs_done: 'Završeno', rs_cancelled: 'Otkazano', rs_noshow: 'Nisu došli',
    pickAtLeastOneTable: 'Odaberite barem jedan sto.', nameRequired: 'Unesite ime gosta.',
    confirmDeleteRes: 'Obrisati ovu rezervaciju?', deleteRes: 'Obriši rezervaciju',
    // timeline
    zoomIn: 'Uvećaj', zoomOut: 'Umanji', showOnMap: 'Prikaži na mapi', tapToBook: 'Dodirnite prazno polje za novu rezervaciju, povucite traku da je pomjerite.',
    // settings
    venueName: 'Naziv objekta', openFrom: 'Otvoreno od', openTo: 'Otvoreno do', slotStep: 'Korak vremena (min)',
    defaultDuration: 'Uobičajeno trajanje (min)', soonWindow: 'Oznaka "sljedeća" (min prije)', gridSize: 'Veličina mreže (px)',
    data: 'Podaci', exportJson: 'Izvezi JSON', importJson: 'Uvezi JSON', loadDemo: 'Učitaj demo', resetAll: 'Obriši sve',
    confirmDemo: 'Zamijeniti trenutne podatke demo podacima?', confirmReset: 'Obrisati sav raspored i rezervacije?',
    importOk: 'Podaci uvezeni.', importFail: 'Neispravna JSON datoteka.',
    savedLocal: 'Sačuvano u pregledniku',
    minutes: 'min'
  },
  en: {
    appName: 'Floor plan',
    mode_edit: 'Edit layout', mode_live: 'Live', mode_timeline: 'Timeline',
    layoutSaving: 'Saving…', layoutTools: 'Floor plan settings', layoutImportHint: 'Import a Floor Engine JSON file. Existing tables with the same number keep their QR codes and bookings.', cancelBooking: 'Cancel reservation', confirmCancelBooking: 'Confirm cancellation',
    today: 'Today', now: 'Now', settings: 'Settings', language: 'Language',
    floors: 'Floors', addFloor: 'Add floor', renameFloor: 'Rename floor', deleteFloor: 'Delete floor',
    newFloorName: 'New floor', confirmDeleteFloor: 'Delete this floor with all its tables?',
    cantDeleteLastFloor: 'There must be at least one floor.',
    tool_select: 'Select', tool_rect: 'Section', tool_poly: 'Free-form section',
    add_square: 'Square table', add_rect: 'Rectangle table', add_round: 'Round table',
    add_wall: 'Wall', add_door: 'Door', add_window: 'Window', add_bar: 'Bar counter', add_plant: 'Plant', add_text: 'Label',
    undo: 'Undo', redo: 'Redo', snap: 'Grid', fit: 'Fit all', actualSize: 'Actual size', fullscreen: 'Full screen',
    tables: 'Tables', objects: 'Objects', sections: 'Sections',
    polyHint: 'Click the points of the section. Click the first point or press Enter to finish, Esc to cancel.',
    rectHint: 'Drag on the canvas to draw a section.',
    properties: 'Properties', nothingSelected: 'Nothing selected',
    editHelp: 'Draw sections, then add tables and objects. Drag to move, use the handles to resize and rotate. Drag section points to change its shape.',
    table: 'Table', number: 'Number', seats: 'Seats', shape: 'Shape', width: 'Width', height: 'Height', rotation: 'Rotation',
    shape_square: 'Square', shape_rect: 'Rectangle', shape_round: 'Round',
    section: 'Section', name: 'Name', color: 'Colour', points: 'Points', addPoint: 'Add point', removePoint: 'Remove point',
    object: 'Object', type: 'Type', label: 'Label',
    duplicate: 'Duplicate', delete: 'Delete', bringFront: 'Bring forward', sendBack: 'Send back',
    obj_wall: 'Wall', obj_door: 'Door', obj_window: 'Window', obj_bar: 'Bar counter', obj_plant: 'Plant', obj_text: 'Label',
    newSection: 'New section', numberTaken: 'That table number is already used.',
    reservable: 'Reservable',
    st_free: 'Free', st_occupied: 'Occupied', st_reserved: 'Reserved',
    freeUntil: 'free until {t}', next: 'next {t}', until: 'until {t}', late: 'late {m} min', overdue: 'overdue {m} min',
    seatedFor: 'seated {m} min',
    dayOverview: 'Day overview', bookingsToday: 'Reservations', noBookings: 'No reservations for this day.',
    guests: 'Guests', guestsShort: 'ppl', seatsShort: 'seats',
    seatWalkIn: 'Walk-in guests', seatBooking: 'Seat guests', freeTable: 'Free table', newReservation: 'New reservation',
    moveTable: 'Move to another table', pickTargetTable: 'Tap the table you are moving the guests to…', cancelMove: 'Cancel',
    noShow: 'No-show', cancelBooking: 'Cancel', edit: 'Edit', current: 'Now', upcoming: 'Upcoming',
    howManyGuests: 'How many guests?', walkInName: 'Walk-in',
    viewingTime: 'Showing {t}', backToNow: 'Back to now',
    capacityWarn: 'More guests ({g}) than seats ({s}).',
    conflictWarn: 'Overlaps another reservation on table {t}.',
    tableBusy: 'Table {t} is busy at that time.',
    reservation: 'Reservation', guestName: 'Guest name', phone: 'Phone', date: 'Date', time: 'Time', duration: 'Duration (min)',
    tablesJoin: 'Tables (several = joined tables)', note: 'Note', status: 'Status', save: 'Save', cancel: 'Cancel', close: 'Close',
    rs_pending: 'Awaiting approval', blockedTime: 'Blocked time', rs_booked: 'Booked', rs_seated: 'Seated', rs_done: 'Finished', rs_cancelled: 'Cancelled', rs_noshow: 'No-show',
    pickAtLeastOneTable: 'Pick at least one table.', nameRequired: 'Enter the guest name.',
    confirmDeleteRes: 'Delete this reservation?', deleteRes: 'Delete reservation',
    zoomIn: 'Zoom in', zoomOut: 'Zoom out', showOnMap: 'Show on map', tapToBook: 'Tap an empty slot to book, drag a bar to move it.',
    venueName: 'Venue name', openFrom: 'Open from', openTo: 'Open until', slotStep: 'Time step (min)',
    defaultDuration: 'Default duration (min)', soonWindow: '"Next" label (min before)', gridSize: 'Grid size (px)',
    data: 'Data', exportJson: 'Export JSON', importJson: 'Import JSON', loadDemo: 'Load demo', resetAll: 'Clear everything',
    confirmDemo: 'Replace current data with demo data?', confirmReset: 'Delete the whole layout and all reservations?',
    importOk: 'Data imported.', importFail: 'Invalid JSON file.',
    savedLocal: 'Saved in browser',
    minutes: 'min'
  }
};

FE.t = function (key, vars) {
  const lang = (FE.store && FE.store.data && FE.store.data.settings.lang) || 'bs';
  let s = (FE.I18N[lang] && FE.I18N[lang][key]) || FE.I18N.en[key] || key;
  if (vars) for (const k in vars) s = s.replace('{' + k + '}', vars[k]);
  return s;
};
