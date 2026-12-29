# Productivebros

Weekly goals you set, share and review with friends or colleagues. Works in the browser and installs to a phone or computer with the Download app button.
Live at https://productivebros.vercel.app. Every push to `main` deploys.

- Groups you can add people to (link or email) and remove people from
- 3 goals a week by default; each person can pick 1 to 10
- Categories: Work, Fitness, Side project, Learning, Health, Money, Home, Relationships, Creative, or your own
- Goals can be marked optional: they take a slot but don't count in the score
- Everyone in a group sees everyone's goals; you can only change your own
- Meeting mode: go person by person with a timer, last week next to this week
- Google sign-in only

## Put it online

1. **Vercel**: import this repository at vercel.com/new. The first deploy builds, but sign-in won't work until steps 2 to 4 are done.
2. **Database**: in the Vercel project, open Storage, create a **Neon** Postgres database and connect it. This sets `DATABASE_URL`. Tables are created on each deploy.
3. **Google sign-in**: in the Google Cloud console, set up the OAuth consent screen (External), then create an OAuth client ID of type *Web application* with
   - Authorized redirect URI: `https://YOUR-DOMAIN/api/auth/callback/google`
   - for local work, also `http://localhost:3000/api/auth/callback/google`

   Publish the consent screen, or only the test users you list can sign in.
4. **Environment variables** in Vercel: `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, and `AUTH_SECRET` (any long random string). Then redeploy.

Vercel's preview deployments share the database unless you give them their own, and Google sign-in only works on addresses you listed in step 3.

## Run it locally

Copy `.env.example` to `.env.local` and fill it in, then:

    npm install
    node --env-file=.env.local scripts/migrate.mjs
    npm run dev

`npm test` runs the unit tests. `tests/e2e.mjs` drives a real browser against a local build; it **wipes** the local database it is pointed at.

The app's name lives in `lib/brand.ts`.
