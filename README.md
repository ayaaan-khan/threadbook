# Threadbook

A personal, mobile-first learning space for **Intro to Scalable Systems (DS221 coursework)**. The course follows two syllabus sections: **Algorithms and Data Structures** and **Parallel Computing**. Hash Tables and MPI remain topics inside those sections.

The app includes 44 lessons, 104 original multipart exam-style problems with complete worked solutions, expandable definitions, seventeen interactive figures, lesson notes, saved lessons, progress, reading-size controls, and three themes. The homepage opens directly to the syllabus list; recent reading lives in the sidebar. Data stays in browser storage. Export/import backups to transfer learning data between devices; there is no cross-device account sync.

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

The workflow deploys the contents of `dist/` on pushes to `main` and by manual dispatch. For another repository, enable **Settings → Pages → Source → GitHub Actions** first. Workflow reference: [GitHub Pages custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). The older reserved Sites project identity is retained in `.openai/hosting.json`; that reserved Sites address is not the live GitHub Pages URL.

## Course references

The syllabus and original lecture links come from [IISc DS221](https://cds.iisc.ac.in/courses/ds221/). Public parallel-computing decks were inspected. The eight current algorithms slide links redirect to IISc Microsoft sign-in; those files have not been read. Related lessons use the published course outline plus accessible primary references, with the original slide links clearly labeled as requiring sign-in. The site lists the assigned Quinn reading but does not claim to reproduce the unavailable book pages.

Practice questions, marks, examples, and solutions are original revision material. They are not official assignments, an official marking scheme, or a claim about the questions that will appear in an exam.

This project does not require any paid API, backend, environment variable, or secret. Google Fonts enhance the hosted appearance; system font fallbacks keep it usable without them.
