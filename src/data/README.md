# Content

`collection.json` holds every fable and life teaching shown in the app, in display order. Edit it directly. Locally the dev server picks up changes on reload; in production, pushing to the publishing branch publishes them (see the main README). Invalid content is rejected and the previous version keeps serving.

## Entry fields

| Field | Rules |
| --- | --- |
| `id` | Unique, lowercase, hyphenated. Never change an existing id: bookmarks are stored by it. |
| `kind` | `"fable"` or `"teaching"`. Controls labels such as “Read the story” vs “Read teaching”. |
| `title` | Shown in the reader, indexes, and copied quote credit. |
| `theme` | A single word. Becomes a filter button; reuse existing themes where possible. |
| `scene` | `"autumn"`, `"winter"`, `"spring"`, or `"summer"` — the painting used. |
| `lines` | The featured quote. `\|` marks a deliberate line break on the home page (fables use these; teachings reflow). `<em>…</em>` emphasizes words. |
| `story` | Paragraphs of the full text. `<em>…</em>` is the only markup; `\n` inside a paragraph is a line break in teachings. |

The quote with `|` and `<em>` removed should appear word for word in one `story` paragraph, so the reader can highlight it.

## Order

Entries can be added, removed, or reordered. Bookmarks are stored by `id`, so removing an entry shows saved copies as "no longer published" rather than pointing them at another entry.
