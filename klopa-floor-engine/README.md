# klopa.ba — Floor Engine (v1.0)

A standalone floor-plan and reservation tool for cafés and restaurants, built with plain HTML, CSS and JavaScript (no frameworks, no build step).
UI in **Bosnian** and **English**. Works on desktop, tablet and phone (touch, pinch-zoom).

## Run it
Open `index.html` in Chrome / Edge / Safari. That's all: it works straight from disk (`file://`) because it uses classic scripts, not ES modules.
For phone testing on the same Wi-Fi: `npx serve .` (or `python -m http.server`) and open the shown address.

## The three modes
| Mode | What staff do |
|---|---|
| **Uređivanje / Edit layout** | Draw sections (rectangle or free-form/L-shape), add square/rectangle/round tables, set seat count (seat dots are placed automatically), add walls, doors, windows, bar counter, plants, labels. Drag, resize, rotate, snap to grid, undo/redo. Multiple floors (tabs). |
| **Uživo / Live** | The floor right now: free (white), reserved/arriving (green, “sljedeća 18:00”), occupied (blue, guest count badge), “slobodno do 20:00”. Tap a table → seat walk-ins, seat a booking, free the table, move guests to another table, no-show, edit. Section labels show free/total (e.g. `Bar · 5/6`). The time slider shows the floor at any time of the day. |
| **Vremenska linija / Timeline** | The whole evening at a glance: one row per table, grouped by section. Tap an empty slot to book, drag a bar to move it (also to another table), drag its right edge to change duration. Overlaps are striped red. Click the hour header to jump the map to that time. |

Joined tables: pick several tables in the reservation dialog; the booking appears on every table row (`⛓ 12+13`).

## Keyboard (edit mode)
`Delete` remove · `Ctrl+Z / Ctrl+Y` undo/redo · `Ctrl+D` duplicate · arrows nudge (Shift = 1px) · `Enter` finish free-form section · `Esc` cancel.
Section shape: select it, drag the square corner points; drag the ● in the middle of an edge to add a point; double-click a point to remove it.

## Files
```
index.html
css/styles.css
js/i18n.js       translations (bs / en) — add keys to both
js/state.js      data model, store, undo/redo, localStorage, demo data
js/logic.js      geometry, seat placement, table status rules, conflicts
js/render.js     SVG canvas: pan/zoom/pinch + drawing the floor
js/editor.js     layout editor + properties panel
js/live.js       live floor actions + side panel
js/timeline.js   timeline view
js/dialogs.js    reservation + settings dialogs, JSON export/import
js/app.js        top bar, modes, wiring
```

## Data
Everything is one JSON object (see the comment at the top of `js/state.js`): `settings`, `floors[]` (sections, tables, objects) and `reservations[]`.
Times are minutes from midnight of the service day. Status is **always calculated** from reservations + time, never stored, so the map and timeline can't disagree.

Saved automatically in the browser (`localStorage`). Settings → Export/Import JSON to move a layout between devices.

## Connecting to klopa.ba later
All persistence goes through `FE.store.init()` (load) and `FE.store.save()` (save) in `js/state.js`. Replace those two with `fetch()` calls to the klopa.ba API (e.g. `GET/PUT /api/venues/:id/floor` and `/reservations?date=`), and the rest of the app stays the same. For several tablets at once, poll or use a WebSocket and call `FE.store.replaceData()` / `FE.store.changed()` when new data arrives.

Settings to tune per venue: opening hours (also after midnight), time step, default sitting time, how early “sljedeća” shows, grid size.
