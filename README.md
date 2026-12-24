# Portfolio

Everything on the site comes from one file: [`portfolio.yaml`](portfolio.yaml).
Edit it, push to `main`, and GitHub Actions publishes the change.

```sh
npm install
npm run dev     # http://localhost:4321
npm run build   # writes dist/
```

- `shape` sets what the points draw while a project card is selected: `brain`, `molecule`,
  `prototypes`, `organ` or `documents`. They live in `src/scripts/scene.ts`.
- The CV is in `public/`.

Keyboard shortcuts are listed on the site: press `?`.

The dark and light themes are at the top of `src/styles/global.css`.
