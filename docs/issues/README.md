# Telo Ride 1 issues

From `frontend/`, run `npm run issues` and open [the viewer](http://127.0.0.1:4321).
Set `PORT` to change the port. To browse without a server, open
[the viewer file](../../tools/issues-viewer/index.html) in Chrome or Edge and select
the repository root.

## Create an issue

Copy [TEMPLATE.md](TEMPLATE.md) to `NNN-short-slug.md`. Start at `001` and use the
next number in sequence. Never skip or reuse a number. The viewer shows
`README.md` as an overview and excludes both it and `TEMPLATE.md` from slice metrics.

Use the same number in the first heading and keep the metadata on one line.

```markdown
# 001 — Title

**Status:** Open · **Type:** Slice · **Journey:** J01 · **Effort:** 2 days
```

- Set status to `Open` or `Completed`. The viewer also counts `Done` and `Closed` as complete.
- Choose `Slice` or `Epic`. Slice metrics exclude epics.
- Use the number from [journeys](../journeys.md) in the form `J01`, or use `n/a`.
- Estimate effort in working days.
- Mark checklist items with `- [ ]` or `- [x]` so the viewer can count progress.
- Use relative links to Markdown files under `docs/` to open them in the viewer.

## Issues

- [001 — Caribana Parade laps](001-caribana-parade-laps.md)
- [002 — Manage a YouTube playlist during a ride](002-youtube-playlist.md)
