# Nuxt Starter Template

## Data sources :

- [Solar system data](https://api.le-systeme-solaire.net/en/)
- [Stars](https://codeberg.org/astronexus/hyg/src/branch/main)
- [NGC](https://github.com/mattiaverga/OpenNGC/tree/master)
- [Messier catalog](https://www.datastro.eu/explore/dataset/catalogue-de-messier/information/?disjunctive.objet&disjunctive.mag&disjunctive.english_name_nom_en_anglais&disjunctive.french_name_nom_francais&disjunctive.latin_name_nom_latin&sort=messier&dataChart=eyJxdWVyaWVzIjpbeyJjaGFydHMiOlt7InR5cGUiOiJiYXIiLCJmdW5jIjoiQ09VTlQiLCJ5QXhpcyI6Im1hZyIsInNjaWVudGlmaWNEaXNwbGF5Ijp0cnVlLCJjb2xvciI6InJhbmdlLVNldDIiLCJwb3NpdGlvbiI6ImNlbnRlciJ9XSwieEF4aXMiOiJvYmpldCIsIm1heHBvaW50cyI6IiIsInRpbWVzY2FsZSI6IiIsInNvcnQiOiIiLCJzZXJpZXNCcmVha2Rvd24iOiJkZWNvdXZyZXVyIiwic2VyaWVzQnJlYWtkb3duVGltZXNjYWxlIjoiIiwic3RhY2tlZCI6Im5vcm1hbCIsImNvbmZpZyI6eyJkYXRhc2V0IjoiY2F0YWxvZ3VlLWRlLW1lc3NpZXIiLCJvcHRpb25zIjp7ImRpc2p1bmN0aXZlLm9iamV0Ijp0cnVlLCJkaXNqdW5jdGl2ZS5tYWciOnRydWUsImRpc2p1bmN0aXZlLmVuZ2xpc2hfbmFtZV9ub21fZW5fYW5nbGFpcyI6dHJ1ZSwiZGlzanVuY3RpdmUuZnJlbmNoX25hbWVfbm9tX2ZyYW5jYWlzIjp0cnVlLCJkaXNqdW5jdGl2ZS5sYXRpbl9uYW1lX25vbV9sYXRpbiI6dHJ1ZSwic29ydCI6Im1lc3NpZXIifX19XSwidGltZXNjYWxlIjoiIiwiZGlzcGxheUxlZ2VuZCI6dHJ1ZSwiYWxpZ25Nb250aCI6dHJ1ZX0%3D)
- [Meteorite landings](https://www.datastro.eu/explore/dataset/meteorite-landings/information/?disjunctive.country&disjunctive.recclass&sort=year&basemap=mapbox.light&location=3,24.1267,-15.38086)
- [3D textures](https://www.solarsystemscope.com/textures/) (planets and rings)
- [Ring data](https://pds-rings.seti.org/)

## Quick Start

```bash [Terminal]
npm create nuxt@latest -- -t ui
```

## Deploy your own

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-name=starter&repository-url=https%3A%2F%2Fgithub.com%2Fnuxt-ui-templates%2Fstarter&demo-image=https%3A%2F%2Fui.nuxt.com%2Fassets%2Ftemplates%2Fnuxt%2Fstarter-dark.png&demo-url=https%3A%2F%2Fstarter-template.nuxt.dev%2F&demo-title=Nuxt%20Starter%20Template&demo-description=A%20minimal%20template%20to%20get%20started%20with%20Nuxt%20UI.)

## Setup

Make sure to install the dependencies:

```bash
pnpm install
```

## Database

Apply the migrations (run `generate` first after editing `server/db/schema.ts`):

```bash
pnpm exec nuxt-db generate
pnpm exec nuxt-db migrate
```

`pnpm dev` also applies pending migrations on startup and seeds an empty database.

## Development Server

Start the development server on `http://localhost:3000`:

```bash
pnpm dev
```

## Production

Build the application for production:

```bash
pnpm build
```

Locally preview production build:

```bash
pnpm preview
```

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.

## Renovate integration

Install [Renovate GitHub app](https://github.com/apps/renovate/installations/select_target) on your repository and you are good to go.
