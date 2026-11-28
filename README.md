# Threadbook

A personal, mobile-first learning space. The only course is **Intro to Scalable Systems (coursework)**, with two branches: **Hash Tables** (9 lessons) and **MPI** (5 lessons).

The app includes tap-to-explain terms, fourteen interactive figures, worked examples, hints and solutions, lesson notes, saved lessons, progress, reading-size controls, and three themes. Data stays in browser storage. Export/import backups to transfer learning data between devices; there is no cross-device account sync.

## Files

- `dist/index.html`, `dist/style.css`, `dist/app.js`: the buildless web application.
- `dist/content.js`: all lesson text, sources, and glossary entries. Future content edits belong here.
- `release/Threadbook.html`: a self-contained version with no dependency on a server or remote font. Open it directly in a browser.
- `release/sum.c`: the complete MPI example. It needs an MPI implementation and C compiler.

## Checks and packaging

Run `node validate.mjs` for JavaScript syntax, content links, figure implementations, static-asset references, and numerical checks of the teaching examples. Run `node package.mjs` to rebuild the portable HTML and MPI example.

Browser QA and actual MPI execution require a browser and an MPI installation respectively. They are separate from the static validation checks.

## Hosting

The reserved Sites project ID is retained in `.openai/hosting.json`. **The reserved URL is not proof of publication.** The first source upload was blocked because this execution environment could not resolve the source server. Resume that same project's supported Sites publishing workflow when networking is available; do not register another Site.

For GitHub Pages, publish `dist/` using the included GitHub Actions workflow. First push this repository to a GitHub repository you own, then enable **Settings → Pages → Source → GitHub Actions**. The workflow deploys the contents of `dist/` to Pages on pushes to `main` and by manual dispatch. GitHub Pages availability depends on repository visibility and your account plan. Workflow reference: [GitHub Pages custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

This project does not require any paid API, backend, environment variable, or secret. Google Fonts enhance the hosted appearance; system font fallbacks keep it usable without them.
