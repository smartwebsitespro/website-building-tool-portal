# Website Building Tool - Client portal

React (Vite, TypeScript, Tailwind) app for clients. A client signs in with a one-time code from the tech team and sees the
tools turned on for their project. First tools: the newsletter tile (status page now, guided sending next) and the
account connection status.

- Talks to the `website-building-tool` worker. On `<name>.websitebuildingtool.com` the worker serves this app, so calls are
  same-origin and the project name comes from the address. On any other address use `?slug=<name>`; calls go to the worker
  address in `src/lib/api.ts`, or to `VITE_API_BASE`.
- No keys are stored in the app; only a signed session lives in `sessionStorage`.
- Build: `npm run build` (type check, then Vite). Output folder: `dist`.
- Routes: `/` tools, `/newsletter`. Avoid the worker's API prefixes (`/admin`, `/auth`, `/portal`, `/me`, `/health`, `/host`) for new routes.
