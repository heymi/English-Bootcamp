# English Bootcamp

AI English listening and speaking training for a 90-day adult bootcamp.

## Development

```bash
npm install
npm run verify
npm run dev:web
npm run dev:api
npm --workspace @english-bootcamp/api run db:smoke
```

Workspace layout:

- `apps/web`: Vite React desktop web app
- `workers/api`: Cloudflare Worker API
- `packages/contracts`: shared TypeScript contracts

D1 schema lives in `workers/api/migrations`. Use `workers/api/wrangler.d1.example.jsonc` when a real Cloudflare D1 database id is available.

MVP direction is recorded in [ADR 0001](docs/adr/0001-mvp-platform-cloudflare-web-expo.md).
