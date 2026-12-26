# Architecture

Keeps is a client-only React application. Dexie stores canonical posts, account associations, collections and membership separately. Import parsing runs in a worker and writes are performed in a transaction. The browser is the trust boundary; no user data is sent to a server. The service worker caches only the app shell. Data formats and repository operations are separated from presentation to permit future adapters and synchronization.

## Current limitations

This is an unverified prototype. The UI currently reads all records into memory and only virtualizes rendered rows. It does not yet meet the requested large-library target. The initial schema does not yet include media blobs, tags or migration paths. Backup restoration is not sufficiently validated for production use. The parser supports the observed label-value records and a provisional generic href traversal; observed nested collection records import explicit post memberships, while unrecognized structures do not produce guessed memberships. ZIP analysis enforces compressed-input, entry, expanded-size and path limits, but has not yet been security-tested. No benchmark results are available.

## Collection ownership

Collection sources are recorded separately from collection membership so a collection can be shared even when empty. Removing an account removes its associations and deletes its account-owned collections only if no other recorded source or remaining membership exists. User-created collections are preserved. The database upgrade reconstructs sources from existing collection owners and memberships; it cannot recover an empty collection's previously unrecorded cross-account associations. Settings offers a confirmed cleanup of empty collections left by accounts removed before this change.

## Direct device transfer

A user may explicitly create a one-time WebRTC data channel between two browsers. SDP offer and answer codes are exchanged manually over a user-selected channel; Keeps uses no signaling, STUN, TURN or relay server. The data channel carries a versioned snapshot after both devices connect. The receiver validates structure and references and only writes into an empty library in one transaction. Local media is encoded into the snapshot. Transfers are capped at 256 MiB of encoded data and do not synchronize later edits. Pairing codes contain network connection details and must be shared privately. Real-device interoperability and the browser-to-browser workflow have not yet been verified in this environment.
