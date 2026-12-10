# In & Out — Services and Solutions

A complete, separate construction website and local content studio, built for a design presentation in Visual Studio Code. It uses the supplied In & Out logo, navy branding, local architectural photography, and locally bundled fonts.

## Share the website

**Public design preview:** [nebojsamandic.github.io/inandout](https://nebojsamandic.github.io/inandout/)

The repository includes two ways to review the website:

| Version | What works |
| --- | --- |
| **GitHub Pages** (`docs/`) | The complete public design, service directory, job filters, sample project albums, journal, responsive layouts, and smooth navigation. The request form demonstrates validation and confirmation, but sends and saves nothing. The admin link explains the preview. |
| **Local Node website** (`public/` + `server.mjs`) | The full content studio, real local sign-in, album uploads, story/service editing, and an inquiry inbox stored on the computer running it. Email delivery is not connected. |

The Pages version is a review link, not a shared database or live customer-inquiry system. Your local `.local-data` folder is never included in the Pages build or committed to GitHub.

## Version 1.2.0 — GitHub Pages preview

This release restores the correct local project structure and adds a dedicated static Pages build. Asset paths work under `/inandout/`, and real hash links support copied URLs, new tabs, refresh, and Back/Forward navigation. For example:

`https://nebojsamandic.github.io/inandout/#/services/kitchen?task=kitchen-tile-backsplashes`

To rebuild the shareable preview after changes to the source:

```bash
npm run build:pages
npm test
```

Commit the updated source and generated `docs/` folder to `main`. GitHub Pages is configured to deploy from **main → /docs**. The build includes an empty `.nojekyll` file, so no Jekyll theme or dependencies are required.

The generator reads only `data/seed.json` and named public assets. It includes published illustrative studies marked `isDemo: true`, strips unknown/private fields, and rejects private upload paths. It never reads saved admin accounts, requests, or local uploads. The static output has no backend files or login credentials.

For a different repository path, use:

```bash
node scripts/build-pages.mjs --base /your-repository/ --out docs
```

Only the generated HTML gets the Pages configuration. Running `npm start` continues to use the complete local application. For a live shared admin and delivered inquiries, deploy that Node application on hosting that can run the backend and connect the chosen email service.

## Version 1.1.0 — logo and navigation update

This update adds a wider horizontal logo with a transparent background, so it blends into the white header, and brief, smoother page transitions. Navigation motion respects the browser's **reduced motion** preference.

The reusable website logo is `public/assets/logo-horizontal.png`. A separate copy is supplied as **InOut-Logo-Transparent.png** for use in other materials. Preserve its proportions when resizing it.

### Upgrade an existing copy

1. Stop the running website with **Ctrl+C** in its terminal.
2. Back up the existing project folder, including the hidden **`.local-data`** folder.
3. Extract the new version into a separate folder. Copy/merge its updated source files into your existing project, replacing matching source files and merging the `public` folder and its assets. Keep the existing **`.local-data` folder and any local configuration untouched**; merge the project contents rather than replacing the entire project folder.
4. In the existing project folder, run **`npm start`** again.
5. Refresh the browser at **http://localhost:3000** (or your chosen port). If an old logo or layout remains, use **Ctrl+Shift+R** on Windows/Linux or **Command+Shift+R** on macOS.

Your saved stories, uploaded photos, services, requests, settings, and admin credentials remain in `.local-data`. Restarting ends the current admin session; sign in again with your existing credentials. No dependency installation is needed for this update.

## Start the website

You need **Node.js 22 or newer**. No third-party packages need to be installed.

1. Extract the complete project folder.
2. Open the folder, or `in-and-out.code-workspace`, in Visual Studio Code.
3. Open the integrated terminal in the project folder.
4. Run:

```bash
npm start
```

5. Open **http://localhost:3000** in your browser.

The server stays running until you press **Ctrl+C** in that terminal. Do not open `public/index.html` directly or use a static Live Server extension; the content studio and request form use the included Node server.

You can also press **F5** in Visual Studio Code using the included “Run In & Out website” configuration. On Windows, `start-local.bat` starts the same server. On macOS, `start-local.command` does the same when Node is available in your shell.

If port 3000 is in use:

```bash
node server.mjs --port 3001
```

Then open **http://localhost:3001**.

## Admin access

Use the small **Admin login** link at the bottom of any public page, or go to **http://localhost:3000/admin**.

| Field | Local demo value |
| --- | --- |
| Username | `admin` |
| Password | `InOutPreview!26` |

The public navigation does not advertise the admin area. Login is enforced by the server; knowing the URL alone does not grant write access. The sign-in page has a “Local preview access” disclosure for this demonstration. These are intentionally shared demo credentials, not production credentials.

## Present the website

A simple walkthrough:

1. **Home:** show the branding, service overview, featured stories, process, and FAQ.
2. **Services → Kitchens:** choose **Tile backsplashes**. The **Our Work** sidebar filters to stories tagged with that job.
3. **Open a story:** show its description, service tags, album, captions, and full-screen photo viewer.
4. **Admin → Project stories:** edit a story or create one, upload multiple pictures, choose a cover, add captions, reorder pictures, and choose service/job tags.
5. **Publish or save a draft:** published stories appear on the website; drafts remain in the studio. The date is a display date, not a publishing schedule.
6. **Admin → Services & jobs:** edit a category or add/remove individual jobs. Story tags stay linked when a category is edited. Removed categories/jobs are removed from related tags.
7. **Start your project:** submit sample contact details and a project description. Then open **Admin → Project requests** to see it. Nothing is emailed.

## Included pages and features

### Public website

- Home page using the supplied logo and navy color palette.
- Searchable, grouped service directory with **19 starting categories and 228 specific jobs**.
- Individual service pages with job selection and automatically matching **Our Work** albums.
- **Our Work** visual gallery and **Journal** story index, sharing the same editable posts.
- Individual project stories with multi-image albums, image captions, descriptive alternative text, related stories, and a keyboard-friendly lightbox.
- About page and editable company description.
- Project request form: name, email, optional phone and project postal code, multiple services, description, preferred timing, optional budget, and contact consent.
- Mobile layouts, collapsible navigation, keyboard focus styles, reduced-motion support, accessible form labels, and error/empty states.
- Preview privacy notices and `noindex` directives for the design demonstration.

### Content studio

- Login/logout, dashboard counts, and server-enforced access protection.
- Create, edit, delete, draft, and publish blog/project stories.
- Upload multiple JPG, PNG, or WebP images: **8 MB per image, 30 images per album**.
- Choose the album cover, reorder photos, and edit captions and image descriptions.
- Tag stories to multiple service categories and specific jobs.
- Choose featured stories for the home page; up to three are shown.
- Add, edit, and remove service categories and individual jobs.
- Project inbox with **New / Contacted / Archived** statuses and deletion.
- Public phone, email, service area, brand line, and About text settings.
- Downloadable JSON content export.
- Confirmation dialogs for deletion and unsaved edits.

## What is sample content?

The six starting albums are explicitly labeled **Design study** and use illustrative stock photographs. They do not represent completed In & Out work. The copy does not invent clients, reviews, license/insurance claims, years in business, a service area, or business contact details.

The service list is an original, broad, editable starting catalog. The owner should confirm which work the company actually offers before publication, especially specialist work. Add genuine projects and replace/remove the demonstration stories when ready.

Photo sources, photographer credits, and font license details are in `public/assets/credits.json`. Font license files are included. Fonts and photographs are served locally; the website does not require a CDN or external asset calls.

## How local saving works

On its first run, the server copies `data/seed.json` into `.local-data/content.json`. After that, the saved local content is used. Editing the seed does not overwrite existing saved content.

- `.local-data/content.json`: categories, posts, settings, and inquiries.
- `.local-data/uploads/`: uploaded album images.
- `.local-data/admin.json`: salted password hash and username.
- Login sessions live in server memory and expire after eight hours. Restarting the server signs the admin out; content and photos remain saved.

Keep the **entire project folder, including `.local-data`**, to preserve a presentation you have customized. Hidden files/folders need to be included in a manual backup. The admin JSON export contains records, not the uploaded image bytes.

## Configuration

Optional environment variables:

| Variable | Default | Use |
| --- | --- | --- |
| `PORT` | `3000` | Server port; `--port` takes precedence. |
| `HOST` | `127.0.0.1` | Loopback by default. `npm run dev` binds to all interfaces for a managed development preview. |
| `DATA_DIR` | `.local-data` beside the server | Alternative local data folder, useful for isolated testing. |
| `ADMIN_USER` | `admin` | Admin username on the **first run**. |
| `ADMIN_PASSWORD` | `InOutPreview!26` | Admin password on the **first run**. |

Admin credentials are stored as a salted scrypt hash. Setting environment variables after `.local-data/admin.json` exists does not replace that credential. The code intentionally has no public account registration or password-reset email flow.

## Before a public launch

The current request is a local design demo. A future public release should include the following concrete setup:

1. Confirm the real business details, service scope, and portfolio photographs.
2. Choose production hosting and durable storage. The included JSON file store is for a single local server, not distributed/serverless hosting.
3. Configure private admin credentials, remove the demo credential disclosure, and configure production session/cookie/proxy settings over HTTPS.
4. Connect an email provider to the request handler in `server.mjs`, with the desired inquiry recipient kept in server-side configuration. **Changing the public contact email in Settings does not enable inquiry delivery.**
5. Add the domain/DNS, production privacy wording, and search-engine metadata, and remove the preview `noindex`/robots restrictions when publication is intended.
6. Add operational backups and production abuse controls appropriate to the chosen host.

The current server already validates content, validates upload file signatures, escapes displayed text, uses HTTP-only session cookies, checks CSRF tokens/origins, and limits login/request attempts. The visible “Admin login” link is only navigation; server-side authentication controls the studio.

## Source structure

| File/folder | Purpose |
| --- | --- |
| `server.mjs` | Node HTTP server, authentication, local storage, uploads, and inquiry API. |
| `public/index.html` | Application entry point. |
| `public/app.js` | Public pages, service/story rendering, inquiry form, navigation, and photo viewer. |
| `public/studio.js` | Admin screens, upload controls, story editor, services editor, inbox, and settings. |
| `public/styles.css` | Public and admin styling and responsive layouts. |
| `public/assets/` | Extracted logo, local photos/fonts, icon, and asset credits. |
| `data/seed.json` | The original service catalog and six sample albums. |
| `test/server.test.mjs` | Isolated integration checks with temporary test data. |
| `.vscode/` | Run/debug configuration and development task. |

## Verification

Run:

```bash
npm test
```

The integration suite starts an isolated temporary server, verifies protected admin access, CSRF/origin checks, valid and invalid uploads, categories/jobs/tags, drafts/publishing, inquiry validation/statuses, deletion cleanup, content export, logout, and persistence across restart. It does not touch the presentation’s saved content.

The development preview has also been checked in the browser for the public page layout, service-to-story filtering, album navigation, studio sign-in, and editing workflows.
