# 09 · Usability and accessibility

Preserve the aubergine, paprika, herb and warm paper palette (css/tokens.css:4–23), shared typography, icon vocabulary, pill states and receipt styling. Keep Bosnian primary, test English expansion, BAM decimals, local dates and long addresses. Current UI uses shared cards, dialog, buttons, charts and tables (core/ui.js:44–95). index.html:27–28 supplies a labeled dialog and live status region. These are useful foundations. Contrast, screen-reader reading order and actual touch operation remain unverified.

| Surface | Observation and risk | Change and test |
| --- | --- | --- |
| Customer home | Horizontal groups and a separate filter dialog can hide selected criteria. Open-first order may surprise | Show active chips, clear all, result count and reason a venue is unavailable. Preserve query after Back |
| Venue and cart | Dish modal, sticky summaries and checkout compete on short screens | Keep one primary action visible above keyboard. Announce total and preserve notes on reprice |
| Account | Sign-in overlays, profile switching and bookings inside history | Separate upcoming bookings and issues. Return to the initiating step after sign-in |
| Business workspace | Shared navigation and broad module list require scanning under pressure | Pin queue, pause and active branch. Move configuration outside service mode |
| Kitchen | Timers and sound on a full ticket board | Large ready button, age text plus color, no addresses, persistent offline banner and mute test |
| Waiter | Table cards combine calls, cooking and billing | Show pending requests independently from occupancy. Confirm table number and amount before clearing |
| Driver | No dedicated handoff screen found | Keep outside pilot login. Later show only assignment, destination, call and outcome with large controls |
| Admin | Dense filters, tables, campaign tabs and similar invoice actions | Persist scope, show totals and pagination, distinguish irreversible actions and require reasons |
| Changes | Separate history navigation for presenters | Remove from production navigation |

## Viewports and keyboard

Chrome layout probes at 390, 768 and 1440 CSS pixels found no page-width overflow on home, live orders, menu, admin orders, venues and populated cart in the tested states. This does not test internal scrollers or touch gestures. css/customer.css uses 640, 700, 961 and 1000 boundaries. css/workspace.css changes around 1020. css/dinein.css uses both 759 and 760. Test 699/700, 759/760/761 and 1020/1021 with zoom, landscape and the keyboard open. Check sticky elements against print rules and long translations.

app.js:45–56 restores focus by ID inside a replaced tree. Check controls without IDs, modal dismissal, validation focus, skipped headings and keyboard-only zone painting. Provide a text alternative to map cells, chart data tables, named icon controls, visible focus, meaningful disabled explanations and generously sized touch targets. Aim for 44 CSS px for rush-hour actions. Test with keyboard, screen reader and sound muted.

## State coverage

Empty cart, invalid input, confirmation dialogs, disabled table submit, closed messaging, address errors, no slots and success toasts have code (ordering.js:63–94, dinein.js:31, booking.js:10–12, core/ui.js:67). Partial stock removal messaging needs explicit changed-line review. Add initial loading, slow acknowledgement, timeout and retry, offline stale-data mode, permission denied, expired session, unsaved edits, notification failure and a persistent error summary. Add payment failure before electronic tender launches. Rehearse recovery while retaining safe form fields.
