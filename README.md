# Kyan Builds

A small, conventional HTML/CSS/JavaScript personal portfolio with a Cloudflare Pages Functions + D1 journal CMS. No frontend framework or build step is required.

## Updating social links

Open `index.html` and find the `about-socials` section. Replace `YOUR_USERNAME` in the Instagram, LinkedIn, and GitHub URLs with your actual usernames. You can remove any social link you do not want to display.

## What's included

- Responsive personal homepage with your supplied logo and project image placeholders.
- Journal index and individual post pages.
- `/admin` writing dashboard: sign in, create/edit/delete posts, save drafts, and publish entries.
- Markdown writing support for headings, paragraphs, lists, blockquotes, inline emphasis, and code blocks.
- Cloudflare Pages Functions API with signed, HttpOnly admin sessions.
- Cloudflare D1 database schema and migration.

## Deploy to Cloudflare Pages

1. Create a GitHub repository and push this folder to it.
2. In Cloudflare Dashboard, open **Workers & Pages → Create → Pages → Connect to Git** and select the repository.
3. Set the build command to blank (there is no build step) and the build output directory to `.`.
4. Create a D1 database named `kyan-builds-db` under **Storage & databases → D1**.
5. Copy the database ID into `wrangler.toml`, replacing `REPLACE_WITH_YOUR_D1_DATABASE_ID`.
6. In the Pages project's **Settings → Bindings**, add a D1 database binding named `DB` and select `kyan-builds-db`. Redeploy after adding bindings.
7. Run the migration from your local terminal after installing Wrangler:

   ```bash
   npm install -g wrangler
   npx wrangler login
   npx wrangler d1 migrations apply kyan-builds-db --remote
   ```

8. In **Pages → your project → Settings → Variables and Secrets**, add these secrets:
   - `ADMIN_PASSWORD`: choose a long, unique password for `/admin`.
   - `SESSION_SECRET`: generate a random secret, for example with `openssl rand -base64 48`.
9. Redeploy the Pages project. Visit `/admin` to sign in.
10. Add your domain under **Pages → Custom domains** and follow Cloudflare's DNS instructions.

### Local preview

```bash
npm install -g wrangler
npx wrangler pages dev .
```

For local API testing, create a `.dev.vars` file (never commit it):

```env
ADMIN_PASSWORD="your-local-password"
SESSION_SECRET="a-long-random-local-secret"
```

Create a local D1 database and apply the migration with Wrangler if you want the editor to save posts locally. The static homepage itself can be previewed without the database.

## Editing the site

- Homepage content: `index.html`
- Colors, typography, spacing, responsive styles: `styles.css`
- Homepage and journal rendering: `app.js`
- Admin dashboard: `admin/index.html` and `admin/admin.js`
- Your logo: `assets/kyan-builds-logo.png`
- Project placeholders: search for `project-card` in `index.html`
- About / Now sections: edit the matching sections in `index.html`

## Publishing journal entries

1. Open `https://YOUR-DOMAIN/admin` and sign in.
2. Write a title, URL slug, category, short description, and article body.
3. Choose **Save draft** to keep it private, or **Publish entry** to make it public.
4. Published posts are available at `https://YOUR-DOMAIN/journal/your-post-slug` and appear in the journal list and homepage preview.

Drafts are stored in D1 and are only visible to the signed-in admin. Publishing does not rebuild or redeploy the site; the post becomes available immediately through the API.

## About per-post subdomains

This starter publishes posts as paths (`/journal/slug`), which is simpler, more reliable, and works with a normal Cloudflare Pages custom domain. A unique subdomain for every article (for example `slug.journal.example.com`) needs a wildcard DNS record and a separate routing/hostname strategy, plus canonical URL and TLS configuration. It is not enabled in this starter.

## Security notes

- Never put `ADMIN_PASSWORD` or `SESSION_SECRET` in frontend JavaScript or commit `.dev.vars`.
- The session cookie is HttpOnly, Secure, SameSite=Strict, and signed server-side.
- Use a strong, unique admin password and keep the Cloudflare account protected with MFA.
