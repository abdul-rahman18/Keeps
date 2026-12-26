# Implementation status

- [x] Inspect available export structures locally without documenting personal values
- [x] Establish documentation and project foundation
- [x] Implement initial IndexedDB schema, observed-format parser, worker analysis and transactional import
- [x] Implement initial responsive library, accounts, collections, notes, favorites and manual links
- [x] Add initial JSON backup/restore and PWA configuration
- [x] Run type-check, lint, unit tests and production build for the timeline update
- [ ] Add and run end-to-end tests and verify the interface in a browser
- [ ] Harden and test backup validation and restore, including collision handling and media
- [ ] Complete import diagnostics (duplicate/new counts before import, cancellation during writes, failed-record reports, broader formats, collection membership mapping)
- [ ] Complete media storage and viewing, local thumbnail support, tags, reviewed state and personal metadata
- [ ] Complete collection management, filters, rediscovery modes, bulk operations and demo mode
- [ ] Complete ZIP backup, exports, storage management and share target
- [ ] Test offline behavior, accessibility, mobile layouts and service worker updates
- [ ] Optimize database querying and memory usage; benchmark large datasets. Current library reads all posts and is not suitable for a 100,000-item claim.
- [ ] Add migrations, broader parser fixtures, integration tests and Playwright workflows

The current implementation is a prototype and does not meet the requested production-ready scope. Do not delete original exports based on it.

- [x] Implement one-time same-network device transfer with a validated restore-to-empty safeguard
- [ ] Verify device transfer end-to-end on real iOS and Android devices; sandbox blocked browser test server
- [ ] Test backup restore, media attachments and offline behavior across browser storage modes
