# Threadbook

A personal, mobile-first learning space for **Intro to Scalable Systems (DS221 coursework)**. The course follows two syllabus sections: **Algorithms and Data Structures** and **Parallel Computing**. Hash Tables and MPI remain topics inside those sections.

The app includes 44 lessons, 104 original multipart exam-style problems with complete worked solutions, expandable definitions, seventeen interactive figures, lesson notes, saved lessons, progress, reading-size controls, and five themes. The homepage opens directly to the syllabus list; recent reading lives in the sidebar. Comfort settings sync across devices after the single PIN sign-in. Notes, saved lessons, and lesson progress stay in browser storage; export/import backups to transfer that learning data.

Live site: https://ayaaan-khan.github.io/threadbook/

## Files

- `dist/index.html`, `dist/style.css`, `dist/app.js`: the buildless web application.
- `dist/content.js`: the original hashing/MPI lessons and shared content helpers.
- `dist/practice.js`: the initial exam problems, mathematical notation helpers, and probability bridge.
- `dist/curriculum-algorithms.js`, `dist/curriculum-parallel.js`, `dist/curriculum-mpi.js`: the expanded lessons, definitions, and problems.
- `dist/curriculum-map.js`: canonical syllabus hierarchy and official lecture links.
- `dist/exam-ui.js`: problem lists, filters, statements, and full worked-solution views.
- `release/Threadbook.html`: a self-contained version with no dependency on a server or remote font. Open it directly in a browser.
- `release/sum.c`: the complete MPI example. It needs an MPI implementation and C compiler.

## Checks and packaging

Run `node validate.mjs` for JavaScript syntax, complete syllabus mapping, problem/solution metadata, definition links, figure implementations, static assets, DOM targets, and numerical checks. Run `node package.mjs` to rebuild the portable HTML and MPI example.

Browser QA and actual MPI execution require a browser and an MPI installation respectively. They are separate from the static validation checks.

## Hosting

The site is hosted with GitHub Pages. Pushing `main` runs the included validation and publishing workflow. GitHub Pages is configured to use GitHub Actions.

The workflow deploys the contents of `dist/` on pushes to `main` and by manual dispatch. For another repository, enable **Settings → Pages → Source → GitHub Actions** first. Workflow reference: [GitHub Pages custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). The Sites project identity in `.openai/hosting.json` now belongs to the PIN-protected settings API; the learning frontend remains on GitHub Pages. Its deployable source and migrations live in `sync-server/`.

## Course references

The syllabus and original lecture links come from [IISc DS221](https://cds.iisc.ac.in/courses/ds221/). Public parallel-computing decks were inspected. The eight current algorithms slide links redirect to IISc Microsoft sign-in; those files have not been read. Related lessons use the published course outline plus accessible primary references, with the original slide links clearly labeled as requiring sign-in. The site lists the assigned Quinn reading but does not claim to reproduce the unavailable book pages.

Practice questions, marks, examples, and solutions are original revision material. They are not official assignments, an official marking scheme, or a claim about the questions that will appear in an exam.

KaTeX 0.16.22 is self-hosted under its MIT license for typeset lesson equations; its license and all font Open Font Licenses are retained in `dist/assets/`. Comfort offers classic, normal, Roman, italic, bold, sans-serif, and monospace math styles with a live preview; the typeface choices follow [Overleaf’s mathematical-font examples](https://www.overleaf.com/learn/latex/Mathematical_fonts). The portable build embeds the renderer, math fonts, reading fonts, and dot vector. Lessons use full-screen cards on phones: swipe between sections and solved problems, or hold anywhere on text for one second to scroll. A quick second press while holding scrolls upward. The dark theme uses a near-black star field; background motion is optional and respects reduced-motion preferences.

## PIN and cross-device Comfort settings

`sync-server/` contains the Worker API, schema-only D1 migrations, and real-SQLite integration tests. Runtime secrets (`PIN_PEPPER`, `INITIAL_PIN_SALT`, `INITIAL_PIN_DIGEST`) are configured privately through Sites and are never committed. No PIN is embedded in the browser or public source. The initial PIN was supplied privately in the task conversation; it can be changed in Comfort after sign-in. A PIN change keeps the current session and requires other devices to sign in again.

Lessons open as full-screen cards: swipe to move immediately between sections and solved problems; hold anywhere on the text for one second to scroll within a card, or double-press and hold to scroll up. Selection is disabled inside the reader to keep touch gestures predictable. Scroll speed and swipe response are adjustable in Comfort. The shared profile syncs only theme, reading font, text size, quiet-reading mode, background animation, and reader speeds. PIN entry is required before Threadbook content is shown; there is no local-only bypass. The browser sends no lesson notes or progress to this API. Settings are merged per changed field; revision checks avoid losing unrelated concurrent device edits. The client keeps pending changes during disconnection and checks for remote changes on focus and every 15 seconds while visible.

The public API origin is `https://threadbook-ayaan.bigcrystal5.chatgpt.site`; reads and writes require an opaque authenticated session token. The public learning frontend stays at the GitHub Pages URL above. Source updates to the API must follow the Sites source/publish workflow from `sync-server/`; the GitHub workflow deploys only the frontend.

Run `node --test sync-server/test/*.test.mjs` with Node 24 for authentication, revocation, CORS, concurrent preferences, and delayed-request tests. To change the schema, run `npm ci` and `npm run db:generate` inside `sync-server/`, then publish its new migration through Sites.
