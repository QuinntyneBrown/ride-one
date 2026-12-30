# 0054. A local playlist for course rides

Accepted. Amends 0050 and 0053. Both courses share an ordered list of names and YouTube video IDs. The selected entry repeats on the active clock. The class video remains a separate choice. Store only names, IDs and selection locally. Resolve links without contacting third parties. Use the existing player on selection and retain its unavailable notice and the limitations recorded in ADR 0050.

Load the manager only on demand. Keep its edits separate until Save and close it when the ride leaves. The ride clock continues while editing unless the rider has paused.

Use a native `<dialog>` with `showModal()` for this editor. ADR 0048 measured a 7.90 kB increase in the initial bundle even with a lazy CDK dialog. Managing a playlist is optional on two routes through the ride, so the initial bundle must remain independent of it. Use browser focus containment, Escape and focus restoration. Dispose the dynamically created component on close or route teardown.
