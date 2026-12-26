# Instagram import formats

Two local Instagram exports were inspected without recording personal values. Both contain `your_instagram_activity/saved/saved_posts.json` and `saved_collections.json`. Their top-level records contain `timestamp`, `media`, and `label_values`.

In the observed collection format, a collection's `label_values` includes a name and a nested `dict` list. Each item in that list has a further `dict` with a URL label, and often caption and title labels. Keeps imports each explicit post URL as a member of its containing collection. Some formats may list collection names without supported item references; Keeps will not guess those memberships. Collection item records do not establish an individual saved timestamp, so those dates remain unknown unless available from the saved-post records.

The inspected exports contain UTF-8 bytes represented as escaped Latin-1 code points in text fields. Keeps repairs recognizable, valid sequences when displaying existing imported captions and collection names, and when parsing new imports. It preserves existing database values rather than rewriting them. The inspected saved-post records have empty `media` arrays; the original photos and videos cannot be recovered from those records. A local image or video can be attached manually in a post's detail view.

To repair a library imported by a previous version, re-import the original export or its `saved_collections.json` into the same account, with **Merge matching collection names** enabled. Existing posts, notes, favorites, timestamps, and memberships are preserved. Import the saved-post file as well if you want the saved dates it provides. Re-importing is idempotent for account associations and collection membership.
