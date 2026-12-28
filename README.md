# Legacy Club App

Practice plans, rosters, schedule, drill library and resources for Legacy Baseball coaches.

- Static site (GitHub Pages): `index.html`, `app.js`, `views.css`, `library.json`.
- Data and logins: Supabase (`lc_` tables). Setup SQL is in `supabase/`.
- Coaches see and edit only their own team; club admins see and edit every team.
- `config.js` holds the Supabase project URL and its public (publishable) key. That key is meant to be public; the database's row-level security rules protect the data.
- Add `?demo` to the address to try the app with sample data (nothing is saved).
