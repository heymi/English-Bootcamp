# English Bootcamp

AI English listening and speaking training for a 90-day adult bootcamp.

## Development

```bash
npm install
npm run verify
npm run dev:web
npm run dev:api
```

Workspace layout:

- `apps/web`: Next.js desktop web app
- `workers/api`: Cloudflare Worker API
- `packages/contracts`: shared TypeScript contracts

MVP direction is recorded in [ADR 0001](docs/adr/0001-mvp-platform-cloudflare-web-expo.md).

