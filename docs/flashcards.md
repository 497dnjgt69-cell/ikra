# IKRA Flashcards (v1)
The Flashcards / Kartlar button opens a responsive main-panel workspace, just like Memo. Switching between modes preserves the running focus session, flashcard review session, and any unsaved flashcard editor input. Deck browsing is single-column; statistics, optional editor fields, import, and backup are progressively disclosed.

## Features
- Decks and nested branches; linked parent/child cards; per-deck daily limits.
- Basic, independently scheduled two-way, numbered cloze with optional hints, typed-answer, multiple-choice, and rectangle image-occlusion cards.
- Safe text formatting (bold, italic, strikethrough, code), tags, hints, notes, previews and linked-card navigation.
- Image/audio/video file attachments (50 MB max per file), HTTPS direct media URLs and external link cards. YouTube pages are opened as links, not embedded.
- Adaptive spaced repetition, four grades, early learning/relearning steps, estimated next intervals, undo, suspend/resume, bury/unbury, flag, move and reset.
- Due-only study and free practice (no review schedule changes), search/bulk selection, recall statistics and review forecast.
- CSV/TSV and Anki plain-text import of question/answer/tags; TSV export; JSON collection backup/restore including local attachments.
- TR/EN labels and all existing theme palettes, offline modules.

## Persistence and scheduling
`js/core/flashcards.js` contains domain functions. `js/services/flashcards.js` stores a collection and binary media in the `ikra-flashcards-v1` IndexedDB database. Metadata edits and media attachments are committed atomically in the same transactional write. The existing `mahir-focus-v1` localStorage data is unchanged. The Flashcards backup is separate from the legacy IKRA settings backup.

The scheduler is IKRA's own adaptive interval/ease model inspired by spaced repetition, not a reproduction or implementation of Anki's FSRS scheduler. A card's learning/relearning state is persisted with its due date; reviews due again during a session are reinserted. Daily caps are per individual deck, not aggregate parent caps. Free practice does not affect recall analytics or review dates.

Version 1 is browser-local. Export a JSON backup before resetting browser data. External HTTPS media requires network access and may be blocked by its host. Unreferenced local media is retained to avoid accidental data loss; storage quotas still apply. JSON backups may be large with video. Imported rich HTML is treated as text, never executed.

## Not yet implemented
Native .apkg import/export, full Anki template compatibility/custom HTML/CSS and add-ons, Anki FSRS parameter training, cloud/device sync, automated Anki media imports, and full recovery of Anki review histories. Existing AnkiConnect statistics integration remains unchanged. Multiple generated siblings have independent schedules and can be edited independently.

## Tests
`node --test tests/flashcards.test.js tests/offline.test.js` exercises the scheduler, deck nesting, card types, quotas, history/undo, imports, validation, and offline asset manifest.
`npm ci && npm test` also exercises DOM flows and the existing application when its dev dependencies are available.

