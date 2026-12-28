# Metro Studio website

Live at **https://metro-studio.co.uk**. Built with [Eleventy](https://www.11ty.dev/), hosted free on GitHub Pages, and edited through a free CMS at **https://metro-studio.co.uk/admin/**.

## Adding and editing projects (the CMS)

1. Go to **metro-studio.co.uk/admin/** and choose **Sign In Using Access Token**.
2. The first time only, you'll need a GitHub access token:
   - The sign-in box links straight to GitHub's token page. Or go to GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
   - **Repository access:** *Only select repositories* → `metro-studio-site`.
   - **Permissions:** *Contents* → **Read and write**.
   - Generate it, copy it and paste it into the CMS. Your browser remembers it, so you won't need it again on that device.
3. Click **Projects → New Project**, fill in the fields, upload screenshots, then **Save**.
4. About a minute later the website updates itself. You can follow progress on the repository's **Actions** tab.

Tips:
- **Order** controls the running order (1 first). The first three appear on the home page, and the first seven with **Show in top menu** switched on appear in the Projects menu.
- **Show in top menu** switched off keeps a project on the Projects page, but out of the top menu and the footer.
- **Main image is a:** choose *Brand artwork* for logos and guidelines, so they aren't shown in a browser window.
- **Services** ticks decide which service pages a project appears on.
- **Status: Concept** marks work that didn't launch. The "Visit the website" button is hidden for concept projects.
- Uploaded photos are resized and converted to WebP automatically.
- It's all free: Sveltia CMS is open source, content is stored in this GitHub repository, and GitHub Pages hosts the site.

## How it's organised

```
src/
├── index.njk                 Home
├── projects/                 One .md file per project (this is what the CMS edits)
│   └── index.njk             The /projects page
├── apps/                     /apps, /apps/enroute, /apps/mywashingline
├── services/                 /services plus one page per service
├── about/                    /about, /about/skills, /about/contact
├── privacy.njk, 404.njk
├── _data/                    site.json (email, URL), serviceList.json, apps.json
├── _includes/                layouts (base, project, service) and partials (nav, footer, cards)
├── concepts/                 Interactive concepts, copied as they are (gov-one, newcastle)
├── admin/                    The CMS: index.html and config.yml
└── assets/                   CSS, JS, images (project screenshots in assets/img/projects)
brand/                        The M mark as SVG (black, white, current colour) and the original logo
eleventy.config.js            Build settings
.github/workflows/pages.yml   Builds and publishes on every push to main
```

The old `/enroute/` and `/mywashingline/` addresses redirect to their new homes under `/apps/`.

## Link previews and the bookmark icon

When a page is shared on WhatsApp, iMessage, LinkedIn and so on, it shows a picture, a title and a description.

- **Projects** do this by themselves. The picture is made from the desktop and mobile screenshots on the card colour, the title is "*Project name*, a project from Metro Studio" (or "a concept" if the status is Concept), and the description is the Summary. Change them in the CMS and the preview changes too.
- **Other pages** use their own title and description. Their pictures are set in `src/_data/shareCards.json`; a page that isn't listed gets the M.
- The pictures are drawn by `tools/share-images.mjs` during each build, into `/share/`.
- Chat apps remember a preview for a while, and messages already sent won't change.
- `src/apple-touch-icon.png` is the icon iPhones use for Favourites and the Home Screen.

## Google and other search engines

- Titles for search results come from `search_title` (or `title`) at the top of each page; descriptions from `description`, or a project's Summary.
- `tools/search-facts.mjs` tells search engines who the studio is, what each page is and where it sits. It uses `src/_data/site.json`, so keep the email, location and profile links there correct, and only add facts that are true and visible on the site.
- `/sitemap.xml` and `/llms.txt` update themselves.
- To prove ownership to Google Search Console, put its code in `google_verification` in `src/_data/site.json`.

## Google Analytics

The ID is `analytics_id` in `src/_data/site.json`; empty it to switch analytics off everywhere. It's on unless a visitor opts out (`src/assets/js/analytics.js`). UK law allows that only while Google uses the data just for us, so keep data sharing, Google signals, user-provided data and Google Ads links switched off in the Analytics account. The concepts and the CMS don't use it. Don't add Google Tag Manager: it can put any code on the site, and the CMS sign-in shares this address. If you change what is collected, update `src/privacy.njk` too.

## Keeping it safe

The editor's code comes from this site, at the version fixed in `package.json`, so nobody else can change it. To update it: `npm install -D -E @sveltia/cms@<version>`, change the version number in `src/admin/index.html` too, test `/admin`, then publish. Sign in with a fine-grained GitHub token that covers this repository only.

- Every page has a Content Security Policy, so only this site's own files, and Google Analytics, can run. If you add something from another website (a video, a font, analytics), it stays blocked until you allow it in `src/_includes/layouts/base.njk`.
- The publishing steps in `.github/workflows/pages.yml` are fixed to exact versions. Dependabot suggests updates each week.
- Commit with GitHub's private address (`…@users.noreply.github.com`), never a personal one. This repository is public.
- `tools/privacy-check.mjs` looks for private email addresses, computer names, folder paths and hidden details in photos. It runs before every publish, and on the studio's Mac before anything is sent to GitHub. It can't read words inside a picture, so check screenshots for real names yourself.

## GOV.One

The case study is `src/projects/gov-one.md` and the concept is `src/concepts/gov-one/`. It works from this site alone. Its AI and council lookup run in a small free Cloudflare Worker, set in `config.js` there. If that is empty or down, the concept carries on with GOV.UK's own search.

The Newcastle concept works the same way: `src/projects/newcastle-council.md` and `src/concepts/newcastle/`, with version one in its `gds/` folder. It has its own separate Worker, `newcastle-concept-api`. The files there are generated, so change the originals and rebuild instead of editing them here.

## Working on your Mac

```bash
cd path/to/metro-studio-site && npm install
```

```bash
cd path/to/metro-studio-site && npm start
```

Then open http://localhost:4173. The page reloads as you edit. `npm run build` writes the finished site to `_site.nosync/`. The `.nosync` names, here and on `node_modules.nosync`, stop iCloud from offloading those folders, which otherwise freezes the build. `npm install` can swap the `node_modules` link for a real folder. If it does, delete `node_modules.nosync`, rename `node_modules` to `node_modules.nosync`, then run `ln -s node_modules.nosync node_modules`.

## Hosting and domain

- **GitHub Pages:** the workflow in `.github/workflows/pages.yml` runs `npm ci && npm run build` and publishes `_site.nosync/`. It's free, and HTTPS is enforced.
- **Domain:** `metro-studio.co.uk` is registered and its DNS is managed at **GoDaddy**. Four `A` records point `@` to GitHub (185.199.108–111.153), and `www` is a `CNAME` to `danehamiltonn.github.io`. Microsoft 365 email records (MX, SPF, Autodiscover, Teams) are separate. Don't change them. A backup of the records from before the switch is kept on the Mac as `dns-backup-2026-11-16.md` (not in this public repo).

## Still to swap in

- **App Store badges:** replace "Tell me when it launches" / "Join the beta" once each app is live.
- **MyWashingLine screenshots:** the phone screens are built in HTML. Swap in real screenshots when you have them.
- **Enroute Lock Screen screenshot:** retake it without the *Allow Live Activities?* prompt.
- **Project images:** the five case studies use screenshots of each live site's home page. Add more through the CMS gallery: logos, print work, before-and-afters.
