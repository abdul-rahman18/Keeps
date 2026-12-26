# Keeps

A quiet, local-first library for Instagram saved posts. Import an Instagram JSON export, organize the links into collections, add notes and favorites, and revisit them without an algorithmic feed or an Instagram login.

> **Project status:** Keeps is a prototype. Keep your original Instagram exports and independent backups. Some Instagram formats and backup scenarios are not fully tested, and the phone-transfer workflow still needs testing on real devices. See [Known limitations](#known-limitations).

## Privacy in brief

- Your library is stored in the browser's IndexedDB on each device. Importing and searching happen on that device.
- Keeps does not require an Instagram account, credentials, an API key, a cloud database, analytics, or a server for personal data.
- A direct device transfer sends your library over an encrypted WebRTC data channel between browsers. The pairing codes contain connection details, potentially including local network addresses; exchange them privately. No saved-post data is included in the pairing codes.
- Clearing site data, uninstalling an app, changing browsers, losing a device, or browser storage eviction can remove the library. Browser storage is not permanent. Keep the original export and make regular backups.
- Instagram links open the external site and may eventually stop working. An exported link does not mean the original image or video is archived.

## Requirements

- Node.js 22 or newer and npm.
- A current browser with IndexedDB and JavaScript enabled.
- An Instagram data export in JSON format if importing saves.
- For phone transfer: two compatible browsers with WebRTC data channels, ideally on the same Wi-Fi network. Use HTTPS for a deployed copy, or localhost when developing. Network isolation, VPNs, browser privacy settings, or restrictive firewalls may prevent a connection. Keeps does not use a STUN or TURN relay, so connections across different networks generally will not work.

## Run locally

```bash
npm install
npm run dev
```

Open the address Vite prints, normally `http://localhost:5173`. The local development server runs on your computer; `localhost` on a phone refers to the phone, not your computer. To use the app on a phone, deploy an HTTPS copy as described below, then transfer your library directly.

Other commands:

```bash
npm run lint        # ESLint
npm test            # Vitest unit/integration tests
npm run e2e         # Playwright workflow test; install a browser first
npm run build       # Type-check and production build
npm run preview     # Preview the production build locally
```

To install Playwright's Chromium browser, run `npx playwright install chromium`. Some sandboxed environments cannot launch a browser or bind the test server; the end-to-end test needs those permissions. Node and browser requirements for dependencies may change; consult `package.json` and the lockfile.

## Import Instagram saves

1. In Instagram, request and download your information in **JSON** format. Instagram's export menus and formats can change.
2. In Keeps, add a local source account. This is only a label; it does not connect or sign in to Instagram.
3. Select **Import data**, choose the source account, and select your export ZIP or the relevant `saved_posts.json` and `saved_collections.json` files. The import happens locally.
4. Analyze the files, review the counts and warnings, and confirm the import. Matching collections can be merged. Re-importing keeps existing notes, favorites, account associations and collection memberships.

The observed export nests collection item URLs under each collection. Keeps reads those explicit references; other Instagram formats may be unsupported or omit membership information. Collection-only item entries do not establish saved dates. For format details and diagnostic caveats, see [IMPORT_FORMATS.md](IMPORT_FORMATS.md).

Instagram's saved-post JSON often contains links and captions rather than original media. Keeps will not fetch Instagram media automatically or substitute unrelated images. You may attach an image or video already on your device in the post detail view.

## Put your library on a phone without copying the Instagram ZIP

A deployed HTTPS copy of Keeps lets the phone load the app. Each device has its own separate browser database; publishing the application does **not** publish the library.

1. Open Keeps on the computer that already has the imported library. On the phone, open the same version of Keeps. If you want to use an installed home-screen app, install it and open that app **before** transferring: browser tabs and installed apps can have separate storage, especially on iOS. Go to **Settings → Use Keeps on your phone** on both devices.
2. On the computer, choose **Send from this device**. Copy the offer code and send it privately to your phone using a trusted channel.
3. On the phone, choose **Receive on this device**, paste the offer, and select **Create answer**. Send the answer code privately back to your computer.
4. Paste the answer on the computer, select **Connect devices**, and wait for the connection. Select **Send library**.
5. On the phone, review the counts and select **Save library on this device**. The receiving library must be empty; transfer does not overwrite existing data. Once saved, your phone has its own local copy.

This is a **one-time copy**, not automatic synchronization. Edits made later on one device do not appear on the other. Transfer is limited to 256 MiB of encoded data and may require substantial memory for large libraries. A transfer to a nonempty library is intentionally refused. If a connection does not establish, verify both browsers are current, both devices are on the same Wi-Fi, and the network permits peer-to-peer connections; reconnect and exchange fresh codes. Corporate networks and guest Wi-Fi often block direct connections.

The device-transfer flow does not save an Instagram ZIP to the phone. The pairing code can be copied and pasted; code exchange and setup are manual. Some messaging services may store those codes, so choose a channel you trust.

### Install and offline use

On supported Android browsers, use the browser's install option. On iPhone, open the HTTPS site in Safari, then use **Share → Add to Home Screen**. Availability and browser behavior vary. The PWA is configured to cache the application shell; browsing local content should work after it has loaded, but offline behavior and installation have not been verified on every browser or device. External Instagram links require connectivity.

## Back up and restore

Use **Settings → Export backup** to download a Keeps JSON backup including locally attached media, notes, collections, source relationships and settings. Store it somewhere safe. **Restore backup** accepts supported Keeps backup versions. Restoration and collision handling are not yet comprehensively tested; verify your backup separately and retain the Instagram export. Backups are not encrypted by Keeps, so protect the backup file as private data. The device transfer's empty-library safeguard is separate from the existing backup-restore flow.

Account removal deletes the account's exclusive saves, attached media, and empty exclusive collections after confirmation. Shared saves and collections are kept when their source is recorded. The Settings cleanup action can remove empty collections left by accounts deleted in older versions.

## Deploy your own HTTPS copy

Build a static site for any HTTPS host:

```bash
npm ci
npm run build
```

Publish only the generated `dist/` directory to your static host. Do not deploy local backups, Instagram export files, a browser profile, or a database. If your host serves the site from a subdirectory, set `VITE_BASE_PATH` to that path with leading and trailing slashes when building, for example `VITE_BASE_PATH=/Keeps/ npm run build`.

For GitHub Pages, this repository includes a workflow for a repository named `Keeps` under a user account. In the repository's **Settings → Pages**, choose **GitHub Actions** as the source; the workflow deploys pushes to `main` and can also be started manually. The expected URL is `https://<username>.github.io/Keeps/` after successful deployment. If you rename the repository or use a custom domain, update the workflow's `VITE_BASE_PATH` accordingly. A repository push alone does not guarantee that Pages is enabled or that deployment has succeeded.

Static hosting serves the same application to everyone. Each person's library remains in their own browser unless they deliberately transfer or export it. The host will see ordinary HTTP requests for public app files, but Keeps does not intentionally send imported content to it.

## Contributing and publication safety

Never commit real Instagram exports, personal backups, local databases, or media. `.gitignore` excludes common private and generated files, but no ignore list can recognize every private filename. Review every staged file and its contents before publishing. `npm run check:publish` verifies the staged file names against an explicit allowlist; it does not inspect their contents and is not a substitute for review. Fixtures under `src/tests/fixtures` are synthetic.

The code is organized into `src/parsers`, `src/database`, `src/services`, `src/workers`, and `src/features`. [ARCHITECTURE.md](ARCHITECTURE.md) describes persistence and import behavior. [TASKS.md](TASKS.md) records incomplete work.

## Known limitations

- Phone transfers are one-time, manual, same-network peer connections; there is no background or cross-device sync, relay, or merge into a nonempty library.
- Phone transfer and PWA installation/offline behavior have not yet been verified end-to-end on physical phones.
- Imported Instagram collections and metadata vary by export format. The parser supports the observed format and limited provisional variants, not every Instagram schema.
- Original Instagram media is normally not included in saved-post records. Link-only saves remain dependent on Instagram's availability.
- JSON backup/restore needs further hardening, validation and collision testing. Keep independent copies of source exports.
- The current library reads records into memory and virtualizes the displayed timeline. Large-library targets have not been benchmarked and should not be assumed.
- The requested product scope is not complete: advanced collection management, search filters, tags, automatic backups, wider export options, and other features remain in [TASKS.md](TASKS.md).
