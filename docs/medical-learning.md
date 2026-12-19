# IKRA Medical Learning Suite (v1.26.0)

The existing Flashcards tab now contains:
- Study modes: daily spaced review, free practice, exam-date planning, weak points, rapid (ten cards), deep study, visual practical and exam mistakes. Only daily review changes the spaced repetition schedule. Exam-date planning uses a daily coverage target, not a guarantee of mastery.
- Anatomy and histology cards: front image, optional per-region masks and labeled answers, independent review schedules and image zoom. Clinical cases reveal findings in stages; mechanism cards list an ordered sequence.
- Knowledge map: nested decks, parent/child cards and bilateral related-card links.
- Card editor: expandable settings, templates, safe rich text (tables, emphasis, superscripts/subscripts), live preview, attachment drag/drop and ordering, image/audio/video/PDF attachments up to 50 MB each, HTTPS links, Memo and Library references. Slides can be exported as images/PDF and attached; PDF page links open the native viewer. YouTube links open externally.
- Exam builder: mixed, multiple choice, true/false, short answer, image and clinical questions drawn from saved cards. Choices are built from saved answers and user-authored distractors; review them for correctness, especially where wording or synonyms are ambiguous. Exact short answers are matched automatically; other responses are self-graded against the saved answer. An exam can contain fewer questions than requested when eligible cards are limited.
- Mistakes are represented by original card IDs rather than duplicate cards. A correct later exam response or acknowledging a mistake in its dedicated study mode removes the card from that list.
- Knowledge analytics use actual review history, weak-point indicators, scheduled reviews and topic breakdowns. The adjustable retention target is a heuristic interval control, not a calibrated FSRS probability prediction.

Collection and media stay in IndexedDB. Optional learning fields are backward-compatible with the prior JSON backup format. Export a full JSON backup before moving between devices. The Academic Folio layout is preserved; all features work across themes, in the main IKRA panel.
