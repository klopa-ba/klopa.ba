# Klopa mockup

Plain HTML, CSS and JavaScript without a build step. Open `index.html`. Structure and rules are in `README.md`.

## Always update the change log

Every change that somebody can see or use gets an entry in `js/data/changelog.js`, in the same commit:

- The newest update goes first. Changes of the same task belong to one update.
- Each item has an area (`customer`, `business`, `admin`, `demo`), a kind (`new`, `change`, `fix`, `remove`), one short Bosnian sentence, one short English sentence and, when it helps, a link to the page.
- Write for colleagues who do not read code. Say also what was removed.
- Check the page **Promjene** in the top bar before finishing.

## Also

- Interface texts are in `js/data/texts.js`, always in Bosnian and English.
- After a change of the demo data, raise `version` in `js/data/seed.js` and `js/core/store.js`.
- Update `README.md` when the presentation, a rule or the list of files changes.
