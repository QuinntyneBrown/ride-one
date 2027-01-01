# Lessons learned

What each slice of [`detailed-journeys.md`](detailed-journeys.md) taught about building Telo Ride
faster, so the next slice starts where the last one finished. It is a working tool, not a diary: a
lesson earns its place only if it saves time or prevents a mistake in a later slice.

## How to use it

1. **Before a slice:** read the standing lessons and the latest log entry. Put the lessons that fit
   the slice in its todo list, and apply them as you go.
2. **After a slice, before it merges:** add its entry at the top of the log, in the shape below.
   - _Applied from earlier:_ each earlier lesson you applied and its result: **saved time**, **no
     effect**, **did not apply**, or **made it worse**, with a sentence on why.
   - _What slowed it down:_ the few things that cost the most time, plainly.
   - _New lessons:_ each one as what happened, then what to do next time, concrete enough to follow
     (a command, a file, a value).
3. **Keep the standing lessons current:** add each new lesson to the table, fill in _Applied in_
   and _Result_ for the ones you used, and remove a lesson that twice had no effect or that the
   code, a tool or `AGENTS.md` now makes automatic.

The same step updates **% complete** in [`detailed-journeys.md`](detailed-journeys.md) and
[`journeys.md`](journeys.md).

## Standing lessons

| #    | Lesson                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | From       | Applied in                                                                                                                                                                                                                                                                                      | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| L1   | Work the slice in its own worktree, cut from `origin/telo-ride`, with its own `npm ci` in `frontend/` (never a `node_modules` symlink) and `.cache` symlinked before anything writes there; stage named paths only; in zsh, write paths out rather than in one `$VAR`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 1.1        | 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 4.1, 4.2, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 9.1, 9.2, 9.3, 9.4, 10.1, 10.2, 10.3, 10.4                                                                                           | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L2   | Run specs, verify and the film's recording with `E2E_PORT=4377` (or another free port from 4370 to 4399); other checkouts on this machine hold 4300 and sometimes 4310. Never kill whatever holds a port: stop only a server this session started, by the process id it kept.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 1.1        | 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 4.1, 4.2, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 9.1, 9.2, 9.3, 9.4, 10.1, 10.2, 10.3, 10.4, 28.6, 28.7, 29.1, 29.2, 30.1, 28.8, 30.2, 30.3, 30.4, 30.5, 30.6, 31.1, 31.2, 31.3, 37.2 | Saved time; in 30.2: every run on 4310, and 4300 was never touched; in 30.3: every run on 4310, which another checkout held for a moment (L197); in 30.4: every spec, verify and recording run on 4377, the port clear before each, and neither 4300 nor 4310 was touched; saved time in 30.5: every spec, verify and recording run on 4377, the port read before each server and the one server stopped by its process id; saved time in 30.6: every spec, verify and recording run on 4377, the port read before each server, and each of the five servers started stopped by its process id; saved time in 31.2: every spec, verify and recording run on 4377; the film's server stopped by its process id; saved time in 31.3: 4377 throughout, the film's server stopped by its process id; saved time in 37.2: 4377 throughout; the film's server stopped by its process id                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| L3   | Run `npm run format` and `npx eslint --fix` (frontend) or `dotnet format` (backend) before the first verify after any CLI or config edit.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 1.1        | 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 4.1, 4.2, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 9.1, 9.2, 9.3, 9.4, 10.1, 10.2, 10.3, 10.4, 28.6, 28.7, 29.1, 29.2, 30.1, 28.8, 30.2, 30.3, 30.4, 30.5, 30.6, 31.1, 31.2, 31.3, 37.2 | Saved time; in 30.2: prettier before each lint; format never failed verify; in 30.3: prettier after each edit; format never failed verify; saved time in 30.4: prettier and `eslint --fix` on the four spec files before verify, which passed first time; saved time in 30.5: prettier before each verify, which passed each time; `eslint --fix e2e` is not the repo's lint (the specs are type-checked only) and changed nothing, so `npm run lint` is the check; saved time in 30.6: prettier after each edit and `npm run lint` before verify, which passed each time; saved time in 31.2: prettier before each build; format never failed verify; saved time in 31.3; saved time in 37.2: format never failed verify                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| L4   | A link or button in `components` is an attribute component (`a[wz-…]`, `button[wz-…]`); the app adds `routerLink` and `routerLinkActive` (ADR 0024).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 1.1        | 1.2, 1.3, 1.4, 2.1, 2.2, 7.1, 7.2, 7.3, 7.4, 7.5                                                                                                                                                                                                                                                | Saved time: `raised` joined `wz-button`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| L5   | Read the initial chunk in the build output after every route or import change; the baseline is 260.26 kB raw against a 264 kB warning. To see what grew it, `npx ng build ride --stats-json` and read `outputs[main-*.js].inputs` in `dist/ride/browser-stats.json` (delete it after).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 1.1        | 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 4.1, 4.2, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 9.2, 9.3, 9.4, 10.1, 10.2, 10.3, 10.4, 14.1                                                                                                                             | Saved time: it caught 10 kB in the initial chunk that verify let through (L54)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| L6   | Reuse the measured boom bap track in `docs/videos/assets/music/`; if a new one is needed, download it through headed Chromium.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 1.1        | 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 4.1, 4.2, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 9.2                                                                                                                                  | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L7   | Review every scene with `--frame` on one contact sheet before the full encode, and open any headline or terminal edge at full size; encode in the background with `--crf 23` for films over 2 minutes. Use `headline--md` for scene titles: `--lg` clips italic overhang.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 1.1        | 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 4.1, 4.2, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 9.2, 9.3, 9.4, 10.1, 10.2, 10.3                                                                                                      | Saved time: the full-size frames found two terminals that rendered their tags as HTML (L56)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| L8   | Backend packages: EF Core on 10.0.x (11 needs .NET 11), MediatR 12.5 (last Apache 2.0), xUnit v3 on Microsoft Testing Platform (`backend/global.json`); probe a new package in a scratch project before an ADR names it; pin a vulnerable transitive package in `Directory.Packages.props`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 1.2        | 1.3, 1.4, 6.1                                                                                                                                                                                                                                                                                   | Saved time: `Microsoft.Extensions.Logging.Abstractions` joined at 10.0.13 beside EF Core                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| L9   | A backend acceptance test is a fixture subclassing `TeloRideApiFactory` (`ConfigureServices` injects the fault); `ProbeController` and `SignedInProbeApi` stand in for endpoints and sign-in until features add theirs; await with `EventProbe<T>` (spans and hub events), never sleep; a hub test connects `HubConnectionBuilder` through `Server.CreateHandler()`; prove a guard by removing it once.                                                                                                                                                                                                                                                                                                                                                                                                                 | 1.2        | 1.3, 1.4, 2.2, 6.1, 9.2, 9.3, 9.4, 10.1, 10.2, 10.3, 10.4                                                                                                                                                                                                                                       | Saved time: `SessionTests` drove a real cookie through `HandleCookies` on the `SignInApi` fixture                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| L10  | A film scene's id is its element's DOM id: never name a scene `errors`, `captions`, `play`, `frame` or `stage`, which `film.css` and the runtime already use.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 1.2        | 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 4.1, 4.2, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 9.2                                                                                                                                       | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L11  | Prove a test double from the outside: a spec drives the browser API through a helper (`AppCalls`) until the app's own client exists; prove its guard with `test.fail()`, and run once without it to read the failure's reason.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 1.3        | 1.4                                                                                                                                                                                                                                                                                             | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L12  | In zsh and BSD tools: quote globs in arguments (`--include='*.cs'`), and replace whole words with `perl -pi -e 's/\bOld\b/New/g'`; BSD `sed` has no `\b`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 1.3        | 1.4, 2.1, 2.2, 2.3                                                                                                                                                                                                                                                                              | Skipped once: an unquoted glob cost a command                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| L13  | Never symlink `node_modules` into a worktree: when verify's stamp (`node_modules/.verify-lock-hash`) does not match, its `npm ci` empties the linked main checkout's `node_modules` and installs into the worktree. After `npm ci` in a checkout by hand, write the stamp so verify skips the reinstall.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 1.3        | 1.4, 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 4.1, 4.2, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 9.2                                                                                                                                            | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L14  | For a production-like local run, `dotnet run --no-launch-profile` (`launchSettings.json` otherwise overrides `ASPNETCORE_URLS` and the environment), and `-- --webroot ../frontend/dist/ride/browser` to serve a build without copying it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 1.4        | 2.2                                                                                                                                                                                                                                                                                             | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L15  | Prove a workflow change on GitHub before merging: push the slice's branch (CI runs on every push), `gh run watch <id> --exit-status`, read the job times, then delete the remote branch after the merge.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 1.4        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L16  | A hosting test's web root is an in-memory `IFileProvider` set with `PostConfigure<StaticFileOptions>` (`HostedAppApi`), so it reads no file.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 1.4        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L17  | Judge verify by its exit status: `if E2E_PORT=4310 node tools/verify/verify.mjs > log 2>&1; then git commit …; fi`. Piping it to `grep` succeeds whatever verify did, and once committed a failing build.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 2.1        | 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 4.1, 4.2, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 9.1, 28.6, 28.7, 29.1, 29.2, 30.1, 28.8, 30.2, 30.3, 30.4, 30.5, 30.6, 31.1, 31.2, 31.3, 37.2                                                            | Saved time; saved time in 30.2: three verify runs, each judged by its exit status written to a file; saved time in 30.3: three verify runs, each judged by its exit status written to a file; saved time in 30.4: three verify runs, each judged by the exit status written under its output; saved time in 30.5: three verify runs, each judged by its exit status; saved time in 30.6: four verify runs, each judged by its exit status; saved time in 31.2: three verify runs, each judged by its exit status; saved time in 31.3: verify exited 0 before the first edit, after the code and before the commit; saved time in 37.2: four verify runs, each judged by its exit status                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| L18  | Bind an app-wide service the first screen needs (the bike connection, the ticker) in the providers of the lazy parent route in `ride.routes.ts`, not in `app.config.ts`: one instance serves every screen and its code leaves the initial chunk.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 2.1        | 2.2, 2.3, 2.4                                                                                                                                                                                                                                                                                   | Saved time: the header reads the route-bound connection                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| L19  | What only a development build does gets a `*.development.spec.ts`, run by Playwright's `development` project against the development build on the next port; the `chromium` project proves the production build does not.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 2.1        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L20  | Web Bluetooth in `domain`: start the file with `/// <reference types="web-bluetooth" />` (the app's tsconfig loads no ambient types), and type byte encoders `Uint8Array<ArrayBuffer>` so they pass as a `BufferSource`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 2.1        | 2.3, 2.4                                                                                                                                                                                                                                                                                        | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L21  | `WebApplicationFactory.CreateClient(new() { … })` takes its base address from that options object (`http://localhost`), not from `ClientOptions`: set `BaseAddress` in it. `UseHsts` leaves `localhost` out, so an HSTS test runs at another host in the Production environment (`ProductionApi`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 2.2        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L22  | A scripted multi-file edit stops the step on its first miss: end the heredoc with `&&` before the next command (or `set -e`). A failed `assert` in `python3 - <<'EOF'` does not stop the lines after it, and a commit went out without its template change.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 2.2        | 2.3, 5.4                                                                                                                                                                                                                                                                                        | Made it worse once: a heredoc's failed assert, then a newline, and the commit and push still ran (L49)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| L23  | The browser's own states come from the fake Bluetooth: `bluetooth.remove()` (Safari, Firefox), `servePlainHttp()` (no secure context, no Bluetooth) and `restore()` on the current page; no other browser and no http host.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 2.2        | 2.3, 2.4                                                                                                                                                                                                                                                                                        | Saved time: adapter, drop and power joined it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| L24  | A film diagram's `.node` name is set in capitals: put code identifiers (`isSecureContext`) in its small note, and plain words in its name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 2.2        | 2.3, 2.4                                                                                                                                                                                                                                                                                        | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L25  | Make a scripted multi-file edit all or nothing: collect `(path, old, new)`, assert each `old` occurs once in its file's text, and write the files only after every assert passed. An assert that fails midway leaves the earlier files edited.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 2.3        | 2.4, 3.1, 3.2, 3.3, 4.1, 4.2, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4, 8.5, 8.7, 9.1, 9.2, 9.3, 9.4, 28.6, 28.7, 29.1, 29.2, 30.1, 28.8, 30.2, 30.3, 30.4, 30.5, 30.6, 31.1, 31.2, 31.3, 37.2                                                            | Made it worse twice in 9.2 (asserted per file, not across files); saved time twice in 9.3; made it worse once in 9.4 (a write emptied a file before it was read, L103); saved time in 28.8: one batch on this table failed an assert and wrote nothing; saved time in 30.2: the mocks, the renames and the docs went in asserted batches, and an assert that failed wrote nothing; saved time in 30.3: every batch asserted before it wrote; none wrote half; saved time in 30.4: the design system, the stylesheet, the design and the docs went in asserted batches; saved time in 30.5: every doc and code edit asserted its anchor once; a filled film template asserted "no `__` left" and tripped on the `terminal__ok` class, with the encode chained by `;` running anyway (L209); saved time in 30.6: the mocks, the designs, the diagrams and the docs went in asserted batches, and none wrote half; saved time in 31.2: the mocks, the designs, the diagrams and the docs went in asserted batches; one batch failed its assertion and wrote nothing (L227); cost time in 31.3: one script edited six files in turn and failed an anchor in the fifth, with four already written (L234); saved time in 37.2: every scripted edit asserted its anchors before writing                                                                                                                                                                                                                                      |
| L26  | A guard on a screen changes every spec that opens it: give those specs their premise through the fixture (`bluetooth.remember()`), and run the whole Playwright suite after adding a guard or a redirect.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 2.3        | 2.4, 5.4, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5                                                                                                                                                                                                                                                | Saved time: the full suite ran before the film                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| L27  | Push a fake bike's notification only after the writes the app makes before it listens (`expect.poll(() => bluetooth.writes().length)`): a frame sent before initialisation finishes is not the first one after it, as a real bike streams only after its start command.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 2.3        | 2.4                                                                                                                                                                                                                                                                                             | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L28  | Keep a heredoc that writes files in a command of its own: a command blocked or failing earlier in the same `&&` chain drops it silently (a blocked `rm $VAR/*.png` cost `film.js`). Write frames to a new folder instead of clearing one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 2.3        | 2.4, 3.1, 3.2, 3.3, 4.1, 4.2, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4, 8.5, 37.2                                                                                                                                                                         | Saved time; skipped once in 37.2: the film's frames went to a `frames` folder another session had left 44 pictures in; a new folder named for the slice would have held only this film's                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| L29  | A periodic write (a keepalive) joins every write log a spec compares: start it at the moment its requirement names (connected, after pairing), and filter it out or count from a known point in specs that compare exact logs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 2.4        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L30  | Time-driven behaviour in a spec (keepalives, retries): `page.clock.install()` before the page loads, then `page.clock.runFor(ms)`; time still flows between, so binding round trips and short gaps go on as usual. Nothing sleeps.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 2.4        | 5.4                                                                                                                                                                                                                                                                                             | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L31  | A slice whose behaviour no screen shows yet (decoders before their readouts) is proved by the requirement's tables at the domain boundary, fed the bytes a bike sends, plus one run on the simulated bike; write a stub first so each table fails on its assertions, and say in the design which later slice brings the Playwright proof.                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 3.1        | 3.2, 3.3, 4.1, 4.2, 5.1, 6.1, 30.3                                                                                                                                                                                                                                                              | Saved time: a stub `ClassPlanRules` made the table fail on its assertions, not the build; saved time in 30.3: stubs for `PlanSummary.efforts` and `whatTheBikeWillDo` made six unit tests fail on their assertions                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| L32  | A film's `arrow()` lines are light: put a diagram of `node()`s and arrows on a dark field (`field--ink`, `field--panel`), never on `field--bone`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 3.1        | 3.2, 3.3, 4.1, 4.2, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7                                                                                                                                                                               | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L33  | Before a slice builds UI, find the screen that hosts it in `docs/detailed-journeys.md`: when that screen's slice comes later, build only what every host shares (state, models, formatting) and move the markup to the hosting slices in the design, rather than build a screen early.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 3.2        | 3.3, 4.1, 4.2, 5.1, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5                                                                                                                                                                                                                                                | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L34  | Render every diagram a slice touches (`plantuml -tpng` on each `.puml`) and read its exit status: an escaped quote (`\"—\"`) inside a C4 macro's label breaks it, and a committed PNG can be older than its source. Write "a dash" instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 3.3        | 4.1, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 8.4, 8.5, 8.6, 8.7, 9.1, 10.3, 11.3, 12.1, 12.2, 13.1                                                                                                                                                                                                        | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L35  | Before writing a slice's code, check what earlier slices already built for its requirements (`git log --oneline --grep L2-0NN`, the specs' traces): record a behaviour that already holds with one test that names its criterion, and keep the slice to what is left.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 4.1        | 4.2, 5.1, 5.2, 5.4, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5                                                                                                                                                                                                                                      | Saved time: no progress contract existed, so the slice added the smallest one                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| L36  | While a film encodes, draft the next slice's stubs and acceptance tables in the scratchpad; copy them into the new worktree once the merge lands, then run them to see them fail.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 5.1        | 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 9.1                                                                                                                                                                                                   | Saved time: 6.1's prompt, requirement and ADR were read during the 5.4 encode                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| L37  | To test time across a hidden tab, bind `MONOTONIC_TIME` to `Date.now()` under `vi.useFakeTimers()`: `vi.setSystemTime` moves the clock without firing timers, as a throttled tab does, and a `visibilitychange` with a stubbed `visibilityState` shows it again.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 5.1        | 5.2                                                                                                                                                                                                                                                                                             | Saved time: the same idea, with Playwright's clock                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| L38  | To drive a ride screen in Playwright, `page.clock.install()`, hold the API answer that starts the ride, `pauseAt` a known time, release it, wait for the ride's first command, then `runFor` a few ms to render; `fastForward` moves it like a hidden tab. Screenshots on a paused clock need its frames stepped with real-time pacing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 5.2        | 5.3, 5.4, 7.3, 7.4, 7.5                                                                                                                                                                                                                                                                         | Saved time: the shared startClassRide helper now holds it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| L39  | macOS has no `timeout`; never wrap a command in it. Piped through `grep`, the "command not found" vanished and looked like a hang.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 5.2        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L40  | The first use of an Angular entry point (`@angular/common/http`) can land in `main` wherever it is provided, because the framework's own packages import it. Build and read the initial total right after adding one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 5.2        | 5.3                                                                                                                                                                                                                                                                                             | Saved time: the same check caught L42                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| L41  | Write each step's spec and see it fail before writing that step's code, even when the components seem obvious; a spec written after the code cannot show it failed for the right reason.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 5.2        | 5.3, 5.4, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 9.1, 9.2, 9.3, 9.4, 10.1, 10.2, 10.3, 10.4, 14.1                                                                                                                                                           | Saved time: all four steps failed first for the expected reason                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L42  | The first use of a core API (`effect`, `viewChild`) puts its runtime in `main`, since `@angular/core` is in the initial chunk: `effect` cost 2 kB raw and `viewChild` 1 kB. Read the initial total after each new framework API, and prefer an output, a lifecycle hook or the host element the app already pays for.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 5.3        | 5.4, 6.3                                                                                                                                                                                                                                                                                        | Saved time: no new core API; the initial total rose 0.06 kB                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| L43  | On Playwright's paused clock, everything on a timer waits, including a fake's ready callback and zoneless change detection. Step it a frame at a time until the locator shows: `expect(async () => { await page.clock.runFor(16); await expect(l).toBeVisible({ timeout: 50 }); }).toPass()`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 5.3        | 5.4, 6.3, 7.3, 7.4, 7.5, 8.1                                                                                                                                                                                                                                                                    | Saved time: the lazy Page not found and the reconnect on the paused clock                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| L44  | Fake a third-party script at its URL in the shared fixture (a route, and the guard's catch-all calling `route.fallback()` for it), not by rebinding a token, which a browser test cannot do: the real adapter runs, and blocking the route tests the failure.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 5.3        | 5.4                                                                                                                                                                                                                                                                                             | Saved time: the Screen Wake Lock API is faked the same way                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L45  | When the main checkout holds another session's uncommitted change to a file the slice also changes, merge in the slice's worktree on a detached `origin/telo-ride` and push `HEAD:telo-ride`; never stash or overwrite their change.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 5.3        | 5.4                                                                                                                                                                                                                                                                                             | Saved time: AGENTS.md is still uncommitted in the main checkout                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L46  | A held ride stops `RideTicker`'s ticks, which publish only a new whole second of the ride clock: whatever must notice the hold ending (a lost bike back) watches the app's `TICKER`, which beats every second regardless.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 5.4        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L47  | e2e and its fixtures never read a file outside `frontend/`: CI's sparse checkout has only `frontend` and `backend`, and a fixture reading `docs/mocks` passed locally and failed every class spec in CI. Copy the file beside the fixture.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 5.4        | 6.1, 6.2, 6.3                                                                                                                                                                                                                                                                                   | Saved time: the covers were copied beside the fixture, not read from docs/                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L48  | Prove a `beforeunload` prompt in Playwright: click something on the page first (Chromium asks only after a user activation), start `page.waitForEvent('dialog')`, `page.close({ runBeforeUnload: true })`, then check `dialog.type()` is `beforeunload` and accept it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 5.4        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L49  | Never put a commit or a push in the same command as an edit script: after `python3 - <<'EOF' … EOF && echo ok`, a newline runs the next line whatever the assert did, and the fix pushed only a picture while the fixture still read the old path. Edit, check the file, then commit in a new command.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 5.4        | 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1                                                                                                                                                                                                                                                     | Saved time: no commit shared a command with an edit script                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L50  | With two applications in the workspace (`ride`, `marketing`), every `ng serve` and `ng build` names its project: a bare one fails "Cannot determine project for command".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 6.1        | 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4, 8.5                                                                                                                                                                                                                                      | Saved time: every build named `ride`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| L51  | Make test data meant to break a rule break it by construction: `not-a-video` is 11 allowed characters, a well-formed YouTube id. Use a character the rule forbids (a space), and read the failing row before trusting the rule.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 6.1        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L52  | When a slice needs data the specs name but nobody supplied (six classes' videos), seed honest stand-ins, record them in an ADR and the design's open questions, and say so in the summary, rather than stop or invent.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 6.1        | 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5                                                                                                                                                                                                                                                               | Saved time: `NewRiderProgress` stands in for the level, recorded in the design                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| L53  | When another session's push breaks CI on `telo-ride`, check `git log origin/telo-ride` for a fix in flight, then make the smallest fix in that code's own style, prove it with the folder gone as CI has it, and push it before the slice merges.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 6.1        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L54  | The bundle budget is a warning, so verify passes over it: read "Initial total" after any step that adds a route or a new Angular API. Angular's core is bundled into the main chunk, so a core API used only in a lazy screen (`rxResource`, `resource`, `viewChildren`) still grows the initial bundle; prefer signals fed by a subscription there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 6.2        | 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 9.2, 9.3, 9.4, 10.1, 10.2, 10.3, 10.4                                                                                                                                                                                                                             | Saved time: it caught `HttpClient` entering the initial chunk with the guard (9.2)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| L55  | Playwright's `click()` waits for an `aria-disabled` element to be enabled and times out with no step named. Test a focusable disabled control as its users reach it: `focus()`, `toBeFocused()`, then a key.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 6.2        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L56  | In a film terminal, write a tag as `&lt;a …&gt;`: raw, it renders as HTML, the row goes blank and the rows after it become links. Look at each terminal's frame at full size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 6.2        | 7.1                                                                                                                                                                                                                                                                                             | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L57  | Route `providers` live as long as the route's injector, past the visit. A screen's store goes in its page component's `providers`, so its state and requests go when the rider leaves; the route binds only stateless clients.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 6.2        | 6.3, 7.1, 7.2, 7.3, 7.4, 7.5                                                                                                                                                                                                                                                                    | Saved time: Class Start's store and player go with the page                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| L58  | Check a number a spec quotes (~154 W) by running the real helper over the real data before changing the data: a hand search read two cadence aims the wrong way round, and the catalogue needed a second correction once `PlanSummary`'s unit test ran.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 6.3        | 30.3                                                                                                                                                                                                                                                                                            | Saved time in 30.3: the plan gives 253.55 W, which rounds to L2's 254                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| L59  | Start every edit script with an absolute `cd` (`cd /Users/…/wattzup-<slug>/frontend/projects && python3 - …`): a relative `cd ../..` landed one level short, and only L25's asserts kept it from writing half a step.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 6.3        | 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6                                                                                                                                                                                                                                           | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L60  | A plain `input(false)` given as a bare attribute (`block`) receives `''`, which is falsy: bind it (`[block]="true"`), or give the input `transform: booleanAttribute` when it is meant to be set as an attribute.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 6.3        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L61  | To park a YouTube video at a time without playing it, open the player with `playerVars.start` and call nothing on ready: `seekTo` from the cued state starts playback. `PlayerOptions.autoplay` is the switch.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 6.3        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L62  | An input on an attribute component must not share a name with an input of a directive the page puts on the same host: `MapRow`'s `state` collided with `RouterLink`'s `state` (TS2322). Name it for the spec's word apart from it (`status`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 7.1        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L63  | An attribute link or button component takes its name as projected text (lint's `elements-content` wants content in the element); keep it tight with `<!-- prettier-ignore -->`, since whitespace around it joins the accessible name, and match it in specs with `toContainText`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 7.1        | 7.2                                                                                                                                                                                                                                                                                             | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L64  | After `prettier --write`, re-read a file before an edit script matches its lines: prettier had wrapped `provide-maps.ts`'s array, and only L25's assert kept the script from writing half its edits.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 7.1        | 7.2, 7.3, 7.4, 7.5                                                                                                                                                                                                                                                                              | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L65  | Shoot a film close-up of a list row at 390 px (`detail(…, 12)`), where the row fills the width; a 1440 px row's close-up is too thin to read at film size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 7.1        | 7.2, 7.3, 7.4                                                                                                                                                                                                                                                                                   | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L66  | Playwright treats an `aria-disabled` control as disabled and waits for it to be enabled; to prove a click on it changes nothing, `click({ force: true })` with a comment saying why.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 7.2        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L67  | Angular drops whitespace between sibling elements, so `<span>14.2</span> <span>km</span>` reads "14.2km"; bind the space (`{{ ' ' + unit }}`) where a reader must hear two words. In a flex row the leading space shows nothing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 7.2        | 7.5                                                                                                                                                                                                                                                                                             | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L68  | When a requirement's next screen is built in a later slice than the one after it (the lobby, 15.1, after the race, 7.3), route to the screen that keeps the journey ridable, and say so in the design's open questions, its sequence diagram and the code's comment.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 7.2        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L69  | A spec that passes on its first run (a layout built with its panels) has not been seen failing: remove the rule it guards, watch it fail for that reason, and restore it. ATDD's red stays honest without re-ordering the work.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 7.3        | 7.4, 7.5                                                                                                                                                                                                                                                                                        | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L70  | When copying a module from `main`, port `main`'s own spec with it, on `main`'s data: it pins the numbers the mocks were drawn from (the race plan's cool-down at 70 rpm, not 68, gave the mock's 43 m) before any acceptance test is written.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 7.3        | 8.1, 8.2, 8.3, 8.4, 8.5                                                                                                                                                                                                                                                                         | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L71  | A view a domain helper computes and a presentation component draws (`RouteProfileView`) has its type in `api`: domain returns it, components take it, and neither imports the other.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 7.3        | 7.4, 7.5, 8.1, 8.2, 8.3                                                                                                                                                                                                                                                                         | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L72  | Angular's render hooks (`afterRenderEffect`, `afterNextRender`) live in `@angular/core`, which is in the initial chunk: one use in a lazy component added 4.7 kB to `main`. Measure the DOM in `ngAfterViewChecked` instead, and read the initial total after every slice. To find what grew, diff `--stats-json` builds of the two commits, removing the files the later one added before building the earlier.                                                                                                                                                                                                                                                                                                                                                                                                        | 7.4        | 7.5, 8.1                                                                                                                                                                                                                                                                                        | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L73  | A template's text on its own line inside an element keeps the line break as a leading space (" Ahead +1:25"), which a whole-text locator sees; keep the text and its inline children on one line, with `<!-- prettier-ignore -->` so the formatter leaves it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 7.4        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L74  | A presentation component may not import `@angular/router`, nor name an output after a DOM event (`pause`). For a control that is a link in one place and a button in another, make an attribute component (`a[wz-race-bar-button], button[wz-race-bar-button]`) that styles its host, and let the page put `routerLink` on it, as `map-row` does.                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 7.5        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L75  | `page.clock.fastForward` fires each timer at most once, as a hidden tab catches up: a jump across a plan's boundary skips what the boundary sends. Fast-forward into the segment you need, then `runFor` across the boundary.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 7.5        | 8.5                                                                                                                                                                                                                                                                                             | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L76  | Before writing a spec's expected value, work it from the fixture's numbers (who crosses 0.5 km first at 190 W and at 661 W), not from the rule's usual case; a wrong expectation costs a red that is not the code's.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 7.5        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L77  | Any part of `@angular/core` a lazy library first uses lands in the initial chunk: `@defer` added about 6 kB, `createComponent` bindings (`inputBinding`, `outputBinding`) about 6 kB and `afterNextRender` 2.5 kB. Load a lazy library's component with `import()` and `ViewContainerRef.createComponent`, hand it its inputs with `setInput` in an effect and subscribe to its outputs, start it in `ngAfterViewInit`, and diff the `--stats-json` builds' `main` chunk against the base commit's.                                                                                                                                                                                                                                                                                                                     | 8.1        | 8.2                                                                                                                                                                                                                                                                                             | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L78  | `toPass`'s default intervals (100, 250, 500, 1000 ms, then 1000) step the paused clock about once a second: a world that needs 31 frames to start takes half a minute. Retry at once with `toPass({ intervals: [0] })`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 8.1        | 8.2, 8.3                                                                                                                                                                                                                                                                                        | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L79  | A class binding for a loading state (`world-scene--busy`) is absent until a created component's first change detection, so `not.toHaveClass` passes before the load has begun; wait on what the start reports (the bar's tag).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 8.1        | 8.2, 8.3                                                                                                                                                                                                                                                                                        | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L80  | A WebGL scene drawn in software slows every step of a spec: race specs draw no world unless they ask for it (`startRace(…, { world: true })`), and a scene spec pins `main`'s low tier through the `worldRide` probe and rides only as long as it must.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 8.2        | 8.3, 8.4, 8.5                                                                                                                                                                                                                                                                                   | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L81  | A screenshot of a canvas takes in whatever is drawn over it; hide the HUD's panels before comparing two pictures of the world, or the clock and watts make them differ.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 8.2        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L82  | The film rides only maps the new rider's progress opens; to show a locked map's world, serve that map in an open map's place, with the open map's plan the race fixture expects.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 8.2        | 8.3                                                                                                                                                                                                                                                                                             | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L83  | `main`'s renderer dresses its scene (toon twins and warm ink at low, the road's bend) only when a tier is applied, over every object then in the scene. Make what must be there from the start with the scene (the ghost, so its material compiles in the warm-up); dress anything made later by applying the same three passes to its group alone, never by re-applying the tier, which re-uploads every texture.                                                                                                                                                                                                                                                                                                                                                                                                      | 8.3        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L84  | A `stepUntil` (`toPass` with `intervals: [0]`) has no timeout of its own and runs to the test's: when running a world spec to see it fail, pass `--timeout 60000` or give `toPass` a `timeout`, or the red run costs minutes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 8.3        | 8.4, 8.7                                                                                                                                                                                                                                                                                        | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L85  | A scene spec that checks only what should be drawn misses what should not: `main`'s pacers rode a race until the film's first shot showed them. Look at the first shot of a world slice before recording the rest, and add a check for what must be absent (the probe's `pacers: 0`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 8.3        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L86  | When an earlier slice copied `main`'s code whole, a later slice's behaviour may already be there and its new spec passes at once. Break the rule it proves on purpose (one line, in the working tree only), see the spec fail for that reason, restore with `git checkout --`, and say so in the commit.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 8.4        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L87  | `main`'s L2 carries amendments dated in its criteria (L2-111 AC3: World Ride opens at Low). Read `main`'s requirement for a world slice, not only its code, and bring Telo Ride's requirement, designs and mocks in line with it in the same change.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 8.4        | 8.5                                                                                                                                                                                                                                                                                             | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L88  | A world spec's cost is its frames times the level's cost in software: High costs several times Low. Count the frames a spec draws (seconds ÷ frame time), open at the lowest level that still proves the rule, and run it inside the full verify, whose default timeout is 90 seconds, before committing; give a spec that needs more an explicit `test.setTimeout` with its reason.                                                                                                                                                                                                                                                                                                                                                                                                                                    | 8.5        | 8.6, 8.7                                                                                                                                                                                                                                                                                        | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L89  | The race bar hides `.race-bar__where`, the GPU tag inside it, below 48 rem (768 px), so a world spec that waits for the tag to be visible never finishes in a smaller viewport. To cheapen frames, keep the viewport at least 768 px wide, or wait on the tag's count rather than its visibility.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 8.5        | 8.6, 8.7                                                                                                                                                                                                                                                                                        | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L90  | A canvas that draws on a change of input as well as on its loop still draws in a hidden tab whenever an input changes, and a race's clock changes every second. To prove a hidden tab draws nothing, hide it with `document.hidden` set by hand and `visibilitychange` sent (headless Chromium never hides its page), ride on, and count the renderer's frames through the test hook.                                                                                                                                                                                                                                                                                                                                                                                                                                   | 8.6        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L91  | A race's fixture pauses the page clock, so a film shot's `pictures()` and `shot()` wait forever unless `still()` steps the clock while they run, with or without a world. Wrap every picture call in a race shot in `still()`, and record one size with `-g` before the rest.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 8.6        | 8.7                                                                                                                                                                                                                                                                                             | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L92  | The verify script reinstalls `node_modules` when `package-lock.json` changes, so reverting a freshly installed dependency's `package.json` (to commit docs first) removes the package on the next verify. Install a new dependency in the step that first imports it, commit `package.json` and the lock with that step, and stamp the lock hash after each install.                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 8.7        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L93  | A race spec runs on a paused clock, and the zoneless app renders on the scheduler the clock holds, so a value typed with `fill` shows only once the clock steps. Wait on what the typing changes with `stepUntil(page, () => expect(…).toBeEnabled({ timeout: 50 }))`, never a bare `expect`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 8.7        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L94  | A backend test class shares one in-memory store and one `FakeTimeProvider` across its tests, which run in any order, so a limit counted from stored rows over a window (5 codes an hour per address, 20 per network) carries from one test into the next. Start each such test by advancing the clock past the window, and give a test that fills one partition (every request from the same unknown network) a fixture class of its own.                                                                                                                                                                                                                                                                                                                                                                               | 9.1        | 9.2, 9.4                                                                                                                                                                                                                                                                                        | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L95  | A normalisation rule is narrower than it sounds: L2-001 AC6 lower-cases an email's domain only, so `Busy@` and `busy@` are two addresses. Before a test leans on normalisation to make two inputs one, read the requirement's exact words, and vary only what the rule changes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 9.1        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L96  | A guard in front of every screen fails every existing spec unless the shared fixture answers it. Give the fixture a default that passes the guard (`GET /api/riders/me` answers a signed-in rider) and a switch for the specs that need the other case (`api.signedOut()`), so the old specs run unchanged and only the new ones opt out.                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 9.2        | 9.3, 9.4, 10.1                                                                                                                                                                                                                                                                                  | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L97  | Prettier rewraps lines on the first format, so an edit script whose old text comes from memory of the file as written (a one-line providers array, an import) misses. After any format, take each old string from the file as it now is (`sed -n`), and assert across every file before writing any.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 9.2        | 9.3, 9.4, 10.1, 10.2, 13.3, 14.1                                                                                                                                                                                                                                                                | Saved time; made it worse once in 10.2 (a wrapped call, caught by L103); made it worse once in 13.3 (a reflowed stub, caught by its assert); no effect in 14.1                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| L98  | Over its error budget the Angular build writes neither the bundle nor `--stats-json`, so the cause of growth stays hidden. Raise `maximumError` in `angular.json` for one build (copy the file aside and restore it), build with and without the suspect import, and diff the inputs of `main-*.js` in the two stats files: 9.3's CDK Dialog had moved 7.7 kB of core and RxJS (`auditTime`, the async scheduler) into the initial chunk.                                                                                                                                                                                                                                                                                                                                                                               | 9.3        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L99  | `components` may take only types from `api` (lint), so a presentation form cannot run a rule's check. Keep the check in the app's store and pass the form a count of refusals, not a boolean: a count shows a second refusal of the same name again after the rider edits, where a boolean that stays `true` would not.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 9.3        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L100 | `eslint --fix projects e2e` fixes every file it finds, including ones the slice never touched (a `type` became an `interface` in the Bluetooth fixture). Fix only the slice's files (`git diff --name-only` plus new files), or check `git status` for files outside the slice before committing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 9.3        | 9.4, 10.1                                                                                                                                                                                                                                                                                       | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L101 | `ng test ride` ran only the libraries' specs: its `include` (`../../*/src/**/*.spec.ts`) never reached `projects/ride/src/app`, so the app's store specs from 9.2 on never ran. After adding a unit spec, check that the unit count rose by its tests; if it did not, the spec is not in the run. The include is now `["**/*.spec.ts", "../../*/src/**/*.spec.ts"]`.                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 9.4        | 10.1, 10.2, 10.3, 10.4                                                                                                                                                                                                                                                                          | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L102 | A `BackgroundService` on the injected `TimeProvider` ticks whenever any test advances the shared `FakeTimeProvider`, and would act mid-test in every host. Leave it out of the shared test host (`RunsAccountErasure`), run it in a host of its own, and await its run through a MediatR pipeline behaviour that records into an `EventProbe`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 9.4        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L103 | In Python, `open(f, 'w').write(change(f))` opens, and so empties, the file before `change` reads it. Stage every output in a dict (`put`/`get`), assert everything, then write all files at the end.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 9.4        | 10.1, 10.2, 10.3, 10.4                                                                                                                                                                                                                                                                          | Saved time; made it worse once in 10.4 (a regex pass wrote before an assertion, L115)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| L104 | A CDK Dialog's `closeOnNavigation` closes it on history changes (back, forward) only, not on `router.navigateByUrl`, so a dialog left open stays over the next screen. Close it with its `DialogRef` first, then navigate.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 9.4        |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L105 | EF Core InMemory throws its own exception for a duplicate key, not the `DbUpdateException` SQL Server's key raises, so a catch for it is never reached in a test. Inject the real fault through `IAppDbContext`: do what the other party would have done, then throw `DbUpdateException` as the database would.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 10.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L106 | To see a test fail with a branch turned off, guard it with a condition that is always false, such as `DateTime.MinValue.Year > 1`. `Environment.TickCount` is an `int` that goes negative after 24.9 days of uptime, so `TickCount < 0` can be true.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 10.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L107 | In `Telo.Ride.*`, a type named `Ride` is not found: name lookup reaches the namespace `Telo.Ride` before any `using`. Name the type for what it is (`RecordedRide`) and say why in its comment.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 10.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L108 | A pattern over a body's keys matches more than meant (`/xp/i` matches `maxPowerWatts`). To prove a body carries nothing else, assert its exact sorted keys.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 10.1       | 10.2                                                                                                                                                                                                                                                                                            | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L109 | A migration that adds a non-null column gives existing rows EF's default for the type, `""` for a string. For a column read as JSON (a value conversion), set the default to what reads back as empty, such as `"[]"`, or the first read of an old row throws.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 10.2       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L110 | A slice's line in `docs/detailed-journeys.md` is a summary and can disagree with its requirement (10.2 said XP comes from output and time; L2-037 says finishing, place, podium, time on target and streak). Read the requirement first; it wins, and the plan's line is corrected in phase 1.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 10.2       | 10.3, 10.4                                                                                                                                                                                                                                                                                      | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L111 | An acceptance test that passes before the code proves nothing until you know why. In 10.3 the "no link when progress fails" spec answered `{ status: 503 }` as a plain object, which the fixture serves as a 200 body; only the implementation exposed it. Fixture failures are handlers: `() => ({ status: 503 })`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 10.3       | 10.4                                                                                                                                                                                                                                                                                            | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L112 | When the shared fixture gains a default answer for a path, grep the specs for that path: the harness spec used `GET /api/progress` as its unanswered example and began to pass its `test.fail`. Move such examples to a path the app never calls (`/api/harness-probe`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 10.3       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L113 | `@angular-eslint/template/elements-content` refuses an empty `<a>` whose name comes from an attribute component's host binding. Bind `[attr.aria-label]` on the `<a>` in the app's template, as the brand link does, and keep the component's content `aria-hidden`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 10.3       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L114 | Work out an `object-view-box` crop from the shot in CSS pixels (1440 × 900), not from a scaled contact sheet; a sheet stacked to one height scales each shot differently, and the guess cropped Settings instead of the headline.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 10.3       | 10.4                                                                                                                                                                                                                                                                                            | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L115 | An edit script must assert every old string before it writes any file, including the files a regex pass rewrites, and the commit that follows it is chained with `&&`, so a failed script commits nothing. In 10.4 a mock pass wrote, an assertion then failed, and the next line committed the half.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 10.4       | 11.1, 11.2, 11.3                                                                                                                                                                                                                                                                                | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L116 | In a command that changes directory more than once, `cd` to absolute paths: a relative `cd ../..` from `components/src/app-header` landed in `components`, not `projects`, and every path after it missed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 10.4       | 11.1, 11.2                                                                                                                                                                                                                                                                                      | Made it worse once                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| L117 | The backend's analysers run on tests and stubs: parse dates in a test with `CultureInfo.InvariantCulture` (CA1305), and give a stub member something of the instance to read (CA1822), or the build fails before any test runs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 10.4       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L118 | When a slice builds a screen, search the specs for the placeholder that stood in for it ("until slice 11.1", Page not found) and move them to the new page object in the same commit; three specs waited on `/results` showing Page not found.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 11.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L119 | A test written after the code it covers is not yet proof: put the old code back, see the test fail for the reason named, then restore. Race Setup's preselection test was written after the store change and failed on "hard" unchecked once the change was out.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 11.1       | 11.2                                                                                                                                                                                                                                                                                            | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L120 | A screen reached by a click on a spec's paused clock loads lazily only as the clock steps: wait with `stepUntil`, not a bare `expect`. And take a radio's name from an existing spec: pack strengths are named "medium", not "Medium".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 11.1       | 11.2                                                                                                                                                                                                                                                                                            | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L121 | Before writing a film, check its prompt's film rules against the last film rather than copying it: 10.1, 10.4 and 11.1 had dropped the shots at 768 and 1024 px and the scene growing from 390 to 1440, and 11.1's film was redone.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | 11.2       | 11.3, 12.1, 12.2, 13.1                                                                                                                                                                                                                                                                          | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L122 | A test that proved a rule by an absence ("the answer has no `stars`") must be restated, not deleted, when a slice adds that field: assert the value is the backend's own, which is what it was proving.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 11.2       | 11.3                                                                                                                                                                                                                                                                                            | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L123 | `api.answer(method, path, handler)` types its reply as `Handler \| unknown`, so a handler's `request` parameter is untyped: annotate it `(request: Request)`. Playwright runs the spec anyway; only verify's type check fails.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 11.2       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L124 | To film an entrance, undo what keeps the recorder's pictures still: it emulates reduced motion and `shot()` disables animations, and a finished CSS animation is gone from `getAnimations()`. Turn reduced motion off, restart the animation (`animation-name: none`, a reflow, then back), pause it at a time and take the screenshot with `page.screenshot`.                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 11.3       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L125 | A new Angular API can grow the main chunk though only a lazy page uses it, because `@angular/core` ships in main: `rxResource` added 6.75 kB and `toObservable` with `switchMap` 0.94 kB. Compare main's raw size with the base before committing, and prefer what the app already uses (here an `effect` that releases its subscription).                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 11.3       | 12.1                                                                                                                                                                                                                                                                                            | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L126 | A link to a guarded screen is proved by where the guard lets it go, not by its `href`: Race Setup's guard reads the `NewRiderProgress` stand-in, so a map just opened still sends the rider to Map Select. Find this before the spec, and record the gap in the design's open questions.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 11.3       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L127 | Await every fixture call that works in the page (`await bluetooth.remember(...)`): left unawaited, it races the next navigation and fails with "Execution context was destroyed", which is not the reason the spec should fail. Rerun the spec against the old code after fixing it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 12.1       | 13.1                                                                                                                                                                                                                                                                                            | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L128 | Fixtures built from every state's mock find what the stand-in hid: the veteran's 4,280 s best read 1:11:20 where the mocks write 71:20. When a stand-in gives way to real data, check its screens against the richest mock, not only the default.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 12.1       | 12.2, 13.1                                                                                                                                                                                                                                                                                      | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L129 | A screen inside the app shell scrolls its own container, so `window.scrollTo` (`bringToTop`) does nothing; bring a row into a film's picture with `locator.scrollIntoViewIfNeeded()`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 12.1       | 12.2                                                                                                                                                                                                                                                                                            | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L130 | When a slice binds the last route to the real client, delete the stand-in in the same change: grep its name across `projects` and `e2e`, and remove the file and its export, so no later slice binds it by mistake.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | 12.2       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L131 | Put a new refusal in the rule check every handler already runs (`ClassPlanRules.BrokenRule`) and add one class to the stub catalogue: the existing "only the valid are listed" test then covers it as well, and the new acceptance test only adds the 404.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 12.2       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L132 | angular-eslint's `no-output-native` refuses an output named for a DOM event (`toggle`, `change`, `close`, `select`): name it in the past tense (`toggled`) before the template binds it, and say so in the design.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 13.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L133 | The unit tests' DOM has no Fullscreen API (as it has no Wake Lock); `vi.spyOn` on a getter it lacks throws "The property is not defined". Install the browser's API in the spec with `Object.defineProperty(..., { configurable: true })` and delete it after each test.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 13.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L134 | When a state a requirement names has no mock (Exit full screen), add it before the code: the page, `index.html`, `manifest.json` and the coverage matrix in `docs/mocks/README.md`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | 13.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L135 | A child route that only provides a page's services (`loadChildren` with a routes file) added 0.26 kB to main for its loader. Provide page-scoped services on the routed component's own `providers` (helpers returning `Provider[]`, as `provideMaps()` and `provideClasses()` now do): they load with the page's chunk and go when the rider leaves.                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 13.2       | 13.3, 14.1                                                                                                                                                                                                                                                                                      | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L136 | `page.clock.setFixedTime(new Date('…T19:30:00'))` is read in Node's time zone, but the browser runs in UTC (`timezoneId` in `playwright.config.ts`): write e2e times with `Z`, or the greeting reads "Morning".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 13.2       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L137 | When a page starts reading a new endpoint and many specs pass through it (Home), answer it by default in `e2e/fixtures/api.ts` beside `/api/progress`; otherwise unrelated specs fail with "unanswered request". Grep for specs that open the page before running the suite.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 13.2       | 13.3                                                                                                                                                                                                                                                                                            | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L138 | Angular drops whitespace-only text between elements: two spans in one sentence need `&ngsp;` between them, or a screen reader reads "open.A". `toHaveText` on a row of separate elements (body and button) has no space either; assert each part.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 13.2       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L139 | When the UI needs a number the catalogue only gives in words (a level goal's level), serve it as its own field (`unlockLevel`) with an API test, rather than parsing the words in the app.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 13.2       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L140 | Profile does not connect the remembered bike; Home does (L2-015). A spec or shot that needs the bike connected on another screen opens Home, waits for the three writes, pushes a frame, then follows the header to that screen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 13.3       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L141 | When a design names one helper for a whole list (`settingRows()`) but only one row's words change, keep the fixed rows in the template as links and buttons and extract just the changing one (`bikeRow()`) with its unit spec; then bring the design and its class diagram in line.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 13.3       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L142 | A library imported dynamically whose ESM build calls `require` on Node-only paths (`@microsoft/signalr`) made esbuild put its `__require` shim in main (+0.73 kB). Compare main's inputs in `dist/ride/browser-stats.json` (`ng build ride --stats-json`) before and after: identical inputs with more bytes means a runtime helper; `"define": { "require": "undefined" }` in the `ride` build drops it.                                                                                                                                                                                                                                                                                                                                                                                                               | 14.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L143 | Under Playwright's paused clock a SignalR connection does not finish opening (it waits on timers). A shot or spec that pauses the clock lets the hub connect and answer first: poll `hub.invocations(...)` before `page.clock.pauseAt`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 14.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L144 | A store that starts async work from a callback (`onReconnected`) is unit-tested with a fake that awaits what the handlers return (`await Promise.all([...handlers].map((h) => h() as unknown))`), not with `vi.waitFor`, which polls in real time.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 14.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L145 | To build the previous version for a comparison, stash only frontend paths (`git stash push -u -- projects e2e package.json package-lock.json`), so the `.cache` link stays, and check `git stash list` before building; a failed step in an `&&` chain otherwise skips the stash and the pop finds nothing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 14.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L146 | Before carrying code over from another repository, read its CI (`gh run list --branch <branch>`); copy from a green commit or plan the fix with the copy.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 28.2       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L147 | Remove a feature from the outside in: a spec that its addresses are page not found, then routes and screens, then each library export nothing uses, building between.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 28.2       | 28.3, 28.4, 28.6, 28.7, 30.1, 28.8, 30.2, 30.3, 30.4, 30.5, 31.1, 37.1                                                                                                                                                                                                                          | Saved time; did not apply in 28.7 (nothing was removed); saved time in 30.1: the other classes' addresses went red first; saved time in 28.8: the spec of what the host answers came first, then `backend/`, then verify and CI, then the docs; saved time in 30.2: the two specs first, red; then the screen; then what the design does not draw; saved time in 30.3: the spec that the carried-over chart is gone from The Class came first; did not apply in 30.4 (nothing was removed); did not apply in 30.5 (only `lastSeen()` left, which nothing read); cost time in 37.1: the contracts went before the new page compiled, the inside first, and the workspace did not build for a stretch                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| L148 | A spec that used a removed feature as its vehicle moves onto a class ride (`startClassRideInWorld`) with its assertion unchanged.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 28.2       | 28.3, 28.4, 28.6, 28.7, 30.1, 28.8, 30.2, 30.3, 30.4, 30.5, 31.1, 37.1                                                                                                                                                                                                                          | Saved time: six proofs moved off the custom ride; did not apply in 28.6 (no spec used the site); did not apply in 28.7 (no spec moved); saved time in 30.1: seventeen spec files moved onto the 20:00 class; did not apply in 28.8 (no spec used the backend); saved time in 30.2: three World loading specs kept their assertions when the browser that cannot draw stopped reaching World loading, by dropping `webgl.disable()` and waiting for the built course; saved time in 30.3: `the-one-class.spec.ts` reads 20:00 from the length beside the title, not from the chart that left; did not apply in 30.4 (no spec moved); saved time in 30.5: the blocked browser's spec kept its assertion with a remembered bike in its set-up, and "a rider with no remembered bike starts on Connect Bike" moved to `where-the-app-opens.spec.ts`; saved time in 37.1: six spec files kept their assertions with the course's files held                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| L149 | Where `detailed-journeys.md` and `docs/specs/` disagree, the specs stand; correct the slice's row in the same change.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 28.2       | 28.1, 30.1, 28.8, 30.2, 30.3, 30.4, 30.5, 30.6, 31.1, 31.3                                                                                                                                                                                                                                      | Saved time; no effect in 28.8: the row and L2 agreed; saved time in 30.2: the row named no L2-173 criterion and the prompt did; the row was corrected and journey 37 added; no effect in 30.3: the row and L2 agreed; no effect in 30.4: the row and L2 agreed; the prompt named the design under `the-class/` and it is under `ui/`; no effect in 30.5: the row and L2 agreed; the prompt's "today `/` always shows The Class" was out of date (L206); no effect in 30.6: the row and L2 agreed; the row now says the ride's address is `/ride` only from 31.1; saved time in 31.3: the row named L2-014 AC3 and L2-088 AC4; L2-135 AC1 and what "refuses" covers were added to it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| L150 | The film tools' Python: `KOKORO_DIR=$PWD/.cache/kokoro ../wattzup/.cache/video-venv/bin/python tools/video-audio/film_audio.py <folder>`, or make `.cache/video-venv` once.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 28.2       | 28.1, 28.3, 28.4, 28.6, 28.7, 29.1, 29.2, 30.1, 28.8, 30.2, 30.3, 30.4, 30.5, 30.6, 31.1, 31.3, 37.2                                                                                                                                                                                            | Saved time; saved time in 30.2: three files copied, seven scenes rewritten; saved time in 30.3: three files copied, five scenes rewritten; saved time in 30.4: three files copied, six scenes rewritten, the voice from the other checkout's Python; saved time in 30.5: three files copied, six scenes rewritten; saved time in 30.6: three files copied, six scenes rewritten, the voice from the other checkout's Python; saved time in 31.3; saved time in 37.2: three files copied, the voice from the other checkout's Python                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| L151 | A decision slice's film: copy the last film's folder, keep `hook`, `widths` and `close`, and write the middle as cards and lists in the ADR's words.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 28.1       | 28.6, 28.7, 29.1, 29.2, 30.1, 28.8                                                                                                                                                                                                                                                              | Saved time: the proof scene is two terminals of verify's steps; saved time in 28.7: three files copied, five scenes rewritten; saved time in 28.8: three files copied, five scenes rewritten                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| L152 | A scripted cut ends at the next sibling's opening text, never at the first `}`: "from this method to the next `}\n`" stops inside the method's first block and leaves a broken file.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 28.3       | 28.4                                                                                                                                                                                                                                                                                            | Saved time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L153 | Before deleting a removed feature's data or interface, list who else reads it. Remove its endpoints now and the data with its last reader, and write the split in the ADR.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 28.3       | 28.4, 30.1                                                                                                                                                                                                                                                                                      | Saved time: Diagnostics read the outbox's store; saved time in 30.1: World loading still reads the downloader, so only the pictures went                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| L154 | After removing a component that owned part of a screen's layout, look at a screenshot of the screen at 1440 px before going on.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 28.3       | 28.4, 28.5, 28.6, 28.7, 29.1, 29.2, 30.1, 28.8, 30.2, 30.3, 30.4, 30.5, 30.6, 31.1, 31.2, 31.3                                                                                                                                                                                                  | No effect: the screens looked right both times; not used in 28.6 (no screen changed; the film's frames showed the four screens as before); saved time in 28.7: the 360 px close-ups showed the class with its words and the ride with the mark alone; saved time in 29.1: the mock and the app side by side at 1440 px showed the body 16 rem too wide and not centred; saved time in 29.2: the alerts beside their mocks were the same picture; saved time in 30.1: the mock's note covered its own message; no effect in 28.8: no screen changed, and the film's shots showed them as before; saved time in 30.2: the first look at 390 px showed the header's bike status pushing the wordmark; `class-header__end` got `min-width: 0` and a smaller gap; saved time in 30.3: the card beside its mock at 1440 and 390 px was the same picture; saved time in 30.4: the mock and the app side by side at five sizes; the layouts agreed; no effect in 30.5: no screen changed; the film's shots at 1440 and 390 px showed Connect Bike, its alerts and The Class as before; saved time in 30.6: both states beside their mocks at 1440 × 900, 1024 × 768 and 390 × 844 showed the disabled start button drawn as a faded primary, and 8 px short (L215); saved time in 31.2: the two states beside their mocks at 1440, 1024 and 390 px: no difference but the numbers a silent bike stops reporting; saved time in 31.3: the mock with both notices scrolled 3 px at 844 × 390 before any code was written (L232) |
| L155 | To compare with `main` without touching the work tree: `git worktree add --detach <scratchpad>/base main`, link `frontend/node_modules` into it, build and test there, then `git worktree remove` it. No stash (replaces L145).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 28.3       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L156 | Under Playwright's paused clock, wait for something a dynamic import brings by stepping the clock inside the poll (`await page.clock.runFor(50)` before each read).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | 28.3       | 29.1                                                                                                                                                                                                                                                                                            | Saved time in 29.1: the half second before The Class is counted by stepping the paused clock in each poll                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| L157 | Give a removal's backend half to a second agent that touches only `backend/` and `docs/deployment.md` and runs only `dotnet`; run verify once it reports, and ask it for the JSON fields it removed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 28.4       | 28.5, 30.1                                                                                                                                                                                                                                                                                      | Not used: nothing in `backend/` changed; saved time in 30.1: the backend's catalogue and `tools/blender` went to two agents                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| L158 | A fixture that writes `history.state` waits for the first screen (`page.locator('main').waitFor`) before `history.replaceState`; the router's first navigation otherwise writes over it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 28.4       | 28.5                                                                                                                                                                                                                                                                                            | Not used                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| L159 | Before removing a screen, `grep -l` its fixture and page object across `e2e/` and decide where each spec that only passes through it moves.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 28.4       | 28.5                                                                                                                                                                                                                                                                                            | Saved time: fifteen specs only passed through Home                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| L160 | List a library's dead exports with a script: each name `public-api.ts` exports that no `.ts` under `projects/` names but its own file, its spec and the barrel. Delete and run again.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 28.4       | 28.5, 28.6, 30.1                                                                                                                                                                                                                                                                                | Saved time: the script ran after each library's cut; saved time in 28.6: it showed no export of `api` newly dead; saved time in 30.1: two new types, no dead code                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| L161 | When a renamed page object drops a member, apply the rename with a script first, then read each spec for the members that left; an edit written against the text before the rename no longer matches.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 28.5       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L162 | Removing an optional Bluetooth service changes the chooser's request: search the specs for `optionalServices` before the run, not after.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 28.5       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L163 | `git restore <one file>` beside a barrel restores only that file; name it exactly, and never the barrel, or the barrel's edits are lost.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 28.5       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L164 | Before the first edit of a removal that changes the tooling, run verify once into the scratchpad (`verify-before.log`). Its step list and times are the film's "before", and they cannot be had once the step is gone without a worktree (L155).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 28.6       | 28.7, 29.1, 29.2, 30.1, 28.8, 30.2, 30.3, 30.4, 30.5, 30.6, 31.1, 31.2, 31.3, 37.2                                                                                                                                                                                                              | Saved time: the "before" run gave the counts to compare; saved time in 30.2: verify passed before the first edit, so every later failure was this change's; saved time in 30.3: verify passed before the first edit; saved time in 30.4: verify passed before the first edit (42.6 s); saved time in 30.5: verify passed before the first edit (43.9 s); saved time in 30.6: verify passed before the first edit (56.8 s); saved time in 31.2: verify before the first edit: 309 specs, 48 `@critical`, 1434 unit tests, 79.29 kB; saved time in 31.3; saved time in 37.2: verify passed before the first edit (45.4 s)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| L165 | Verify prints times, not counts. For a film's proof or a summary, take the counts from `npx playwright test --list` (and `--grep @critical`), `npm test` and `dotnet test --solution Telo.Ride.slnx`, and the bundle from `npm run bundle:size`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 28.6       | 28.7, 29.1, 29.2, 30.1, 28.8, 30.2, 30.3, 30.4, 30.5, 30.6, 31.1, 31.2, 31.3, 37.2                                                                                                                                                                                                              | Saved time: 152 specs, 31 `@critical`, 1308 unit tests and 85.06 kB from four commands; 168 specs, 34 `@critical`, 1322 unit tests and 85.06 kB in 29.2; 172 specs, 36 `@critical`, 1334 unit tests, 32 backend tests and 78.83 kB in 30.1; 179 specs, 37 `@critical`, 1334 unit tests and 78.83 kB in 28.8; saved time in 30.2: 180 specs, 37 `@critical`, 1334 unit tests and 78.83 kB before; 186, 38, 1356 and 79.29 kB after; saved time in 30.3: 186 specs, 38 `@critical`, 1356 unit tests and 79.29 kB before; 191, 39, 1365 and 79.29 kB after; saved time in 30.4: 191 specs, 39 `@critical`, 1365 unit tests and 79.29 kB before; 228, 41, 1365 and 79.29 kB after; saved time in 30.5: 228 specs, 41 `@critical`, 1365 unit tests and 79.29 kB before; 244, 43, 1383 and 79.29 kB after; saved time in 30.6: 244 specs, 43 `@critical`, 1383 unit tests and 79.29 kB before; 283, 45, 1418 and 79.29 kB after, 4 specs and 14 unit tests of them the rider's from `main`; saved time in 31.2: 309, 48, 1434 and 79.29 kB before; 315, 49, 1445 and 79.29 kB after; saved time in 31.3: 315 specs, 49 `@critical`, 1445 unit tests and 79.29 kB before; 336, 51, 1464 and 79.29 kB after; saved time in 37.2: 331 specs, 51 `@critical`, 601 unit tests and 79.19 kB before; 334, 52, 621 and 79.19 kB after                                                                                                                                                                                               |
| L166 | Run the dead-export script (L160) before the cut as well as after, and delete only the names that are new in the second list: the first list is types that sit beside a used component, not the removal's.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 28.6       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L167 | A removal that changes no screen films the screens anyway: copy the last film's `shots.ts`, drop the shots of what it removed, and say "did not change" over them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 28.6       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L168 | When a requirement says "only on X", write the acceptance test for a screen that is not X as well. A style rule can hang on a class two screens share (`.lockup--sm` was on the class ride and on the class), and only the second half of the test finds it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 28.7       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L169 | Assert words as they are drawn with `toHaveText(…, { useInnerText: true })`: `innerText` applies `text-transform`, so "RIDE 1" is the expectation although the template says "Ride 1".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 28.7       | 29.1, 29.2                                                                                                                                                                                                                                                                                      | Saved time in 29.1: a whole column asserted as drawn; without it `textContent` runs "Works with" into the first bike; saved time in 29.2: one assertion proves an alert never says "no bike found"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| L170 | For a film's close-up of something small (a lockup, an icon), set `document.documentElement.style.zoom` in `shots.ts` before `detail()`: the app draws it at the film's size, where enlarging a 26 px picture blurs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 28.7       | 29.1, 29.2                                                                                                                                                                                                                                                                                      | Saved time in 29.1, with a catch: the zoom leaves the media queries alone, so a phone frame at zoom 2 wraps the text (L175); made it worse in 29.2: an alert 456 px wide at zoom 2 wrapped lines the app does not wrap (L177)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| L171 | One spec can drive several slices of a rename: order each test's assertions as the slices are ordered (the lockup, then the title, then the message), and each slice's red shows when the one before turns green.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 28.7       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L172 | A slice that redraws a carried-over screen: put the mock and the app side by side first (`file://…/docs/mocks/pages/<screen>/<state>.html` and the last film's shot, both at 1440 and 390 px), list the differences, then write the spec for every state. Only the differences go red; say which specs passed at once.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 29.1       | 29.2, 30.4, 30.6, 31.1, 31.3                                                                                                                                                                                                                                                                    | Saved time in 29.2: the five alerts matched their mocks at 1440 and 390 px, and all ten specs passed on the carried-over screen but for a hook the new component adds (L178); saved time in 30.4, as measurements (L201): 34 of 37 specs passed at once and were said to; saved time in 30.6: the mocks and the app measured the same but for the start button, so the slice was the alert, not a redraw; saved time in 31.3: three states at 1440 × 900, 1024 × 768 and 390 × 844; only the stand-in cover differed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| L173 | To show a screen while the browser's chooser is open: `bluetooth.holdChooser()` before the press, then `pickFromChooser()` or `closeChooser()`. Setting a second mode after the hold replaces the first, so the fixture has one method for each way out.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 29.1       | 29.2                                                                                                                                                                                                                                                                                            | Saved time in 29.2: the alert after a blocked chooser gives way to the search with the chooser held                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| L174 | A zoneless screen does not draw under Playwright's paused clock. To count a timer, `clock.install()` before the screen opens, `pauseAt` once it is at rest, and step the clock inside every poll, adding up the milliseconds; never `shot()` under a paused clock without `onPausedClock`, which hangs for the two-minute timeout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 29.1       | 30.1, 30.6, 31.1                                                                                                                                                                                                                                                                                | Saved time in 30.1: the ride's close-ups at 5:30; saved time in 30.6: Copy link's two seconds were counted on a paused clock stepped a millisecond a read; the spec passed first time and 10 of 10 under `CI=1`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L175 | A film recording that is killed leaves its `ng serve` on 4310. Before the next spec run or verify, `lsof -i :4310` and kill that one process, or the specs reuse a development server. And a close-up at `zoom` keeps the window's media queries: frame it at XL, not XS, or the text wraps.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 29.1       | 30.1, 28.8, 30.2, 30.3                                                                                                                                                                                                                                                                          | Not applied in 30.1 and it cost a verify run: a recording that ends normally also leaves the server for a moment; check the port after every recording; saved time in 28.8: the port was checked after the recording and before each verify; saved time in 30.2: the port was read after both recordings and before verify; made it worse in 30.3: `pkill -f` by the port can stop another checkout's server (L197)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| L176 | Before asserting that a control is drawn 44 px tall, look at how the repo meets L2-140: a `wz-button` draws 40 px and takes touches across 44 through its `::after`. Assert the target with `new AppDocument(page).untappable(44)`, as `touch-and-keyboard.spec.ts` does, not with `boundingBox()`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | 29.2       | 30.6, 31.1                                                                                                                                                                                                                                                                                      | Saved time in 30.6: the alert's action, 36 px tall, was asserted with `untappable(44)` in five windows                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| L177 | A film's close-up of a block about 450 px wide needs no zoom: `detail()` already saves two device pixels a CSS pixel, 960 px for an 800 px place in the film. Zoom 2 at XL halves the layout width and wraps lines the app does not wrap. Keep `zoom` (L170) for things under about 200 px: a lockup, an icon.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 29.2       | 30.1                                                                                                                                                                                                                                                                                            | Saved time in 30.1: the message close-up kept its one line                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L178 | When a slice moves carried-over behaviour into a component, the new spec may fail only on a hook the component adds (here `data-icon`). To learn what already passes, run a copy of the spec with the hook's lines removed (`sed '/data-icon/d' spec > e2e/zz-tmp.spec.ts`, run it, delete it), and report those as passing at once; the helper's unit test is the other honest red.                                                                                                                                                                                                                                                                                                                                                                                                                                    | 29.2       | 30.6, 31.1, 31.3, 37.2                                                                                                                                                                                                                                                                          | Saved time in 30.6: run without the alert's lines, 2 more of the 25 passed at once and the rest failed on what the slice builds; saved time in 31.3: without the notice's lines the by-hand specs showed that no command and the disabled stepper were already met, and that Request Control was written again after a reconnect; saved time in 37.2: the report's two new fields were the only thing the specs could fail on, so the carried-over rules showed at once                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| L179 | Narration is also the captions and the transcript: write an abbreviation as it is written (`HTTPS`), which Kokoro spells out, never letter by letter (`h t t p`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 29.2       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L180 | Data that ships inside the build cannot be faked by answering a request. To hand the app broken data, route `**/*.js`, fetch the script, replace the minified text (`level:24` → `level:33`) in the script that names the data, and count the scripts changed so the spec fails if the build stops matching. The development server does not minify: a film's `shots.ts` matches `/level:\s*24\b/`.                                                                                                                                                                                                                                                                                                                                                                                                                     | 30.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L181 | The fake YouTube player starts when its script has loaded, which can be after the ride starts once nothing else delays the ride. Before asserting its time to a tenth of a second, make it seek once (jump 10 s off, run a tick) and measure from the time after the seek.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 30.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L182 | A removal whose halves share no file (the app, `backend/`, `tools/blender`) goes to one agent each, with its folders, its one command and "report the counts before and after"; write the ADR from their reports and run verify once all have reported (extends L157).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 30.1       | 28.8                                                                                                                                                                                                                                                                                            | Not used: the backend was one folder and one command, removed in the main thread                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| L183 | A new mock is looked at in a screenshot at 1440 and 390 px before the app is compared with it: `.mock-note` is `position: absolute` and covers whatever follows it in a grid; give it a container of its own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 30.1       | 30.3, 30.4, 30.6                                                                                                                                                                                                                                                                                | Saved time in 30.3: the mock with the real plan was looked at before the app was compared with it; saved time in 30.4: the mocks were measured and looked at first, and two did not fit at 1024 × 768; saved time in 30.6: the new mock `link-copied` was looked at beside the app at three sizes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| L184 | CI checks out only the folders in each job's `sparse-checkout`. After adding a spec, fixture or script that reads a file by path, or editing the workflow, list what the steps read (`git grep -n readFile -- frontend/e2e frontend/scripts frontend/playwright.config.ts`) and check each path is inside that job's list; a path outside it passes locally and fails only in CI (30.1's first run: `tools/blender/courses/ibiza.json`).                                                                                                                                                                                                                                                                                                                                                                                | 28.8       | 30.2, 30.3, 30.4                                                                                                                                                                                                                                                                                | No effect in 30.2: the new specs read nothing outside `frontend/`; no effect in 30.3: the new specs read the course's file through the fixture that already did; no effect in 30.4: the new spec and fixture read nothing outside `frontend/`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| L185 | The headers a rider gets are written once, in `frontend/projects/ride/public/staticwebapp.config.json`, and `scripts/serve-dist.mjs` follows the copy in the build. To change a header, a cache rule or the fallback, change that file, assert it in `e2e/static-host.spec.ts`, and add to the spec server only if the file uses a part it does not read yet (it reads `globalHeaders`, `routes`, `mimeTypes`, `navigationFallback`).                                                                                                                                                                                                                                                                                                                                                                                   | 28.8       | 30.2                                                                                                                                                                                                                                                                                            | Not used in 30.2                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| L186 | To film the production build, start `node scripts/serve-dist.mjs 4310` from `frontend/` before `record.mjs` (the recorder reuses whatever serves 4310, and otherwise starts `ng serve`), then `pkill -f "serve-dist.mjs 4310"` and `lsof -i :4310` before verify. Seven shots took 3.7 s, and `shots.ts` can assert the answers' headers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 28.8       | 30.2, 30.3, 30.4, 30.5, 30.6, 31.1                                                                                                                                                                                                                                                              | Saved time in 30.2: twelve shots of the production build in 20 s, twice; saved time in 30.3: ten shots of the production build in 5.5 s, once the port was this checkout's (L197); saved time in 30.4: fourteen shots of the production build in 8.7 s, on 4377 (L204); saved time in 30.5: seventeen shots of the production build in 6.0 s; saved time in 30.6: eleven shots of the production build in 3.3 s                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L187 | What only the real host does (a redirect, a certificate) is not faked in a spec. Prove the part the repository owns (the file in the build, the answers of the spec server that follows it), and write the person's commands with the answer expected beside each in `docs/deployment.md`; name the gap in the ADR, the spec's header and the film.                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | 28.8       | 30.2                                                                                                                                                                                                                                                                                            | Not used in 30.2                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| L188 | Before a slice, `git grep -n "<slice number>" docs/adr docs/detailed-designs`: earlier ADRs hand later slices work the prompt may not repeat. 28.8 found `@angular/cdk` (ADR 0040) and five status lines (ADR 0037) that way.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 28.8       | 30.2, 30.3, 30.4, 30.6, 31.1, 31.3                                                                                                                                                                                                                                                              | Saved time in 30.2: ADR 0040 and ADR 0042 each handed this slice a decision ("until slice 30.2"), which ADR 0044 carries out; no effect in 30.3: no ADR or design handed this slice work; no effect in 30.4: only the two designs named the slice; saved time in 30.6: the grep found the three designs and ADR 0044 that named the slice, all brought in line; saved time in 31.3: four designs named 31.3 or `<TO SUPPLY>` for the notice                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| L189 | `git rm -r <folder>` leaves the folder on disk when it holds ignored files (`bin/`, `obj/`, `TestResults/`); follow it with `rm -rf <folder>` and remove the folder's lines from `.gitignore` in the same change.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 28.8       | 30.2                                                                                                                                                                                                                                                                                            | Did not apply in 30.2: the renamed folders held no ignored files                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| L190 | A service worker's requests never reach `page.route`. Once the worker's policy lets it fetch another origin, a fixture that answers that origin on the page is passed by and the real site is asked, only when the network is up and the timing allows (28.8's CI: the real YouTube player loaded in `app-cache.spec.ts`). Answer and guard other origins with `page.context().route`, as `ApiFixture` does, and after any change to a header the worker gets, run `npx playwright test e2e/app-cache.spec.ts --repeat-each 10`, with and without `CI=1`. Moving a catch-all route off the page can leave a helper holding the page's only route: let every held request go before `page.unroute` (`AppDocument.firstPaint`), and run all of verify after a fixture change, gating the commit on its exit status (L17). | 28.8       | 30.2, 30.3, 30.4, 30.5, 30.6, 31.1, 31.2, 31.3, 37.2                                                                                                                                                                                                                                            | Saved time in 30.2: `app-cache.spec.ts` and 31 other changed spec files ran ten times each under `CI=1`, 1470 of 1470; saved time in 30.3: `--grep @critical --repeat-each 3` under `CI=1`, 117 of 117; the two changed spec files `--repeat-each 10` under `CI=1`, 230 of 230; saved time in 30.4: `--grep @critical --repeat-each 3` under `CI=1`, 123 of 123; the new spec file `--repeat-each 10`, 370 of 370; saved time in 30.5: `--grep @critical --repeat-each 3` under `CI=1`, 129 of 129; the three changed spec files `--repeat-each 10`, 200 of 200; saved time in 30.6: `--grep @critical --repeat-each 3` under `CI=1`, 135 of 135; the two changed spec files `--repeat-each 10`, 720 of 720; saved time in 31.2: `--grep @critical --repeat-each 3` under `CI=1`, 147 of 147; the two spec files `--repeat-each 10`, 120 of 120 at the first run; saved time in 31.3: `@critical` three times, 153 of 153; the new spec file ten times, 210 of 210, both at the first run; saved time in 37.2: `--grep @critical` three times, 156 of 156; the two spec files ten times, 40 of 40                                                                                                                                                                                                                                                                                                                                                                                                                     |
| L191 | When a default changes, the specs that rode the old default say so first. 30.2 made "Class video" the ride of a rider who never chose; every spec that rode the course got `keptRideWith(page, 'ibiza')` before the page loads, written once a session so a choice made in the spec survives a reload.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 30.2       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L192 | A fixture that starts a ride should start it as the rider does. `startClassRide` opened the ride's address; it now opens The Class and presses Start class, so every spec that rides proves the start button. Under the paused clock, step `clock.runFor(1)` in a poll until the first command has gone: zoneless change detection waits on a timer.                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 30.2       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L193 | A spec whose vehicle is a browser limit (`webgl.disable()`) breaks when a new rule sends that browser elsewhere. Search the specs for the fixture before changing what such a browser sees: 30.2 found four after the full run, one proving a path that no longer exists (deleted with the path) and three that kept their assertions on the browser that can draw.                                                                                                                                                                                                                                                                                                                                                                                                                                                     | 30.2       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L194 | A slice that builds a choice builds only the choice. Wire each option to a ride the app already has, say in an ADR and in L2's open questions what that ride is not yet, and add the journey that builds the rest, with its days, in the same change.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 30.2       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L195 | A link whose words come from a component fails `<a> should have content` in the page's template. Project the words from the page (`<a wz-the-class-bike …>{{ name }}</a>`) and let the component add the icon and the rest.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 30.2       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L196 | Build the film before quoting its size: CRF 23 gave 16.2 MB for 2:12 with four photographs of the course, and CRF 25 gave 13.2 MB.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 30.2       | 30.3, 30.4, 30.5, 30.6, 31.1, 31.3, 37.2                                                                                                                                                                                                                                                        | Saved time in 30.3: CRF 23 gave 12.9 MB for 1:46, with no photograph of the course in it; saved time in 30.4: CRF 23 gave 14.6 MB for 2:04; saved time in 30.5: CRF 23 gave 14.2 MB for 2:04; saved time in 30.6: CRF 23 gave 14.7 MB for 2:04; saved time in 31.3: CRF 23 gave 15.7 MB for 2:19 and CRF 25 gave 12.9 MB; saved time in 37.2: CRF 23 gave 15.7 MB for 2:25, over the limit, and CRF 25 gave 12.9 MB                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| L197 | A port is only this checkout's while nothing else listens on it. In 30.3 another checkout's server took 4310 for a moment: `serve-dist.mjs` died with `EADDRINUSE`, the recorder used the other app, and the shots failed on "unanswered request: GET /api/riders/me". Before starting a server, `lsof -i :4310 -sTCP:LISTEN` must print nothing; start it, keep its process id (`PID=$!`), check `kill -0 $PID` after two seconds, and stop it with `kill $PID`. Never `pkill -f "serve-dist.mjs 4310"`: it matches another checkout's server on the same port (replaces the `pkill` of L186).                                                                                                                                                                                                                         | 30.3       | 30.4, 30.5, 31.1                                                                                                                                                                                                                                                                                | saved time in 30.4: the port was read before each server, each server's process id kept and only that process stopped; saved time in 30.5: the port was read before the server started and only that process was stopped                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| L198 | A block cannot style the inside of a component it hosts (encapsulation), and the mock sets the profile's height on the block's own class (`.the-class__profile`). Put the mock's class on the hosted component's element and set a custom property there (`--class-profile-height`), which the hosted component's stylesheet reads with its default as the fallback. No `::ng-deep`, no new size input.                                                                                                                                                                                                                                                                                                                                                                                                                 | 30.3       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L199 | Before planning to delete a carried-over component a slice replaces on one screen, `grep -rn` its selector across `projects/`: `ClassPlan` left The Class but World loading still draws it, so it stays until the slice that removes that screen (37.1), and the design says so.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 30.3       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L200 | A new spec of drawing a carried-over component already does (the profile's bars from the plan) fails first only because the block around it is missing. Say in the summary which assertions the carried-over code already met (the bars, the box, the 254 W), and count as red only what the slice builds.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 30.3       | 30.4, 30.5, 30.6, 31.1, 31.2, 37.2                                                                                                                                                                                                                                                              | saved time in 30.4: the summary and the film say which 34 specs the carried-over layout met; saved time in 30.5: 13 of the 18 specs first run passed at once, and the summary says which; saved time in 30.6: 2 of the 25 specs and all 10 of the form-factor specs passed at once, and the summary says which; saved time in 31.2: 4 of the 12 specs passed at once on the carried-over ride; saved time in 37.2: all 4 specs passed at once on the carried-over course, and the summary says so                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| L201 | Before a layout slice's spec, measure: a script that opens each mock (`file://…?chrome=0`) and the app at every size and prints each scroller's `scrollHeight` and `clientHeight` and the boxes of the parts. It showed the app already fitted the three named windows, that two mocks ran 36 px past 1024 × 768, and which window would be red (1440 × 660, where the video must give up 23 px). Outside the fixtures the app needs `telo-ride.bike` in `localStorage` and a stub `navigator.bluetooth`, or it opens Connect Bike.                                                                                                                                                                                                                                                                                     | 30.4       | 30.6, 31.1                                                                                                                                                                                                                                                                                      | Saved time in 30.6: the measuring script showed the start button 56 px tall where the mock draws 64 (L215)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| L202 | A screen that must fit one window and never cut off: give the grid `min-height: 100%`, never `height: 100%` with `overflow: hidden`; rows `minmax(<floor>, 1fr) auto`; and make the flexible part a size container (`container-type: size`) drawn with `min(100cqw, 100cqh * 16 / 9)`. It fits while the fixed column fits and scrolls with its padding when it cannot. `min-height: min-content` beside `height: 100%` does nothing in Chromium.                                                                                                                                                                                                                                                                                                                                                                       | 30.4       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L203 | A phone's home bar in a spec: `Emulation.setSafeAreaInsetsOverride` on a CDP session before the page loads (`e2e/fixtures/home-bar.ts`). Chromium then gives `env(safe-area-inset-bottom)` its value even without `viewport-fit=cover`, which a real phone needs, so assert the viewport meta beside the measurement or the spec passes on a page that fails on the phone.                                                                                                                                                                                                                                                                                                                                                                                                                                              | 30.4       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L204 | The film's recorder follows `E2E_PORT` (`tools/video-record/playwright.config.ts`): start `serve-dist.mjs` on the specs' port, record with the same variable, and stop the server by its process id before the next `CI=1` run, which refuses a port already served.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 30.4       | 30.5, 30.6, 31.1, 31.2, 31.3, 37.1, 37.2                                                                                                                                                                                                                                                        | Saved time in 30.5: the server and the recorder shared 4377; saved time in 30.6: the server and the recorder shared 4377; saved time in 31.2: the recorder and `serve-dist.mjs` on 4377; saved time in 31.3; saved time in 37.1; saved time in 37.2                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| L205 | In a film, a device frame for a window that is not one of the four: `Film.tablet('shots/x.png', { ratio: 1194 / 834, style: at(…), attrs: arrive(…) })`; `onTablet` crops every shot to 768 × 1024 and cut the pinned bar off a portrait shot of 834 × 1194. A fact card is about 130 px tall, 200 when its words wrap: one fits under a device 600 px tall, two do not.                                                                                                                                                                                                                                                                                                                                                                                                                                                | 30.4       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L206 | A prompt's "today" can be out of date: 30.5's said `/` always shows The Class and that most specs' set-up would change, but the carried-over guard already sent a new rider to Connect Bike in a browser with Web Bluetooth, and 24 spec files already called `bluetooth.remember(...)`. Before planning a set-up change, write the new spec and run every behaviour spec against the carried-over code with the rule changed: one spec file's set-up changed, not most.                                                                                                                                                                                                                                                                                                                                                | 30.5       | 30.6, 31.1                                                                                                                                                                                                                                                                                      | Saved time in 30.6: the prompt's "today" was right, and the first run said so: 23 of 25 red                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| L207 | Changing the fake `navigator.bluetooth`: its `strict` proxy reports any member the app so much as probes (`typeof device.watchAdvertisements`), so the fake gains the member in the same change as the spec, before the app reads it. To take a member away for one spec, a later init script runs `Object.defineProperty(navigator.bluetooth, 'getDevices', { value: undefined })`: init scripts run in the order added, the fake is installed first, and a key that exists with `undefined` is not reported. Do not record a new call in `bluetooth.log()`, which a dozen specs compare whole.                                                                                                                                                                                                                        | 30.5       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L208 | When a store's record changes shape, change the fixture that writes it (`bluetooth.remember`) after the red run and with the store, not with the spec: written early, the old store rejects the record and every spec that remembers a bike is red for the wrong reason. Keep the store reading what an earlier version wrote.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 30.5       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L209 | A promise settled both by an event and by the `AbortController` that event aborts: set a flag before `abort()` and have the abort listener settle only without it, or the wait resolves "given up" a moment before it connects. And chain a film's fill, frame and encode with `&&`: with `;` a failed fill still encoded the film twice, a minute each, with the provisional numbers.                                                                                                                                                                                                                                                                                                                                                                                                                                  | 30.5       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L210 | A sibling checkout's branch can be behind the commit a port names: `wattzup`'s local `main` did not hold `b118c5ee6`, so `cp` from its folder found no `riders/rider.glb`. Read each file from the commit (`git show <commit>:<path> > <file>`, binaries too), and take the patch with `git format-patch -1 <commit> --stdout -- <paths>`; `git apply` it with `--exclude` for the files that have diverged here and port those by hand.                                                                                                                                                                                                                                                                                                                                                                                | rider port |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L211 | To look at a ride with the simulated bike, build the development configuration (`npx ng build ride --configuration development --output-path dist/ride-development`), serve `dist/ride-development/browser`, and pair at `/connect?simulate`: the production build ignores `?simulate` (L2-024 AC3), and a new rider has no "Ride with" until a bike is paired.                                                                                                                                                                                                                                                                                                                                                                                                                                                         | rider port |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L212 | A missing file under an asset folder is already 404 by its extension (`/*.{…glb…}` in `exclude`), so `/riders/no-such.glb` passes before the folder is excluded. The folder's own line is proved only by an address with no extension (`/riders/no-such-rider`) and by the configuration's `exclude` itself.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | rider port |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L213 | To see a spec of ported code fail first after the port was applied: copy the ported files to the scratchpad, `git checkout --` the changed ones and move the new ones out, run the spec, then copy them back. Tell a new picture from an old one the same way: a development build of the old code to a second folder, shot by the same script.                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | rider port | 31.2, 31.3, 37.1, 37.2                                                                                                                                                                                                                                                                          | Saved time in 31.2: the three specs written with or after their code were seen red by taking the change away and putting it back; did not apply in 31.3: every spec was written before its code; saved time in 37.1: the first-frame rule was taken out and the spec seen red at 0 m; saved time in 37.2: four rules taken out one at a time; two of the specs did not fail and were strengthened (L242)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| L214 | Angular drops the white space between two elements that sit on separate lines of a template: the alert's title and its sentence ran together ("Edge.Bluetooth") where the mock has a space. Write `&ngsp;` between the two spans, and assert a block's words in one string with `toHaveText(…, { useInnerText: true })`, which is what found it; the spec of each span alone passed.                                                                                                                                                                                                                                                                                                                                                                                                                                    | 30.6       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L215 | A block that sizes a hosted `wz-button` through `--btn-*` on its own class ties in specificity with the button's `:host(.btn--xl)`, and the stylesheet that loads last wins: the start button was 56 px tall from lg where the mock draws 64, since slice 30.2, and no spec knew. Double the class (`.the-class__start.the-class__start`), and when a slice touches a control, print its box and its computed colours in the mock and in the app side by side (L201) and assert the size in the spec.                                                                                                                                                                                                                                                                                                                   | 30.6       | 31.1                                                                                                                                                                                                                                                                                            | Saved time: Leave is 34 px wide by a doubled class                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| L216 | When `origin/main` moves in the middle of a slice: commit the work so far on the slice's branch, `git rebase origin/main`, and only then write the shared docs (`lessons-learned.md`, `L2.md`'s open questions, the journeys' totals), amending the commit at the end. Nothing is stashed, the docs that both sides append to are written once on top of the other side, and the rebase had no conflict. Take the counts again after it: 4 specs and 14 unit tests were the other change's.                                                                                                                                                                                                                                                                                                                             | 30.6       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L217 | A film's browser frame is 16:10 and crops the bottom of a 1024 × 768 shot, where The Class has its start button. When the bottom of the screen is the point, put the 1440 × 900 shot in the browser frame and keep the 1024 px shot for the scene that grows through the widths. And a close-up of a button with a line under it is `detailAll([button, line])`: `detail(button, name, 14)` cuts the line in half.                                                                                                                                                                                                                                                                                                                                                                                                      | 30.6       | 31.1                                                                                                                                                                                                                                                                                            | Saved time: the 1440 px shot went in the browser frame in every scene                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| L218 | A picture of a ride in a spec or a film: the ride's clock is Playwright's, paused, and `page.screenshot` waits for a frame that never comes. Start the screenshot, then loop `page.clock.runFor(16)` with a real 50 ms wait until its promise settles (`onPausedClock` in `docs/videos/31-1-class-ride/shots.ts`). `locator.screenshot` needs the same.                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 31.1       | 31.2, 31.3, 37.2                                                                                                                                                                                                                                                                                | Saved time in 31.2: `onPausedClock` copied into the film's `shots.ts`; no picture hung; saved time in 31.3; saved time in 37.2: every picture of the ride is on the paused clock; none hung                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| L219 | A guard that asks for a connected bike makes the start button the only way into a screen: no page load ever has `ble` `connected` when the router asks. Every spec that opened the screen's address directly needs a new way in (connect on The Class, press Start), and a state "without a bike" on that screen is reached by dropping the bike there (`loseBike`, `bikeBack` in `e2e/fixtures/class-ride.ts`). Count those specs before the red run; here they were five files of World loading, always solo and the static host.                                                                                                                                                                                                                                                                                     | 31.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L220 | "Does not scroll" needs a floor and a way out: the flexible box takes the height left with a `min-height`, the scroller keeps `overflow-y: auto` and never `overflow: hidden`, and the host of the box must not carry `min-height: 0`, which defeats the floor. Prove it at the smallest window the rule names (844 × 390, 768 × 432) and at one too short to fit, where the last control must still be reached by scrolling.                                                                                                                                                                                                                                                                                                                                                                                           | 31.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L221 | A requirement's example figures are checked against its own formula before a mock or a spec copies them: L2's "229 W" at 91 rpm and resistance 13 is 233 W by L2-023, and no cadence gives "-47 W". Compute the cast's numbers, correct L2 and the mock together, and pick the off-target example from a cadence the fake bike can report.                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 31.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L222 | A touch area wider than the button is drawn: `::after` with `inset: min(0px, calc((100% - 44px) / 2))` extends both ways, where a fixed `inset-block` extends only the height. A 34 px wide Leave beside a 36 px toggle then takes touches across 44 px without drawing any larger; assert it with the drawn box and a click at the edge of the 44 px square.                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 31.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L223 | Specs that ride the course draw it in software, and ten of them at once starve each other: under `CI=1 --repeat-each 10` across nine files, `page.evaluate` waited past the test's 30 s. Ride the course in the smallest window the criterion names (844 × 390 costs under half of 1024 × 768), never resize it mid-ride, and give a spec whose own waits allow 30 s each a `test.setTimeout` that covers them. Run the new files alone first, then the whole list in one command.                                                                                                                                                                                                                                                                                                                                      | 31.1       | 31.2, 37.1, 37.2                                                                                                                                                                                                                                                                                | Saved time in 31.2: one ride of the course, at 844 × 390, never resized: 10 of 10 beside eleven other specs; saved time in 37.1: one spec draws the course, pinned low at 844 × 390; verify's specs took 36 s, from 57 s; saved time in 37.2: three specs draw the course, each once at 844 × 390 pinned low, about 10 s each on the paused clock                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| L224 | A requirement that says a control "stays active" under an overlay is tested with a real press where the control is drawn, at a desktop and a phone width, not with `toBeEnabled()`: the lost-bike alert (`position: absolute; inset: 0`, `z-index: var(--z-overlay)`) lay over the header in the mock and the app, so Leave was enabled, reachable by keyboard and dead to touch. Raise the bar that must stay in reach above the scrim (`z-index: calc(var(--z-overlay) + 1)` on a class of the page's own, on the hosted component's element), in the mock first.                                                                                                                                                                                                                                                     | 31.2       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L225 | The fake Bluetooth's log reaches the spec after the page has moved on: after `clock.runFor(120_000)` some of the two minutes' keepalives arrive after `loseBike()` has returned the log's length, so "the log since the drop equals the initialisation" fails on stale lines. Compare the log since the drop with the keepalive lines filtered out, and take target commands from `targetResistanceWrites(bluetooth.writes())` (`e2e/fixtures/echelon.ts`), never by position.                                                                                                                                                                                                                                                                                                                                          | 31.2       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L226 | "No further command after the ride" is proved by dropping and reconnecting the bike after the ride, not by waiting: the engine was already destroyed, and the command came from the connection, which outlives the ride and resends its kept target on every reconnect. When a route-level service keeps something on a screen's behalf, the screen's teardown hands it back (`forgetTarget()`), and the spec takes the screen away and then provokes the service.                                                                                                                                                                                                                                                                                                                                                      | 31.2       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L227 | Save a scripted batch of doc edits to the scratchpad (`docs1.py`) and run the file: when one anchor of thirty fails its assertion, nothing is written (L25) and only the anchor is fixed. Sent as a heredoc, the whole script had to be sent again. And run a diagram tool only after the batch has written: `plantuml` on the unchanged `.puml` files rewrote four PNGs for nothing.                                                                                                                                                                                                                                                                                                                                                                                                                                   | 31.2       | , 31.3, 37.1, 37.2                                                                                                                                                                                                                                                                              | Saved time in 31.3: the batch of thirty-six doc edits ran from a file and wrote fourteen files at the first run; saved time in 37.1: one anchor of the L2 batch failed and nothing was written; saved time in 37.2: nine doc edits in four files at the first run                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| L228 | A member added to a store can collide with a private method of the same name (`hold` the signal and `hold()` the step): `tsc -p e2e` does not see it and only the build does. After a scripted edit of product code, run `npm run build` before the first spec run; the spec server otherwise fails to start with the compiler's error.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 31.2       | , 31.3                                                                                                                                                                                                                                                                                          | Saved time in 31.3: the build ran before the specs after each scripted edit of product code                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| L229 | A film scene with two browser frames side by side and a fact under each: frames 640 px wide at y 400 end near y 850, and one fact of a single line in its own `at(x, 870, 800)` box fits under each. Two facts in one flex row at y 950 ran off the frame and wrapped.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 31.2       | , 31.3, 37.2                                                                                                                                                                                                                                                                                    | Saved time in 31.3; saved time in 37.2: two scenes of two frames with a fact under each                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| L230 | With no network YouTube's player reports no error: it stays loading or reports BUFFERING (3) for good. "The video cannot play" for a lost network is therefore a rule on time (10 s of the ride without playing), counted in the ride's whole seconds so that a held ride does not count and the unit test and the spec move a clock and never wait.                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 31.3       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L231 | In the mocks `.icon` comes after `.inline-message__icon` in `components.css` and wins, so a notice's icon draws at 24 px; write `class="icon icon--md inline-message__icon"`. `the-class/cannot-load` has the same quirk.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 31.3       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L232 | Two notices on Class Ride fit 844 × 390 without scrolling only at `space-2` from what they speak of; at `space-3` the mock scrolled 3 px. Measure `scrollHeight` against `clientHeight` in the mock at the smallest landscape window before the code is written.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 31.3       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L233 | An FTMS bike is connected only once its first Indoor Bike Data frame arrives, and Request Control is written after that. A fixture for a bike that refuses sends frames until the start button is enabled, then answers on the control point; a spec that answers before the write is seen answers nothing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 31.3       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L234 | L25 holds across files only if nothing is written until every file's anchors have passed: build the list of `(path, new text)` in memory and write it in a last loop. A script that opens, edits and writes each file in turn leaves the earlier ones edited when a later anchor fails.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 31.3       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L235 | Look up a requirement's number in L2 before writing it into a spec header, a mock's meta or the manifest: "network lost" was written as L2-131 from memory in four places and is L2-135 AC1.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 31.3       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L236 | The film's recorder does not block the service worker and the specs do (`frontend/playwright.config.ts`). With the worker running, it fetches the files and `page.route` never sees them: a fixture that holds or counts requests holds nothing, and the shot fails on something else (here the clock stood at 0:00 while the course compiled). A `shots.ts` that holds a request starts with `test.use({ serviceWorkers: "block" })`.                                                                                                                                                                                                                                                                                                                                                                                  | 37.1       | 37.2                                                                                                                                                                                                                                                                                            | Saved time in 37.2: `shots.ts` blocks the service worker, and the held files stayed held                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| L237 | When a page is replaced by the component it wrapped (`git mv` of the inner template, style and class over the outer), read the outer stylesheet before it goes: `:host { --target-comfortable: var(--target-ride) }` for a phone lived only there, and the touch spec of Class Ride went red on Full screen. Diff the old outer `scss` for rules on `:host` and carry them over.                                                                                                                                                                                                                                                                                                                                                                                                                                        | 37.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L238 | Moving a file into a folder a spec watches by pattern changes that spec: the course's still at `courses/…jpg` counted as a request for the course. Before a move under `public/`, grep the specs and fixtures for the folder's name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 37.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L239 | The course's first frames, drawn in software, can hold the page for over a second: `page.clock.pauseAt(now + 1000)` after the course shows failed 1 run in 510 with "Cannot fast-forward to the past". Pause ten seconds ahead when the spec does not need the exact second. And the readouts go blank a few seconds after the fake bike's last frame, so a picture of a ride on the running clock sends telemetry again just before the shot.                                                                                                                                                                                                                                                                                                                                                                          | 37.1       | 37.2                                                                                                                                                                                                                                                                                            | Did not apply to the new specs in 37.2, whose clock is paused from the start (L244); the holds spec keeps its ten seconds                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| L240 | A still taken from the running course: look at it at the size it is shown before keeping it. The frame seven seconds in had a street light's glow standing exactly behind the rider's head, which read as a pointed hat on The Class; the frame at twenty seconds did not. Take several frames on one sheet (`ffmpeg … hstack`) and choose.                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 37.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L241 | To remove most of a library, walk the relative imports (static and dynamic) from its entry files with a twenty-line script and delete what nothing reaches, keeping each kept file's unit test; then list the exports no other file uses. Give the walker absolute paths: with a relative folder it resolved children to absolute paths and reported every file unreached.                                                                                                                                                                                                                                                                                                                                                                                                                                              | 37.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L242 | A spec written for carried-over code passes at once and proves nothing until its rule is taken away. Take each rule out with a one-line change (keep the files in the scratchpad and copy them back, never `git checkout`), build, run the spec, and read why it fails. Two of four did not fail: the camera was read only at exactly 0 m, where a change to the 45 m changes nothing, and a paused rider's metre cannot pass the clock's second whether or not frames are drawn. Read a rule inside its range as well as at its edge (three seconds up the road), and count frames to prove a loop has stopped.                                                                                                                                                                                                        | 37.2       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L243 | `page.clock.fastForward` fires each due timer once, so what the app does in a chain (the bike answers, the ride resumes, the ticker starts) does not finish in it: after Resume or a bike's return the clock still read the held second, 1 run in 6. Use `runFor` for the seconds after a press or a bike event, and `fastForward` only to cross a long stretch of a ride that is already running, followed by `runFor(64)` to draw there. Each second of `runFor` in a running ride in Ibiza is sixty frames drawn in software.                                                                                                                                                                                                                                                                                        | 37.2       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L244 | A ride in Ibiza on Playwright's paused clock from the start (`startRideInIbizaOnPausedClock`, then `courseDrawnOnPausedClock`, which steps a frame and waits 100 ms of real time for the files): the first frame is at 0:00 on the grid, the spec reads exact seconds, and a spec that draws the course takes about 10 s where one on the running clock takes 17 to 23 s. The rider is between `planMetres(second)` and `planMetres(second + 1)` (`e2e/fixtures/the-class.ts`). A film takes its pictures the same way, each inside `onPausedClock`.                                                                                                                                                                                                                                                                    | 37.2       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L245 | A criterion's number can be older than the code. L2-174 AC10 gave the camera's first numbers (4.9 m behind) and the course had since been framed at 2.75 m, on purpose. Before building to a number, `grep -rn` the docs for the code's constant (`docs/course-realism.md` named the passes that changed it) and check the still and the mocks: where they show the code's picture, the criterion is corrected and an open question says so; the picture is not changed to fit a stale number.                                                                                                                                                                                                                                                                                                                          | 37.2       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L246 | A file exported from a library's `public-api.ts` is bundled into a chunk every rider loads, even when only a dynamically imported file uses it: the bundler places a file by every entry that can reach it. Code that must load on demand from inside `domain` or `components` gets an entry point of its own (`@telo/domain/diagnostics` in `tsconfig.json` paths), and a spec that reads the scripts a page fetched for a string only that code has (`ScriptLog.hasRecordingCode`).                                                                                                                                                                                                                                                                                                                                   | 38.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L247 | `@angular/cdk/dialog` imported from one lazy chunk grows `main` by 7.9 kB raw (243.05 to 250.95 kB): the parts of `@angular/core` it needs land in the initial chunk (L77). Measure a new Angular package with a throwaway dynamic import in a lazy page and one `ng build ride` before designing on it; the platform's `<dialog>` with `showModal()` costs nothing.                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 38.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L248 | The service worker prefetches every `/*.js` of the build (`ngsw-config.json`), so a chunk no rider's page asks for is still downloaded to an installed rider's device, and the specs, which block the worker, do not see it. `"namedChunks": true` gives a lazy chunk its entry file's name, which the config can leave out of the prefetched group; prove it with `cachedScriptsHolding` in a spec that allows the worker.                                                                                                                                                                                                                                                                                                                                                                                             | 38.7       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L249 | On this Windows checkout (`core.autocrlf`), `npm run format:check` fails on every file until `npx prettier --write .` has run once in `frontend/`: it rewrites line endings only, and git sees no change. A long `python - <<'EOF'` or `cat <<'EOF'` in Git Bash can fail with "unexpected EOF while looking for matching quote": keep edit scripts in the scratchpad as files (`edit.py` with a spec of `(path, old, new)`, which is L25 and L234 by construction).                                                                                                                                                                                                                                                                                                                                                    | 38.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L250 | Under a full parallel `verify` on this machine one or two of the Ibiza music and course specs time out, a different one each run, and all pass alone. Rerun the named spec alone before reading anything into it; a spec that fails alone too is real (`class-ride-ibiza-clock` read the wrong figure on `main` and was fixed in its own commit).                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 38.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L251 | A spec that counts entries across two moments is racy when something periodic (the keepalive) writes between them: assert on what the file itself says (its `# dropped:` line, a pattern, a range) rather than on arithmetic from an earlier reading.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 38.5       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L252 | Saved files are read in a spec from Playwright's `download` events (`download.path()`), with no fixture: an `<a download>` on a `blob:` URL passes the Content Security Policy as it stands. A fake for an API Chromium cannot grant headless (`getDisplayMedia`) should hand the app a real object (`canvas.captureStream()`), so the app's own code runs on real frames and the spec can read `track.readyState` to see it let go.                                                                                                                                                                                                                                                                                                                                                                                    | 38.6       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L259 | In a cloud session the repo's pinned Playwright browser is not installed. Run specs with a git-excluded `frontend/playwright.local.config.ts` that spreads the real config, sets `use.launchOptions.executablePath: '/opt/pw-browsers/chromium'` and `webServer: undefined`, with `node scripts/serve-dist.mjs 4377` started by hand after each `npx ng build ride`. On that Chromium `install.spec.ts` ("in-incognito") and both FTMS specs of `untrusted-text.spec.ts` fail at the base commit too, and `class-ride-ibiza-kept.spec.ts` flakes.                                                                                                                                                                                                                                                                       | 40.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L260 | A presentational control that emits `value() + 1` reads its input as last rendered: on Playwright's paused clock two quick presses send the same number. Emit the intent (`raise`, `lower`) and let the store step from its own signal; in the spec, `runFor(50)` between presses (L93).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 40.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L261 | When a later slice's edits already sit in files an earlier slice shares, commit the earlier slice by staging exact content (`git hash-object -w --stdin`, then `git update-index --cacheinfo`) and check the staged tree in `git checkout-index -a --prefix=<scratchpad>/idx/` with `node_modules` linked for that one build. `git stash --keep-index` then `pop` conflicts on every file that is both staged and changed.                                                                                                                                                                                                                                                                                                                                                                                              | 40.2       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| L262 | `--target-min` is 24 px (WCAG 2.5.8), not 44: a control the design gives 44 px uses `--target-comfortable`, and a `wz-button` needs `size="lg"` to reach it. Check the mock's CSS for the same token before drawing it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 40.1       |                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

## Log

### 45 · Heart rate

Drawing five cells in the mock first showed the segment countdown clipped from 768 to 900 px before any component was written. Capture the narrowest row when adding to the bike panel. Serving the two builds with serve-dist.mjs on E2E_PORT and the port after it lets the specs reuse them, which took a focused run from over two minutes to under 30 seconds. Run the specs from one background job and rebuild only when it has finished. On Windows the specs that draw a course starve in software rendering: launch Chromium with `--enable-gpu --use-angle=d3d11`, and keep the computer out of standby.

### 44.193 · Winterlude, Ottawa

The shared test checked the 40:00 boundary in both modes. Matching the 7 course files for winterlude against Ride before release kept the scenery check independent of the clock test.

### 44.192 · Yosemite Valley

The shared test checked the 30:00 boundary in both modes. Matching the 7 course files for yosemite against Ride before release kept the scenery check independent of the clock test.

### 44.191 · Monte Zoncolan

The shared test checked the 30:00 boundary in both modes. Matching the 9 course files for zoncolan against Ride before release kept the scenery check independent of the clock test.

### 44.190 · Wicklow Gap

The shared test checked the 35:00 boundary in both modes. Matching the 8 course files for wicklow against Ride before release kept the scenery check independent of the clock test.

### 44.189 · Winnats Pass

The shared test checked the 35:28 boundary in both modes. Matching the 6 course files for winnats against Ride before release kept the scenery check independent of the clock test.

### 44.188 · Westminster Rush Hour

The shared test checked the 15:00 boundary in both modes. Matching the 7 course files for westminster against Ride before release kept the scenery check independent of the clock test.

### 44.187 · Vienna Ringstrasse

The shared test checked the 35:00 boundary in both modes. Matching the 7 course files for vienna against Ride before release kept the scenery check independent of the clock test.

### 44.186 · Victoria Harbour

The shared test checked the 22:00 boundary in both modes. Matching the 9 course files for victoria against Ride before release kept the scenery check independent of the clock test.

### 44.185 · Verona Arena Finale

The shared test checked the 60:00 boundary in both modes. Matching the 7 course files for verona against Ride before release kept the scenery check independent of the clock test.

### 44.184 · Mont Ventoux

The shared test checked the 20:00 boundary in both modes. Matching the 9 course files for ventoux against Ride before release kept the scenery check independent of the clock test.

### 44.183 · Venice Beach Boardwalk

The shared test checked the 17:00 boundary in both modes. Matching the 12 course files for venice against Ride before release kept the scenery check independent of the clock test.

### 44.182 · Lee Valley Velodrome

The shared test checked the 20:00 boundary in both modes. Matching the 6 course files for velodrome against Ride before release kept the scenery check independent of the clock test.

### 44.181 · Pico Veleta

The shared test checked the 56:00 boundary in both modes. Matching the 8 course files for veleta against Ride before release kept the scenery check independent of the clock test.

### 44.180 · Las Vegas Strip

The shared test checked the 20:00 boundary in both modes. Matching the 13 course files for vegas against Ride before release kept the scenery check independent of the clock test.

### 44.179 · Valparaíso Stairways

The shared test checked the 60:00 boundary in both modes. Matching the 11 course files for valparaiso against Ride before release kept the scenery check independent of the clock test.

### 44.178 · Valais Ski Stations

The shared test checked the 30:00 boundary in both modes. Matching the 15 course files for valais against Ride before release kept the scenery check independent of the clock test.

### 44.177 · Utrecht Bike City

The shared test checked the 60:00 boundary in both modes. Matching the 11 course files for utrecht against Ride before release kept the scenery check independent of the clock test.

### 44.176 · Dutch Tulip Fields

The shared test checked the 25:00 boundary in both modes. Matching the 9 course files for tulips against Ride before release kept the scenery check independent of the clock test.

### 44.175 · Trollstigen

The shared test checked the 30:00 boundary in both modes. Matching the 13 course files for trollstigen against Ride before release kept the scenery check independent of the clock test.

### 44.174 · Col du Tourmalet

The shared test checked the 26:00 boundary in both modes. Matching the 10 course files for tourmalet against Ride before release kept the scenery check independent of the clock test.

### 44.173 · Tremola, Gotthard Pass

The shared test checked the 30:00 boundary in both modes. Matching the 13 course files for tremola against Ride before release kept the scenery check independent of the clock test.

### 44.172 · Toronto Waterfront Trail

The shared test checked the 30:00 boundary in both modes. Matching the 12 course files for toronto against Ride before release kept the scenery check independent of the clock test.

### 44.171 · Times Square New Year's Eve

The shared test checked the 20:00 boundary in both modes. Matching the 7 course files for timessquare against Ride before release kept the scenery check independent of the clock test.

### 44.170 · Teotihuacán

The shared test checked the 50:00 boundary in both modes. Matching the 9 course files for teotihuacan against Ride before release kept the scenery check independent of the clock test.

### 44.169 · Tempelhof Field

The shared test checked the 28:45 boundary in both modes. Matching the 10 course files for tempelhof against Ride before release kept the scenery check independent of the clock test.

### 44.168 · Tel Aviv Promenade

The shared test checked the 24:00 boundary in both modes. Matching the 9 course files for telaviv against Ride before release kept the scenery check independent of the clock test.

### 44.167 · Lake Tahoe

The shared test checked the 45:00 boundary in both modes. Matching the 9 course files for tahoe against Ride before release kept the scenery check independent of the clock test.

### 44.166 · Mount Tamalpais

The shared test checked the 30:13 boundary in both modes. Matching the 10 course files for tamalpais against Ride before release kept the scenery check independent of the clock test.

### 44.165 · Mount Teide

The shared test checked the 30:00 boundary in both modes. Matching the 8 course files for teide against Ride before release kept the scenery check independent of the clock test.

### 44.164 · Sydney Harbour Fireworks

The shared test checked the 30:00 boundary in both modes. Matching the 6 course files for sydneyharbour against Ride before release kept the scenery check independent of the clock test.

### 44.163 · Surfers Paradise

The shared test checked the 32:00 boundary in both modes. Matching the 10 course files for surfers against Ride before release kept the scenery check independent of the clock test.

### 44.162 · Suburban Sunrise

The shared test checked the 15:00 boundary in both modes. Matching the 8 course files for suburbia against Ride before release kept the scenery check independent of the clock test.

### 44.161 · Strasbourg Christmas Market

The shared test checked the 25:00 boundary in both modes. Matching the 10 course files for strasbourg against Ride before release kept the scenery check independent of the clock test.

### 44.160 · Strade Bianche

The shared test checked the 20:00 boundary in both modes. Matching the 9 course files for strade against Ride before release kept the scenery check independent of the clock test.

### 44.159 · St. Patrick's Day, Dublin

The shared test checked the 30:01 boundary in both modes. Matching the 3 course files for stpatricks against Ride before release kept the scenery check independent of the clock test.

### 44.158 · Mongolian Steppe

The shared test checked the 45:00 boundary in both modes. Matching the 6 course files for steppe against Ride before release kept the scenery check independent of the clock test.

### 44.157 · Stelvio Pass

The shared test checked the 20:00 boundary in both modes. Matching the 7 course files for stelvio against Ride before release kept the scenery check independent of the clock test.

### 44.156 · Great St Bernard Pass

The shared test checked the 40:00 boundary in both modes. Matching the 6 course files for stbernard against Ride before release kept the scenery check independent of the clock test.

### 44.155 · Stanley Park Seawall

The shared test checked the 15:00 boundary in both modes. Matching the 7 course files for stanleypark against Ride before release kept the scenery check independent of the clock test.

### 44.154 · Calgary Stampede

The shared test checked the 30:00 boundary in both modes. Matching the 7 course files for stampede against Ride before release kept the scenery check independent of the clock test.

### 44.153 · South Beach Sunrise

The shared test checked the 16:00 boundary in both modes. Matching the 7 course files for southbeach against Ride before release kept the scenery check independent of the clock test.

### 44.152 · Songkran, Bangkok

The shared test checked the 27:30 boundary in both modes. Matching the 8 course files for songkran against Ride before release kept the scenery check independent of the clock test.

### 44.151 · Isle of Skye Fog

The shared test checked the 30:00 boundary in both modes. Matching the 10 course files for skye against Ride before release kept the scenery check independent of the clock test.

### 44.150 · Silverstone Track Day

The shared test checked the 25:30 boundary in both modes. Matching the 4 course files for silverstone against Ride before release kept the scenery check independent of the clock test.

### 44.149 · Shibuya Crossing

The shared test checked the 20:00 boundary in both modes. Matching the 6 course files for shibuya against Ride before release kept the scenery check independent of the clock test.

### 44.148 · San Francisco Hills

The shared test checked the 20:00 boundary in both modes. Matching the 9 course files for sfhills against Ride before release kept the scenery check independent of the clock test.

### 44.147 · Seven Sisters Cliffs

The shared test checked the 29:20 boundary in both modes. Matching the 12 course files for sevensisters against Ride before release kept the scenery check independent of the clock test.

### 44.146 · Serpentine, Hyde Park

The shared test checked the 15:00 boundary in both modes. Matching the 12 course files for serpentine against Ride before release kept the scenery check independent of the clock test.

### 44.145 · Passo Sella

The shared test checked the 26:00 boundary in both modes. Matching the 3 course files for sella against Ride before release kept the scenery check independent of the clock test.

### 44.144 · Sea Point, Cape Town

The shared test checked the 20:00 boundary in both modes. Matching the 16 course files for seapoint against Ride before release kept the scenery check independent of the clock test.

### 44.143 · Santa Monica Pier

The shared test checked the 20:00 boundary in both modes. Matching the 14 course files for santamonica against Ride before release kept the scenery check independent of the clock test.

### 44.142 · Rio Sambadrome

The shared test checked the 15:00 boundary in both modes. Matching the 6 course files for sambadrome against Ride before release kept the scenery check independent of the clock test.

### 44.141 · Saguaro Desert

The shared test checked the 24:40 boundary in both modes. Matching the 8 course files for saguaro against Ride before release kept the scenery check independent of the clock test.

### 44.140 · Route 66 Desert

The shared test checked the 20:00 boundary in both modes. Matching the 7 course files for route66 against Ride before release kept the scenery check independent of the clock test.

### 44.139 · Rome Colosseum Loop

The shared test checked the 33:30 boundary in both modes. Matching the 12 course files for rome against Ride before release kept the scenery check independent of the clock test.

### 44.138 · La Redoute

The shared test checked the 40:00 boundary in both modes. Matching the 8 course files for redoute against Ride before release kept the scenery check independent of the clock test.

### 44.137 · Old Québec

The shared test checked the 30:00 boundary in both modes. Matching the 11 course files for quebec against Ride before release kept the scenery check independent of the clock test.

### 44.136 · Andalusian White Villages

The shared test checked the 50:04 boundary in both modes. Matching the 10 course files for pueblos against Ride before release kept the scenery check independent of the clock test.

### 44.135 · Provence Lavender

The shared test checked the 41:00 boundary in both modes. Matching the 9 course files for provence against Ride before release kept the scenery check independent of the clock test.

### 44.134 · Prospect Park

The shared test checked the 30:00 boundary in both modes. Matching the 6 course files for prospect against Ride before release kept the scenery check independent of the clock test.

### 44.133 · The Poggio

The shared test checked the 28:30 boundary in both modes. Matching the 14 course files for poggio against Ride before release kept the scenery check independent of the clock test.

### 44.132 · Prague Old Town

The shared test checked the 50:00 boundary in both modes. Matching the 13 course files for prague against Ride before release kept the scenery check independent of the clock test.

### 44.131 · Playground Park Loop

The shared test checked the 30:00 boundary in both modes. Matching the 5 course files for playground against Ride before release kept the scenery check independent of the clock test.

### 44.130 · Pike Place at Dawn

The shared test checked the 25:00 boundary in both modes. Matching the 9 course files for pikeplace against Ride before release kept the scenery check independent of the clock test.

### 44.129 · Ffordd Pen Llech

The shared test checked the 45:40 boundary in both modes. Matching the 7 course files for penllech against Ride before release kept the scenery check independent of the clock test.

### 44.128 · San Fermín, Pamplona

The shared test checked the 22:00 boundary in both modes. Matching the 7 course files for pamplona against Ride before release kept the scenery check independent of the clock test.

### 44.127 · The Palouse

The shared test checked the 45:00 boundary in both modes. Matching the 8 course files for palouse against Ride before release kept the scenery check independent of the clock test.

### 44.126 · Torres del Paine

The shared test checked the 29:00 boundary in both modes. Matching the 10 course files for paine against Ride before release kept the scenery check independent of the clock test.

### 44.125 · Overseas Highway

The shared test checked the 20:00 boundary in both modes. Matching the 7 course files for overseas against Ride before release kept the scenery check independent of the clock test.

### 44.124 · Outback Highway

The shared test checked the 25:00 boundary in both modes. Matching the 10 course files for outback against Ride before release kept the scenery check independent of the clock test.

### 44.123 · Oregon Coast

The shared test checked the 42:00 boundary in both modes. Matching the 7 course files for oregon against Ride before release kept the scenery check independent of the clock test.

### 44.122 · Oktoberfest, Munich

The shared test checked the 24:48 boundary in both modes. Matching the 9 course files for oktoberfest against Ride before release kept the scenery check independent of the clock test.

### 44.121 · Okinawa Coast Road

The shared test checked the 40:00 boundary in both modes. Matching the 9 course files for okinawa against Ride before release kept the scenery check independent of the clock test.

### 44.120 · Avenida 9 de Julio

The shared test checked the 40:00 boundary in both modes. Matching the 8 course files for nuevedejulio against Ride before release kept the scenery check independent of the clock test.

### 44.119 · Notting Hill Carnival

The shared test checked the 13:45 boundary in both modes. Matching the 9 course files for nottinghill against Ride before release kept the scenery check independent of the clock test.

### 44.118 · North Shore, Oahu

The shared test checked the 20:30 boundary in both modes. Matching the 10 course files for northshore against Ride before release kept the scenery check independent of the clock test.

### 44.117 · Napa Vineyards

The shared test checked the 20:00 boundary in both modes. Matching the 9 course files for napa against Ride before release kept the scenery check independent of the clock test.

### 44.116 · Mur de Huy

The shared test checked the 26:00 boundary in both modes. Matching the 10 course files for murdehuy against Ride before release kept the scenery check independent of the clock test.

### 44.115 · Mulholland Drive

The shared test checked the 40:00 boundary in both modes. Matching the 8 course files for mulholland against Ride before release kept the scenery check independent of the clock test.

### 44.114 · Día de Muertos Parade

The shared test checked the 20:00 boundary in both modes. Matching the 6 course files for muertos against Ride before release kept the scenery check independent of the clock test.

### 44.113 · Mount Washington Auto Road

The shared test checked the 30:00 boundary in both modes. Matching the 7 course files for mountwashington against Ride before release kept the scenery check independent of the clock test.

### 44.112 · Mont Royal

The shared test checked the 60:00 boundary in both modes. Matching the 5 course files for montroyal against Ride before release kept the scenery check independent of the clock test.

### 44.111 · Montreal Jazz Fest

The shared test checked the 22:03 boundary in both modes. Matching the 8 course files for montreal against Ride before release kept the scenery check independent of the clock test.

### 44.110 · Montmartre

The shared test checked the 20:00 boundary in both modes. Matching the 8 course files for montmartre against Ride before release kept the scenery check independent of the clock test.

### 44.109 · Monaco Street Circuit

The shared test checked the 22:15 boundary in both modes. Matching the 8 course files for monaco against Ride before release kept the scenery check independent of the clock test.

### 44.108 · Moab Slickrock

The shared test checked the 30:00 boundary in both modes. Matching the 8 course files for moab against Ride before release kept the scenery check independent of the clock test.

### 44.107 · Miami Neon Nights

The shared test checked the 20:00 boundary in both modes. Matching the 7 course files for miami against Ride before release kept the scenery check independent of the clock test.

### 44.106 · La Mercè, Barcelona

The shared test checked the 29:55 boundary in both modes. Matching the 5 course files for merce against Ride before release kept the scenery check independent of the clock test.

### 44.105 · Mauna Kea

The shared test checked the 60:00 boundary in both modes. Matching the 12 course files for maunakea against Ride before release kept the scenery check independent of the clock test.

### 44.104 · Mardi Gras, New Orleans

The shared test checked the 20:00 boundary in both modes. Matching the 5 course files for mardigras against Ride before release kept the scenery check independent of the clock test.

### 44.103 · Marrakech Medina

The shared test checked the 29:50 boundary in both modes. Matching the 5 course files for marrakech against Ride before release kept the scenery check independent of the clock test.

### 44.102 · Marina Bay Night

The shared test checked the 25:00 boundary in both modes. Matching the 7 course files for marinabay against Ride before release kept the scenery check independent of the clock test.

### 44.101 · Machu Picchu Road

The shared test checked the 25:07 boundary in both modes. Matching the 8 course files for machupicchu against Ride before release kept the scenery check independent of the clock test.

### 44.100 · Loire Châteaux

The shared test checked the 30:00 boundary in both modes. Matching the 5 course files for loire against Ride before release kept the scenery check independent of the clock test.

### 44.99 · Lisbon Tram Hills

The shared test checked the 15:00 boundary in both modes. Matching the 9 course files for lisbon against Ride before release kept the scenery check independent of the clock test.

### 44.98 · Alto de Letras

The shared test checked the 48:30 boundary in both modes. Matching the 8 course files for letras against Ride before release kept the scenery check independent of the clock test.

### 44.97 · Lake Louise

The shared test checked the 20:00 boundary in both modes. Matching the 6 course files for lakelouise against Ride before release kept the scenery check independent of the clock test.

### 44.96 · Chicago Lakefront Trail

The shared test checked the 25:30 boundary in both modes. Matching the 5 course files for lakefront against Ride before release kept the scenery check independent of the clock test.

### 44.95 · Kyoto Hanami

The shared test checked the 25:00 boundary in both modes. Matching the 8 course files for kyoto against Ride before release kept the scenery check independent of the clock test.

### 44.94 · Oude Kwaremont

The shared test checked the 40:00 boundary in both modes. Matching the 4 course files for kwaremont against Ride before release kept the scenery check independent of the clock test.

### 44.93 · Koppenberg Cobbles

The shared test checked the 16:00 boundary in both modes. Matching the 7 course files for koppenberg against Ride before release kept the scenery check independent of the clock test.

### 44.92 · Kona Ironman

The shared test checked the 25:05 boundary in both modes. Matching the 5 course files for kona against Ride before release kept the scenery check independent of the clock test.

### 44.91 · Knicks Championship Parade

The shared test checked the 17:00 boundary in both modes. Matching the 4 course files for knicks against Ride before release kept the scenery check independent of the clock test.

### 44.90 · Kīlauea Lava Road

The shared test checked the 18:22 boundary in both modes. Matching the 5 course files for kilauea against Ride before release kept the scenery check independent of the clock test.

### 44.89 · Junkanoo, Nassau

The shared test checked the 30:00 boundary in both modes. Matching the 5 course files for junkanoo against Ride before release kept the scenery check independent of the clock test.

### 44.88 · Joshua Tree

The shared test checked the 55:00 boundary in both modes. Matching the 5 course files for joshuatree against Ride before release kept the scenery check independent of the clock test.

### 44.87 · Trinidad J'Ouvert

The shared test checked the 15:00 boundary in both modes. Matching the 5 course files for jouvert against Ride before release kept the scenery check independent of the clock test.

### 44.86 · Holi in Jaipur

The shared test checked the 20:00 boundary in both modes. Matching the 4 course files for jaipur against Ride before release kept the scenery check independent of the clock test.

### 44.85 · Iten, Kenya

The shared test checked the 40:00 boundary in both modes. Matching the 5 course files for iten against Ride before release kept the scenery check independent of the clock test.

### 44.84 · Isle of Man Mountain Course

The shared test checked the 20:00 boundary in both modes. Matching the 3 course files for isleofman against Ride before release kept the scenery check independent of the clock test.

### 44.83 · Independence Pass

The shared test checked the 35:00 boundary in both modes. Matching the 4 course files for independence against Ride before release kept the scenery check independent of the clock test.

### 44.82 · Iceland Ring Road

The shared test checked the 30:00 boundary in both modes. Matching the 4 course files for iceland against Ride before release kept the scenery check independent of the clock test.

### 44.81 · Hoover Dam

The shared test checked the 30:00 boundary in both modes. Matching the 4 course files for hoover against Ride before release kept the scenery check independent of the clock test.

### 44.80 · Havana Malecón

The shared test checked the 20:00 boundary in both modes. Matching the 4 course files for havana against Ride before release kept the scenery check independent of the clock test.

### 44.79 · Hardknott Pass

The shared test checked the 25:00 boundary in both modes. Matching the 5 course files for hardknott against Ride before release kept the scenery check independent of the clock test.

### 44.78 · Han River Parks, Seoul

The shared test checked the 20:40 boundary in both modes. Matching the 2 course files for hanriver against Ride before release kept the scenery check independent of the clock test.

### 44.77 · Great Ocean Road

The shared test checked the 20:00 boundary in both modes. Matching the 4 course files for greatocean against Ride before release kept the scenery check independent of the clock test.

### 44.76 · Grand Canyon South Rim

The shared test checked the 30:00 boundary in both modes. Matching the 4 course files for grandcanyon against Ride before release kept the scenery check independent of the clock test.

### 44.75 · Golden Gate Park

The shared test checked the 15:00 boundary in both modes. Matching the 5 course files for goldengate against Ride before release kept the scenery check independent of the clock test.

### 44.74 · Glastonbury Fields

The shared test checked the 25:00 boundary in both modes. Matching the 6 course files for glastonbury against Ride before release kept the scenery check independent of the clock test.

### 44.73 · Glasgow World Championships

The shared test checked the 30:00 boundary in both modes. Matching the 5 course files for glasgow against Ride before release kept the scenery check independent of the clock test.

### 44.72 · Giza Plateau

The shared test checked the 23:00 boundary in both modes. Matching the 3 course files for giza against Ride before release kept the scenery check independent of the clock test.

### 44.71 · Ghent Six-Day

The shared test checked the 10:00 boundary in both modes. Matching the 3 course files for ghent against Ride before release kept the scenery check independent of the clock test.

### 44.70 · Passo Gardena

The shared test checked the 20:00 boundary in both modes. Matching the 11 course files for gardena against Ride before release kept the scenery check independent of the clock test.

### 44.69 · Col du Galibier

The shared test checked the 60:00 boundary in both modes. Matching the 11 course files for galibier against Ride before release kept the scenery check independent of the clock test.

### 44.68 · Furka Pass

The shared test checked the 45:00 boundary in both modes. Matching the 11 course files for furka against Ride before release kept the scenery check independent of the clock test.

### 44.67 · Mount Fuji Road

The shared test checked the 30:00 boundary in both modes. Matching the 11 course files for fuji against Ride before release kept the scenery check independent of the clock test.

### 44.66 · Fish Hill, Cotswolds

The shared test checked the 30:00 boundary in both modes. Matching the 10 course files for fishhill against Ride before release kept the scenery check independent of the clock test.

### 44.65 · Fenland Time Trial

The shared test checked the 35:00 boundary in both modes. Matching the 10 course files for fens against Ride before release kept the scenery check independent of the clock test.

### 44.64 · Mount Etna

The shared test checked the 30:00 boundary in both modes. Matching the 7 course files for etna against Ride before release kept the scenery check independent of the clock test.

### 44.63 · Engadin Lakes

The shared test checked the 60:00 boundary in both modes. Matching the 8 course files for engadin against Ride before release kept the scenery check independent of the clock test.

### 44.62 · Edinburgh Fringe

The shared test checked the 20:00 boundary in both modes. Matching the 7 course files for edinburgh against Ride before release kept the scenery check independent of the clock test.

### 44.61 · Dubai Marina

The shared test checked the 20:00 boundary in both modes. Matching the 5 course files for dubai against Ride before release kept the scenery check independent of the clock test.

### 44.60 · Diwali, Marine Drive

The shared test checked the 25:05 boundary in both modes. Matching the 5 course files for diwali against Ride before release kept the scenery check independent of the clock test.

### 44.59 · Death Valley

The shared test checked the 23:00 boundary in both modes. Matching the 5 course files for deathvalley against Ride before release kept the scenery check independent of the clock test.

### 44.58 · Daytona Beach Sand

The shared test checked the 20:00 boundary in both modes. Matching the 2 course files for daytona against Ride before release kept the scenery check independent of the clock test.

### 44.57 · Yorkshire Dales

The shared test checked the 52:48 boundary in both modes. Matching the 5 course files for dales against Ride before release kept the scenery check independent of the clock test.

### 44.56 · Cypress Mountain

The shared test checked the 43:00 boundary in both modes. Matching the 4 course files for cypress against Ride before release kept the scenery check independent of the clock test.

### 44.55 · Cornish Harbour

The shared test checked the 17:00 boundary in both modes. Matching the 3 course files for cornwall against Ride before release kept the scenery check independent of the clock test.

### 44.54 · Copenhagen Cycle Superhighway

The shared test checked the 32:00 boundary in both modes. Matching the 3 course files for copenhagen against Ride before release kept the scenery check independent of the clock test.

### 44.53 · Copacabana Promenade

The shared test checked the 10:00 boundary in both modes. Matching the 4 course files for copacabana against Ride before release kept the scenery check independent of the clock test.

### 44.52 · Coney Island Boardwalk

The shared test checked the 19:00 boundary in both modes. Matching the 2 course files for coney against Ride before release kept the scenery check independent of the clock test.

### 44.51 · Comuna 13, Medellín

The shared test checked the 30:50 boundary in both modes. Matching the 4 course files for comuna13 against Ride before release kept the scenery check independent of the clock test.

### 44.50 · Lake Como

The shared test checked the 30:00 boundary in both modes. Matching the 3 course files for como against Ride before release kept the scenery check independent of the clock test.

### 44.49 · Chichén Itzá

The shared test checked the 30:00 boundary in both modes. Matching the 3 course files for chichen against Ride before release kept the scenery check independent of the clock test.

### 44.48 · Chicago Loop Crit

The shared test checked the 20:00 boundary in both modes. Matching the 3 course files for chicago against Ride before release kept the scenery check independent of the clock test.

### 44.47 · Champs-Élysées Finale

The shared test checked the 25:00 boundary in both modes. Matching the 3 course files for champs against Ride before release kept the scenery check independent of the clock test.

### 44.46 · Cherry Blossom Festival, D.C.

The shared test checked the 40:00 boundary in both modes. Matching the 3 course files for cherryblossom against Ride before release kept the scenery check independent of the clock test.

### 44.45 · Central Park Loop

The shared test checked the 15:00 boundary in both modes. Matching the 3 course files for centralpark against Ride before release kept the scenery check independent of the clock test.

### 44.44 · Cabot Trail

The shared test checked the 60:00 boundary in both modes. Matching the 2 course files for cabot against Ride before release kept the scenery check independent of the clock test.

### 44.43 · Passo Campolongo

The shared test checked the 21:50 boundary in both modes. Matching the 2 course files for campolongo against Ride before release kept the scenery check independent of the clock test.

### 44.42 · Sa Calobra, Mallorca

The shared test checked the 30:30 boundary in both modes. Matching the 2 course files for calobra against Ride before release kept the scenery check independent of the clock test.

### 44.41 · The Bund, Shanghai

The shared test checked the 30:03 boundary in both modes. Matching the 2 course files for bund against Ride before release kept the scenery check independent of the clock test.

### 44.40 · Brooklyn Bridge Commute

The shared test checked the 25:00 boundary in both modes. Matching the 3 course files for brooklyn against Ride before release kept the scenery check independent of the clock test.

### 44.39 · Brighton Pride

The shared test checked the 30:00 boundary in both modes. Matching the 3 course files for brighton against Ride before release kept the scenery check independent of the clock test.

### 44.38 · Indianapolis Brickyard

The shared test checked the 30:00 boundary in both modes. Matching the 3 course files for brickyard against Ride before release kept the scenery check independent of the clock test.

### 44.37 · Bonneville Salt Flats

The shared test checked the 20:00 boundary in both modes. Matching the 2 course files for bonneville against Ride before release kept the scenery check independent of the clock test.

### 44.36 · Bondi to Bronte

The shared test checked the 13:30 boundary in both modes. Matching the 2 course files for bondi against Ride before release kept the scenery check independent of the clock test.

### 44.35 · Blue Ridge Parkway

The shared test checked the 55:00 boundary in both modes. Matching the 2 course files for blueridge against Ride before release kept the scenery check independent of the clock test.

### 44.34 · Blue Mountains, Jamaica

The shared test checked the 35:00 boundary in both modes. Matching the 2 course files for bluemountains against Ride before release kept the scenery check independent of the clock test.

### 44.33 · Blackpool Illuminations

The shared test checked the 14:00 boundary in both modes. Matching the 2 course files for blackpool against Ride before release kept the scenery check independent of the clock test.

### 44.32 · Big Sur

The shared test checked the 30:00 boundary in both modes. Matching the 2 course files for bigsur against Ride before release kept the scenery check independent of the clock test.

### 44.31 · Bealach na Bà

The shared test checked the 22:00 boundary in both modes. Matching the 2 course files for bealach against Ride before release kept the scenery check independent of the clock test.

### 44.30 · Beach Road, Melbourne

The shared test checked the 45:50 boundary in both modes. Matching the 2 course files for beachroad against Ride before release kept the scenery check independent of the clock test.

### 44.29 · Bay of Islands Group Ride

The shared test checked the 61:20 boundary in both modes. Matching the 2 course files for bayofislands against Ride before release kept the scenery check independent of the clock test.

### 44.28 · Bathsheba, Barbados

The shared test checked the 25:00 boundary in both modes. Matching the 4 course files for bathsheba against Ride before release kept the scenery check independent of the clock test.

### 44.27 · Sixth Street, Austin

The shared test checked the 33:40 boundary in both modes. Matching the 2 course files for austin against Ride before release kept the scenery check independent of the clock test.

### 44.26 · Col d'Aubisque

The shared test checked the 33:00 boundary in both modes. Matching the 2 course files for aubisque against Ride before release kept the scenery check independent of the clock test.

### 44.25 · Atlantic Ocean Road

The shared test checked the 30:00 boundary in both modes. Matching the 2 course files for atlanticroad against Ride before release kept the scenery check independent of the clock test.

### 44.24 · Atacama Desert

The shared test checked the 50:00 boundary in both modes. Matching the 2 course files for atacama against Ride before release kept the scenery check independent of the clock test.

### 44.23 · Philadelphia Art Museum Steps

The shared test checked the 19:40 boundary in both modes. Matching the 2 course files for artmuseum against Ride before release kept the scenery check independent of the clock test.

### 44.22 · Arenberg Forest

The shared test checked the 25:00 boundary in both modes. Matching the 3 course files for arenberg against Ride before release kept the scenery check independent of the clock test.

### 44.21 · Antwerp Port Sprint

The shared test checked the 50:00 boundary in both modes. Matching the 2 course files for antwerp against Ride before release kept the scenery check independent of the clock test.

### 44.20 · Angliru

The shared test checked the 40:00 boundary in both modes. Matching the 2 course files for angliru against Ride before release kept the scenery check independent of the clock test.

### 44.19 · Angkor Temples

The shared test checked the 59:00 boundary in both modes. Matching the 2 course files for angkor against Ride before release kept the scenery check independent of the clock test.

### 44.18 · Els Àngels, Girona

The shared test checked the 40:00 boundary in both modes. Matching the 2 course files for angels against Ride before release kept the scenery check independent of the clock test.

### 44.17 · Amsterdam Canals

The shared test checked the 20:00 boundary in both modes. Matching the 5 course files for amsterdam against Ride before release kept the scenery check independent of the clock test.

### 44.16 · Alpe d'Huez

The shared test checked the 20:00 boundary in both modes. Matching the 2 course files for alpe against Ride before release kept the scenery check independent of the clock test.

### 44.15 · Algarve Cliffs

The shared test checked the 40:00 boundary in both modes. Matching the 2 course files for algarve against Ride before release kept the scenery check independent of the clock test.

### 44.14 · Aguascalientes Velodrome

The shared test checked the 30:00 boundary in both modes. Matching the 2 course files for aguascalientes against Ride before release kept the scenery check independent of the clock test.

### 44.13 · Adelaide Hills

The shared test checked the 30:00 boundary in both modes. Matching the 2 course files for adelaide against Ride before release kept the scenery check independent of the clock test.

### 44.12 · Haleakalā

The shared test checked the 35:00 boundary in both modes. Matching the 5 course files for haleakala against Ride before release kept the scenery check independent of the clock test.

### 44.11 · Cinque Terre

The shared test checked the 40:00 boundary in both modes. Matching the 2 course files for cinqueterre against Ride before release kept the scenery check independent of the clock test.

### 44.10 · Sella Ronda

The shared test checked the 28:00 boundary in both modes. Matching the 7 course files for sellaronda against Ride before release kept the scenery check independent of the clock test.

### 44.9 · Col du Granit

The shared test checked the 30:00 boundary in both modes. Matching the 5 course files for granite against Ride before release kept the scenery check independent of the clock test.

### 44.8 · Vice City

The shared test checked the 30:00 boundary in both modes. Matching the 2 course files for vicecity against Ride before release kept the scenery check independent of the clock test.

### 44.7 · Dolomites

The shared test checked the 30:00 boundary in both modes. Matching the 5 course files for dolomites against Ride before release kept the scenery check independent of the clock test.

### 44.6 · Neon Docklands

The shared test checked the 30:00 boundary in both modes. Matching the 2 course files for docklands against Ride before release kept the scenery check independent of the clock test.

### 44.5 · Cliffside Coast

The shared test checked the 30:00 boundary in both modes. Matching the 2 course files for coast against Ride before release kept the scenery check independent of the clock test.

### 44.4 · Old Town Criterium

The shared test checked the 30:00 boundary in both modes. Matching the 7 course files for oldtown against Ride before release kept the scenery check independent of the clock test.

### 44.3 · Prairie Paceline

The accelerated clock and named scene checks caught missing gallery entries before the renderer port. The generic renderer uses many dynamic imports. Check the generated service worker manifest as well as the initial bundle to keep scenery on demand.

### 44.2 · Caribana Parade

Opening the course from the gallery exposed the old mode restriction. The shared page object and accelerated clock let us compare a single class with a four-hour session. The line must be ahead of the start, even when the street repeats. Keep the chase distance relative to the track geometry and preserve the cyclist scale.

### 44.1 · Courses and Ibiza laps

The old home combined the mode and world. Testing the named canvas caught a 20-minute selection rendering the 15-minute street. Resolve the world independently of mode and wrap only the scenery clock. The paused clock lesson let us check two boundaries quickly. Keep gallery tests independent of the number of released cards. Checking the production bundle caught Angular template helpers introduced by the gallery.

### 43.1 · YouTube playlist (2026-12-30)

A one-time restart still lets drift correction seek past the end. The existing fake player and paused clock let us test several repeats and a resume in seconds. Keep the full ride clock and wrap only the selected video's position. The editor test exposed a name that included the video ID because both were in one label. Give the input a stable accessible name and show the ID alongside it.

### 42 · Caribana Parade laps (2026-12-30)

- **Applied from earlier.** Playwright’s paused clock made a four-hour ride reproducible in seconds. Lazy loading kept the street and both Blender files out of the home screen.
- **What slowed it down.** Ride includes a procedural street alongside the production tablet version. Following the renderer’s actual load path identified the two files needed.
- **New lessons.** Keep the active clock continuous. Wrap plan time at 900 seconds, scenery at 360 metres and finish markings at 6,555 metres independently. A delayed sample may cross several lines.

### 41.6 · Another tab has the bike (2026-12-27)

- **Applied from earlier.** Two pages of one browser context stand for two tabs, so the whole exchange is tested end to end, a ride's pause included.
- **What slowed it down.** A page made in a context whose clock is paused is paused too: a spec with two pages resumes the clock before the second one opens.
- **New lessons.** A tab that waits for its bike to advertise takes it the moment another lets go. When something is handed over, every waiter has to stand down, not only the holder.

### 41.4 and 41.5 · Check this device, and how fixing ends (2026-12-27)

- **Applied from earlier.** The stylesheet script of 41.2 saved time: four more blocks in one pass.
- **What slowed it down.** Prettier had folded an import that an edit script looked for. Three open steps did not fit 1280 × 600; the mock had drawn two.
- **New lessons.** Draw the fullest case of a state, not the usual one. A list of steps tried says more simply what a list of steps skipped says: a step behind the rider that is not in it was not tried. A browser names its own error for a device with none of the services asked for (`NotFoundError` from `getPrimaryServices()`), so test for both that and an empty list.

### 41.1 to 41.3 · Give up on a silent bike, free it, restart it (2026-12-27)

- **Applied from earlier.** L49 saved time: every commit was a command of its own.
- **What slowed it down.** The container's Chromium is older than the one the repository's Playwright asks for, so no spec could start. The component styles were ported by hand at first; a script that split the design system's stylesheet by block gave the same rules in one pass.
- **New lessons.** Where the pinned browser is missing, pass a Playwright config kept outside the repository with `executablePath`, and never edit the repository's. A card grid in a component of its own still fills the step's height when its host is `display: contents`. Under Playwright's clock time still runs between calls, so match a countdown to a second either way.

### Ibiza 1 · Drive-side chase and cadence (2026-12-13)

- **Applied from earlier.** L218 saved time. With the clock paused the same stretch can be compared across builds.
- **What slowed it down.** The first standing key went into the seated clip. The frame index was 30.999999.
- **New lesson.** Split baked clips halfway between keys. Check a complete stroke on a steep ramp as well as on the grid.

### Ibiza 2 · Sunset over the headland (2026-12-13)

- **Applied from earlier.** L218 saved time. With the clock paused the same stretch can be compared across builds.
- **What slowed it down.** The sky shipped in the file took precedence over the shader.
- **New lesson.** Count triangles and check the sun in the actual loaded course. Use the bearing from the course file for sky, road and sea.

### Ibiza 3 · Reflections on damp asphalt (2026-12-13)

- **Applied from earlier.** L218 saved time. With the clock paused the same stretch can be compared across builds.
- **What slowed it down.** Broad patches alone looked like clouds painted on the road.
- **New lesson.** Read the existing detail along the direction of travel and break up the solar highlight at the scale of the aggregate.

### Ibiza 4 · Feathered palms (2026-12-13)

- **Applied from earlier.** L218 saved time. With the clock paused the same stretch can be compared across builds.
- **What slowed it down.** Distant needles flickered and very fine gaps closed up at low resolution.
- **New lesson.** Split each arched frond into leaflets close to the rider and close the gaps as it recedes. Check the silhouette on both GPU paths.

### Ibiza 5 · The anchorage (2026-12-13)

- **Applied from earlier.** L218 saved time. With the clock paused the same stretch can be compared across builds.
- **What slowed it down.** Boats placed around the radius of the island were nearly invisible from the road. Lowering the wall exposed the pointed tops of the rocks.
- **New lesson.** Check depth at three points under each keel and keep the moorings close to the first deep water off each cove.

### Ibiza 6 · Pine groves and limestone (2026-12-13)

- **Applied from earlier.** L218 saved time. With the clock paused the same stretch can be compared across builds.
- **What slowed it down.** Sampling needles in world coordinates pulled them into streaks when a tree crossed a turn.
- **New lesson.** Use the local crown coordinates with a colour offset for each variety. Use the broadest projection on steep limestone.

### Ibiza 7 · Flowered arcades (2026-12-13)

- **Applied from earlier.** L218 saved time. With the clock paused the same stretch can be compared across builds.
- **What slowed it down.** The balcony clipped the first sign and flat doors broke the illusion when seen from the bend.
- **New lesson.** Set the whole sign out on a bracket and reuse the lit rooms behind the arched openings. Two cutout storeys cost less than the old pergola slats.

### Ibiza 8 · Dappled promenade (2026-12-13)

- **Applied from earlier.** L218 saved time. With the clock paused the same stretch can be compared across builds.
- **What slowed it down.** The pale pavement went through the worn paint branch, which hid the first strip of mosaic.
- **New lesson.** Set the edge finish after road paint. Let the distant blue wave blur to a single strip when its narrow outer lines would shimmer.

### Ibiza 9 · The first beat (2026-12-13)

- **Applied from earlier.** L218 saved time. With the clock paused the same stretch can be compared across builds.
- **What slowed it down.** A dense patch on the climb sent 126,920 triangles to the GPU. Nearby lights pulled in several distant arches.
- **New lesson.** Cut the glow and halo groups into normal road sections. The denser run then peaked below 98,000 triangles, and the largest call count stayed below 100.

### Ibiza 10 · The last light (2026-12-13)

- **Applied from earlier.** L218 saved time. With the clock paused the same stretch can be compared across builds.
- **What slowed it down.** The detailed crowd brought the busiest approach to 129,948 triangles. Reusing the imported geometry bounds also drew far too many distant objects.
- **New lesson.** Recompute bounds from the unpacked mesh, extend only the confetti bound for drift and cull the articulated spectators in short sections. That brought the peak in the same sample down to 93,388 triangles.

### Ibiza · Running frame intervals (2026-12-13)

- **Applied from earlier.** L41 exposed a false positive. A ride that already dropped to the lowest step on a pause passed a check of slow frames alone. Checking the intervening smooth window made it fail for the right reason.
- **What slowed it down.** The animation loop kept a timestamp across stops. After a pause, 60 rpm advanced the crank a quarter turn on the first tick. Time measured after drawing also counted repeat draws for bike readings.
- **New lesson.** Use the interval between distinct running ticks for both motion and the detail decision. Give the budget the full interval even when the stroke is capped after a hitch. A 1.5 pixel ratio makes the upward and downward steps visible in the same acceptance check.

### Ibiza · First bloom (2026-12-13)

- **Applied from earlier.** The running-window test made the first automatic increase to bloom repeatable. In WebGL 2 the number of linked programs went from 34 to 42 at that change.
- **What slowed it down.** A short run showed a 150 ms gap even though a separate minute at display pace looked smooth. A fixed step never exercised the transition.
- **New lesson.** Compile the separate glow pass while the canvas is small and hidden. The first transition then links zero new programs. Keep the scene pass and bloom targets with the resources released on leaving.

### 40.1 to 40.6 Ride it your way (2026-11-25)

Journey 40, all six slices: intensity from 0 to 10 on every ride (40.1), kept as the default when the rider says so on
Class Done (40.2), and in Ibiza the Sound button with Music and No music (40.3), then YouTube video over the course, the
class video in time with the ride, YouTube audio with the picture hidden, and the notice when YouTube cannot play (40.4
to 40.6, one commit: they share one store method and one spec). ADR 0050; the owner chose 10 % a notch, intensity on
both ways, and a hidden player against YouTube's policies.

**Applied from earlier**

- **L93 (a paused clock holds rendering):** saved time once read: two presses of + sent 6/10 twice until the spec
  stepped the clock between them (and L260 made the control safe anyway).
- **L118 (move a replaced control's specs in the same commit):** saved time. The Music button's spec became the Sound
  button's in 40.3, and nothing else used `ride.music`.
- **L250 (rerun a full run's failures alone):** saved time. Three failures of the full run were the environment's (L259).
- **L253 (a ride-starting helper counts the countdown out):** made it worse once: the helper also waits for the plan's
  first level, which a kept intensity scales; `startClassRide` now takes `firstLevel`.

**What slowed it down**

- The session's browser: Playwright's pinned Chromium was missing, and a full run took 7 minutes on 4 cores (L259).
- Slices written ahead of their commit: 40.2 and 40.3 shared five files with 40.1 and 40.4, and a `stash --keep-index`
  pop conflicted (L261).
- `--target-min` read as 44 px in both the mock and the component (L262).

**New lessons**

- **L259** to **L262**, in the table.

### 39.6 When the flyover falls short (2026-11-24)

Journey 39, sixth slice: a bike lost in flight holds the landing with Try again; a course that cannot be drawn gives way
to the countdown; reduced motion has no flyover; Cancel releases the course; flyover frames stay within the budgets.

- **What slowed it:** little: the store written in 39.5 already carried the rules, so this slice was its specs. A lost
  bike on Playwright's paused clock needs `switchOn` and a stepped clock (`bikeAnswers`), not `bikeBack`.
- **Outcome of open question 45:** the high camera (55 m up, 40 m behind, 60 m ahead) holds both budgets at the heaviest
  step, so the low-over-the-road fallback was not needed.

### 39.5 Ibiza Flyover (2026-11-24)

Journey 39, fifth slice: a ride in Ibiza opens on Ibiza Flyover (the course from above between a bar and a band, five
captions, Skip flyover, Cancel), lands on the grid and opens Class Ride on its countdown, with the course drawn once.

- **What slowed it:** moving one `CourseScene` between two screens. Taking its host view out of a `ViewContainerRef` in a
  directive's `onDestroy` is too late: the container has already destroyed its views, so the renderer was released as the
  flyover went. The scene now belongs to a session (`createComponent` + `ApplicationRef.attachView`) and only its element
  moves, to a comment node in the next screen, after that screen's first render.
- **Lesson:** a thing that outlives the screen that shows it is owned by a service, never by the screen's view container.
- **Lesson:** a spec helper that starts a ride is the one place to absorb a new screen in front of it (`skipFlyover`,
  `startRideInIbiza`); only specs that click Start by hand needed an edit.
- Full parallel runs still flake the Ibiza connect log under load (L250); rerun alone.

### 39.4 Roll on past the finish line (2026-11-24)

Journey 39, fourth slice: through the ending the course is placed by the class length plus the seconds since the finish,
so the rider rolls on down the road past the finish line (L2-174 AC7, L2-182 AC5).

**Applied from earlier**

- **L243 (step the paused clock in frames):** saved time. The spec jumps and draws a few frames each time.

**What slowed it down**

- Nothing: the course's driver already carries the clock on between whole seconds while `running` is true, so the spec
  passes before and after the binding. It is kept as the guard that the rider does not stop at the line.

**New lessons**

- **L258:** a spec written first can pass for a slice whose behaviour an earlier slice already delivered; say so in the
  entry and keep it as a guard, rather than weakening it to make it fail.

### 39.3 Ease off and roll on (2026-11-24)

Journey 39, third slice: after the finish the target resistance steps down to level 4, 110 ms apart, the stepper is
off, and a roll-out card with a filling bar shows until Class Done opens by itself (L2-182).

**Applied from earlier**

- **L253, L255, L256:** saved time. Helpers were ready; the key was right; a spec that failed once was rerun alone.

**What slowed it down**

- The e2e project cannot import `@telo/*`: a spec that borrowed `easeOffLevels` from `domain` broke `tsc -p
e2e/tsconfig.json`; the spec keeps its own three-line copy.
- `no-inline-styles` forbids `[style.--value]` in a template; a component sets a custom property on its host instead.

**New lessons**

- **L257:** a spec that counts commands 110 ms apart steps the paused clock until the last one is seen, then compares;
  a fixed `runFor` is one timer short about one run in four.

### 39.2 Finish banner (2026-11-24)

Journey 39, second slice: at 20:00 a banner lies across the video's or the course's box with the output and time, the
clock holds, the record is written, and Class Done opens when the 8.4 s ending is over (L2-181).

**Applied from earlier**

- **L253 (a ride-starting helper counts the countdown out):** saved time. No spec needed to learn it again.
- **L250 (parallel runs flake):** saved time. Five end-of-ride specs failed in a full run and passed alone.

**What slowed it down**

- Every spec that waits for Class Done now waits through 8.4 s of ending; `ClassDonePage.shown()` steps the paused
  clock 500 ms at a time for it, so no spec changed its own steps.
- A spec asserted `telo-ride.ride-record` is null, a key that does not exist, so it could never fail.

**New lessons**

- **L255:** the ride record's storage key is `telo-ride.record` (`RIDE_RECORD_KEY`); check a "not written" assertion
  against a ride that does write it.
- **L256:** a full parallel e2e run on this machine fails a different dozen specs each time; trust a spec that passes
  alone, and judge a slice by the specs that fail the same way twice.

### 39.1 Countdown (2026-11-24)

Journey 39, first slice: Class Ride opens on "3, 2, 1, Go!"; the ride clock, the video and the music start on "Go!"
(L2-180).

**Applied from earlier**

- **L25, L234 (all-or-nothing edit scripts):** saved time. Every multi-file edit checked its anchors first.
- **L75, L243 (`runFor` and `fastForward` on a paused clock):** saved time. The countdown spec steps the paused clock.
- **L250 (a full parallel run flakes one or two Ibiza specs):** saved time. Two music specs failed once in the full run
  and passed alone, twice.

**What slowed it down**

- Every helper that starts a ride had to count the countdown out; five specs about the FTMS bike's 3 s answer and the
  video's start broke before they were taught it.
- A second Playwright run started while the first was still alive collided on port 4300 and wrote into one
  `test-results`; stop the first run's process tree before starting another.

**New lessons**

- **L253:** a helper that starts a ride counts the countdown out (`COUNTDOWN_MS`) so specs still begin at 0:00. An FTMS
  bike times its 3 s answer from the ride's start, so its helper stops at "3" and its specs count the countdown out.
- **L254:** the fake YouTube player starts at `playerVars.start`, as the real one does, so a video parked at 0:03 reads 3.

### 38.1 to 38.7 Diagnose a bike that misbehaves (2026-11-23)

Journey 38, all seven slices in one change: the diagnostic recording of L2-178, off unless the app is opened with
`?diagnose` (ADR 0048).

**Applied from earlier**

- **L1, L13 (own worktree, own `npm ci`, the verify stamp):** saved time. The main checkout held another session's
  uncommitted work on `fix-ex3-pedalling`; a worktree cut from `origin/main` never touched it.
- **L2 (`E2E_PORT`):** saved time. Every run used 4380.
- **L5, L54, L72, L77 (read the initial total after each step):** saved time, twice. It showed the CDK dialog's cost
  before anything was designed on it (L247), and it showed `main` at 243.06 kB after every slice.
- **L17 (judge verify by its exit status):** saved time.
- **L18, L57 (bind on the lazy parent route):** saved time. The recorder, the tap and the recording's logger are bound
  there, so one recording serves every screen and none of it is in `app.config.ts`.
- **L19 (`*.development.spec.ts`):** saved time. The simulated bike's recording is proved in the development project.
- **L25, L234 (all-or-nothing edit scripts):** saved time. Every multi-file edit went through one script that checks
  each anchor occurs once before it writes anything; four edits missed their anchor and none left a file half changed.
- **L27, L29 (frames after initialisation; the keepalive joins every log):** saved time for the first specs, and L29 was
  still forgotten once (L251).
- **L41, L69 (see the spec fail first):** saved time. The spec for "off" failed for a reason nobody planned (L246).
- **L43 (the paused clock stops change detection):** saved time. Specs resume the clock before pressing the mark.
- **L63 (an attribute button takes its name as content):** applied late. The mark first drew its own word, and lint
  refused the empty button.
- **L34 (render every diagram):** did not apply to this session's own files; the designs' diagrams were rendered by
  the skill's script.

**What slowed it down**

- **The recording's code was in every rider's chunks, twice.** First through the libraries' main entry points (L246),
  caught by the spec for "off"; then through the service worker's prefetch (L248), caught by reading
  `ngsw-config.json` while writing the deployment note, after every spec had passed.
- **The dialog.** `AGENTS.md` asks for a CDK Dialog, and the CDK left the workspace with ADR 0043. Measuring it took
  one build and settled it: the platform's `<dialog>`, recorded as a departure in ADR 0048.
- **The shell.** Long heredocs failed to parse in Git Bash, and the format check failed on untouched files until
  their line endings were rewritten (L249).
- **Specs that fail on `main`.** One Ibiza clock spec failed alone and was fixed in its own commit; others time out
  only under a full parallel run (L250).

**New lessons**

- L246 to L252, in the table above.
- **What was not run:** the heap check with the recording on (`e2e/heap/recording.heap.ts`) and the sweeps were written
  or left as they were and not run, as `AGENTS.md` asks. No recording has been made on a real bike: every byte in the
  specs came from the fake Bluetooth stack or the simulated bike, and the Screen Capture API was answered by a fixture.
  The first recording of a real Echelon EX-3 is a person's to make.

### 36.5 Page not found (2026-11-23)

**What slowed it down**

- Nothing: the page, its words, the header with the wordmark and Full screen, and "Back to the class" were all
  specified (`not-found.spec.ts`). The one gap was L2-145 AC2's "the app opens as in L2-167" for a rider with no bike:
  a case now shows "Back to the class" leading to Connect Bike. It passed first run; no product code changed.

**New lessons**

- "As in" another requirement means both of its branches: here the bike remembered and not.

### 36.4 Theme and full screen (2026-11-23)

**What slowed it down**

- Dark and light from the first paint, the text contrast of every role, and Full screen on every header (present or
  absent) were already covered (`theme.spec.ts`, `full-screen-everywhere.spec.ts`). The gap was L2-143 AC3, gold only
  for a new best: `theme-default-and-gold.spec.ts` counts elements drawn in the theme's gold on every screen but Class
  Done, and on Class Done for a new best (some) and for a ride that is not one (none). No product code changed.
- **L2-143 AC1 (no preference is dark) cannot be measured in Chromium:** emulating "no preference" still matches the
  light query, as `theme.spec.ts` already notes. My first attempt asserted it and failed on that, so it was removed
  rather than weakened; the rule is in the stylesheet (dark unless the device asks for light).

**New lessons**

- A test the browser cannot express belongs in the lessons as a gap, not in the suite as a skip.

### 36.3 Screen readers, contrast and motion (2026-11-23)

**What slowed it down**

- Announcements, reduced motion and the efforts' colour-free states were already covered
  (`screen-readers-and-motion.spec.ts`, the Class Done specs). New `headings-and-timers.spec.ts`: one `h1` on each of
  the five screens (L2-141 AC1), every `timer` outside a live region (AC2), the resistance profile one named image with
  no list items (AC5). No product code changed.
- Two first-draft assertions were wrong, not the app: Class Done's verdict is not always "Class done." ("Your best is
  still 342 kJ"), and Class Ride has more than one `timer` (the clock and the segment countdown), so the check runs
  over all of them.
- **Contrast (L2-141 AC4) in both themes is not asserted here:** it is a sweep, run only when a person asks. Hover
  150 ms and panels 200 ms (L2-142 AC1) are the design tokens' values, not tested.

**New lessons**

- Read the requirement's plural before asserting a count: "Timers use `role=timer`" meant every timer.

### 36.2 Touch and keyboard (2026-11-23)

**What slowed it down**

- 44 px and 48 px targets and a visible focus ring were already covered (`touch-and-keyboard.spec.ts`). The gaps were
  L2-140 AC3 (no hover effect on text) and AC4 (a "Skip to content" link first on every page), now
  `skip-and-hover.spec.ts` for all five screens. No product code changed.
- The first draft pressed Tab and expected the link focused; on Class Ride, reached by in-app navigation, focus is
  already inside the page, so Tab went elsewhere. The spec now asserts the link is the first focusable element in the
  page's order and that Enter moves focus into `main`: what "when a page opens" means for a page opened by a link.
- Hover on text that is off-screen cannot be tried, so those elements are skipped.

**New lessons**

- Say whether an a11y spec is about a page loaded fresh or reached by navigation; the focus starting point differs.

### 36.1 Fit every width (2026-11-23)

**What slowed it down**

- The carried-over `fit-every-width.spec.ts` already covered no sideways scroll at 320 and 2560 px on every screen
  and the 16/24/32 px margins. The gap was "nothing is cut off": a page can fit its width while an element's box
  reaches outside it. `AppDocument.cutOff()` lists visible elements whose box leaves the window, and each screen's case
  now asserts it is empty. It passed at once, after skipping `.visually-hidden` live regions, which sit off-screen on purpose.
  No product code changed. "Nothing overlaps" is left to the responsive sweep (`e2e/sweeps/`), run on request.

**New lessons**

- A layout check that skips visually-hidden elements must say so; the first run flagged the live announcer on every screen.

### 35.2 Treat bike and stored data as untrusted (2026-11-23)

**Applied from earlier**

- **L41 see the spec fail first:** the two 64-character unit tests failed on the lengths (100 for 64) before the cut.

**What slowed it down**

- A search for "64" found nothing: the cut to 64 characters (L2-129 AC2) had not been carried over, though the markup
  case had. `cutName` in `bike-identity.ts` now cuts every name the app shows (a device's name or id, an Echelon
  model's) and the name the remembered-bike store saves and reads. The rest was already in place and tested: names as
  text, a malformed record or bike read as absent, malformed frames ignored, and no per-packet console line.
- Unit tests added for malformed remembered-bike records (not an object, no id, a number for the id, bad JSON).

**New lessons**

- For each AC of a carried-over slice, search for its distinguishing number or word before assuming it was carried.

### 35.1 Restrict third parties (2026-11-23)

**What slowed it down**

- The carried-over policy still named `tile.googleapis.com` (Telo Ride's maps) in the page's and the workers' policies
  and had no `media-src`, so the music fell back to `default-src`. Both are fixed in
  `staticwebapp.config.json`; `static-host.spec.ts` now reads the policy's directives and fails for any host but
  `www.youtube.com`, `www.youtube-nocookie.com` and `i.ytimg.com`.
- **Order:** the config was fixed before the new spec was written, so the spec was never seen red. A policy test should
  be run against the old file first.
- `blob:` stays in `connect-src`, `img-src` and `worker-src` for the course's loader: same-origin by nature, and
  not tested against a real browser's CSP refusals.

**New lessons**

- Carried-over host config keeps its old third parties; grep it for every host, not only for what the slice adds.

### 34.4 Web vitals and readouts (2026-11-23)

**What slowed it down**

- LCP and INP on The Class were already a perf check (`home-vitals.perf.ts`). New: `class-ride-readouts.spec.ts`, a
  behaviour spec for L2-134 (a bike notification in Power and Cadence within 250 ms; the clock and the segment
  countdown move once a second), which passed on its first run; and `perf/ride-frames.perf.ts` for L2-136 AC3 (no
  long animation frame over 100 ms in a minute of riding at 4× CPU slowdown on a 1194 × 834 screen).
- **The frames check is written and type-checked, not run:** perf checks run only when a person asks (AGENTS.md). Its
  4× slowdown stands in for "the reference tablet" and has not been calibrated; run `npm run perf`.

**New lessons**

- The harness's paused clock gives exact timings for readouts, but a frame-time check needs the real clock, so it
  belongs with the perf checks, not the behaviour specs.

### 34.3 Heap checks (2026-11-23)

**What slowed it down**

- The two heap checks carried over measured a 20:00 ride and six rounds in Ibiza only. They now match L2-138: a ride
  left paused for three hours (the clock run in ten-minute steps, the bike still notifying) read at minute 1 and at
  the end against 50 MB, and The Class to Class Ride ten times, with the class video and in Ibiza, read from the third
  return to the tenth against 5 MB.
- **Written and type-checked, not run:** AGENTS.md has heap checks run only when a person asks, so neither the
  paused-ride check nor the ten-round check has been run since the rewrite. Run `npm run heap` before relying on them;
  the 3-hour check's step size and the warm-up round are guesses until it has.

**New lessons**

- A check an agent may not run is a claim, not evidence: say so in the slice's entry and the PR.

### 34.2 Running totals only (2026-11-23)

**What slowed it down**

- Nothing: `RideRecorder` holds three numbers and `EffortTally` one total per effort; nothing else in the engine or the
  ride store pushes per second. No product code changed. Two unit tests now prove it: after four hours the recorder's
  own keys are the same three numbers, and the tally has the same one-per-effort shape after the plan and an hour more.

**New lessons**

- "Holds no trace" is testable as "own keys and sizes are the same after N seconds as after one".

### 34.1 Bundle budgets (2026-11-23)

**What slowed it down**

- Nothing: the 300 KB gzip limit is enforced by `npm run bundle:size` in verify and CI (79.27 kB now), every route is
  lazy, and the renderer's laziness was already specified. The gap was the video player: a new spec shows `/connect`
  and the not-found page fetch none of its code and The Class does. `ScriptLog.hasVideoPlayerCode` looks for the embed
  host's name, which the minifier keeps. It passed on its first run; no product code changed.

**New lessons**

- When a requirement says "only where X shows", the spec needs a positive case (it does arrive on the screen that
  shows it) as well as the negatives, or a changed marker string passes silently.

### 33.2 Ride without a network (2026-11-23)

**What slowed it down**

- The class opening and starting offline was already specified and tested (`app-cache.spec.ts`); the new spec for a
  ride that loses the network mid-ride found a real defect: Class Done's lazy chunks were first fetched when the ride
  ended, so with the network gone the ride reached 20:00 and never left Class Ride. Fix: the `ride` route fetches
  `class-done.routes` and `class-done-page` with the ride (a failed fetch is ignored; the router retries at the end).
  The first attempt preloaded only the routes file, then only the page; both are needed.

**New lessons**

- A lazy route a ride ends in must be fetched before the ride can lose its network: test "network lost mid-flow" for
  every screen the flow ends in, not only the screens it starts at.
- With no service worker in a spec, `context.setOffline(true)` is a faithful model of the first visit; the worker
  only covers later ones.

### 33.1 Keep the ride clock true (2026-11-23)

**What slowed it down**

- Nothing: the monotonic clock, the wake lock (taken again on visible, released at the end) and the leave prompt
  were carried over from Telo Ride with their specs (`ride-clock-hidden-tab`, `class-pause-leave`). The one gap was
  L2-016 AC2: keepalives in a throttled hidden tab, now `keepalive-hidden-tab.spec.ts`, which passed on its first run
  because the behaviour already held. No product code changed.
- L2-133 AC2's output is not asserted separately: the output is summed from the same monotonic seconds as the clock.

**New lessons**

- Before building a carried-over slice, list which of its ACs already have a passing spec; here only one lacked one.

### 32.7 A ride that could not be saved (2026-11-23)

**Applied from earlier**

- **Mock first:** the not-saved mock was drawn and registered before the spec; the spec failed on the missing notice.
- **L41 see the spec fail first:** two of three cases failed for the right reason, the third (saved) passed already.

**What slowed it down**

- 32.6's "Ride it again" broke every spec that seeds a record and then expects "Start class" in a shared fixture;
  found only because this slice reran neighbours. The fixture now accepts either label.

**Decisions**

- **`saved` rides in the result,** set from `RideRecord.add`'s return, so Class Done needs no storage access.

**New lessons**

- A slice that changes a label shared by fixtures must grep `e2e/fixtures` for that label, not just its own specs.

### 32.6 Come back to beat it (2026-11-23)

**Applied from earlier**

- **L41 see the spec fail first:** the view's new cases were written before `record` and the three-argument
  `startAction` existed; the e2e spec failed on the missing figures.
- **Name the files Prettier writes:** only the slice's files were formatted.

**What slowed it down**

- Nothing blocked: the record (32.1), the mock's classes and the design system's rules were all there; the stats rules
  were ported from `components.css` to the component's own stylesheet.

**Decisions**

- **The record is read when the view is drawn,** not injected into the component: `wz-the-class` stays presentational and
  the store passes the snapshot, so a return from Class Done shows the new ride without a reload.
- **"Ride it again" is a third argument of `startAction`,** so the rule that a missing bike beats it stays in one place.

**New lessons**

- None new; the rule "a presentation component takes inputs" held and made this slice a view change plus markup.

### 32.5 On target (2026-11-23)

**Applied from earlier**

- **L41 see the spec fail first — partly:** the view's `onTarget` case was written with the field in one step; the
  on-target spec's first case needed the new fact.
- **32.2's lesson on re-homing specs:** the old Results spec's "40 of 1,200 seconds is 3%" case, removed with the
  screen, is back here against Class Done, and a second case proves a ride with no power is 0%.

**What slowed it down**

- Nothing: the share was already counted and unit-tested in `RideRecorder` (L2-037 AC3); the slice only shows it.

**Decisions**

- **The fact comes from the result's share, rounded in the view,** not recounted.

**New lessons**

- When a screen is replaced, list the old screen's specs' cases before deleting them and re-home each: 32.2 dropped
  two without noticing.

### 32.4 The eight efforts (2026-11-23)

**Applied from earlier**

- **L41 see the spec fail first:** the view's cases failed to compile on `efforts`; the efforts spec was written with
  the component and shown red by the missing bars. The tally's own unit spec was written and implemented together,
  so it never failed.
- **Name the files Prettier writes (32.2) and use the Write tool for text with curly quotes (L-heredoc):** the first
  spec file went into a heredoc and broke the shell; the second time it went through the Write tool.

**What slowed it down**

- The slice's name says eight efforts; the plan has 17 and L2-169 already said so (its "mock gap" was the mock's eight).
  The row keeps its name; the screen, specs and mocks say 17.
- The app's own token file lacks tokens the design system has: `--duration-stagger` (the delay was 0 s), then
  `--class-done-chart-height` (the chart had no height until it was added). Check a token exists in
  `projects/ride/src/styles/tokens.css`, not only in `docs/design-system/tokens/`.
- With a real chart height the figures took room from the bars and skewed their ratio: the bar is now its share of
  the room under the figure.
- A bar still rising is scaled and fades in: specs read `offsetHeight`, not the bounding box.

**Decisions**

- **Upright figures** so 17 fit at 320 px without overlap, rather than hiding them or scrolling sideways.
- **The tally sums, and the view shapes:** `EffortTally` and `effortBars` are pure and unit-tested; the component only
  draws.

**New lessons**

- A token that exists in the mocks' design system must be checked in the app's token file before a component depends on it.

### 32.3 Best output (2026-11-23)

**Applied from earlier**

- **L41 see the spec fail first:** the view's cases failed to compile on `best`; the verdict spec failed on the old
  hidden heading.
- **Name the files Prettier writes (32.2):** only the files of the slice were formatted; nothing else was touched.

**What slowed it down**

- The ride adds itself to the record before Class Done opens, so Class Done cannot read "the best before" from the
  record: the finish reads it first and carries it in the result.
- A `sed` that wrote a regex lost its backslash and `/.$/` cut the last letter of the verdict: edit with the script
  tool, not `sed`, when a pattern holds a backslash.

**Decisions**

- **The verdict is the view's, from whole kJ:** 342.4 kJ against a best of 342 is not a new best (L2-077 compares
  "whole kJ").
- **The announcement reads the verdict then the number,** so a screen reader hears the news first.

**New lessons**

- A screen that compares with "before" needs "before" in its input: a result carried in history state outlives the
  record it was compared with.

### 32.2 Class Done (2026-11-23)

**Applied from earlier**

- **L41 see the spec fail first:** the view's unit spec and the Class Done spec were written before the screen, and
  failed on the missing module and the missing `/done` route.
- **Docs are not formatted by Prettier:** the mocks were edited with `sed` on three exact strings.
- **Asserted batches (L25):** the doc edits went in one all-or-nothing script.

**What slowed it down**

- `prettier --write` over `e2e`, `projects/ride/src/app` and `projects/components/src` marked 200 files as modified
  on this CRLF checkout (stat only: `git diff` showed nothing). Name the files you changed.
- Eleven specs named `ResultsPage`, `/results` or the Results texts; one scripted pass moved them, and the specs that
  read a "share on target" line now read the output and the average, because that share is slice 32.5's.
- A "one link" assertion counted the skip link: asserted within `main`.

**Decisions**

- **A presentation component for the whole screen (`wz-class-done`)** with `end` and `actions` slots, and the page
  (router, announcer, Full screen) in the app; the old Results code and its header were removed with the route.
- **A hidden "Class done" heading** until slice 32.3's verdict takes the `h1`.

**New lessons**

- Run Prettier on named files only on this checkout; `git diff --stat` before staging shows what it really touched.

### 37.9 One record whichever way (2026-11-23)

**Applied from earlier**

- **L41 see the spec fail first — could not:** the behaviour came with 32.1, which adds the finished ride in
  `ClassRideStore.finish()` for either way; the acceptance spec passes on its first run and says so here.
- **37.5's lesson on cores — saved time:** the course's files are held and nothing is drawn.

**What slowed it down**

- Nothing: it is one spec. It asserts the device keeps one record of three fields and no key of Ibiza's own, then
  opens the app with the bike forgotten.

**Decisions**

- **No code:** the record never knew the way a ride was ridden, so there is nothing to remove.

**New lessons**

- When a slice only proves a rule an earlier slice made true, write its spec anyway and record that it never failed:
  it guards the rule against the next change.

### 32.1 Keep the record (2026-11-23)

**Applied from earlier**

- **L41 see the spec fail first:** the store's unit spec failed on a missing module; the acceptance spec was written
  after the store, and its first case would fail on the old stub, which always said "no finished ride".
- **37.5's lesson on cores — saved time:** two cheap specs, no course drawn.

**What slowed it down**

- The paused clock does not draw The Class by itself after a reload: the spec moves it on while it polls.
- `bluetooth.remember` is an init script that sets the bike on every load; the spec adds a second one after it that
  removes it, so only the record can tell a returning rider from a new one.

**Decisions**

- **One value, three integers:** `{rides, best, last}` under `telo-ride.record`, in whole kJ; anything else it holds
  reads as no rides (L2-168 AC5, open question 22: the ride-with choice stays apart).
- **The record is seen by where the app opens** until slice 32.6 shows it on The Class.
- **`FINISHED_RIDES` is bound with `useExisting` to `RIDE_RECORD`;** the guard did not change and `NoFinishedRides`
  went. Diagram sources were edited, their PNGs not re-rendered.
- **A ride is added when it finishes,** before Results opens; the notice for a record that cannot be written is
  slice 32.7 (`add` already returns false).

**New lessons**

- A stub a later slice replaces is cheapest when its consumer already depends on a contract: here the guard and its
  spec did not change.

### 37.8 Leave Ibiza clean (2026-11-23)

**Applied from earlier**

- **L41 see the spec fail first — partly:** the spec first failed on a reading, not a leak: three's
  `WebGPURenderer.dispose()` is async and zeroes its own counts, so a count read just after it is still the count before.
- **37.7's lesson on measuring at many places — not needed:** one leave, one place.

**What slowed it down**

- Reading `info.memory` right after `dispose()` showed 1 geometry and 3 textures and looked like a leak. Reading three's
  source (`Renderer.dispose` awaits and then calls `info.dispose()`) showed they are the renderer's own.

**Decisions**

- **The report is a before and a drop,** not a zero: `heldBefore` greater than `held`, and `held` no more than the
  renderer's own (1 geometry, 3 textures).
- **AC4 and AC5 are not behaviour specs:** they need the reference tablet and a full ride; the heap and vitals checks
  exist and run on request, so the row is complete when the rule they prove is written and the leave is proved.

**New lessons**

- Read a library's `dispose` before measuring after it: an async dispose can make a count look wrong in either direction.

### 37.7 The course's budgets (2026-11-23)

**Applied from earlier**

- **L41 see the spec fail first — saved time:** the budget spec failed on a real number: 130,130 triangles at the
  finish, over the 120,000 L2-177 AC1 allows. The course had never been measured at every place.
- **37.5's lesson on cores — saved time:** one software-drawn spec, one worker, one window; the sizes are asserted
  without drawing.

**What slowed it down**

- Six places along the course was too few: 119,275 triangles at the first fix passed there and would have failed
  between the samples. The spec samples 25 places, every 50 s and the last at 1190 s.

**Decisions**

- **The remedy is the map's draw distance, not its models:** `DRAWN_FAR` is 0.75 for the top three steps. Draw
  calls were never close (at most 85 of 140).
- **The step rule left the renderer for `FrameBudget`,** a pure class with unit tests, so AC3's 90 frames, 1.1 and
  1.6 are proved without a GPU.
- **"No texture on the map" is checked on the model file** (no `textures` or `images` in its glTF), and "no shadow
  map" on the renderer's own report. Procedural canvases the renderer makes (surface detail) are not on the map.

**New lessons**

- A budget is proved at its worst step and at many places: pin the heaviest step and sample the whole course.

### 37.6 The Music button (2026-11-23)

**Applied from earlier**

- **L41 see the spec fail first — saved time:** the three button specs failed on a button that was not there.
- **L242 take the rule away — did not need it:** the specs asserted the pause, the unpressed state, the nothing-fetched
  case and the disabled case, and each failed first.
- **37.5's lesson on cores — saved time:** the button specs run with the course's files held and nothing drawn; the
  layout specs were run with `--workers=2`, not the whole suite (memory was short and the full run was not repeated).
- **L3, L25, L17 — saved time:** format first, asserted batches, exit statuses.

**What slowed it down**

- Windows `glob` returns backslash paths: the mock batch loaded the five Ibiza mocks again from disk under a second
  key and overwrote its own edits. The batch asserted nothing wrote half, but it wrote the wrong half; `git checkout --
docs` and a rerun with `.replace("\\", "/")` fixed it.
- The first test setup assumed `ibiza.html` had no button when the derived mocks were built from it; the batch's
  assertion caught it before anything was written.

**Decisions**

- **The button is in the corner of the course's box, not in the header:** the header already hides its words below
  384 px, and the music belongs to the course. It is a raised `wz-button` with `min-width` and `min-height` of 44 px,
  `aria-pressed`, and a stroke through its note when off or unavailable, so colour is never the only carrier.
- **A music that is off fetches nothing:** `play()` does nothing while the setting is off; the store plays only while
  `running() && music.on()`.
- **Unavailable is per ride:** the element's `error` event or a refused `play()` sets it, releasing the element
  resets it, and nothing alerts (L2-176 AC7).
- **The setting is one localStorage value, `telo-ride.music`,** written only as "off"; storage that is refused leaves
  the music on for the visit.

**New lessons**

- A mock batch must key files by one spelling of their path: normalise `glob` results before comparing them with
  paths built by hand.

### 37.5 Music (2026-11-23)

**Applied from earlier**

- **L41 see the spec fail first — saved time:** four of the five music specs failed on "no request for /music/" and
  "no audio element"; the fifth failed on its own setup (a second visit to The Class) and was split in two.
- **L35 check what exists — saved time:** nothing existed (no audio code, no file in `public/`), so the slice built
  the whole path; the course's deep house track had gone with 37.1.
- **L3, L25, L17 — saved time:** format first, one asserted doc batch, results read from exit status.
- **L43 a paused clock stalls things — did not apply:** the specs run on the real clock with the course held.

**What slowed it down**

- A shell heredoc with `’` and quotes in a TypeScript file failed with "unexpected EOF"; the files were written
  with the Write tool instead.
- The full suite flaked: `class-ride-ibiza.spec.ts` failed at `connectBike`, before any ride, in 1 of 3 full runs,
  and passed 12 of 12 with `--workers=2`. Each spec that draws the course in software takes several cores; 37.4's
  offline spec was the fifth. It was changed to assert that the worker served the three files with no network and
  to leave, not to draw a second time (the drawing is proved by `class-ride-ibiza.spec.ts`), and given 90 s.
- The second click of the Pause test used `ride.pause`, a locator named "Pause"; after pausing the button is
  "Resume" (`ride.resume`).

**Decisions**

- **The contract is `RideMusic` (`play`, `pause`, `release`) with token `RIDE_MUSIC`;** `BrowserRideMusic` is in
  `domain` beside the wake lock and is bound on the class ride route.
- **One `HTMLAudioElement` with `loop`,** not a decoded buffer (about 44 MB of PCM held for a ride, against
  the memory rule). Whether it loops with no gap is open question 32.
- **The store plays and pauses it from `running()` in an `effect`,** only in Ibiza; `release()` runs on finish and
  on destroy. The probe is an init script that records `Audio` elements; the app is not told.
- **The mp3 is `frontend/projects/ride/public/music/beautiful-boom-bap.mp3`,** copied unchanged from
  `docs/videos/assets/music/`; its size budget is slice 37.7's.

**New lessons**

- A spec that draws the course in software costs several cores: before adding one, count the ones there are
  (`grep -l "course.pin" e2e/*.spec.ts`), and prove a rule about files or the network without drawing. A failure
  in `connectBike` with nothing written to the bike is the sign of a busy machine, not of a bug.
- To see what a page does with `Audio`, wrap `window.Audio` in an init script; Playwright's headless Chromium plays
  the mp3 and advances `currentTime` on the real clock.

### 37.4 When Ibiza cannot be drawn (2026-11-23)

**Applied from earlier**

- **L41, L242 see the spec fail first, and take the rule away — saved time:** the four cannot-draw specs failed on the
  missing notice, and the offline spec failed at the second ride until the worker kept the files.
- **L3 format first; L25 asserted batches; L35 check what exists — saved time:** `CourseScene` already emitted
  `unavailable`; only the host, the store, the box and the worker's list were missing.
- **L43 a paused clock stalls the first frame — saved time once learned:** the first cannot-draw spec installed a
  clock and waited for the notice, which never came; the cases run on the real clock.

**What slowed it down**

- `CourseSceneHost` re-emitted `drawn` and nothing else, so `(unavailable)` on it was silently a DOM event. It took
  three instrumented runs to see it. An output bound on a directive that does not declare it is not an error.
- The first full-doc Prettier run of slice 37.3 had taught that `docs/` is not formatted; this slice did not repeat it.

**Decisions**

- **The notice is `wz-inline-message` under the box,** as the class video's is, with `class-course__notice`.
- **A lost context has 3 seconds** to come back (`CONTEXT_GRACE_MS`); then the course is given up for the ride.
- **WebGPU device loss is not watched** (open question 31): the app runs WebGL 2 where WebGPU is absent, and no
  device-lost path could be tried here.
- **AC4 and AC5 are the worker's job:** `/courses/**` and `/riders/**` join the lazy `assets` group of
  `ngsw-config.json`. The spec proves them together: a second ride with the network gone draws the course.

**New lessons**

- Bind an output on `CourseSceneHost` only after declaring it there; a spec that asserts the page's change is the
  only thing that catches a missing re-emit.
- A spec about a failing load does not need Playwright's clock: leave it real and wait on the notice.

### 37.3 The course as built (2026-11-23)

**Applied from earlier**

- **L3 format first; L17 judge verify by its exit status — saved time:** Prettier before each run; verify's exit
  status decides the commit.
- **L41 see the spec fail before the code — saved time:** the acceptance spec failed with the course drawn from a
  haze of `sunset` (the page held the canvas and not the still), and 26 new unit rows failed because `parseCourse`
  did not throw, before either was made to pass.
- **L35 check what earlier slices built — saved time:** the length rule, the grid and the finish arch already held
  in the shipped file and in `ibiza.glb`; only the gate on what a file names was missing.
- **L25 asserted batches — saved time:** the doc edits went in one asserted batch.
- **L1 own checkout with `npm ci` — did not apply as written:** this checkout had no `node_modules`, so `npm ci`
  ran in place on the branch.

**What slowed it down**

- `ng test ride --include` takes a path relative to the `ride` project (`../../world/src/course.spec.ts`), not to
  `frontend/`; the first run found no tests.
- `npx prettier --write` on `docs/` reformatted whole tables; `format:check` covers `frontend/` only, so the docs
  were restored and the edits made again.
- On this Windows checkout `core.autocrlf=true` leaves CRLF in the working tree and `verify`'s format step fails on
  files nobody touched (`tsconfig.json` among them); verify stops at that step, so lint, unit tests, the build and
  the specs were run one by one.

**Decisions**

- **L2 open question 18: AC3 takes the built value** (0.855 % a level with ramps); the course is not rebuilt.
- **L2-175 AC6 is enforced at `parseCourse`,** not in the look helpers: a sky, haze, light, fill, lamps, lights, rain
  or wet the file names wrongly makes the course malformed; what it leaves out is the sunset's. The helpers'
  fallbacks stay, unreachable for a parsed file.
- **The stages must lie end to end** (seconds and metres, level 1 to 32, first at the grid, last at the course's
  length) within half a second and half a metre.

**New lessons**

- To run one `world` spec: `npx ng test ride --watch=false --include='../../world/src/<name>.spec.ts'`.
- Never run Prettier on `docs/`; check `git diff --stat` after any formatter.

### 37.2 Placed by the clock (2026-11-23)

**Applied from earlier**

- **L2, L204 the port — saved time:** every spec, verify and recording run used `E2E_PORT=4377`; the server started
  for the film was stopped by its process id, and nothing was killed by name or port.
- **L3 format first; L17 judge verify by its exit status — saved time:** verify exited 0 before the first edit, after
  the code, before the film and before the commit.
- **L164, L165 verify first; counts from four commands — saved time:** 331 specs, 51 `@critical`, 601 unit tests and
  79.19 kB before; 334, 52, 621 and 79.19 kB after.
- **L178, L200 say what the carried-over code already met — saved time:** all of it. The 3 new specs and the
  strengthened one passed as soon as the renderer's report carried `frames` and `camera`: the clock already placed
  the rider, a held ride already held them, a hidden tab already drew nothing, the camera already closed in, and the
  figures were already the same either way.
- **L213 see a spec fail after its code — saved time, and became L242:** each rule was taken out in turn. Placed by
  the bike's speed: three specs failed, at 0 m where 199.5 m were expected. Drawing while hidden: frame 13 where
  frame 6 was expected. The camera never closing in, and the loop running while paused: both passed, and the specs
  were given a reading inside the range and a count of frames, after which they failed at 2.75 m and at frame 755.
- **L223 ride the course in the smallest window — saved time:** three specs draw the course, each once, at
  844 × 390, pinned at its lowest step; the two new ones take about 10 s each. Verify's specs took 45.2 s,
  from 40.9 s.
- **L239 pause the clock well ahead — did not apply to the new specs:** their clock is paused before the start
  button (L244). The holds spec keeps its ten seconds.
- **L190 repeated runs under `CI=1` — saved time:** `--grep @critical --repeat-each 3`, 156 of 156; the two files of
  this slice `--repeat-each 10`, 40 of 40. An earlier run of the holds spec six times had failed once (L243)
  before its waits were put back.
- **L25, L227, L234 batches from a file, written at the end — saved time:** nine doc edits in four files at the
  first run.
- **L150, L196, L218, L229, L236 the film — saved time:** ten scenes, thirteen pictures in the film;
  CRF 23 gave 15.7 MB for 2:25, over the limit, and CRF 25 gave 12.9 MB.
- **L28 frames to a new folder — skipped once:** the scratchpad's `frames` folder held another session's pictures;
  only the names kept them apart.
- **L154, L172 the mock beside the app — did not apply:** nothing new is drawn on the page.
- **L147, L148 — did not apply:** nothing was removed.
- **L216 — did not apply:** `origin/main` had not moved.**

**What slowed it down**

- Two specs passed with their rule taken away (L242).
- Seconds crossed with `fastForward` after Resume left the clock where it was, 1 run in 6 (L243).
- L2-174 AC10's numbers were not the code's (L245).

**Decisions**

- **AC10 takes the built numbers (L2 open question 30):** the camera sits 2.75 m behind and 1.8 m above the rider
  and closes in to 2.4 m and 1.65 m, eased over 45 m either side of the grid and 70 m either side of the finish
  line. The criterion, the slice's prompt and its row had the course's first numbers (4.9 m, 2.25 m, 3.5 m,
  1.8 m). The picture was not changed; the prompt's file still says 4.9 m.
- **The camera's rule is a pure function** (`world`'s `chase-camera.ts`), moved out of the renderer with 17 unit
  tests, both sides of 45 m and of 70 m. The placement stays `Course.metresAt`, whose table gained three rows.
- **"At that second"** is read as never behind the clock's second and never more than one ahead: the course is
  drawn between two seconds. Written into open question 30.
- **The test hook's report gained `frames` and `camera`.** Nothing else changed in product code, and nothing in how
  the course looks.
- **AC5 is proved in the holds spec**, which already paused the ride and lost the bike in Ibiza, rather than in a
  third ride of the course; it now also brings the bike back. `bikeAnswers` moved from `class-pause-leave.spec.ts`
  to `fixtures/class-ride.ts`, unchanged but for the level it reports.
- **AC4 is one spec with the course's files held:** forty seconds on target and then nothing, in Ibiza and then with
  the class video on the same page, giving the same "9 kJ · 3% on target" and 20:00. The efforts are not compared:
  no screen shows them until slice 32.4.
- **No ADR and no mock:** nothing architectural was decided and nothing new is drawn.
- **Not done:** the design's diagrams were not redrawn; none names what changed.

**Specs deleted or changed**

- Deleted: none. Weakened: none.
- New: `class-ride-ibiza-clock.spec.ts`, 3 specs, one `@critical`.
- Changed in substance: `class-ride-ibiza-holds.spec.ts`, strengthened (the rider's metre while paused and with the
  bike lost, the frames drawn while paused, and the ride carried on from the same metre after each).
  `class-pause-leave.spec.ts` imports the helper it used to hold.

### 37.1 The course in the video's box (2026-11-23)

**Applied from earlier**

- **L2, L204 the port — saved time:** every spec, verify and recording run used `E2E_PORT=4377`; the two servers
  started for the film were stopped by their process ids, and nothing was killed by name or port.
- **L3 format first; L17 judge verify by its exit status — saved time:** verify exited 0 before the first edit, after
  the code, before the first commit and before the last.
- **L164, L165 verify first; counts from four commands — saved time:** 336 specs, 51 `@critical` and 79.29 kB
  before; 331, 51, 601 unit tests and 79.19 kB after. The unit tests before were not counted again: 1,464 is 31.3's
  figure.
- **L178, L200 say what the carried-over code already met — saved time:** 1 of the 4 new specs passed at once (The
  Class fetched none of the course's files and no 3D code). The rider was already alone in a class ride: the code
  that could make other riders was there, and a class never asked for them.
- **L213 see a spec fail after its code — saved time:** the first-frame rule was written with the scene's driver, so
  it was taken out and the drawing spec run again: 0 m where at least 299 were expected, then put back.
- **L147 remove from the outside in — cost time:** the `api` contracts and the `world` files were removed before the
  new page compiled, so the workspace did not build for a long stretch and the red-to-green of slices 1 and 2 came
  in one step. Outside in (page, then components, then library, then contracts) would have kept it building.
- **L148 a spec that used the removed feature as its vehicle keeps its assertion — saved time:** always solo, the
  ride's address, the initial bundle, The Class's choice, Class Ride as designed and the Ibiza holds each kept what
  they assert and now enter the ride with the course's files held.
- **L223 ride the course in the smallest window — saved time:** one spec draws the course, at 844 × 390, pinned at
  its lowest step; every other spec holds the course's files and draws nothing. Verify's specs took 36 s, from 57 s.
- **L154, L172 the mock, then the app beside it — saved time:** `ibiza` and `ibiza-loading` at 1440 × 900,
  1024 × 768 and 390 × 844; nothing differed but the readouts the fake bike does not send.
- **L190 repeated runs under `CI=1` — cost a rerun:** `--grep @critical --repeat-each 3`, 153 of 153; the new file
  `--repeat-each 10`, 40 of 40; the seven new and changed files, 509 of 510 at the first run (L239), then 510 of 510.
- **L25, L227, L234 batches from a file, written at the end — saved time:** one anchor failed in the L2 batch and
  nothing had been written.
- **L150, L196, L217 the film — saved time:** nine scenes, twelve pictures; CRF 23 gave 15.3 MB for 2:19, over the
  limit, and CRF 25 gave 12.4 MB.
- **L218 a picture on a paused clock — did not apply:** the pictures of the course are on the running clock.
- **L216 — did not apply:** `origin/main` had not moved.

**What slowed it down**

- The workspace did not build between removing the contracts and finishing the new page (L147 above).
- The phone's 48 px target for Full screen lived in the stylesheet of the page that was replaced (L237).
- The still's new folder matched a spec's pattern (L238).
- The recorder's service worker fetched the course behind the fixture's back (L236).
- The first still had a light behind the rider's head (L240).

**Decisions**

- **One ride, two boxes (ADR 0047):** `ClassRideSession` is merged into `ClassRidePage`; the store reads the way to
  ride and starts at once; `wz-class-course` or `wz-class-video` fills the box. A ride in Ibiza never creates a
  video player.
- **The library loads from a directive, not `@defer`:** `CourseSceneHost` imports `@telo/world` and creates
  `CourseScene` with `setInput`; `@defer` would have put its runtime in the initial bundle.
- **The first frame takes the clock's second** in `SceneDriver` (L2-175 AC3), proved by a unit test, by the scene's
  unit test and by the renderer's report (`firstMetres`) in the spec. The placement through the ride stays 37.2's.
- **The test hook keeps its name** (`window.__wzWorldRide`), and its report gained `riders`, `firstMetres` and
  `metres`. It is read only by the lazily loaded renderer.
- **Music:** all 192 tracks went; a ride in Ibiza is silent until 37.5 adds _Beautiful Boom Bap_. Row 37.5 said the
  deep house track "goes" there; it went here, and the row says so.
- **`public/machines/` stays**, against the prompt: Connect Bike shows `machines/echelon-ex5s.jpg`.
- **`ClassDefinition.world` is removed:** one course, which the class does not name.
- **Open question 20** closed as built; **21** closed with a still from the running app, about twenty seconds in,
  drawn with WebGL 2 in software; **26** closed as not reproduced: six frames at 1440 × 900 over 75 seconds show the
  terrace and the beams at the top right and no separate rectangle. No graphics card was used, and nothing in the
  drawing was changed.
- **Left for their slices:** the Content Security Policy still allows the map tiles' host, `blob:` and
  `'wasm-unsafe-eval'` (35.1); `/music/*` stays in the static host's asset folders (37.5); `tools/course-bench` does
  not run, as before.
- **Not done:** the design system's component pages were not extended, only `components.css` (block
  `class-course`); the designs' diagrams were not redrawn, since none names what changed.

**Specs deleted or changed**

- Deleted with World loading, the behaviour they proved being gone: `class-world-loading.spec.ts` (2 specs: the
  loading screen's steps and words), `class-world-build.spec.ts` (1: the build step's progress) and
  `class-world-start.spec.ts` (6: Start riding, the handed-over renderer, the inset video and the course's music),
  with `pages/world-loading.page.ts` and `fixtures/world-music.ts`. What they proved of the course itself is in the
  new file.
- New: `class-ride-ibiza.spec.ts`, 4 specs, one `@critical`.
- Changed, none weakened: `always-solo`, `ride-address`, `the-class` (the still's address is no file of the
  course), `initial-bundle` (the 3D code arrives when a ride in Ibiza starts, and never with the class video),
  `class-ride-screen` (in Ibiza the box is measured with the still in it), `class-ride-ibiza-holds` (the clock is
  paused ten seconds ahead, L239). The heap check `heap/enter-and-leave.heap.ts` was kept compiling and not run.
- Unit tests deleted with their code: the worlds', the downloader's, World loading's view and stepping, and the
  plan's `outline` and `structure` lines.

### 31.3 When the video or the bike falls short (2026-11-23)

**Applied from earlier**

- **L2, L204 the port — saved time:** every spec, verify and recording run used `E2E_PORT=4377`; the server started
  for the film was stopped by its process id, and nothing was killed by name or port.
- **L3 format first; L17 judge verify by its exit status — saved time:** verify exited 0 before the first edit, after
  the code and before the commit.
- **L164, L165 verify first; counts from four commands — saved time:** 315 specs, 49 `@critical`, 1445 unit tests and
  79.29 kB before; 336, 51, 1464 and 79.29 kB after.
- **L178 say what the carried-over code already met — saved time:** 9 of the 21 specs passed at once: the blocked
  video's notice in its words and place with the bike still taking levels, a short stall, a long pause, no scrolling
  with the notice at 768 × 432, 844 × 390 and 1024 × 768, the phone, and the two rides where all is well. Run without
  the notice's lines, the by-hand specs showed two more things already met (no resistance command to a bike that
  refused, did not answer or has no control point; the stepper disabled) and one not: Request Control was written
  again after a reconnect.
- **L154, L172 the mock, then the app beside it — saved time:** three states at 1440 × 900, 1024 × 768 and 390 × 844;
  nothing differed but the stand-in cover. The mock found the 3 px scroll first (L232).
- **L190 repeated runs under `CI=1` — saved time:** `--grep @critical --repeat-each 3`, 153 of 153; the new spec file
  `--repeat-each 10`, 210 of 210, both at the first run.
- **L149 the specs stand over the row — saved time:** the row gained L2-135 AC1, the stalled video, the bike that
  does not answer and the reconnect.
- **L188 grep the slice's number — saved time:** four designs named 31.3 or `<TO SUPPLY>` for the notice.
- **L227, L228 a batch from a file; build after a scripted edit — saved time:** thirty-six doc edits in fourteen
  files at the first run.
- **L25 all-or-nothing scripted edits — cost time, and became L234:** the code's script wrote each file as it went.
- **L150, L196, L218, L229 the film — saved time:** nine scenes, fifteen pictures; CRF 23 gave 15.7 MB for 2:19, over
  the limit, and CRF 25 gave 12.9 MB.
- **L213 see a spec fail after its code — did not apply:** every spec was written before its code.
- **L147, L148 remove from the outside in — did not apply:** nothing was removed.
- **L216 — did not apply:** `origin/main` had not moved.

**What slowed it down**

- No error comes from YouTube when the network goes, so "the network is lost" had no signal to test (L230).
- The mock's icon drew at 24 px, and the two notices scrolled the mock by 3 px (L231, L232).
- The first fixture for a refusing bike answered before the app had asked (L233).
- A scripted edit of the code failed in its fifth file (L234).
- The wrong requirement number for the lost network went into four files (L235).

**Decisions**

- **The second notice's words:** “The class can’t set this bike’s resistance. Set it by hand.”, under the bike panel,
  where the disabled stepper is; written into L2-014 AC3.
- **A video that has not played for 10 seconds of the ride cannot play** (`VideoStallWatch`, unit-tested by row), in
  the ride's own seconds; the notice goes when it plays again. `PlayerState` gained `buffering`.
- **"Refuses control"** is any answer but Success, no answer in 3 seconds, or no control point; one pure rule,
  `resistanceControl(ble, refused)`, gives `canControl` and `byHand`, one unit test per row.
- **Once refused, nothing more is written in that ride:** the controller asks the connection nothing and has it
  forget the kept target, so a reconnect does not ask for control a second time.
- **Each notice is a `role="status"` on the screen,** said once because it is drawn once; the app's live region does
  not repeat it (36.3 owns announcements).
- **Both notices sit `space-2` from what they speak of,** in the mocks, the design system's `components.css` and the
  app, so that the two together fit 844 × 390.
- **Left as it was, and written as open (L2 open question 29):** with both at once the video's notice still says "The
  bike will still follow the class."; a rider setting the resistance by hand is not told the level each segment asks
  for; a bike that refused is not asked again until the next ride.
- **Not done:** the design system's component pages were not extended; only `components.css` gained the rule.
- **No ADR:** nothing architectural was decided.

**Specs deleted or changed**

- Deleted: none. Weakened: none.
- New: `class-ride-falls-short.spec.ts`, 21 specs, two of them `@critical`. `class-video.spec.ts` is untouched.

**New lessons:** L230 to L235.

### 31.2 Pause, lose the bike, leave or finish (2026-11-23)

**Applied from earlier**

- **L2, L197, L204 the port — saved time:** every spec, verify and recording run used `E2E_PORT=4377`; the server
  started for the film was stopped by its process id, and nothing was killed by name or port.
- **L3 format first; L17 judge verify by its exit status — saved time:** verify exited 0 before the first edit, after
  the code and before the commit.
- **L25 all-or-nothing scripted edits — saved time, and became L227:** one batch of thirty doc edits failed an anchor
  and wrote nothing; sent as a heredoc, it had to be sent again whole.
- **L164, L165 verify first; counts from four commands — saved time:** 309 specs, 48 `@critical`, 1434 unit tests and
  79.29 kB before; 315, 49, 1445 and 79.29 kB after.
- **L190 repeated runs under `CI=1` — saved time:** `--grep @critical --repeat-each 3`, 147 of 147; the two spec files
  `--repeat-each 10`, 120 of 120 at the first run.
- **L178, L200, L206 say what the carried-over code already met — saved time:** 4 of the 12 specs passed at once:
  Pause and Resume with the class video, the bike back by a retry, the wake lock and the browser's own question on
  closing the tab. The prompt's "already pauses, holds on a lost bike, leaves and finishes" was true, and each of
  the four still fell short of a criterion.
- **L154, L172 the mock, then the app beside it — saved time:** paused and lost at 1440 × 900, 1024 × 768 and
  390 × 844. No difference but Power and Cadence, which read a dash once a silent bike has stopped reporting.
- **L213 see a spec fail after its code — saved time:** the two "no command after" specs and the spec in Ibiza were
  written with or after their code, and were seen red by taking the change out of the build and putting it back.
- **L218 a picture on a paused clock — saved time:** `onPausedClock` copied into the film's `shots.ts`.
- **L223 specs that ride the course — saved time:** one new spec rides it, once, at 844 × 390, never resized: it
  takes 29 s alone and passed 10 of 10 beside the other eleven.
- **L147, L148 remove from the outside in — did not apply:** nothing was removed but a hidden paragraph; no
  confirmation on Leave was left to delete.
- **L149 the specs stand over the row — saved time:** the row said "20:00 opens Class Done"; Class Done is 32.2's.
- **L188 grep the slice's number — saved time:** three designs already named `forgetTarget()` and
  `WorkoutEngine.resend()` as this slice's.
- **L150, L186, L196, L217 the film — saved time:** three files copied, eight scenes rewritten, eighteen shots in
  30 s; CRF 23 gave 14.8 MB for 2:19. **L216 — did not apply:** `origin/main` had not moved.

**What slowed it down**

- The lost-bike alert lay over the header, so "Leave stays active" was true for a keyboard and false for a finger
  (L224).
- The fake bike's log arrived late after two minutes of keepalives (L225).
- A signal named like a private method stopped the spec server (L228).
- A batch of doc edits sent as a heredoc was sent twice (L227).
- The film's scene of leaving and finishing overlapped its own cards and was laid out again (L229).

**Decisions**

- **A screen reader hears "Ride paused" and "Ride resumed"** (L2 open question 28), through the app's one live
  region; the hidden `role="status"` paragraph that said the pause a second time, and never the resume, is gone.
- **The header is above the lost-bike alert,** in the mock and the app: Leave and Full screen take a press, and
  the alert covers the ride under the header. L2-092 AC2 stood over the mock.
- **One helper gives the ride's state** (`rideHold`, four rows, unit-tested): the button's word, whether it is
  disabled, the overlay and the alert. "Paused" is drawn for the rider's own pause alone, as the mock has it.
- **The segment's level follows the kept target after a reconnect** (`WorkoutEngine.resend()`), so a nudge does
  not survive a lost bike, as the design said.
- **No command after a ride:** `BikeConnection.forgetTarget()`, called on leaving and on finishing. The carried-over
  connection sent the ended ride's level to a bike that reconnected on The Class or on the result.
- **In Ibiza** the same overlay covers the whole box, the inset video with it, and the alert says the ride is
  paused. Two mocks drew it first, with the course's still in the box until 37.1.
- **Left as it was, and written as open:** a rider who leaves while the bike is lost keeps the connection's retries
  on The Class, where L2-017 AC1 reads "until … the rider leaves the ride"; the ride holds within a second of the
  drop, not at once; a finished ride opens the carried-over result at `/results` until journey 32.
- **No ADR:** nothing architectural was decided; `forgetTarget()` and `resend()` were already designed.

**Specs deleted or changed**

- Deleted: none.
- Rewritten: `class-pause-leave.spec.ts`. Its lost-bike spec asserted the carried-over words ("Your ride is paused.
  Pedal to wake the bike and it carries on from here."), which L2-092 AC1 replaces; it now asserts L2's words, the
  disabled Resume and stepper, and the two commands after Reconnect. Its Pause, Leave and finish specs kept every
  assertion and gained more. Six specs are new there, and `class-ride-ibiza-holds.spec.ts` is new with one.

**New lessons:** L224 to L229.

### 31.1 Class Ride (2026-11-23)

**Applied from earlier**

- **L2, L197, L204 the port — saved time:** every spec, verify and recording run used `E2E_PORT=4377`; the servers
  started for the screenshots and the film were stopped by their process id, and nothing was killed by name or port.
- **L3 format first; L17 judge verify by its exit status — saved time:** verify exited 0 before the first edit, after
  the code, after the film and before the commit.
- **L25 all-or-nothing scripted edits — saved time:** every batch of doc edits asserted its anchors; none wrote half.
- **L164, L165 verify first; counts from four commands — saved time:** 283 specs, 45 `@critical`, 1418 unit tests and
  79.29 kB before; 309, 48, 1434 and 79.29 kB after.
- **L190 repeated runs under `CI=1` — cost time, and found L223:** `--grep @critical --repeat-each 3`, 144 of 144. The
  nine spec files added or changed, `--repeat-each 10`: 567 of 580, then 577, then 578, then 580 of 580 after the
  two changes of L223. Each group of files alone had passed 10 of 10 throughout.
- **L178, L200, L206 say what the carried-over code already met — saved time:** 12 of the screen's 20 specs passed
  at once: the header's words, the segment card, Power on and off target, Cadence, the stepper and the row of four
  were already built. All six specs of the address failed first.
- **L154, L172, L201 look at the mock, then the app beside it — saved time:** at 1440 × 900, 1024 × 768, 768 × 1024
  and 390 × 844. It found the header's margin (16 px where the mock has 24 from sm) and Leave drawn 44 px wide where
  the mock has 34.
- **L174 a paused clock stepped inside every read — saved time,** and it became L218 for pictures.
- **L176 `untappable(44)`; L215 double the class — saved time:** Leave's width is set by a doubled class, and the
  touch area is L222.
- **L147, L148 remove from the outside in; keep the assertion on a solo class — saved time:** `blockedBrowserGuard`
  went with its unit test; the acceptance specs of L2-010 AC2 stayed and pass through the new guard.
- **L149 the specs stand over the row — saved time:** the plan's rows said 30:00; L2 says 20:00.
- **L188 grep the slice's number — saved time:** three ADRs, four designs and the deployment guide named the move.
- **L150, L186, L196, L217 the film — saved time:** three files copied, seven scenes rewritten, sixteen shots in
  21 s; CRF 23 gave 14.6 MB for 2:14. **L216 — did not apply:** `origin/main` had not moved.

**What slowed it down**

- A screenshot of a ride never returned on the paused clock (L218).
- The new guard broke the way in of five spec files that opened the ride's address (L219).
- The first no-scroll rule cut the bike panel off in a short window, and the host's `min-height: 0` hid it (L220).
- L2's example watts did not come from L2's formula (L221).
- Two of the film's scenes overlapped their own cards and were laid out again after the first frames.
- The repeated run of all nine files timed out in the specs that ride the course (L223).

**Decisions**

- **Class Ride is at `/ride` behind `connectedBikeGuard` alone** (ADR 0046). The earlier address is page not
  found, not a redirect. `/ride?session=…` opens The Class, which narrows ADR 0038.
- **Open questions closed or moved** (`docs/specs/L2.md`): 2 for the line under Power (within 10 %, edge inside,
  whole watts); 3 for Class Ride's "/ 20:00"; 7 for `/ride`; 10, the header buttons draw as designed and take
  touches across 44 px; 20 updated. New: 26, the pale shape in the course, for slice 37.1; 27, Full screen sits
  8 px nearer the edge than the mocks on every screen.
- **No line under Power before the bike reports.** The carried-over "Target 231 W" is in no requirement and no
  mock; it is removed.
- **No scrolling starts at md in landscape,** where the carried-over layout and the prototype began at lg. The box
  is never under 8 rem; a window too short for that scrolls.
- **The pale rectangle in Ibiza is not this screen's layout.** The page draws nothing at the top right of the box
  but the course's canvas. It was not reproduced in the specs' software renderer and is left for 37.1.

**Specs deleted or changed**

- Deleted: `bike/blocked-browser.guard.spec.ts`, with the guard it tested (four unit cases; `connectedBikeGuard`
  has its own four). No behaviour spec was deleted.
- Changed in one assertion: `class-ride.spec.ts`, where "Target 231 W" before the bike reports became no line
  (the removed behaviour); `static-host.spec.ts`, where `/ride` answered by the app now shows The Class and not the
  ride; `always-solo.spec.ts`, where `/ride?session=…` opens The Class and the class is then ridden solo.
- Changed only in their way in: `class-world-loading`, `class-world-start`, `class-world-build` and
  `the-one-class`; World loading's states without a bike drop the bike on the screen. `class-world-start`'s spec
  of Start riding also gained a 90 s test budget (L223); its assertions are as they were.
- Narrowed before the commit: the new spec of a ride in Ibiza rides in one window, 844 × 390, where it first rode
  at 1024 × 768 and then resized (L223).
- The address is written once, in `e2e/pages/class-ride.page.ts`.

**New lessons:** L218 to L223.

### 30.6 The Class in a blocked browser (2026-11-23)

**Applied from earlier**

- **L2, L197, L204 the port — saved time:** every spec, verify and recording run used `E2E_PORT=4377`; the port was
  read before each server, the five servers started for the screenshots and the film were each stopped by their
  process id, and nothing was killed by name or by port.
- **L3 format first; L17 judge verify by its exit status — saved time:** verify passed before the first edit
  (56.8 s), after the code (50.4 s), after the rebase (46.3 s) and before the commit.
- **L25 all-or-nothing scripted edits — saved time:** every batch asserted its anchors; none wrote half.
- **L164, L165 verify first; counts from four commands — saved time:** 244 specs, 43 `@critical`, 1383 unit tests
  and 79.29 kB before; 283, 45, 1418 and 79.29 kB after. Of those, 4 specs and 14 unit tests came with the rider
  from `main` (L216): this slice added 35 specs and 21 unit tests.
- **L190 repeated runs under `CI=1` — saved time:** `--grep @critical --repeat-each 3`, 135 of 135; the two spec files
  added or changed, `--repeat-each 10`, 720 of 720.
- **L178, L200 say what the carried-over code already met — saved time:** see _Specs deleted or changed_.
- **L154, L172, L183, L201 look at the mock, then the app beside it — saved time:** as measurements, then by eye at
  1440 × 900, 1024 × 768 and 390 × 844, in both states and with the link copied. The alert agreed to the half
  pixel. The start button did not (L215).
- **L174 a paused clock stepped inside every read — saved time:** Copy link's two seconds are counted, not waited
  for, and the spec passed first time.
- **L176 `untappable(44)` — saved time:** the alert's action draws 36 px and takes touches across 44.
- **L188 grep the slice's number — saved time:** three designs and ADR 0044 named 30.6; all four were brought in
  line.
- **L150, L186, L196 the film — saved time:** three files copied, six scenes rewritten; eleven shots of the
  production build in 3.3 s; CRF 23 gave 14.7 MB for 2:04.
- **L206 a prompt's "today" — saved time:** it was right this time, and the first run showed it: 23 of 25 red.
- **L149 — no effect:** the row and L2 agreed. **L147, L148 — did not apply:** nothing was removed.

**What slowed it down**

- The alert's title and sentence ran together in the app, which only the spec of the whole block's words found
  (L214).
- The start button was 8 px shorter than its mock from lg, and had been since slice 30.2 (L215). It was found by
  measuring the mock and the app for this slice's disabled state, not by a spec.
- `origin/main` moved while the slice was being built (L216).
- Two of the film's pictures hid what the scene was about (L217), and two watches for the encode's end matched
  their own command line with `pgrep -f` and would never have ended; the background command's own notice is the
  watch.

**Decisions**

- **The alert draws its own action.** `wz-browser-notice` takes the action's words and an optional `href` and
  draws a primary link or a raised button, as `wz-connect-blocker` does (slice 29.2), where the design said it
  would project one. The design was brought in line. No ADR: nothing architectural changed.
- **A mock was drawn that L2 does not list as a gap:** `the-class/link-copied`, the copied state of L2-008 AC3,
  which only the design system's alert page drew.
- **A browser that refuses to copy changes nothing.** The button stays "Copy link" and no second message shows;
  the address is in the address bar (`docs/specs/L2.md`, open question 25, closed).
- **The disabled start button is `disabled`,** as the mocks draw it, and takes no Tab stop; L2-171 AC5's
  "reachable by keyboard" is read as a start button that can start something (open question 25).
- **The ride's address is guarded by `blockedBrowserGuard`, not yet by `connectedBikeGuard`.** The design named
  one guard for L2-010 AC2 and L2-087 AC4. Opening the ride without a connected bike in a browser that can reach
  one is slice 31.1's, so this slice built the narrower guard, which reads the support state alone and stands
  before the guard that reconnects; 31.1 decides whether it stays.
- **Bluetooth switched off is not a blocked browser.** The Class shows no alert for it, and its start button opens
  Connect Bike, which says so (L2-018). `isBlocked()` and `browserNotice()` each have a unit test for that row.
- **The clipboard is bound on The Class's route,** not on the parent with the bike connection as the design said:
  one screen copies.
- **The start button is 64 px tall from lg, as its mock draws it,** in every state. This is a change to a
  connected rider's screen too, made here because the disabled state is drawn from the same rule.

**Specs deleted or changed**

- **Added:** `e2e/the-class-blocked-browser.spec.ts`, 25 specs, with the fixture `e2e/fixtures/clipboard.ts` and
  readers in `the-class.page.ts`; two blocked states in `e2e/the-class-form-factors.spec.ts`, 10 specs, and the
  start button's height there; and the unit tests `is-blocked.spec.ts`, `browser-clipboard.spec.ts`,
  `browser-notice.spec.ts`, `link-copy.spec.ts`, `blocked-browser.guard.spec.ts` and one case of
  `the-class-view.spec.ts`. Two of the new specs are `@critical`: the Chrome-or-Edge alert, and a supported browser
  with neither alert on any screen.
- **Failed first, for the expected reason:** 23 of the 25, all where the alert was missing. Run again without the
  alert's lines (L178): the four specs of the start button and of the rest of the screen failed only on a button
  that was not disabled, and the two of the ride's address because the class ride opened. Twelve unit tests failed
  on stubs, and the start button's case on its missing `disabled`.
- **Passed on carried-over code:** a supported browser on a secure page shows neither alert; Bluetooth switched off
  is not blocked; and, without the alert's lines, page not found with "Back to the class" in both blocked states,
  the header's "No bike · Connect", the video, "What the bike will do" and the choice of how to ride.
- **Passed as soon as the alert existed:** the 10 form-factor specs. The tighter column slice 30.4 drew for windows
  under 800 px tall is what fits them at 1024 × 768; they were run before the start button grew to 64 px and after.
- **No red seen first:** the start button's height (64 px from lg, 56 px below). It was measured against the mock
  (56 against 64), fixed, and then asserted.
- None was deleted, and none was weakened to pass.

**Left for later**

- `/ride` itself and a ride opened without a connected bike in a supported browser (31.1); the record's figures in
  these states (journey 32); what a screen reader hears when the link is copied beyond the alert's own change
  (36.3).
- Whether the router still runs `rememberedBikeGuard`, which starts a reconnection, after `blockedBrowserGuard`
  has refused the ride's address was not looked into. That guard already runs on `/` in a blocked browser, nothing
  can be asked of Bluetooth there, and the spec asserts nothing was.

**New lessons**

- **L214 to L217** are in the table above.

### The course's rider from Telo Ride (2026-11-23)

Not a slice of `detailed-journeys.md`: the owner asked for Telo Ride's new course rider (`wattzup` commit
`b118c5ee6`, its ADR 0036). No percentage changed.

**What was ported**

- `riders/rider.glb` (443,076 bytes), `tools/blender/rider.py` and `tools/blender/scenes/rider.blend` (389,834
  bytes), byte for byte.
- `course-cyclist.ts` and `rider-batch.ts` had not changed here since the copy: the commit's patch applied as it
  was. `rider-body.ts`, `rider-turn.ts` and `rider-turn.spec.ts` are new. `course-renderer.ts` had diverged (races
  removed): the commit's five changes were made by hand, and the body is also let go of in `dispose`.
- ADR 0045; L2-174 AC11 (the rider's shape), L2-175 AC1 and AC2 (the rider's file is one of the course's), L2-177
  AC6 (its two finenesses); `/riders/*` in the host's `exclude`, in ADR 0043 and in open question 19.

**What was left**

- The other riders' coarser body: the carried-over code that makes other riders now calls the same kit, and Telo
  Ride 1 gives it none (L2-174 AC6). Nothing was added to it.
- `e2e/race-course.spec.ts` is gone with races: its assertion is in `class-world-start.spec.ts`.
- Telo Ride's detailed design (`race/ride-a-course`): riding in Ibiza has no design here yet.
- `ngsw-config.json`: its asset groups do not name `courses`, so `riders` was not added.
- `rider.py`'s first line still names Telo Ride's ADR 0036 and L2-166 AC26. The script was not run again.

**Applied from earlier**

- **L2, L197 the port — saved time:** `E2E_PORT=4381` for every run; the look's own servers on 4391 and 4392, each
  stopped by its process id.
- **L3, L17 format first, verify by its exit status — made it worse once:** verify was run before prettier and
  stopped at the format step on `static-host.spec.ts`; the second run exited 0.
- **L164, L165 counts from four commands — saved time:** 228 specs, 41 `@critical`, 1365 unit tests and 79.29 kB
  before; 232, 41, 1379 and 79.29 kB after.
- **L190 repeated runs under `CI=1` — saved time:** `--grep @critical --repeat-each 3`, 123 of 123; the two changed
  spec files `--repeat-each 5`, 80 of 80.
- **L200 say what the carried-over code already met — saved time:** of the four new specs, `/riders/no-such.glb`
  passed before the change (L212); the other three and the configuration's `exclude` failed first.

**What slowed it down**

- `wattzup`'s checked-out `main` is behind the commit, so its folder has no rider (L210).
- The production build ignores `?simulate`, and a new rider is sent to Connect Bike (L211).
- The ride in Ibiza draws a pale box the size of the video at the top right of the course. No element of the page is there,
  and the build before this change draws it too (L213): it is not the rider's, and it is not fixed
  here.

**New lessons:** L210 to L213.

**Specs deleted or changed**

- **Added:** in `class-world-start.spec.ts`, the rider's file is fetched with the course, the course is not ready
  while it is held, and it is answered as `model/gltf-binary` and the course drawn; in `static-host.spec.ts`,
  `/riders/rider.glb` is served as a file, `/riders/no-such.glb` and `/riders/no-such-rider` are 404, and the
  configuration excludes the asset folders. `the-class.spec.ts` now also counts a request under `/riders/` as
  loading the course. `rider-turn.spec.ts` came with the port (14 unit tests).
- None was deleted, and none was weakened to pass.

**The look.** Headless Chromium drew the course with WebGL 2 (three's fallback; the probe reported `webgl2`). At
0:12 the rider is on the centre line, upright, seen from behind, hands on the hoods, one foot down and one up, and
the feet change places between two pictures 0.3 s apart. Beside the old build's picture the seat runs into the
thighs and the jersey has a hem.

### 30.5 Open where the rider belongs (2026-11-23)

**Applied from earlier**

- **L2, L197, L204 the port — saved time:** every spec, verify and recording run used `E2E_PORT=4377`; the port was
  read before each server, the one server started for the film was stopped by its process id, and nothing was killed
  by name or by port.
- **L3 format first; L17 judge verify by its exit status — saved time:** verify passed before the first edit
  (43.9 s), after the code (50.6 s) and before the commit (43.5 s). `eslint --fix e2e` is not this repo's lint;
  `npm run lint` is.
- **L25 all-or-nothing scripted edits — saved time, and once made it worse:** every edit asserted its anchor. The
  script that filled the film's numbers asserted too much and stopped, and the encode after a `;` ran anyway (L209).
- **L164, L165 verify first; counts from four commands — saved time:** 228 specs, 41 `@critical`, 1365 unit tests
  and 79.29 kB before; 244, 43, 1383 and 79.29 kB after.
- **L190 repeated runs under `CI=1` — saved time:** `--grep @critical --repeat-each 3`, 129 of 129; the three spec
  files added or changed, `--repeat-each 10`, 200 of 200.
- **L148 a moved spec keeps its assertion — saved time:** the blocked browser's spec of The Class kept its assertion
  with a remembered bike in its set-up.
- **L200 say what the carried-over code already met — saved time:** 13 of the 18 specs first run passed at once.
- **L150, L186, L196 the film — saved time:** three files copied, six scenes rewritten; seventeen shots of the
  production build in 6.0 s; CRF 23 gave 14.2 MB for 2:04.
- **L149 the specs stand; L154 look at a screenshot — no effect:** the row and L2 agreed, and no screen changed.
- **L147 — did not apply:** nothing a rider sees was removed.

**What slowed it down**

- The prompt's picture of today was out of date (L206): `/` did not always show The Class. The carried-over guard
  already sent a new rider to Connect Bike where the browser has Web Bluetooth, and let a blocked browser through to
  The Class. What the slice had to build was smaller than planned for: the blocked browser, the finished ride's
  contract, the wait for an advertisement and the smaller record.
- The fake Bluetooth had no `watchAdvertisements()`, no way to lose `getDevices()` and one identifier for every
  bike (L207).
- The film was encoded three times for one film (L209).

**Decisions**

- **"Has finished a ride" is a contract of its own until the record.** `FINISHED_RIDES` (`api`, one method,
  `any()`) is bound to `NoFinishedRides` (`domain`), which always answers no. The rule itself is the pure function
  `openingScreen()` with a case for each of the four rows, and the guard's unit test runs the four rows with the
  contract stubbed, so slice 32.1 only binds the token to the record and deletes `NoFinishedRides`
  (`docs/specs/L2.md`, open question 24, closed). No ADR: nothing architectural changed.
- **The guard no longer reads whether the browser is blocked.** A new rider in a blocked browser goes to Connect
  Bike, which says why (L2-167 AC3); The Class in a blocked browser, for a rider who has a bike, is slice 30.6. The
  same guard still stands on the class ride's address until slice 31.1, so a new rider who opens it lands on
  Connect Bike in a blocked browser too.
- **"As soon as it advertises" is `watchAdvertisements()`.** The connection waits on the permitted device, reading
  `idle`, and connects on the first advertisement; the wait ends when the rider pairs another bike, on
  `disconnect()` and on destroy. A browser without `watchAdvertisements()` keeps the one attempt at once.
- **The record is `{ id, name }`.** `identifier`, `kind` and `seenAt` are no longer written, and `lastSeen()` left
  the contract with them: nothing read it. The identifier and the protocol are read from the bike when it
  reconnects. A record an earlier version wrote is still read.
- **In the specs the default is a new rider.** The shared fixture remembers no bike and no ride: a spec that opens
  `/` with nothing set up gets Connect Bike, and a spec that needs The Class says so with
  `bluetooth.remember(echelonBike)`, as 24 spec files and `fixtures/screens.ts` already did.

**Specs deleted or changed**

- **Added:** `e2e/where-the-app-opens.spec.ts`, 13 specs, with the page object `e2e/pages/first-screen.ts`, which
  records every screen drawn while the app opens; four specs in `e2e/remembered-bike.spec.ts`; and the unit tests
  `opening-screen.spec.ts`, `remembered-bike.guard.spec.ts` and `web-bluetooth-remembered-bike.spec.ts`. Two of the
  new specs are `@critical`: a new rider on a phone and a remembered bike on a desktop.
- **Failed first, for the expected reason:** a new rider in a browser without Web Bluetooth and on plain http (The
  Class opened); a bike switched off, then on (never reconnected); what is kept, and a different bike (the record
  held `identifier`, `kind` and `seenAt` too).
- **Passed on carried-over code:** the other 13 of the first run: a new rider on Connect Bike at four widths and
  from "Back to the class"; a remembered bike on The Class at four widths, switched off, and on to Connect Bike by
  keyboard; a browser without `getDevices()`; and the reconnection that was already `@critical`.
- **Set-up changed, assertion kept:** `e2e/browser-support.spec.ts`, one spec: The Class in a browser without Web
  Bluetooth now opens for a rider who paired a bike before. It is the only spec file whose set-up changed.
- **Moved:** "a rider with no remembered bike starts on Connect Bike" left `remembered-bike.spec.ts` for
  `where-the-app-opens.spec.ts`, where it runs at four widths.
- **Rewritten with the contract:** `remembered-bike-store.spec.ts` lost its five cases of `lastSeen()` and of the
  `kind` and `identifier` a record no longer holds, and gained the record's two fields, a replaced bike and an
  earlier version's record. The fixture's `remember()` lost `lastSeenDaysAgo`, which no spec passed.
- None was weakened to pass.

**New lessons**

- **L206 to L209** are in the table above.

### 30.4 The Class by form factor (2026-11-23)

**Applied from earlier**

- **L2 the port; L197 a port is only ours while nothing else listens — saved time, and L2 is corrected:** every
  spec, verify and recording run used `E2E_PORT=4377`; "4310" in L2 was out of date, because other checkouts on this
  machine hold 4300 and sometimes 4310. The port was read before each server started, each process id was kept, and
  only that process was stopped. Nothing was killed by name or by port.
- **L3 format first; L17 judge verify by its exit status — saved time:** verify passed before the first edit
  (42.6 s), after the code (42.1 s) and before the commit. Each run's output and exit status went to a file.
- **L25 all-or-nothing scripted edits — saved time:** the design system, the stylesheet, the design and the docs
  went in asserted batches.
- **L154, L172, L183 look at the mock, then the app beside it — saved time:** as measurements first (L201), then by
  eye at 1440 × 900, 1194 × 834, 1024 × 768, 834 × 1194 and 390 × 844. The layouts agree; the mocks draw the record,
  which the app does not have until slice 32.6.
- **L164, L165 verify first; counts from four commands — saved time:** 191 specs, 39 `@critical`, 1365 unit tests
  and 79.29 kB before; 228, 41, 1365 and 79.29 kB after.
- **L190 repeated runs under `CI=1` — saved time:** `--grep @critical --repeat-each 3`, 123 of 123; the new spec
  file `--repeat-each 10`, 370 of 370.
- **L150, L186, L196 the film — saved time:** three files copied, six scenes rewritten; fourteen shots of the
  production build in 8.7 s; CRF 23 gave 14.6 MB for 2:04.
- **L200 say what the carried-over code already met — saved time:** 34 of the 37 new specs passed at once.
- **L149, L184, L188 — no effect.** The prompt named the design under `detailed-designs/the-class/`; it is under
  `detailed-designs/ui/`.
- **L147, L148 — did not apply:** nothing was removed.

**What slowed it down**

- The slice's row said The Class "scrolls at every width", and it did not: the block slice 30.2 transcribed from
  the mocks already fitted the three named windows with what The Class shows today. What was missing showed only in
  windows the design does not draw, and had to be found by measuring (L201).
- Two mocks did not fit their own rule: `the-class/needs-chromium` and `the-class/needs-https` ran 36 px past the
  bottom at 1024 × 768, and the mocks' `overflow: hidden` would have cut the start button off. The mock was fixed
  first, with a tighter column under 800 px tall, and the fix that reads best (`min-height: min-content`) does
  nothing (L202).
- The safe-area inset is 0 in Chromium on a desktop, and the browser's emulation of it hides the one thing a real
  phone needs (L203).
- The recorder's port was written into its configuration (L204), and `onTablet` cropped the portrait tablet (L205).

**Decisions**

- The one-screen layout is chosen by width alone, fits down to 1024 × 768 in every state, is drawn tighter under
  800 px tall, and scrolls rather than cuts off in a window too short even for that (`docs/specs/L2.md`, open
  question 23, closed). No ADR: nothing architectural changed.
- The tighter column's rule for the record (`.the-class__stats`) is in the design system only; it joins
  `the-class.scss` with the record (slice 32.6). The tighter column has no spec that failed first: at 1024 × 768 the
  app fitted without it, and the states that need it (the record, the blocked browser's alert) are not built. The
  specs of 1024 × 768 and of the window that scrolls keep it honest.
- `index.html` now asks for `viewport-fit=cover`. That the pinned bar clears a real phone's home bar is a person's
  check on a phone; the spec proves the bar's padding follows the inset and that the page asks for it.

**Specs deleted or changed**

- **Added:** `e2e/the-class-form-factors.spec.ts`, 37 specs, with the fixture `e2e/fixtures/home-bar.ts` and
  readers in `the-class.page.ts` and `app-document.ts`. Two are `@critical`: 1194 × 834 and 390 × 844 with a
  connected bike.
- **Failed first, for the expected reason:** the window 1440 × 660 (scrolled down by 39 px) and the two specs of
  the home bar (`viewport-fit=cover` missing).
- **Passed on carried-over code:** the other 34: no scrolling at 1024 × 768, 1194 × 834 and 1440 × 900 in each
  state and with the class that cannot be loaded; the window too short for the column, which scrolls; one column in
  order with the button pinned at 390 × 844 and 834 × 1194; and one start button that takes Tab and Enter.
- **Corrected while red:** the keyboard specs first reloaded the page to press Enter, which the fake bike does not
  survive; they now go on from where Tab stopped. The margin under the last line in the window that scrolls is
  asserted to half a pixel, where a line of text can end.
- None was deleted, and none was weakened to pass.

**New lessons**

- **L201 to L205** are in the table above.

### 30.3 What the bike will do (2026-11-23)

**Applied from earlier**

- **L2 port 4310; L3 format first; L17 judge verify by its exit status — saved time:** verify passed before the
  first edit (38.9 s) and after; after the code it passed in 43.4 s, and once more, with the docs and the film, before the commit. Each run's output and exit status went to a file. Another checkout held
  4310 for a moment during the film (L197).
- **L25 all-or-nothing scripted edits — saved time:** the eight mocks, the code and the docs went in asserted batches.
- **L31, L41 a stub, then the test, then the code — saved time:** six unit tests failed on the stubs' values, and six
  specs failed because The Class had no region named "What the bike will do".
- **L58 run the real helper before trusting a quoted number — saved time:** the plan gives 253.55 W (304,265 W·s over
  1200 s), which rounds to the 254 W L2-084 AC2 quotes; 17 efforts, 0:15 the shortest, 1:15 the longest.
- **L147 from the outside in; L148 a moved spec keeps its assertion — saved time:** the spec first asserts the
  carried-over chart is gone; `the-one-class.spec.ts` reads 20:00 from the length beside the title.
- **L150 the film's tools; L186 film the production build — saved time:** three files copied, five scenes rewritten.
- **L154, L183 look at the mock, then the app beside it — saved time:** the same picture at 1440 and 390 px.
- **L164, L165 verify first; counts from four commands — saved time:** 186 specs, 38 `@critical`, 1356 unit tests
  and 79.29 kB before; 191, 39, 1365 and 79.29 kB after.
- **L190 repeated runs under `CI=1` — saved time:** `--grep @critical --repeat-each 3` under `CI=1`, 117 of 117; the two changed spec files `--repeat-each 10` under `CI=1`, 230 of 230.
- **L196 build the film before quoting its size — saved time:** CRF 23 gave 12.9 MB for 1:46, with no photograph of the course in it.
- **L149, L184, L188 — no effect:** the row and L2 agreed, the specs read nothing new outside `frontend/`, and no
  ADR handed this slice work.
- **L175 `pkill` by the port — made it worse:** see L197.

**What slowed it down**

- Another checkout's server took 4310 between two recordings. This checkout's server died with `EADDRINUSE`, the
  recorder photographed nothing of this app, and the `pkill -f "serve-dist.mjs 4310"` that followed may have stopped
  the other checkout's server (L197).
- The mock sets the profile's height on The Class's own class, and the profile is another component (L198).
- `ClassPlan` could not be deleted: World loading still draws it (L199).

**Specs deleted or changed**

- **Replaced with its behaviour:** `the-class.spec.ts` "What the bike will do reads the length, the resistance
  profile and the structure with its average power (L2-084 AC2)", which expected the carried-over chart's "20:00" and
  "17 × 0:15 to 1:15 · 0:30 → 0:20 recover · ~254 W average", by six specs of the card as L2-084 AC2 and AC3 word
  it: the three parts (`@critical`), the profile's bars against the plan, and the card at 390, 768, 1024 and 1440 px.
- **Same assertion, new vehicle:** `the-one-class.spec.ts` reads "20:00" from `the-class__duration`; it read it from
  the chart's total.
- **Passed on carried-over code, once the card existed:** the profile's box and bars (`ClassProfile`) and the 254 W
  (`PlanSummary.averagePower`). The spec of the bars failed first only for want of the card (L200).
- None was weakened to pass. `ClassPlan` and World loading's specs are untouched.

**New lessons**

- **L197 to L200** are in the table above.

### 30.2 The Class (2026-11-23)

**Applied from earlier**

- **L2 port 4310; L3 format first; L17 judge verify by its exit status — saved time:** verify passed before the
  first edit (36.2 s) and twice after, the last in 39.5 s; each run's output and exit status went to a file.
- **L25 all-or-nothing scripted edits — saved time:** the mocks, the renames and the docs went in asserted batches,
  and an assert that failed wrote nothing.
- **L147 from the outside in — saved time:** `the-class.spec.ts` and `bike-status.spec.ts` first, 13 of 14 red for
  the expected reasons; then the screen; then what the design does not draw.
- **L148 a moved spec keeps its assertion — saved time:** three World loading specs (L193).
- **L149 the specs stand — saved time:** the row of 30.2 named no L2-173 criterion and the prompt did; the row is
  corrected and journey 37 added.
- **L150, L151 the film's tools and folder — saved time:** three files copied, seven scenes rewritten.
- **L154 look at a screenshot — saved time:** at 390 px the bike status pushed the wordmark; fixed in the header's
  `end` slot. The mocks and the app were compared at 1440 and 390 px for no bike, Ibiza, cannot draw and the video
  that cannot load.
- **L164 verify before the first edit; L165 counts from four commands — saved time:** 180 specs, 37 `@critical`,
  1334 unit tests and 78.83 kB before; 186, 38, 1356 and 79.29 kB after.
- **L175, L186 film the production build and check the port — saved time:** two recordings, the port read after each.
- **L184 what CI checks out — no effect:** the new specs read nothing outside `frontend/`.
- **L188 search the ADRs for the slice — saved time:** ADR 0040 and ADR 0042 both wrote "until slice 30.2"; ADR 0044
  carries them out.
- **L190 the worker's requests; repeated runs — saved time:** `--grep @critical --repeat-each 3` under `CI=1`, 114 of
  114; the 32 changed spec files `--repeat-each 10` under `CI=1`, 1470 of 1470.
- **L185, L187, L189 — not used or did not apply.**

**What slowed it down**

- The plan had no slice for riding in Ibiza. This slice built L2-173 AC1 to AC7 and wired AC5 to the two rides the
  app has (ADR 0044); journey 37, nine slices and 20 days, builds L2-174 to L2-177 and L2-173 AC8 and AC9. The plan
  grew from 50 slices and 99 days to 59 slices and 119 days, so complete went from 49% to 44% although this slice
  finished 3 days.
- "Class video" became the ride of a rider who never chose, and every spec that rode the course rode the video
  instead until it said which it wanted (L191).
- A browser with neither WebGPU nor WebGL 2 now rides with the class video, so it never opens World loading. Four
  specs used that browser as their vehicle (L193).
- The page's link to Connect Bike had its words inside the component, and lint refused the empty `<a>` (L195).
- The film came out at 16.2 MB at CRF 23 (L196).

**Specs deleted or changed**

- **Deleted with its behaviour:** `class-world-loading.spec.ts` "without WebGPU or WebGL 2 the class is ready as a
  panorama (L2-156 AC4)", with `draws3d()` in `WorldLoadStore`; `the-class.spec.ts` (was `class-start.spec.ts`)
  "Video link and sync", with `ClassSync`; the old `bike-status.spec.ts` specs of the status hidden below 1024 px and
  titled "Bike not connected", with `AppHeaderBike`.
- **Replaced:** "Start class opens the ride, solo" through World loading, by "starts the ride at 0:00" with the class
  video and by the L2-173 AC5 spec that rides both ways.
- **Same assertion, new vehicle:** `class-world-start.spec.ts`, three specs, no longer take WebGL away and wait up to
  60 s for "Ibiza Sunset Strip is ready"; `class-world-build`, `class-world-loading`, `class-world-start` and the
  `?session=` spec of `always-solo` keep Ibiza as chosen first.
- **Expectation changed with the design:** `app-shell`, `four-screens` and `class-header` expect one header link, to
  `/connect`, where they expected none, and the bike status on a phone; `connect-bike` and
  `keep-the-bike-connected` read "Echelon EX-5s connected · Change" and "No bike · Connect"; `app-cache` no longer
  opens World loading before it goes offline.
- None was weakened to pass.

**New lessons**

- **L191 to L196** are in the table above.

### 28.8 Host as static files (2026-11-23)

**Applied from earlier**

- **L2 port 4310; L3 format first; L17 judge verify by its exit status — saved time:** verify passed each of the five
  times it ran, the last in 38.5 seconds (40.3 before, with the backend's two steps running beside the app's).
- **L25 all-or-nothing scripted edits — saved time:** eight batches, each asserted across its files before any was
  written; one failed an assert (a row of this table with empty cells) and wrote nothing.
- **L147 remove from the outside in — saved time:** the spec of what the host answers first, red; then the host's
  file and the spec server that follows it, green; then `backend/`, verify's steps, CI's steps and the docs.
- **L148 a moved spec keeps its assertion — did not apply:** no behaviour spec used the backend.
- **L149 the specs stand — no effect:** the row and L2 agreed. L2 gained open question 19 instead (a missing file).
- **L150, L151 the film's tools and folder — saved time:** three files copied, five scenes rewritten.
- **L154 look at a screenshot — no effect:** no screen changed; the film's shots at 390 and 1440 px showed the class,
  World loading and Page not found as before.
- **L164 verify before the first edit; L165 counts from four commands — saved time:** 172 specs, 36 `@critical`,
  1334 unit tests, 32 backend tests and 78.83 kB before; 179, 37, 1334, none and 78.83 kB after.
- **L175 check the port after a recording — saved time:** the static server the film used was killed and the port
  read before verify.
- **L182 one agent a half — not used:** the backend was one folder and one command.
- **L152, L153, L155 to L163, L166 to L174, L176 to L181, L183 — not used.**

**What slowed it down**

- The spec server read its headers from a file inside `backend/`, so the backend could not go until the headers had
  a home. They are now the host's own file in the build, and the spec server follows it (L185).
- ADR 0022 had found, on a real host, that the service worker fetches the YouTube player and the class cover under
  its own policy. ADR 0026's one header set had lost that. The worker's policy is back.
- **It failed CI after the commit.** With that policy the worker in `app-cache.spec.ts` could fetch YouTube, and the
  fixture answered YouTube on the page only, so the worker asked the real site: the real player script loaded and
  made a real embed frame, which the guard caught. It passed here ten times in ten because the spec goes offline
  before the player is asked for, by a margin CI did not have. The policy was right and the fixture was wrong: the
  YouTube answers and the off-localhost guard are now on the browser context (L190), and a second spec rides with the
  worker in control and expects the player. 20 of 20 runs of the file passed, with and without `CI=1`, and 185 of 185
  `@critical` runs under `CI=1`. With the guard off the page, `AppDocument.firstPaint` held the page's only route, and
  taking it away while scripts were still held continued them twice: both first-paint specs failed in the next verify,
  which was run without gating the commit on it (L17, not applied; the commit was amended). The helper now lets each
  held script go before it takes the route away; 80 of 80 runs of `theme.spec.ts` passed.
- An earlier ADR, not the prompt, gave this slice `@angular/cdk` to remove and the superseded ADRs' status lines to
  change (L188).
- `AGENTS.md` lost its _Backend_ section, and one of its rules still applies ("A setting a deployed system needs is
  documented in the same change"). It moved to _CI_, word for word; ADR 0043 lists every changed line.

**New lessons**

- **L184 A CI step reads only what its job checks out.** List what specs and scripts read by path and compare with
  each job's `sparse-checkout`, after any change to either. Read here, since GitHub Actions cannot be run: `lint`,
  `build` and `deploy` read `frontend/` only; `acceptance` also reads `tools/blender/courses/ibiza.json`, and its
  list keeps `tools/blender/courses`. The new spec reads `frontend/dist/`, which the job builds.
- **L185 The headers are written once**, in the host's file, and the spec server follows the build's copy.
- **L186 Film the production build** by starting the spec server on 4310 before the recorder.
- **L187 Do not fake what only the host does.** Prove the file, and write the person's commands.
- **L188 Search the ADRs for the slice's number** before starting.
- **L189 `git rm -r` leaves ignored files behind.**
- **L190 A service worker's requests never reach `page.route`.** Answer other origins on the context.

**Specs and tests deleted without a replacement**

- The backend's 32 tests, with `backend/`: health (live, ready, 503 without a database), the API's errors and input
  validation, telemetry and its privacy, the migrations, anonymous endpoints, an unknown `/api` address, serving the
  build with its headers and cache rules, and the redirect with HSTS in ASP.NET Core. Serving the build, the
  fallback, the headers, HSTS and the cache rules are proved again by the seven specs of `e2e/static-host.spec.ts`.
  The redirect is not: it is the host's, and `docs/deployment.md` has the command a person runs. The rest proved
  behaviour that no longer exists.
- No behaviour spec and no unit test of the app was deleted or weakened. 172 behaviour specs before, 180 after.

**What a person checks on the real host**

- Nothing was deployed and no cloud resource or GitHub setting was made or changed. After the first deploy:
  `http://` redirects to `https://`; `https://` answers carry the five headers; a deep link is 200 and a missing
  file 404; a hashed file is immutable; and on a second visit, with the service worker in control, the class cover
  and the video load with no policy refusal. The commands are in `docs/deployment.md`, _Check the real host_.
- Azure's behaviour is taken from its documentation and ADR 0022's experience, not seen here: that it redirects
  `http`, how it matches `/*.{js,css}` and `exclude`, that a route's headers are laid over the global ones, and the
  Free plan's 250 MB. If the host reads the file differently, the file and the spec server change together.

**Left for later**

- The build is 171.6 MB, 164.9 MB of it the 192 music tracks of Telo Ride's worlds (ADR 0042 left them for the
  slices that build riding in Ibiza). It fits the Free plan and makes the upload slow.
- The policy still allows `tile.googleapis.com`, `blob:` and `'wasm-unsafe-eval'`; slice 35.1 narrows it.
- `ApiFixture` stays in the shared fixture as a guard; many specs still pass `api` to helpers that no longer need it.
- `README.md` still says the other courses and `blender/` are carried over (30.1's, not corrected here), and the
  designs that plan the CDK's `LiveAnnouncer` are corrected by slice 36.3.

### 30.1 The one class (2026-11-23)

**Applied from earlier**

- **L2 port 4310; L3 format first; L17 judge verify by its exit status — saved time:** verify passed the first time
  it ran after the change, in 40.3 seconds.
- **L25 all-or-nothing scripted edits — saved time:** one script on a spec asserted a count that was not there and
  wrote nothing; it ran again with the count corrected.
- **L147 outside in; L148 move a spec's vehicle — saved time:** the spec that three other classes' addresses are page
  not found came first, and seventeen spec files moved from the 30:00 stand-in onto the 20:00 class with their assertions.
- **L149 the specs stand — saved time:** the row named `gcn-30-hiit`; L2-080 names `intervals-to-the-beat`.
- **L150, L151 the film's tools and folder — saved time:** three files copied, six scenes rewritten.
- **L153 list who else reads it — saved time:** World loading still reads the downloader and the panoramas' table, so
  the pictures went and the code stays for the slice that builds L2-175 (ADR 0042).
- **L154 look at a screenshot — saved time:** the mock's note covered the message at 1440 px, and the app's state
  beside the mock was the same picture.
- **L157 the backend half to a second agent — saved time,** and a third took `tools/blender`: both reported while the
  app was rewritten. See L182.
- **L160, L166 dead exports — saved time:** the script named two new types and no dead code.
- **L164 verify before the first edit; L165 counts from four commands — saved time:** 168 specs, 1322 unit tests,
  55 backend tests and 85.06 kB before; 172, 1334, 32 and 78.83 kB after.
- **L174 `onPausedClock` — saved time:** the ride's close-ups at 5:30 were taken under the paused clock.
- **L175 a leftover `ng serve` — not applied, and it cost a run:** no recording was killed, but verify started while
  the last recording's server was still on 4310 and 170 specs failed against it; it passed once the port was free.
  Check `lsof -i :4310` after any recording, killed or not. **L177 no zoom — saved time.**
- **L155, L156, L158, L159, L161 to L163, L167 to L173, L176, L178, L179 — not used.**

**What slowed it down**

- The class's data is inside the production build, so a spec cannot hand the app a class that breaks a rule by
  answering a request. The fixture rewrites the script on its way to the browser (L180).
- A spec of the video's drift assumed the player starts exactly on the ride clock. With no request to wait for, the
  ride starts before YouTube's script has loaded, and the player is a tenth of a second behind, which is within the
  limit. The spec now seeks once first and measures from there; the app was right (L181).
- The mock's note is `position: absolute` and sat on the message it described; it moved into its own container.
- The film's ride at 5:30 without WebGL is an empty stage, since no world has a panorama now; the film shows the
  header and the cards. The class cover in every picture is the fixture's stand-in, which still reads "30 Minute HIIT
  Session": the specs answer `i.ytimg.com` with one picture for any video.
- The course climbs 0.855 % a level and L2-174 AC3 says 1 %. Found, written down as open question 18, not changed.

**New lessons**

- **L180 Break shipped data in the script,** with a route on `**/*.js`.
- **L181 Do not assert a fake player's time against the ride clock before a first seek.**
- **L182 A removal with three independent halves takes three agents,** each with its own folders and its own command.
- **L183 Look at a new mock at 1440 px before the app is compared with it.**

### 29.2 Say why the bike cannot be reached (2026-11-23)

**Applied from earlier**

- **L2 port 4310; L3 format first; L17 judge verify by its exit status — saved time:** verify passed the first time
  it ran after the change, in 38.3 seconds.
- **L25 all-or-nothing scripted edits — saved time:** the mocks' navigation, the index, the manifest and the matrix
  changed in one script that asserted every count first; one batch on the design system's page failed its count and
  wrote nothing.
- **L150 the film tools' Python; L151 copy the last film's folder — saved time:** three files copied, five scenes
  rewritten.
- **L154 look at a screenshot; L172 compare the mock and the app first — saved time:** the five alerts beside their
  mocks at 1440 and 390 px were the same picture, so the slice was the three missing mocks and the component, not a
  redraw.
- **L164 verify before the first edit; L165 counts from four commands — saved time:** 162 specs before, 168 after.
- **L169 `useInnerText` — saved time:** the whole column asserted as drawn proves L2-018 AC2 (never "no bike found").
- **L173 `holdChooser()` — saved time:** Try again after a blocked chooser is shown searching.
- **L170 zoom before a close-up — made it worse:** see L177.
- **L147, L148, L149, L155 to L163, L166 to L168, L171, L174, L175 — not used:** nothing was removed, the row and
  L2 agreed, and no recording was killed.

**What slowed it down**

- The behaviour was already there. Bluetooth off, the unsupported browser, plain http and both chooser alerts came
  with the carried-over screen, with L2's copy, `role="alert"` and Try again. Of the ten new specs, six passed at once
  with the icon check left out; with it, five failed only on `data-icon`, the hook `wz-connect-blocker` adds.
- Four specs failed on a wrong assertion of mine: the action drawn at least 44 px tall. A button is drawn 40 px and
  takes touches across 44. The spec was corrected to the repo's own check (L176); the app was right.
- The film's close-ups at zoom 2 wrapped the alerts' titles and bodies; they were recorded again without zoom (L177).
- The design system's device-list page drew "Copy link" on the unsupported-browser alert and a do-and-don't against
  "Try again", which L2-008 AC1 requires. The page was brought in line with L2 and the mocks by hand.

**New lessons**

- **L176 Check a touch target with `untappable(44)`,** not a drawn height.
- **L177 No zoom for a close-up of a block about 450 px wide.**
- **L178 Run the spec without the new hook to learn what already passes,** and say so.
- **L179 Write `HTTPS` in narration,** never letter by letter.

**Specs and tests deleted without a replacement**

- None. Four carried-over specs moved into `connect-bike-alerts.spec.ts` with every assertion kept and more added:
  three from `browser-support.spec.ts` (the unsupported browser, `@critical`; plain http; Bluetooth off) and one from
  `pair-a-bike.spec.ts` (the blocked chooser). The new file has ten specs (two `@critical`): 168 behaviour specs
  (34 `@critical`), 1322 unit tests (14 new, for `connectAlert`) and 55 backend tests; the initial bundle is 85.06 kB
  gzipped, as before.

**Decisions**

- Three mocks were drawn, not two: `needs-https`, `chooser-blocked` and `chooser-failed` (L2-012 AC4 names two
  alerts). The HTTPS alert has a padlock and a primary link, **Open over HTTPS**; both chooser alerts have a barred
  circle and a raised "Try again". L2's open question 6 and the mocks' open question 5 are closed.
- `wz-connect-blocker` draws its own action (a link with `href`, else a button that emits `retry`) and projects
  nothing, so the block's stylesheet styles all of the block. The design said it would project the action; the
  design was brought in line.
- What the browser cannot do is named before a chooser that failed: plain http, then no Web Bluetooth, then
  Bluetooth off (`connectAlert`, one unit test per row).

**Left for later**

- A connection that fails after the rider has picked a bike (GATT refuses) reads "The bike list didn’t open", the
  words for a chooser. L2 has no criterion for it; it needs one before it is changed.
- Focus after "Try again" brings the pair button back is not moved to it; L2 does not ask for it (slice 36.3).
- The Class in a blocked browser is slice 30.6; announcements beyond `role="alert"` are slice 36.3.
- The design system's `foundations/` and `patterns/` pages still show "Strong signal" and "Open Telo Ride in Chrome
  or Edge" in their examples; only `components/device-list.html` was brought in line here.
- The diagrams of the two detailed designs were rendered again only where `wz-connect-blocker` lost its "new".

### 29.1 Connect Bike (2026-11-23)

**Applied from earlier**

- **L2 port 4310; L3 format first; L17 judge verify by its exit status — saved time:** verify passed the first time
  it ran after the change, in 33.6 seconds.
- **L25 all-or-nothing scripted edits — saved time:** every batch of replacements asserted its counts before a file
  was written; none failed.
- **L147 remove from the outside in; L148 a moved spec keeps its assertion — did not apply:** only the chooser hint
  left, with its one expectation; no spec moved.
- **L150 the film tools' Python; L151 copy the last film's folder — saved time:** three files copied, six scenes
  rewritten.
- **L154 look at a screenshot — saved time:** the mock and the app side by side at 1440 px showed the body 80 rem
  wide where the mock's is 64, and at the top of the window where the mock centres it. Neither is in L2's words.
- **L156 step the paused clock in the poll — saved time:** the half second before The Class is counted that way.
- **L164 verify before the first edit; L165 counts from four commands — saved time:** 152 specs before, 162 after.
- **L169 `useInnerText` — saved time; L170 zoom before a close-up — saved time, with a catch (L175).**
- **L155, L157 to L163, L166 to L168, L171 — not used.**

**What slowed it down**

- Most of the screen was already there: the header, the card's three states and the works-with list came with the
  carried-over code and slice 28.7. Finding what the slice had to change took a comparison by eye before any test
  could be written. Seven of the ten new specs passed at once; three failed, on the header inside `main`, the body's
  width and `aria-busy` on the searching button.
- Two of the new specs failed for reasons of their own before they failed for the screen's: closing a held chooser
  was written as two fixture calls, the second undoing the first, and a header's text was compared with its
  whitespace. Both were corrected in the spec, not in the app.
- The first film recording hung for two minutes a test: a screenshot under a paused clock never returns.
- The design asked for a signal strength no browser reports and drew an identifier before the rider had picked a
  bike. That was settled in L2 (open question 17) and the three mocks before the code.

**New lessons**

- **L172 Compare the mock and the app before writing a redraw's spec**, and say which specs passed at once.
- **L173 `holdChooser()`, then `pickFromChooser()` or `closeChooser()`.**
- **L174 Count a timer by stepping a paused clock**, and take pictures under it with `onPausedClock`.
- **L175 After killing a recording, kill its server on 4310 too**, and frame a zoomed close-up at XL.

**Specs and tests deleted without a replacement**

- One expectation, with the behaviour it proved: `pair-a-bike.spec.ts` no longer expects the hint "Not in the list?
  Close the Echelon app on your phone…", which the design does not draw and the screen no longer shows. No spec was
  deleted or weakened. `connect-bike.spec.ts` adds ten specs (two `@critical`): 162 behaviour specs (33 `@critical`),
  1308 unit tests and 55 backend tests; the initial bundle is 85.06 kB gzipped, as before.

**Left for later**

- The alerts (Bluetooth off, an unsupported browser, plain http, a chooser that will not open) are as carried over;
  slice 29.2 draws them with `wz-connect-blocker` and their mocks.
- The announcement of a completed pairing to a screen reader has no wording yet (slice 36.3, L2-141).
- The design system's device-list page still documents "Strong signal · EX5S-0bf669f1"; the mocks and L2 no longer
  do. The page is re-extracted with slice 29.2, which changes the same block.
- A new rider still reaches Connect Bike by the carried-over redirect; where the app opens is slice 30.5.

### 28.7 Wordmark (2026-11-23)

**Applied from earlier**

- **L2 port 4310; L3 format first; L17 judge verify by its exit status — saved time:** verify passed the first time
  it ran after the change, in 33 seconds.
- **L25 all-or-nothing scripted edits — saved time:** every batch of replacements asserted its counts before a file
  was written; none failed.
- **L147 remove from the outside in; L148 a moved spec keeps its assertion — did not apply:** nothing was removed
  and no spec moved.
- **L150 the film tools' Python; L151 copy the last film's folder — saved time.**
- **L154 look at a screenshot — saved time:** the close-ups at 360 px showed the class with its words and the class
  ride with the mark alone before the film was built.
- **L164 verify before the first edit; L165 counts from four commands — saved time:** 146 specs before, 152 after.
- **L155, L157 to L163, L166, L167 — not used.**

**What slowed it down**

- The requirement says the wordmark hides below 384 px on Class Ride only, and the design said only Class Ride draws
  the small lockup. The slim header of the class at `/` and of page not found draws it too, so both lost their words
  below 384 px. The new spec's last test found it; the rule moved from `.lockup--sm` to a modifier only Class Ride's
  header sets.
- L2-172 gave no document titles and no manifest name, and the design marked the titles `<TO SUPPLY>`. They were
  written into L2-172 (AC4, AC5) as the titles the routes already had, with the digit.

**New lessons**

- **L168 Test the "only on X" rule on a screen that is not X.**
- **L169 `useInnerText` asserts the words as drawn**, upper case and all.
- **L170 Zoom the page before a close-up of something small.**
- **L171 Order a spec's assertions as the slices are ordered**, and each slice shows its own red.

**Specs and tests deleted without a replacement**

- None. No spec was deleted or weakened. Five existing expectations changed with the requirement: the lockup's name
  in `app-shell`, `four-screens` and `not-found` ("Telo Ride 1"), Connect Bike's alert in `browser-support`, and the
  manifest's name and short name in `install`. `wordmark.spec.ts` adds six specs (one `@critical`): 152 behaviour
  specs (31 `@critical`), 1308 unit tests and 55 backend tests; the initial bundle is 85.06 kB gzipped (85.05 before).

**Left for later**

- The alert on The Class in a browser without Web Bluetooth ("Open Telo Ride 1 in Chrome or Edge.", L2-008 AC2) has
  its copy in the mock and the requirement; the alert itself is built with The Class (29.1 onward).
- The manifest's description still speaks of racing a map; it does not name the product and was left for the slice
  that redraws the screens. `AGENTS.md` and the design system's other pages still draw the lockup as TELO Ride; only
  the lockup's own page was brought in line.
- `ScreenHeader` and Connect Bike's header as the design describes them are 29.1 onward.

### 28.6 Remove the marketing application (2026-11-23)

**Applied from earlier**

- **L2 port 4310; L3 format first; L17 judge verify by its exit status — saved time:** verify passed the first time
  it ran after the cut, in 33 seconds (34 before, with the site's build).
- **L25 all-or-nothing scripted edits — saved time:** three batches, each asserted across all its files before any
  was written; none failed.
- **L147 remove from the outside in — saved time:** the project and its targets, scripts, verify step, CI step and
  ESLint block first, then the seven components in `components` that only it used, then the docs. There was no
  address to prove page not found: the site was never part of the `ride` app.
- **L148 a moved spec keeps its assertion — did not apply:** the site had no behaviour spec and no unit test
  (ADR 0027 exempted it), so nothing moved.
- **L150 the film tools' Python; L151 copy the last film's folder — saved time.**
- **L160 dead exports by script — saved time:** after the cut it named no export of `api`, `domain`, `video` or
  `world` that the site had been the last user of.
- **L154 look at a screenshot — not used:** no screen changed. **L155, L157, L158, L159, L161, L162, L163 — not
  used.**

**What slowed it down**

- Nothing much: the slice took one verify run before and one after. The dead-export script listed twenty-three names that
  were there before the cut (types beside a used component, constants only a spec reads), and each had to be read to
  see that none was the site's.
- Verify prints each step's time but no count, so the counts for the film came from three more commands.

**New lessons**

- **L164 Run verify once before the first edit**, into the scratchpad: its step list is the film's "before".
- **L165 Verify prints times, not counts**: `npx playwright test --list`, `npm test`, `dotnet test`,
  `npm run bundle:size`.
- **L166 Run the dead-export script before the cut too**, and delete only the names new in the second list.
- **L167 A removal that changes no screen films the screens anyway**, from the last film's `shots.ts`.

**Specs and tests deleted without a replacement**

- None. The marketing site had no behaviour spec, no unit test and no sweep; the seven components removed with it
  (`site-nav`, `site-link`, `site-footer`, `hero`, `band`, `film`, `features`) had no spec either. 146 behaviour
  specs (30 `@critical`), 1308 unit tests and 55 backend tests before and after; the initial bundle is 85.05 kB
  gzipped before and after.

**Left for later**

- `AGENTS.md` still names the `marketing` application in four places; ADR 0041 lists them. The dead-export script's
  twenty-three older names (L166) are not this slice's and were left.

### 28.5 Remove Home, Profile and the class library (2026-11-23)

**Applied from earlier**

- **L2 port 4310; L3 format first; L17 judge verify by its exit status — saved time:** verify passed the first time
  it ran, in 34 seconds.
- **L25 all-or-nothing scripted edits — saved time:** one batch failed its assertion on the third file of six and
  left that file and the ones after it untouched, so it was clear what was still to do.
- **L147 remove from the outside in — saved time:** `four-screens.spec.ts` first (seven failures, each for its
  reason), then the routes, the screens, the settings' readers, the libraries' exports.
- **L148 a moved spec keeps its assertion — saved time:** the library's unavailable state moved to Class Start at `/`
  with the same sentence and Try again; the header's Full screen specs moved from Home to the class.
- **L150 the film tools' Python — saved time. L154 look at a screenshot — no effect:** the class, Connect Bike, the
  class ride, Results and page not found at 1440 and 390 px, from the film's shots, needed no change.
- **L159 list the specs that only pass through a screen — saved time:** fifteen specs opened Home only to reach the
  app; one scripted rename moved them to the class at `/`. **L160 dead exports by script — saved time.**
- **L155, L157, L158 — not used.**

**What slowed it down**

- Settings was read all over the ride (the wake lock, the world's quality, music, saved worlds, full screen, ride
  numbers, the ride sound). Each reader needed a decision on what the default is; the ADR lists them.
- The page object for the header lost `brand`, `link()` and `current()`. Edits written before the rename no longer
  matched after it.
- A `git restore` of one file named the api barrel beside it and undid the barrel's edits.
- The chooser spec still expected the heart rate service as optional.

**New lessons**

- **L161 Rename with a script first, then read each spec for the members that left.**
- **L162 Search the specs for `optionalServices` when a Bluetooth service is removed.**
- **L163 `git restore` exactly one file; never a barrel beside it.**

**Specs and tests deleted without a replacement** (the behaviour they proved is gone; `four-screens.spec.ts` and
`no-ride-sound.spec.ts` prove what the rider sees now)

- Behaviour specs: `class-library`, `class-start-unknown`, `home-classes-door`, `profile-settings`, `settings`,
  `settings-world`, `settings-sound-display`, `settings-saved-worlds`, `device-check`, `diagnostics`, `packet-log`;
  `class-library-unavailable` (its sentence and Try again moved to `class-start.spec.ts`); the header's "marks its
  own item current" test (the phone test now proves one row with no navigation); the Dialogs tests of
  `screen-readers-and-motion` (Diagnostics was the only dialog); Profile's and "every class is open" tests of
  `no-account`; the library half of `always-solo`; and the Home, Class Library, Profile and Settings rows of the fit
  and theme tables. 210 specs became 146, and 39 `@critical` paths became 30.
- Changed, not weakened: `pair-a-bike` expects no optional service in the chooser's request (L2-012 AC1).
- Frontend unit tests: `radio-step`, `web-bluetooth-heart-rate-strap`, `heart-rate-measurement-decoder`,
  `heart-rate-source`, `heart-rate-stats`, `web-audio-ride-sound`, `ride-sound`, `bike-connection-history`,
  `diagnostics-facts`, `memory-packet-log`, `packet-log-summary`, `packet-frame`, `sent-log`, `device-check` (domain
  and world), `device-check-store`, `full-screen-on-start`, `world-quality`, `cache-storage-saved-worlds`,
  `saved-worlds-store`, `saved-worlds-view`, `local-ride-settings-store`, `class-door-view`, `home-greeting`,
  `bike-row`; the Keep awake off case of the wake lock, the Keep worlds off cases of the downloader and
  `world-load-view`, the stored-preference cases of `browser-display-preferences`, the heart rate cases of
  `bike-telemetry`, the packet case of `console-app-logger`, and the log cases of `resistance-controller` (one test
  of `last()` stays). 1564 tests became 1308.
- Backend tests: none. 55 stay.

**Left for a later slice**

- `@angular/cdk` is a dependency with no dialog to open; 28.8 removes it if no slice has used it.
- The class is still the stand-in `hiit-cardio-30` read from `GET /api/classes` (30.1), on Class Start (30.2).

### 28.4 Remove sign-in and progression (2026-11-23)

**Applied from earlier**

- **L2 port 4310; L3 format first; L17 judge verify by its exit status — saved time:** verify passed the first time
  it ran, in 42 seconds.
- **L25 all-or-nothing scripted edits — saved time:** every batch asserted each match across all its files before
  writing any; no file was left half edited.
- **L147 remove from the outside in — saved time:** `no-account.spec.ts` first (nine failures, each for its reason),
  then the screens, then the exports; the build named Diagnostics' count of waiting rides and the world's import of
  `RealPlace` from the map contract.
- **L148 a moved spec keeps its assertion — saved time:** the custom ride had carried six other proofs. The update
  that waits for a ride and the fit and tap sweeps moved to the class ride; Diagnostics' connected facts, the packet
  log and the dialog's focus moved to Profile's bike row after Home connects the bike; the share on target moved from
  the submitted ride to Results.
- **L150 the film tools' Python — saved time. L152 a cut ends at the next sibling — saved time:** every cut ran from
  one named opening to the next. **L153 list who else reads it — saved time:** the outbox's store was also read by
  Diagnostics. **L154 look at a screenshot — no effect:** Home, Profile, the Class Library and Results at 1440 px,
  from the film's shots, needed no change.
- **L155 compare with `main` in a worktree — not used:** 28.3's entry had `main`'s numbers.

**What slowed it down**

- The custom ride was the vehicle of specs for six features that stay. Finding where a rider still reaches each
  (Diagnostics now opens only from a paired bike's row) took longer than the removal.
- `openResults` wrote the navigation state right after `goto('/')`. With the sign-in guard gone the router finished
  its first navigation later than the write and replaced it, so Results went Home in two specs.
- The long-ride spec had counted the submitted speed samples. Nothing is submitted, and the fake bike's cadence times
  out, so the output cannot stand in for the count: the spec now proves the ride ends on Results at 3:00:00, and the
  recorder's unit test proves it holds three numbers.

**New lessons**

- **L157 Give the backend's removal to a second agent** that touches only `backend/` and `docs/deployment.md` and runs
  only `dotnet`, while the frontend is cut; run verify once it reports. It asked for one thing back: the JSON fields
  it removed.
- **L158 A fixture that writes `history.state` waits for the first screen** (`page.locator('main').waitFor`) before
  `history.replaceState`: the router's own first navigation otherwise writes over it.
- **L159 Before removing a screen, list the specs that only pass through it:** `grep -l` its fixture and page object
  across `e2e/`, and decide where each proof moves before deleting anything.
- **L160 List a library's dead exports with a script, not by eye:** for each name `public-api.ts` exports, search
  every `.ts` under `projects/` but its own file, its spec and the barrel; delete what nothing names and run it again,
  since each deletion frees more.

**Specs and tests deleted without a replacement** (the behaviour they proved is gone; `no-account.spec.ts` proves
what the rider sees now)

- Behaviour specs: `sign-in`, `stay-signed-in`, `account`, `display-name`, `rider-level`, `streak`, `class-tiers`,
  `record-a-ride` (its share on target moved to `results.spec.ts`), `ride-outbox`, `results-earned`,
  `profile-headline`, `feedback`, the thirteen `custom-ride-*` and `custom-workout-*` specs; the locked-class tests of
  `class-library` and `class-start-locked` (now `class-start-unknown`); Diagnostics with no bike picked (no screen
  opens it now; its unit test stays) and a ride's last command in Diagnostics; the custom ride's step announcement;
  and the sign-in, custom workout and custom ride rows of the fit, tap, Tab and reduced-motion tables. 322 specs
  became 210, and 47 `@critical` paths became 39.
- Frontend unit tests: `display-name`, `email-address`, `sign-in-message`, `sign-in-store`, `current-rider-store`,
  `display-name-store`, `account-store`, `level-view`, `profile-meta`, `rider-progress-store`, `feedback-store`,
  `ride-feedback-context`, `device-ride-outbox`, `custom-plan`, `custom-ride`, `custom-workout`,
  `restore-custom-workout`, `video-link`, `power-trace`, `ride-trace-geometry`, `ride-totals`, `energy-model`; the
  custom ride's cases of `step-announcement`, the named and new-rider cases of `home-greeting`, the level cases of
  `class-door-view`, the XP cases of `results-view`, the waiting-rides cases of `diagnostics-facts`, and the ride id,
  speed, distance and time zone cases of `ride-recorder`. 1833 tests became 1564.
- Backend tests: `AccountErasureTests`, `AccountTests`, `AuthenticationTests`, `SessionTests`, `SameOriginTests`,
  `SignInCodeTests`, `SignInCodeRulesTests`, `EmailAddressTests`, `DisplayNameTests`, `DisplayNameRuleTests`,
  `ClassTierTests`, `ClassTierRulesTests`, `LevelTableTests`, `XpTests`, `XpCalculatorTests`, `StreakTests`,
  `StreakRuleTests`, `ProgressTests`, `NextRideTests`, `RideTests`, `RideLimitTests`, `RideTotalsTests`,
  `RidePlausibilityRuleTests`, `ConcurrentRideTests`, `MapStandingTests`, `MapUnlockTests`, `StarRulesTests`,
  `StarsAndBestTests`, `UnlockRulesTests`, `UnlocksTests`, `CustomWorkoutTests`, `WorkoutPlanRulesTests`,
  `FeedbackTests`, `FeedbackTelemetryTests`, and the unlock-seen row of `InputValidationTests`. 382 tests became 55.

**Left for a later slice**

- Heart rate (`HEART_RATE_STRAP`, the strap, its decoder, `HeartRateSource`, `HeartRateStats`), which only the custom
  ride showed: 28.5, as planned. Profile's `SettingRow` still draws the icons of the rows that left: 28.5, with Profile.
- The empty `AppDbContext`, SQL Server and `/health/ready`: 28.8, with the backend.

### 28.3 Remove group classes and live races (2026-11-22)

**Applied from earlier**

- **L2 port 4310; L3 format first; L17 judge verify by its exit status — saved time:** verify passed the first time
  it ran, in 60 seconds.
- **L25 all-or-nothing scripted edits — saved time, and made it worse four times:** every edit asserted one match, but
  a helper that cut "from this text to the next `}`" stopped inside the first block of what it removed and left
  `http-classes-api.ts`, `cached-classes-api.ts`, `harness.spec.ts`, `app-calls.ts` and a unit spec unbalanced (L152).
  The compiler named each within a minute.
- **L147 remove from the outside in — saved time:** the new spec first, then the screens, then the exports; the build
  and the unit tests named `RideClock.start(at)` and the ticker's late-rider test, which only the hub had used.
- **L148 a moved spec keeps its assertion — did not apply:** every deleted spec proved group or hub behaviour only.
- **L150 the film tools' Python — saved time.**
- **L145 stash to build the previous version — not used:** a detached worktree in the scratchpad gave `main`'s
  numbers without a stash (L155).

**What slowed it down**

- The backend's map catalogue could not go as the prompt listed it: recording a ride and answering progress still read
  `maps.json` for a map's stars and unlocks. Its endpoints went; the file goes with progression in 28.4 (ADR 0038).
- Class Start's Start button had been laid out by the ride choice. With the choice gone it fell to the foot of a tall
  column, below the fold at 1440 px, and only the film's first screenshot showed it.
- `AGENTS.md` still names SignalR and hub tests in five rules. An agent may not change it, so ADR 0038 records it.

**New lessons**

- **L152 A scripted cut ends at the next sibling's opening text**, never at the first `}`.
- **L153 List who else reads a removed feature's data before deleting it.** Remove the endpoints now and the data
  with its last reader, and write the split in the ADR.
- **L154 Look at a screenshot after removing a component that owned layout.** No behaviour spec fails when a button
  moves below the fold.
- **L155 Compare with `main` in a detached worktree in the scratchpad**, with `frontend/node_modules` linked in:
  `main` built there gave 89.10 kB, 347 specs and 536 backend tests. It replaces L145's stash.
- **L156 Under a paused clock, step it inside the poll** when waiting for what a dynamic import brings (the film's
  ride shot waited for the video player).

**Specs and tests deleted without a replacement** (the behaviour they proved is gone; `always-solo.spec.ts` proves
what the rider sees now)

- Behaviour specs: `class-library-group`, `class-start-group`, `class-world-group`, `group-class-board`,
  `group-class-join`, `group-class-start`, `ride-hub`, `lost-service`, `offline-choices`, and the two ride hub tests
  of `harness.spec.ts`. 347 specs became 322, and 55 `@critical` paths became 47.
- Frontend unit tests: `clock-offset`, `join-class-session`, `ride-hub-retry-policy`, `live-session-store`,
  `group-chip`, `group-session-view`, `group-board-view`, `multiplayer-availability`, `standings` (`ordinal`),
  `browser-network-status`, and one test each of `ride-clock` (a start in the past), `ride-ticker` (a late rider) and
  `world-load-view` (waiting for the group). 1910 tests became 1833.
- Backend tests: `BotPaceModelTests`, `GroupClassSessionTests`, `GroupSessionJoinTests`, `GroupSessionScheduleTests`,
  `GroupSessionStandingsTests`, `GroupSessionsTests`, `LostServiceTests`, `MapCatalogueTests`,
  `ProgressRateGateTests`, `ProgressRateTests`, `RaceDnfTests`, `RaceLobbyTests`, `RaceResultTests`,
  `RaceSessionTests`, `RaceStandingsTests`, `RideHubTests`, `VirtualSpeedModelTests`; the hub cases of
  `InputValidationTests` and `SameOriginTests`, the `/hubs/unknown` row of `HostingTests`, and the sessions and maps
  rows of `InputValidationTests` and `AnonymousEndpointsTests`. 536 tests became 382.

**Left for a later slice**

- `maps.json`, `IMapCatalogue`, map progress, stars and unlocks, and the race kind of a recorded ride, in `backend/`
  and in `api`'s ride and progress contracts: 28.4.
- Home's teaser button still reads "Ride alone": 28.5 removes Home.
- The films of earlier slices (6.3, 14.1 and others) import page-object members and the `hub` fixture that are gone;
  their `shots.ts` no longer run. They are history and are not rebuilt.
- `docs/design-system/` still lists `--classes-board-width` and the group board; the token stays in `tokens.css`.

### 28.1 Decide the backend (2026-11-22)

**Applied from earlier**

- **L149 the specs stand — saved time:** L2-149, L2-131, L2-132, L2-168 and L2-135 had already chosen static files
  and a record on the device, so the ADR records a decision rather than making one.
- **L150 the film tools' Python; L7 one contact sheet before the encode — saved time.**

**What slowed it down**

- Nothing: a decision, its docs and a film.

**New lessons**

- **L151 A decision slice's film reuses the last film's frame.** Copy the previous folder's `slides.html`,
  `narration.json` and `film.js`, keep the `hook`, `widths` and `close` scenes, and write the middle as cards and
  lists in the ADR's words; shots are one screen at four widths.

### 28.2 Remove races (2026-11-22)

The first slice of Telo Ride 1, built on Telo Ride's code as carried over from wattzup at `263d0210f`.

**Applied from earlier**

- **L2 port 4310 — saved time:** a `serve-dist` of another checkout held 4300 from the first verify on.
- **L3 format first; L17 judge verify by its exit status — saved time.**
- **L25 all-or-nothing scripted edits — saved time:** every multi-file edit asserted one match per pattern.
- **L1 own worktree — did not apply:** the checkout was clean and no other session works in `ride-one`.

**What slowed it down**

- The code as carried over was red: eight race-world specs failed here and two `@critical` ones in wattzup's own CI,
  because every world is now drawn by `CourseRenderer`, which reports no build progress and no quality level.
- The race was tangled into Home, Results, the header, the hub client and the progress contracts, so the cut had to
  stop at a line: races now, the hub in 28.3, progression in 28.4, the backend after 28.1, the other courses in 30.1.
- `docs/detailed-journeys.md` predates riding in Ibiza and said to remove the World with the races.

**New lessons**

- **L146 Check the source's CI before carrying code over.** `gh run list --branch <branch>` on the source would have
  shown the red `@critical` specs before the copy. Carry over from a green commit, or plan the fix with the copy.
- **L147 Remove a feature from the outside in.** Write the spec that its addresses are page not found, delete its
  routes and screens, build, then delete each library export nothing uses any more and build again, until none is
  left. A script over the `public-api.ts` files finds them; the compiler names what a deletion broke.
- **L148 A test moved off a removed feature keeps its assertion.** Race specs that proved something a class also does
  (the outbox, Results, ride sound, the app cache) were rewritten onto a class ride with `startClassRideInWorld`
  (`e2e/fixtures/class-ride.ts`); four whose behaviour the course renderer no longer has were deleted and are named
  below.
- **L149 Where `detailed-journeys.md` and `docs/specs/` disagree, the specs stand** (the owner, 2026-11-22): build to
  the specs and correct the slice's row in the same change.
- **L150 The film tools' Python is not in this checkout.** Use wattzup's:
  `KOKORO_DIR=$PWD/.cache/kokoro ../wattzup/.cache/video-venv/bin/python tools/video-audio/film_audio.py <folder>`, or
  make `.cache/video-venv` once as `docs/videos/README.md` says.

**Left for a later slice**

- World loading's steps "N programs for WebGL 2" and "Holding N fps at Low", and the world opening at the device
  check's level (Telo Ride's L2-152, L2-155, L2-159, L2-162, none of them in Telo Ride 1's L2): `CourseRenderer` does
  none of it, their four specs were deleted, and the screens still show the steps. L2-175 says riding in Ibiza has no
  loading screen, so the slice that builds it removes World loading and the device check or makes them true.
- A new rider's greeting read "Welcome, {name}. Your first race opens a new map."; it is "Welcome, {name}." until
  28.5 removes Home.

### 14.1 Connect to the ride hub (2026-11-22)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L3 format first — saved time.**
- **L41 spec each step first — saved time:** the hub's `ServerTime` test failed on "Method does not exist", the two
  group-ride specs on no `ServerTime` call, and the retry policy's, offset's and store's unit specs on stubs.
- **L5 read the initial chunk — saved time:** it caught SignalR's `require` shim adding 0.73 kB to main (L142).
- **L135 page-scoped services — saved time:** the hub client is bound on the class ride's route and
  `LiveSessionStore` on its page, so neither reaches main and the store goes with the ride.
- **L97 take old strings after a format — no effect:** every edit script this slice matched files read after their
  last format.
- **L121 film rules first; L34 render every diagram — saved time:** three diagrams re-rendered with exit status 0.

**What slowed it down**

- Main grew by 0.73 kB with identical inputs; finding the esbuild `require` shim took a stats comparison (L142), and
  the first attempt at building the old version never stashed (L145).
- The film's shots waited for `ServerTime` on a paused clock, where SignalR does not finish connecting (L143).
- The store's reconnect test first polled with `vi.waitFor` (L144).

**New lessons:** L142, L143, L144, L145.

### 13.3 Show the profile (2026-11-22)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L3 format first — saved time.**
- **L41 spec each step first — saved time:** the backend's two acceptance tests, then the headline spec (3 tests,
  with `streak.spec.ts`'s line) and the settings spec (2 tests) failed on the old Profile, and the line's, the XP
  bar name's and the bike row's unit specs on stubs.
- **L137 answer new fields by default — saved time:** `rideCount` and `distanceKm` went into the shared fixtures'
  progress, so no spec that passes through Profile or the header failed for them.
- **L135 page-scoped services; L5 read the initial chunk — saved time:** Profile injects only tokens the app already
  binds, and main stayed at 277.38 kB.
- **L97 take old strings after a format — made it worse once:** an edit script matched the `bikeRow` stub as written,
  but prettier had reflowed it; the assert stopped it before it wrote anything, and the file was rewritten whole.
- **L121 film rules first; L34 render every diagram — saved time:** two diagrams re-rendered with exit status 0.

**What slowed it down**

- The settings spec waited on Profile to connect the remembered bike, which only Home does (L140).
- The design's `settingRows()`, `SettingKind` and `choose(kind)` did not fit rows that are links and buttons; only the
  bike row varies (L141).
- The settings scene's close-up first cut off the third row; the crop was widened after rendering the frame.

**New lessons:** L140, L141.

### 13.2 Home next ride (2026-11-22)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L3 format first — saved time.**
- **L41 spec each step first — saved time:** the backend's five acceptance tests and seven rule rows, then each of the
  four Home specs (15 tests) failed on an empty Home before its step, and each helper's unit spec on a stub.
- **L5 read the initial chunk — saved time:** it caught the 0.26 kB a Home routes file added to main (L135).
- **L127 await fixture calls; L128 the richest mock's fixtures — saved time:** the mid rider, veteran and the new
  `docklandsUnseenProgress`, `levelGoalProgress` and `allOpenProgress` carry the mocks' maps, stars and bests.
- **L129 scroll a row into the picture — did not apply:** `detail()` scrolls each door into view itself.
- **L121 film rules first; L34 render every diagram — saved time:** five diagrams re-rendered with exit status 0.

**What slowed it down**

- Home reads two catalogues, so every spec that passes through Home needed `/api/maps` and `/api/classes` answered
  (L137).
- The e2e clock and the browser disagreed on the time zone (L136), and two spans lost the space between them (L138).
- The card first parsed "Reach rider level 10" for its number; the catalogue now serves `unlockLevel` (L139).
- The design's single `HomeView` became one signal per part, each from its own helper; the design and its class
  diagram were redrawn at the end, once the shape was settled.

**New lessons:** L135, L136, L137, L138, L139.

### 13.1 App header (2026-11-22)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L3 format first — saved time.**
- **L41 spec each step first — saved time:** the two Full screen specs failed on a missing button, and three of
  `BrowserFullscreen`'s five unit cases on a stub. The refusal and teardown cases, the no-API spec and the phone layout
  (built by earlier slices) passed from the start and guard what follows.
- **L127 await fixture calls — saved time:** `await bluetooth.remember(...)` in the spec's `beforeEach`.
- **L128 the richest mock's fixtures — saved time:** the film showed a header with no streak, and the Home mocks give
  the mid rider 4 days and the veteran 21; the fixtures now carry both.
- **L121 film rules first; L34 render every diagram — saved time:** eight diagrams re-rendered with exit status 0.

**What slowed it down**

- Full screen belongs to slice 24.2 by its design and to 13.1 by its goal; 13.1 puts it in the app header, and 24.2
  carries it to the other page headers.
- An output named `toggle` (L132), a test DOM without the Fullscreen API (L133), and no mock of the in-full-screen state
  (L134).
- Home's body is still empty (slice 13.2), so the widths scene grows Map Select.

**New lessons:** L132, L133, L134.

### 12.2 Open class tiers (2026-11-22)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L3 format first — saved time.**
- **L41 spec each step first — saved time:** the backend's 20 new failures (18 levels that are not tiers, the listing
  and the 404) and the two specs' (a level-5 card still a button) were seen before the code.
- **L128 the richest mock's fixtures — saved time:** 12.1's mid rider and veteran showed the tiers opening at levels 7
  and 18 with no new fixture.
- **L129 scroll a row into the picture — saved time:** the film's shelves are scrolled into view by their title.
- **L121 film rules first; L34 render every diagram — saved time:** five diagrams re-rendered with exit status 0.

**What slowed it down**

- The design had the backend mark each class open for the rider (`isOpen`, a `ClassDefinitionValidator`); the code
  keeps the catalogue the same for every rider so it can stay on the device, and opens a class against the backend's
  level. The design was brought in line before the tests.

**New lessons:** L130, L131.

### 12.1 Earn stars and unlock maps (2026-11-22)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L3 format first — saved time.**
- **L41 spec each step first — saved time:** the backend's 11 new tests failed on an empty answer and a stub rule, the
  three specs on the stand-in's maps (one, after L127, on landing on Map Select), and `formatBest`'s six cases on a stub.
- **L125 compare main's size — saved time:** `shareReplay` grew main by 1.56 kB; a cached promise shares the one
  request at no cost.
- **L126 the guard, not the href — saved time:** 11.3's open question is closed by this slice's spec clicking through
  the unlock card to Race Setup.
- **L121 film rules first — saved time.**
- **L34 render every diagram — saved time:** four diagrams re-rendered with exit status 0.

**What slowed it down**

- The design named types the code never had (`UnlockGoal` subtypes, a `NextUnlock` value object, `Award`); it was
  brought in line with slices 11.2 and 11.3 first.
- Adding the maps to the header's `ProgressDto` broke unit specs that build it; the client reads
  `ProgressDto & MapProgressDto` instead.
- An unawaited fixture call (L127), a best-time format the stand-in hid (L128) and a film shot that would not scroll
  (L129).

**New lessons:** L127, L128, L129.

### 11.3 Celebrate an unlock (2026-11-22)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L3 format first — saved time:** verify passed first time.
- **L41 spec each step first — saved time:** the 13 rule rows and two acceptance tests failed on a stub rule, the two
  card specs on a missing card and the three helper cases on compiling, before the code.
- **L121 check the film rules first — saved time:** the widths scene and XS, M, L and XL shots were planned from the
  start.
- **L122 restate, don't delete — saved time:** the two tests comparing the whole view now expect `unlock: null`.
- **L54 and L5 read "Initial total" — saved time:** it caught `rxResource` growing main by 6.75 kB (L125).
- **L34 render every diagram — saved time:** the three changed diagrams rendered with exit status 0.
- **L115 assert before writing — saved time:** a blank line in the design stopped one script, which wrote nothing.

**What slowed it down**

- Reading the catalogue with `rxResource`, then `toObservable`, grew the main chunk; an `effect` kept it at 277.36 kB
  (L125).
- The link to Race Setup bounced to Map Select through the guard's stand-in progress; the spec asserts the link, and the
  gap is in the design's open questions until 12.1 (L126).
- The film's entrance frames came out finished three times before the recorder's reduced motion was found (L124).

**New lessons:** L124, L125, L126.

### 11.2 XP, stars and personal best (2026-11-22)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L3 format first — saved time:** each verify ran clean but for one type
  error (L123).
- **L41 spec each step first — saved time:** the backend's 15 new tests failed on a missing `stars` and on stubs, the
  seven Results specs on missing panels, and the outbox's seven unit tests on a stub, before the code.
- **L110 check the plan against the requirement — saved time:** stars are computed in slice 12.1's design; the slice
  built that design's `MapProgress` and `StarRules` and left the unlocks to 12.1, instead of faking stars.
- **L119 a test written after its code — saved time:** putting the old `resultsView()` back showed the new cases fail
  (on compiling, the signature having changed).
- **L120 step a paused clock — saved time:** the critical spec's answer, released after Results opened on the race's
  paused clock, rendered once the clock was stepped.
- **L115 assert before writing — saved time:** two edit scripts stopped on text Prettier had wrapped and wrote nothing.
- **L116 absolute paths — made it worse once:** a relative `cd ../..` from `domain/src/storage` missed `public-api.ts`.
- **L114 measure a crop in CSS pixels — partly:** the first panel crops started on the panel's edge and cut its text;
  12 px of margin fixed them.
- **L54 and L5 read "Initial total" — saved time:** it stayed 300.17 kB; Results grew to a 7.6 kB lazy chunk.

**What slowed it down**

- 11.1's film had dropped the four widths the film rules ask for, found while reading this prompt; it was redone first
  (L121).
- The ride-claims test asserted the answer had no `stars`; it now asserts the backend's own stars (L122).
- In a short earned column the actions touched the stars panel; the design system and the page now keep 32 px.

**New lessons:** L121, L122, L123.

### 11.1 Results screen (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L3 format first — saved time:** the first full verify passed.
- **L41 spec each step first — saved time:** the five Results specs failed on a missing lead and an unbuilt redirect,
  and `resultsView()` and `finalStandings()` on stubs, before the code.
- **L101 check the unit count — saved time:** it rose from 1311 to 1318.
- **L110 check the plan against the requirement — saved time:** the plan's "time, power and distance summary" is
  L2-073, L2-078 and L2-079: place, standings, a class's kJ and share on target, and the actions; the design was aligned
  to those, with the outbox, personal best and group class left to their slices.
- **L111 a test green before the code is suspect — saved time:** it caught the preselection test, written after the
  store change, and led to L119.
- **L114 measure a crop in CSS pixels — saved time:** the result, top-three and actions crops were right first time.
- **L115 assert before writing; L116 absolute paths — saved time:** a progress script stopped on an ambiguous row and
  wrote nothing; every command used absolute paths.
- **L54 and L5 read "Initial total" — saved time:** it stayed 300.17 kB; Results is a 6.5 kB lazy chunk.

**What slowed it down**

- Three older specs waited for Page not found at `/results` and had to move to the Results page object (L118).
- The Race Setup check after "Race it again" ran on the paused clock before the page loaded, and named a pack "Medium"
  where the radio says "medium" (L120).
- The first film data left the pacers behind the rider unshifted, so one shared the rider's time; the mocks' times
  replaced it.

**New lessons:** L118, L119, L120.

### 10.4 Keep a streak (2026-11-22)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L3 format first — saved time:** the first full verify passed.
- **L9 backend fixtures — saved time:** `StreakTests` reused `SignInApi` and moved its `FakeTimeProvider` across
  midnight instead of sleeping.
- **L41 spec each step first — saved time:** 23 backend tests failed on missing streak lines and stubs, the streak spec
  on a missing flame and meta line, and `profileMeta` on a stub, before the code.
- **L101 check the unit count — saved time:** it rose from 1307 to 1311.
- **L103 stage writes, then write — made it worse once:** a script that rewrote the mocks wrote its first files before
  an assertion failed, and the commit on the next line took them alone (L115).
- **L110 check the plan against the requirement — saved time:** 10.4's "shown on Home, Profile and results" matched
  L2-042 AC4; Results waits for journey 11.
- **L111 a test green before the code is suspect — saved time:** every new streak test failed first, for the reason
  named.
- **L112 a new default can silence an example — did not apply:** the progress answer already existed; only the mid
  rider's fixture gained its 4-day streak.
- **L114 measure a crop on the shot's scale — saved time:** both crops were right first time from CSS pixels.
- **L54 and L5 read "Initial total" — saved time:** it stayed 300.17 kB.

**What slowed it down**

- The streak, 0 until this slice, made every first ride earn "1-day streak" +10, so 10.2's and 10.3's expected totals
  moved; they changed in the same commit as the rule.
- A `cd ../..` from a component folder landed one level short and the edit script found no files (L116).
- The analysers refused a stub (CA1822) and culture-sensitive parsing in a test (CA1305) (L117).

**New lessons**

- **L115 Chain the commit to the edit script, and write nothing before the last assertion.**
- **L116 Use absolute paths in a compound command.**
- **L117 Test code answers to the analysers too.**

### 10.3 Rider levels (2026-11-22)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L3 format first — saved time:** the backend and the level spec ran
  first time.
- **L9 backend fixtures — saved time:** `ProgressTests` reused `SignInApi` and set a rider's XP through
  `IAppDbContext`.
- **L34 render every diagram — saved time:** the three header diagrams the contract rename touched rendered with exit 0.
- **L41 spec each step first — saved time:** the progress tests failed on 404 and the header spec on a missing link
  before the code; `toLevelView` and the store failed on stubs.
- **L101 check the unit count — saved time:** it rose from 1300 to 1307.
- **L103 stage writes, then write — saved time:** no script wrote half its edits.
- **L110 check the plan against the requirement — saved time:** 10.3's line matched L2-038 and L2-032, but the
  requirement left 27 thresholds open, which I settled within the mocks' riders and recorded as provisional.
- **L54 and L5 read "Initial total" — saved time:** it rose 0.05 kB, the store and its tokens on the lazy route.
- **L7 contact sheet before the encode — saved time:** it caught a Profile crop on Settings, twice (L114).

**What slowed it down**

- The "no level link" spec passed before the code, because a plain object answer is a 200 body (L111).
- Answering `GET /api/progress` by default turned the harness spec's "unanswered request" example green (L112).
- angular-eslint refused the empty level `<a>`; its name moved from the component's host to the app's template (L113).

**New lessons**

- **L111 A test green before the code is suspect.**
- **L112 A new default answer can silence a harness example.**
- **L113 Name an empty link where the template writes it.**
- **L114 Measure a crop on the shot's own scale.**

### 10.2 Earn XP (2026-11-22)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L3 format first — saved time:** the first full verify passed.
- **L9 backend fixtures — saved time:** `XpTests` reused `SignInApi`, and the ride bodies moved into `RideBodies` for
  both ride test classes.
- **L41 spec each step first — saved time:** the XP tests failed on an answer with no lines, and the share spec on a
  ride with no share, before the code.
- **L108 assert the exact keys — saved time:** the spec listing a ride's keys failed until `onTargetShare` joined it,
  which proved the new fact is sent and nothing else.
- **L101 check the unit count — saved time:** it rose from 1298 to 1300, the recorder's two new tests.
- **L103 stage writes, then write — saved time:** two edit scripts stopped on an old string that did not match, and
  wrote nothing.
- **L97 old text after Prettier — made it worse once:** the class store's call had been wrapped by Prettier since I
  wrote it; the script stopped (L103) and I took the text from the file.
- **L54 and L5 read "Initial total" — saved time:** it stayed 300.12 kB.
- **L7 contact sheet before the encode — saved time:** it found a crop of the resistance card where power was meant,
  and a headline that broke mid-number.
- **L105, L106, L107 — did not apply:** no new fault path or type name.

**What slowed it down**

- The plan's line for 10.2 said XP comes from output and time, which L2-037 does not say (L110).
- The migration gave existing rides an empty string for their XP lines, which does not read as JSON (L109).

**New lessons**

- **L109 Give a new JSON column a default that reads back.**
- **L110 Check a slice's line in the plan against its requirement.**

### 10.1 Record a ride (2026-11-22)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L3 format first — saved time:** the first full verify passed.
- **L9 backend fixtures — saved time:** `RideTests` reused `SignInApi`; `ConcurrentRideApi` added only the database it
  needed on top of it.
- **L41 spec each step first — saved time:** the backend tests failed with 404, the specs on no ride sent, and the
  recorder spec on a missing module, each before the code; the concurrency test was also seen failing with its catch
  turned off (L105, L106).
- **L96 a fixture default — saved time:** the shared fixture now records every finished ride, so no existing spec that
  finishes a race or class had to answer `POST /api/rides`.
- **L101 check the unit count — saved time:** it rose from 1291 to 1298, the recorder's seven tests.
- **L103 stage writes, then write — saved time:** every edit script asserted all its old strings before writing.
- **L97 old text after Prettier; L100 fix only the slice's files — saved time:** nothing outside the slice changed.
- **L54 and L5 read "Initial total" — saved time:** the client and the recorder load with the race and the class, and
  the initial total stayed 300.12 kB.
- **L7 contact sheet before the encode — saved time:** the shots and the scenes needed no second take.
- **L25, L98, L99, L102, L104 — did not apply:** no budget, form, hosted service or dialog changed.

**What slowed it down**

- The concurrency test passed with the catch turned off, twice for different reasons: EF Core InMemory does not raise
  SQL Server's `DbUpdateException` for a duplicate key (L105), and `Environment.TickCount < 0`, meant as always false,
  is true after 25 days of uptime (L106).
- An entity named `Ride` does not compile in `Telo.Ride.*`: the name finds the namespace first (L107).
- A spec's pattern for XP keys matched `maxPowerWatts` (L108).

**New lessons**

- **L105 Inject the database's own fault through `IAppDbContext`; EF Core InMemory does not raise it.**
- **L106 To see a test fail without a branch, guard it with a condition that is always false.**
- **L107 Do not name a backend type `Ride`.**
- **L108 Assert the exact keys a body carries, not a pattern over them.**

### 9.4 Sign out and delete account (2026-11-22)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L3 format first — saved time:** the first full verify passed.
- **L9 backend fixtures — saved time:** `AccountTests` reused `SignInApi` and its mailbox, and replayed a device's
  session cookie by hand to prove the backend refuses it after sign-out, not only that the browser dropped it.
- **L94 the shared clock — saved time, and led to L102:** the daily erasure service ticks on the clock every test
  advances, so it runs only in its own test host.
- **L41 spec each step first — saved time:** the backend tests failed with 404 and the six specs on missing rows,
  each before the code.
- **L96 a fixture default — saved time:** the shared fixture's signed-in rider opened Profile with no setup.
- **L97 old text after Prettier — saved time:** every edit took its old text from the files as they were.
- **L100 fix only the slice's files — saved time:** only Prettier ran over the tree; nothing outside the slice changed.
- **L54 and L5 read "Initial total" — saved time:** the account's store and sign-in's client went into a lazy
  `profile.routes.ts`, and the initial total fell from 300.31 kB to 300.12 kB.
- **L7 contact sheet before the encode — saved time:** it found a hover colour left on a clicked row, a close-up that
  cut off the message it was about, and a five-line headline.
- **L25 all-or-nothing edits — made it worse once:** a mock script ran `open(f, 'w').write(add_rows(f))`, which
  empties the file before `add_rows` reads it; the assert failed on the empty text and the file was restored from
  git (L103).
- **L98, L99 — did not apply:** the budget held, and the delete form takes no refusal.

**What slowed it down**

- The new store spec did not raise the unit count: `ng test ride` had never run the app's own specs (L101).
- The design's open points (the message, the case of "delete", the erasure schedule, an anti-forgery header, the
  outbox) each needed a decision before the mocks could be drawn.

**New lessons**

- **L101 After adding a unit spec, check the unit count rose by its tests.**
- **L102 Run a hosted service that ticks on the shared clock only in a test host of its own.**
- **L103 Stage a script's writes in memory and write them all at the end.**
- **L104 Close a CDK Dialog yourself before a router navigation.**

### 9.3 Choose a display name (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L3 format first — saved time.**
- **L9 backend fixtures — saved time:** `DisplayNameTests` reused `SignInApi`, signing in through the code and its
  fake mailbox, so each test held a real session cookie.
- **L41 spec each step first — saved time:** the backend tests failed with 404 and the nine specs on a missing
  screen or field, each before the code.
- **L96 a fixture default for a guard — saved time:** the shared fixture's rider already had a name, so the new
  check in the guard left all 137 earlier specs green; only 9.2's spec, which answered a new account, needed one.
- **L54 and L5 read "Initial total" — saved time, after a detour:** the build failed the 300 kB error budget and
  then wrote no stats.
- **L25 all-or-nothing edits — saved time twice:** a design edit keyed on the wrong text, and a script with a stray
  line, both stopped before writing anything.
- **L97 old text after Prettier — saved time:** every edit after the first format took its old text from the files.
- **L7 contact sheet before the encode — saved time:** it found the backend terminal drawing `<b>Sam</b>` as bold.
  It also led to a needless probe of a dialog that was in fact centred.
- **Every other lesson — did not apply:** no world, no race clock.

**What slowed it down**

- The CDK Dialog moved 7.7 kB of Angular's core and RxJS into the shared initial chunk. Over the error budget the
  build writes no stats, so finding it took a throwaway budget and two builds to compare.
- The form first checked the rule itself with `isDisplayName` from `api`; lint allows `components` types only, so
  the check moved to the store, and the form learned of refusals through a count.
- `eslint --fix` over `e2e/` rewrote a fixture the slice never touched, and it reached the commit.

**New lessons**

- **L98 When the build fails its bundle budget, raise the error for one throwaway build and diff `main`'s inputs.**
- **L99 Pass a refusal to a presentation component as a count, and keep the rule in the store.**
- **L100 Run `eslint --fix` on the files the slice changed, not on a whole folder.**

### 9.2 Verify and stay signed in (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L3 format first — saved time:** the first full verify passed.
- **L9 backend fixtures — saved time:** `SessionTests` reused `SignInApi` and its fake mailbox, and drove a real
  cookie through an HTTPS client with `HandleCookies`, so the session's 365 days were proved by moving the
  `FakeTimeProvider`, never by waiting.
- **L94 move the shared clock past a window — saved time:** each session test starts by moving the clock past the
  hour, so the 9.1 limits never refused a code another test had asked for.
- **L41 spec each step first — saved time:** the backend tests failed with 401 and the nine specs with the wrong URL
  or a missing field, each before the code.
- **L54 and L5 read "Initial total" — saved time:** the build's warning showed the guard had brought `HttpClient`
  into the initial chunk (288.47 kB to 292.60 kB); the budget rose to 296 kB with its reason in the design.
- **L25 all-or-nothing edits — made it worse twice:** two edit scripts asserted file by file rather than across
  files, so files earlier in the script were written before a later assert failed.
- **L7 contact sheet before the encode — saved time:** it found the guard scene's headline touching a browser and
  its URL line wrapping.
- **Every other lesson — did not apply:** no world, no race clock, no new dependency.

**What slowed it down**

- Edit scripts keyed on text as it was before Prettier rewrapped it (a providers array split over lines, a long
  import list) missed, twice.
- A guard on every screen could have broken every existing spec; giving the shared fixture a signed-in default kept
  all 128 green unchanged.

**New lessons**

- **L96 Gate every screen behind a default the shared fixture answers.**
- **L97 Take an edit's old text from the file after Prettier, not from memory.**

### 9.1 Request an email code (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310 — saved time.**
- **L3 format first; L17 verify by exit status — saved time:** `dotnet format` fixed the one import order before
  the first verify, which passed at once.
- **L25 all-or-nothing edits — saved time, and made it worse once without it:** every asserted edit landed, but the
  one edit that replaced a computed span (from a bullet to the next blank line) took the following bullet with it
  and had to be put back.
- **L34 render every diagram — saved time:** the class and send-code diagrams re-rendered with exit 0.
- **L41 spec each step first — saved time:** the backend tests failed with 401 (no endpoint, so the fallback policy
  refused) and the seven sign-in specs with Page not found, each before the code.
- **L36 draft during the encode — saved time:** the film's README, the transcript and this entry were written while
  the film encoded.
- **Every other lesson — did not apply:** no world, no race clock, no new npm dependency.

**What slowed it down**

- The per-address limit test sent `Busy@EXAMPLE.com` to prove normalisation, but only the domain is lower-cased
  (L2-001 AC6), so it was another address and the sixth code was accepted.
- One backend fixture serves every test in its class, in any order, with one clock: a window counted from stored
  rows (the 20 codes per network) carried from one test into the next until each test moved the clock past the hour.
- Python refuses a backslash inside an f-string expression, so the first mock generator failed before writing.

**New lessons**

- **L94 Move a shared fixture's clock past a counted window at the start of each test.**
- **L95 Test a normalisation rule with the exact words of its requirement.**

### 8.7 Real-world scenery (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L13 no linked `node_modules`; L2 port 4310 — saved time.**
- **L3 format first; L17 verify by exit status; L25 all-or-nothing edits; L34 render every diagram — saved time.**
- **L41 spec each step first — saved time:** the catalogue test, the panel spec, the three streaming specs and the
  CSP test each failed for the expected reason before the code.
- **L84 `toPass` has no timeout — made it worse once:** the three failing-first streaming specs ran 1.5 minutes
  each to the test timeout; a `--timeout 120000` run bounded them.
- **L88 count a world spec's frames; L89 keep the bar's width — saved time:** every scenery spec pins Low at the
  default viewport, 3 to 36 seconds each.
- **L91 step the clock around pictures — saved time:** every shot wrapped its pictures in `still()` and one size was
  recorded with `-g` first, which caught a fixture-destructuring error in seconds.
- **L36 draft during the recording; L6, L7, L10, L32 film — saved time.**
- **Every other lesson — did not apply.**

**What slowed it down**

- Reverting `package.json` to commit the docs first let the next verify's install drop `3d-tiles-renderer`, so
  the package was installed twice (L92).
- A field typed into while the race's clock is paused does not re-render until the clock steps, so the first panel
  spec failed on a disabled button that was in fact enabled.
- The library's own names fought the repo's lint twice: an output named `stream` is a native DOM event to
  angular-eslint, and an inline `import()` type is forbidden, where a top-level `import type` keeps the chunk lazy.

**New lessons**

- **L92 Commit a new dependency with the code that first imports it, never revert its install mid-slice.**
- **L93 After typing in a race spec, step the clock before reading the page.**

### 8.6 Panorama and hidden tab (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L13 no linked `node_modules`; L2 port 4310 — saved time.**
- **L3 format first; L17 verify by exit status; L59 absolute `cd` — saved time.**
- **L34 render every diagram — saved time:** the sequence re-rendered with exit 0.
- **L41 spec each step first — saved time, and found a bug in `main`:** the hidden-tab spec failed with 5 frames
  drawn in 5 hidden seconds, one per tick of the race clock, though `main`'s scheduler stops its loop.
- **L88 count a world spec's frames — saved time:** the hidden-tab specs pin Low and ride seconds, not minutes;
  they take 12 and 24 seconds.
- **L89 wait on the tag the bar shows — saved time:** the specs keep the default 1280 px viewport.
- **L36 draft during the recording; L6, L7, L10, L32 film — saved time.**
- **Every other lesson — did not apply.**

**What slowed it down**

- Half the slice (the panorama, L2-065 AC2) had been proven since 8.1, and the other half was a three-line fix
  once the spec named it.
- The film's four panorama shots hung for two minutes each: `pictures()` and `shot()` wait on the page, and the
  race fixture's clock is paused, so they need `still()` stepping it even where no world draws (L91).

**New lessons**

- **L90 Count the frames a hidden tab draws, not only its loop.**
- **L91 Step the paused clock around every picture in a race shot.**

### 8.5 Step down when frames drop (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L13 no linked `node_modules`; L2 port 4310; L50 name the project — saved time.**
- **L3 format first; L17 verify by exit status; L28 heredocs alone; L59 absolute `cd` — saved time.**
- **L25 all-or-nothing edits — saved time:** the design, its three diagrams and L2-159 changed in one asserted
  script.
- **L34 render every diagram — saved time:** three diagrams re-rendered with exit 0, and the sequence was read.
- **L75 `fastForward` fires each timer once — saved time, turned to use:** each `fastForward(ms)` fires the next
  animation frame once, `ms` after the last, which is exactly a slow frame.
- **L70 port `main`'s spec — saved time:** `main`'s FrameBudget cases (periods and medians) already held the rule's
  table, so the behaviour specs need only one path each.
- **L87 read `main`'s amended criteria — saved time:** `main`'s L2-111 AC4 named the straight drop to Low (#896)
  that the Telo requirement lacked.
- **L41 spec each step first — saved time:** both specs failed while the hook pinned the level.
- **L80 draw only where needed — made it worse once:** a spec drawing about 400 frames at High in software passed
  alone with a long timeout and timed out under the verify run's 90 seconds (L88).
- **L36 draft during the encode; L6, L7, L10, L32 film — saved time.**
- **Every other lesson — did not apply.**

**What slowed it down**

- The first spec drew High for two windows and the levels below for two more: two minutes alone, past the default
  timeout in the full run. Opening the one-level case at Medium, keeping High only for the straight drop, and
  shortening the fast stretch to one window fit it (L88).
- A smaller viewport to cheapen the frames hid the bar's GPU tag the spec waits on, and the wait never ended (L89).

**New lessons**

- **L88 Count a world spec's frames before its timeout.**
- **L89 Never shrink a world spec's viewport below the race bar's full width.**

### 8.4 Quality levels (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L13 no linked `node_modules`; L2 port 4310; L50 name the project — saved time.**
- **L3 format first; L17 verify by exit status; L28 heredocs alone; L59 absolute `cd` — saved time.**
- **L25 all-or-nothing edits — saved time:** the requirement, design and mock edits each asserted their old text;
  the twenty mocks were edited by counting what each replaced.
- **L34 render every diagram a slice touches — saved time:** the one sequence diagram re-rendered with exit 0.
- **L70 port `main`'s spec with the module — saved time:** `main`'s render-quality spec already proves the table,
  the WebGL 2 cap and the opening level.
- **L80 draw only where needed, at the pinned tier — saved time:** each level's spec takes 13 to 39 seconds.
- **L84 bound the red run — saved time:** every run used `--timeout 180000`.
- **L41 spec each step first — did not apply as written:** the levels came with the renderer in 8.2, so the spec
  passed at once; breaking the cap on purpose turned it red (L86).
- **L36 draft during the encode; L6, L7, L10, L32 film — saved time.**
- **Every other lesson — did not apply.**

**What slowed it down**

- Finding that Telo Ride's requirement disagreed with `main`: `main` opens World Ride at Low and never raises the
  level, while L2-159 said Auto starts at Ultra or High. The rule that `main` wins on rendering settled it, and the
  text spread over L2-152, L2-159, two designs, a diagram and fourteen mocks.

**New lessons**

- **L86 When a copied slice already holds a behaviour, prove its spec with a mutation.**
- **L87 Read `main`'s amended criteria before a world slice.**

### 8.3 Draw riders and ghost (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L13 no linked `node_modules`; L2 port 4310; L50 name the project — saved time.**
- **L3 format first; L17 verify by exit status; L28 heredocs alone; L59 absolute `cd` — saved time.**
- **L25 all-or-nothing edits — saved time:** each scripted edit asserted its old text once; one `cd` into the wrong
  folder stopped the type-check, not an edit.
- **L70 port `main`'s spec with the module — saved time:** `main`'s probe spec pinned the report's whole shape and
  named the new `riders` field at once.
- **L71 share a type through `api` — saved time:** `SceneRider` joined `api`, so the race store, the directive and
  the scene name one type.
- **L80 draw the world only where needed, at low — saved time:** both rider specs pin low and ride one second, about
  25 seconds each.
- **L82 serve a locked map in an open place — saved time:** the film rode Neon Docklands on the first try.
- **L78, L79 step at once and wait on the tag — saved time.**
- **L41 spec each step first — saved time, with a cost:** both specs failed for no riders drawn, but `toPass` has
  no timeout of its own, so each ran to the test's timeout, six minutes (L84).
- **L36 draft during the encode; L6, L7, L10, L32 film — saved time.**
- **Every other lesson — did not apply.**

**What slowed it down**

- Finding where a rider added after the scene starts gets its look: `main` swaps in toon twins, warm ink and the
  road's bend only when a tier is applied, over the whole scene (L83).
- The first, failing run of the rider specs took twelve minutes (L84).
- The film's first shots showed four of `main`'s pacers riding a race: the start's rehearsal frame, which has no
  riders, placed them, and the race's frames never hid them. The specs had checked only the riders that should be
  drawn; a check that none of the pacers are drawn was seen failing, then the fix, and the shots were taken again
  (L85).

**New lessons**

- **L83 Dress what joins `main`'s scene late as the tier dresses the scene.**
- **L84 Bound `toPass` when a spec is run to see it fail.**
- **L85 Look at the first shot as a review, and spec what must not be drawn.**

### 8.2 Draw the route world (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L13 no linked `node_modules`; L2 port 4310; L50 name the project — saved time.**
- **L3 format first; L17 verify by exit status; L28 heredocs alone; L59 absolute `cd` — saved time.**
- **L25 all-or-nothing edits — saved time:** every scripted replacement asserted its old text first; two misses
  (a helper prettier had rewrapped) stopped the script before it wrote anything.
- **L70 port `main`'s spec with the module — saved time:** the road, kit, materials, pacers and worlds specs came
  with the 105 copied files and found the segment shape and the grade keys that differ from `main`.
- **L71 share a type through `api` — saved time:** `TimedSegment` and `WorldRidePacer` joined `api`, so the copied
  modules changed only an import.
- **L77 lazy library by dynamic import — saved time:** the whole scene joined the world chunk (2.68 MB) and the
  initial bundle moved 0.1 kB.
- **L78 step with `intervals: [0]`; L79 wait on what the start reports — saved time:** `stepUntil` moved into the
  race fixture and both new specs wait on the bar's tag.
- **L41 spec each step first — saved time:** with the copy stashed, moving failed (the 8.1 renderer drew nothing)
  and holding passed, as it must.
- **L36 draft during the encode; L6, L7, L10, L32 film — saved time.**
- **Every other lesson — did not apply.**

**What slowed it down**

- The first run of the scene specs took 1.5 minutes each and timed out: the world drew every tier's techniques in
  software. Pinning `main`'s low tier through its probe fixture and riding one second brought them to 30 seconds
  (L80).
- The paused-race picture first differed though the world held: the screenshot took in the HUD over the canvas,
  whose numbers move on their own (L81).
- The film's locked maps never opened: a new rider's progress opens two, and the guard sent the race to Map Select
  (L82).

**New lessons**

- **L80 Draw the world only in the specs that need it, at its cheapest tier.**
- **L81 Hide what overlays a canvas before comparing pictures of it.**
- **L82 To film a locked map, serve it in an open map's place.**

### 8.1 Load the world library (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L13 no linked `node_modules`; L2 port 4310; L50 name the project — saved time.**
- **L3 format first; L17 verify by exit status; L28 heredocs alone; L49 never commit with an edit script; L59
  absolute `cd` — saved time.**
- **L25 all-or-nothing edits — relearned:** a `sed` had already rewritten `@wattzup/api` to `@telo/api`, so the
  Python replacement keyed on the old import missed in silence and the build found it; an `assert old in s` before
  each replacement would have said so at once.
- **L70 port `main`'s spec with the module — saved time:** `main`'s specs for the frame period and scheduler, the
  render quality, the probe, the scene driver, the worlds and the canvas host came over first and pinned the copy.
- **L71 share a type through `api` — saved time:** the renderer contract, `World`, `WorldId` and `Backend` live in
  `api`, so `ride` names them without importing the world library.
- **L72 render hooks — saved time, and extended:** the copied host's `afterNextRender` put 2.5 kB into `main`, and
  `@defer` and creation bindings each about 6 kB more; the stats diff found each (L77).
- **L43 step the paused clock — relearned:** the world needs 31 frames to start, and `toPass`'s default backoff
  stepped about one a second, so the spec timed out; `intervals: [0]` steps at once (L78).
- **L41 spec each step first — saved time:** the tag and leaving failed first for the missing tag.
- **L36 draft during the encode; L6, L7, L10, L32 film — saved time.**
- **Every other lesson — did not apply.**

**What slowed it down**

- The initial bundle grew 11.4 kB with the world loaded through `@defer`; bringing it to 3.6 kB took four builds and
  stats diffs (L77). The rest, signal view queries and untracked reads, raised the warning budget to 292 kB.
- The film's shots waited for the canvas to lose its busy modifier, which it never had before its first change
  detection, and photographed a world not yet started (L79).

**New lessons**

- **L77 Load a lazy library's component by dynamic import and `setInput`.**
- **L78 Step the paused clock with `toPass({ intervals: [0] })` when a start takes dozens of frames.**
- **L79 Wait on what a start reports, not on a modifier's absence.**

### 7.5 Finish, pause or leave a race (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L13 no linked `node_modules`; L2 port 4310; L50 name the project — saved time.**
- **L3 format first; L17 verify by exit status; L28 heredocs alone; L49 never commit with an edit script; L59
  absolute `cd` — saved time.**
- **L25 all-or-nothing edits; L64 re-read after prettier — relearned:** one script wrote each edit as it matched, and
  when prettier's rewrapped `subscribe` failed the fifth, the first four were already on disk; reading the file and
  finishing with a collect-then-write script cost a round trip.
- **L38 drive a ride screen — saved time:** `startRace` took a `catalogue`, so the finish specs ride a 0.5 km Old
  Town Criterium.
- **L43 step the paused clock — saved time:** Race Setup and Page not found load lazily after Leave, End, the DNF's
  link and the finish; each spec steps the clock a frame at a time until they show.
- **L41 spec each step first — saved time:** Leave and End, Pause, the lost bike and the finish each failed first
  for the missing control, alert or navigation.
- **L69 prove a first-run pass — saved time:** the bar's 48 px check passed first and failed at 40 px under its
  mutation.
- **L67 whitespace between siblings — saved time:** the paused card's two lines read joined; the spec checks each
  line.
- **L71 share a type through `api` — saved time:** `RaceResult`, which the race hands Results (11.1), lives in `api`.
- **L72 render hooks; L5, L54 bundle — saved time:** nothing new reached `main` (284.50 kB).
- **L33 find the hosting slice; L35 check what was built; L52 honest stand-ins — saved time:** submission (10.1) and
  Results (11.1) wait for their slices, so the finish opens `/results` with the result in the navigation's state.
- **L4 attribute components; L57 store on the page; L26 the whole suite; L36 draft during the encode; L6, L7, L10,
  L32 film — saved time.**
- **L65 close-ups at 390 px — did not apply:** the bar's labels hide on a phone, so its close-ups were shot at 768 px.
- **Every other lesson — did not apply.**

**What slowed it down**

- ESLint refused `@angular/router` and outputs named `pause` and `resume` in `RaceBar`; the way out became the page's
  link on an attribute component (L74).
- The plan-runs-out spec fast-forwarded past 30:00 from the warm-up, so the cool-down's level was never sent (L75).
- The solo finish expected 1st; the ghost at 190 W crosses 0.5 km in 85 s, so the rider was 2nd (L76).

**New lessons**

- **L74 Let the page own a control's routing.**
- **L75 Fast-forward into a segment, then step across its boundary.**
- **L76 Work a spec's expected numbers from the fixture's data.**

### 7.4 Ghost and bots (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L13 no linked `node_modules`; L2 port 4310; L50 name the project — saved time.**
- **L3 format first; L17 verify by exit status; L28 heredocs alone; L49 never commit with an edit script; L59
  absolute `cd`; L25 all-or-nothing edits; L64 re-read after prettier — saved time:** prettier had rewrapped the
  power panel's spans and the script's assert stopped it; re-read, the edit went in whole.
- **L38 drive a ride screen — saved time:** `startRace` took an `offline` option (the catalogue answered 503) and
  served the bots, ghost and offline specs unchanged otherwise.
- **L43 step the paused clock — saved time:** every spec stepped the clock in 4-second strides inside cadence's
  5-second timeout, and the film used 5.3's `still()` from the start.
- **L41 spec each step first — saved time:** the bots spec failed first for the missing board; the ghost, the slide
  and the offline race were built with it, so L69 proved them.
- **L69 prove a first-run pass — saved time:** four specs passed on their first run; each failed under its mutation
  (the solo rank always Ahead, the slide at 300 ms and under reduced motion, the board shown on a phone, no kept
  catalogue) and was restored.
- **L71 share a view type through `api` — saved time:** `GhostTrace` and `GHOST_API` live in `api`; `domain`'s
  `GhostReplay` and `NoBestRides` take them and `components` never sees them.
- **L33 find the hosting slice; L35 check what was built; L52 honest stand-ins — saved time:** no ride is recorded
  until 10.1 and no best's trace kept until 11.2, so `GHOST_API` is bound to `NoBestRides` and the ghost rides the
  medium pace, as L2-050 AC4 asks of a missing best.
- **L4 attribute components; L5, L54 bundle; L57 store on the page — saved time:** checking the initial total after
  the last step caught it at 288.66 kB, over its 288 kB warning (L72).
- **L26 the whole suite — saved time:** the power panel's "1st / 1" became the race's real "10th / 10", and the whole
  suite named the one spec to change.
- **L65 close-ups at 390 px; L36 draft during the encode; L6, L7, L10, L32 film — saved time.**
- **Every other lesson — did not apply.**

**What slowed it down**

- `afterRenderEffect` in the board, a lazy component, put 4.7 kB of Angular's render hooks into `main`; finding it
  took a baseline build of 7.3's sources, which first failed because the new files were still on disk (L72).
- The gap row's text, on its own line in the template, read " Ahead +1:25" with a leading space (L73).
- `[...].map(() => regex).concat('You')` does not type-check as `(string | RegExp)[]`; spread the two instead.

**New lessons**

- **L72 A render hook in lazy code grows the initial bundle.**
- **L73 Keep matched text on one template line.**

### 7.3 Ride a race (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L13 no linked `node_modules`; L2 port 4310; L50 name the project — saved time.**
- **L3 format first; L17 verify by exit status; L28 heredocs alone; L49 never commit with an edit script; L59
  absolute `cd`; L25 all-or-nothing edits; L64 re-read after prettier — saved time:** one script's assert caught an
  anchor that was not there, and nothing was half written.
- **L38 drive a ride screen — saved time:** `startRace` is the class ride's fixture for a map: hold the catalogue,
  pause the clock, release it and wait for the warm-up's level.
- **L43 step the paused clock — relearned:** "connected" did not show after the bike's first notification, and the
  film's first shots timed out, both because the paused clock held the render; `runFor(100)` after a notification
  and 5.3's `still()` for the shots fixed them.
- **L41 spec each step first — saved time:** the top bar, the interval, the power panel, the route panel and the
  resistance panel each failed first for the expected reason; the layout, built with its panels, was proved by L69.
- **L33 find the hosting slice; L35 check what was built; L52 honest stand-ins — saved time:** the opponents and
  gaps (7.4), Leave, Pause and the finish (7.5), the world (journey 8) and the strap wait for their slices, and the
  design says so.
- **L4 attribute components; L5, L54 bundle; L57 store on the page — saved time:** the race is its own 6.15 kB
  chunk and the initial total did not move (284.48 kB).
- **L26 the whole suite — saved time:** the race route's guard broke two Race Setup specs that opened a route that
  did not exist yet; the whole suite caught them before the commit.
- **L65 close-ups at 390 px; L36 draft during the encode; L6, L7, L10, L32 film — saved time:** the route panel,
  hidden on a phone, was shot at 1440 px and widened in the film instead.
- **Every other lesson — did not apply.**

**What slowed it down**

- The paused clock held change detection and the screenshots' animation frames (L43).
- Two Race Setup specs went to the race's address before it existed; the new route's bike guard turned them away,
  so they now remember the bike and check the race opens.
- The race plan's cool-down at 68 rpm gave a 44 m profile; `main`'s own spec, copied with its code, showed the mock
  is drawn from 70 rpm (L70).

**New lessons**

- **L69 Prove a test that passes on its first run.**
- **L70 Copy `main`'s spec with its code.**
- **L71 Share a view type through `api`.**

### 7.2 Set up a race (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L13 no linked `node_modules`; L2 port 4310; L50 name the project — saved time.**
- **L3 format first; L17 verify by exit status; L28 heredocs alone; L49 never commit with an edit script; L59
  absolute `cd` — saved time.**
- **L25 all-or-nothing edits; L64 re-read after prettier — saved time:** every edit script matched first time,
  because each file prettier had touched was read again before the script matched its lines.
- **L33 find the hosting slice; L35 check what was built; L52 honest stand-ins — saved time:** the lobby is 15.1
  and live races journey 15, so Bots opens the race at once and Riders online stays locked; the design's open
  questions say so.
- **L41 spec each step first — saved time:** the facts, the goal line, the guard, the modes, the arrow keys, the
  pack and both starts each failed first for the expected reason; the planner's table and `radioStep` failed on
  stubs.
- **L4 attribute components; L5, L54 bundle; L57 store on the page — saved time:** the store goes with the page,
  and the initial total moved 0.04 kB (284.48 kB).
- **L63 keep a projected accessible name tight — saved time:** the start button and the pack's options keep their
  label as their whole text.
- **L26 the whole suite — saved time:** all 72 behaviour specs ran green before the merge.
- **L65 close-ups at 390 px; L36 draft during the encode; L6, L7, L10, L32 film — saved time:** every close-up read
  on the first contact sheet.
- **Every other lesson — did not apply.**

**What slowed it down**

- A click on the aria-disabled Riders online timed out: Playwright waits for it to be enabled (L66).
- "14.2 km" read as "14.2km": Angular drops the whitespace between the number's and the unit's spans (L67).
- The lobby comes after the race in the slice order, so Bots' start had to be chosen and recorded (L68).

**New lessons**

- **L66 Force the click that proves a disabled control does nothing.**
- **L67 Bind the space between two spans a reader must hear apart.**
- **L68 Route to the screen that keeps the journey ridable.**

### 7.1 Browse maps (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L13 no linked `node_modules`; L2 port 4310; L50 name the project — saved time.**
- **L3 format first; L17 verify by exit status; L28 heredocs alone; L49 never commit with an edit script; L59
  absolute `cd` — saved time.**
- **L25 all-or-nothing edits — saved time:** prettier had rewrapped `provide-maps.ts`, the script's assert
  failed and nothing was half written (L64).
- **L33 find the hosting slice; L35 check what was built; L52 honest stand-ins — saved time:** no progress
  backend exists yet, so `NewRiderProgress` answers `maps()` until journey 10, and the design says so.
- **L41 spec each step first — saved time:** the list, the open rows, the next unlock, the locks, the aside, the
  unavailable state and the kept catalogue each failed first for the expected reason; the cache's unit specs
  failed on stubs.
- **L4 attribute components; L5, L54 bundle; L57 store on the page — saved time:** the row is `a[wz-map-row]` or
  `button[wz-map-row]`, the store goes with the page, and the initial total did not move (284.44 kB).
- **L26 the whole suite — saved time:** all 63 behaviour specs ran green before the merge.
- **L36 draft during the encode; L56 escaped tags in terminals; L6, L7, L10, L32 film — saved time:** the
  contact sheet showed the 1440 px row close-ups too thin to read, and they were re-shot at 390 px (L65).
- **Every other lesson — did not apply.**

**What slowed it down**

- `MapRow`'s `state` input collided with `RouterLink`'s `state` on the same `<a>` (TS2322); it became `status`
  (L62).
- The row's name had to be projected text for lint's `elements-content`, and prettier's whitespace around it
  joined the accessible name (L63).
- An edit script matched a line prettier had since wrapped (L64), and the row close-ups needed a second shoot
  (L65).

**New lessons**

- **L62 Name an input apart from the directives on its host.**
- **L63 Keep a projected accessible name tight.**
- **L64 Re-read after prettier.**
- **L65 Shoot a row's close-up at 390 px.**

### 6.3 Class start (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L13 no linked `node_modules`; L2 port 4310; L50 name the project — saved time.**
- **L3 format first; L17 verify by exit status; L28 heredocs alone; L49 never commit with an edit script — saved
  time.**
- **L25 all-or-nothing edits — saved time:** a script run from the wrong folder failed its first assert and
  wrote nothing (L59).
- **L33 find the hosting slice; L35 check what was built — saved time:** Full screen has its own slice (24.2,
  every page header at once), and the `VideoPlayer` contract only needed an `autoplay` option.
- **L41 spec each step first — saved time:** the facts, the plan, the parked video, the disclosure, the ride
  choice and the guard each failed first for the expected reason; `PlanSummary`'s table failed on a stub.
- **L5, L54 bundle; L42 core APIs; L57 store on the page — saved time:** the radio group finds its options from
  the host rather than with `viewChildren`, the store and its player go with the page, and the initial total
  moved 0.02 kB.
- **L26 the whole suite; L43 step the paused clock — saved time:** the Leave test, which expected Page not found
  at Class Start's address, now steps the clock until Class Start shows.
- **L52 honest stand-ins — saved time:** no spec names the HIIT cool-down's cadence aim; 68 rpm gives the
  ~154 W the spec reads, and the design's open questions say so.
- **L36 draft during the encode; L47 nothing outside `frontend/`; L6, L7, L10, L32 film — saved time:** the
  contact sheet showed the sync close-up too small to read, and it was enlarged before the encode.
- **Every other lesson — did not apply.**

**What slowed it down**

- The ~154 W of L2-084 AC2 did not come out of the catalogue: the step-0 search had swapped the recover and
  cool-down cadences, so the work level alone was not enough (L58).
- A parked player that seeks on ready plays the video; the contract gained `autoplay` and parks with
  `playerVars.start` (L61).
- `wz-button`'s `block` took a bare attribute as `''` and drew a narrow button (L60).

**New lessons**

- **L58 Run the real helper before changing data a spec quotes.**
- **L59 Absolute `cd` in edit scripts.**
- **L60 Bind a boolean input, or give it `booleanAttribute`.**
- **L61 Park a YouTube video with `playerVars.start`.**

### 6.2 Class library (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L13 no linked `node_modules`; L2 port 4310; L50 name the project — saved time.**
- **L3 format first; L17 verify by exit status; L28 heredocs alone; L49 never commit with an edit script — saved
  time.**
- **L25 all-or-nothing edits — made it worse once:** one script wrote each file as it went and stopped at the
  page template, leaving half a step on disk; the next script collected its edits and wrote them at the end.
- **L35 check what was built — saved time:** no progress contract or rider level existed, so the slice added
  `PROGRESS_API` with `NewRiderProgress` (L52), and left the Class Start guard to 6.3, which builds its route.
- **L36 draft during the encode — saved time:** 6.2's prompt, requirements and mocks were read while 6.1's
  CI ran.
- **L41 spec each step first — saved time:** the shelves, the tabs, the locks and the unavailable state each
  failed first for the expected reason.
- **L5 bundle — saved time:** it caught 10 kB in the initial chunk that verify passed (L54).
- **L47 nothing outside `frontend/` in e2e — saved time:** the covers were copied beside the fixture.
- **L26 the whole suite; L6, L7, L10, L32, L34 film — saved time:** the full-size frames found two terminals
  whose tags rendered as HTML (L56).
- **Every other lesson — did not apply.**

**What slowed it down**

- The prompt asks for locks that the design left to journey 12, with no rider level anywhere yet; a new-rider
  `PROGRESS_API` made them buildable now without inventing progress.
- `rxResource` and `viewChildren` put 10 kB of Angular core into the initial chunk; finding which inputs grew
  it took a stats build and a script over `browser-stats.json` (L54).
- The locked-card spec timed out with no step named, because `click()` waits for `aria-disabled` to clear (L55).

**New lessons**

- **L54 Read the initial total yourself; core APIs land in main.**
- **L55 Reach a focusable disabled control by keyboard in a spec.**
- **L56 Escape tags in film terminals.**
- **L57 Provide a screen's store on its page, not its route.**

### 6.1 Class catalogue API (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L13 no linked `node_modules`; L2 port 4310 — saved time.**
- **L3 format first; L17 verify by exit status; L25 all-or-nothing edits; L28 heredocs alone; L49 never commit
  with an edit script — saved time.** One verify failed on a type-only import that `eslint --fix` mended.
- **L8 central packages; L9 a fixture per fault — saved time:** `StubCatalogueApi` replaces `IClassCatalogue`
  as `UnreachableDatabaseApi` replaces the database, so no test reads the catalogue file.
- **L31 stub first — saved time:** the rule table failed on its twelve assertions before the rules existed.
- **L35 check what was built — saved time:** the backend had no class code, and the class ride already read
  `CLASSES_API`, so binding it to `CachedClassesApi` was the whole frontend change.
- **L36 draft during the encode — saved time:** 6.1's prompt, requirement and ADR 0014 were read while 5.4 encoded.
- **L41 spec each step first — saved time:** steps 1, 3, 4 and 5 failed for the expected reason first; step 2
  recorded what step 1's data already served, and was proved by blanking the summary and the world.
- **L47 nothing outside `frontend/` in CI — saved time:** it named the marketing build's failure at once (L53).
- **L5 bundle — saved time:** 284.08 kB, 0.06 kB up. **L26 the whole suite; L6, L7, L10, L32, L34 film and
  diagrams — saved time.**
- **Every other lesson — did not apply.**

**What slowed it down**

- The catalogue's home: the design left file or database open; ADR 0028 settled on an embedded file behind a
  port, with no table, seed or watch.
- Six of the seven classes have no published video and the mocks give their plans only as profiles; the
  plans were read from the mocks and the videos are stand-ins (L52).
- Another session's marketing site broke CI on `telo-ride` before this slice began (L53), and its second
  application broke the film recorder's `ng serve` (L50).

**New lessons**

- **L50 Name the project in every `ng` command.**
- **L51 Invalid test data is invalid by construction.**
- **L52 Seed honest stand-ins for data nobody supplied.**
- **L53 Fix another session's red CI in its own style.**

### 5.4 Pause, leave or finish a class (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L13 no linked `node_modules`; L2 port 4310 — saved time.**
- **L3 format first; L17 verify by exit status; L25 all-or-nothing edits; L28 heredocs alone — saved time.**
  Three edit scripts missed lines Prettier had wrapped, or table rows with empty cells, and wrote nothing.
- **L22 stop on a miss — made it worse once:** the CI fix for 5.3 ran its verify, commit and push after a
  failed assert, so the push carried only the copied picture; a second commit fixed the path (L49).
- **L5 bundle; L42 core APIs — saved time:** no new core API, and the initial total rose 0.06 kB.
- **L6, L10, L32, L34 film and diagrams — saved time.** **L7 contact sheet — saved time:** the header
  close-up was a thin strip again and was replaced by the paused video frame.
- **L26 run the whole suite — saved time:** run before the film, it gave the count the film shows.
- **L30, L38, L43 the paused clock — saved time:** initialising after Reconnect and the lazy Page not
  found each needed the clock stepped until they showed.
- **L35 check what was built — saved time:** `reconnectNow()` and the 3 s retry were there from 2.4.
- **L41 spec each step first — saved time:** all six steps failed for the expected reason before their code.
- **L44 fake at the browser API — saved time:** the Screen Wake Lock API is faked the same way.
- **L45 merge around another session's change — saved time:** AGENTS.md is still uncommitted in main.
- **L36 draft during the encode — no effect:** there was no earlier encode to draft during.
- **Every other lesson — did not apply.**

**What slowed it down**

- 5.3's merge failed CI: a fixture read the class cover from `docs/mocks`, which CI's checkout leaves
  out (L47), and the first fix pushed without its path change (L49).
- The lost-bike resume never came: the store watched the bike on the ride clock's ticks, which stop
  while the ride is held (L46).
- The prompt's "leave with confirmation" conflicts with L2-093 AC1 and the design; the spec won and the
  design notes it.

**New lessons**

- **L46 Watch for the end of a hold on the app's beat.**
- **L47 e2e reads nothing outside `frontend/`.**
- **L48 Prove a `beforeunload` prompt.**
- **L49 Never commit in the same command as an edit script.**

### 5.3 Sync the class video (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L13 no linked `node_modules`; L2 port 4310 — saved time.**
- **L3 format first; L17 verify by exit status; L25 all-or-nothing edits; L28 heredocs alone — saved time.**
  One edit script stopped on a comment that wrapped differently from what it assumed, and wrote nothing.
- **L5 bundle and L40 entry points — saved time:** the build showed `main` 3 kB up with the video library
  already lazy; the cause was the app's first `effect` and `viewChild` (L42).
- **L6, L10, L32, L34 film and diagrams — saved time.** **L7 contact sheet — saved time:** the hook's accent
  ran under the browser window and the notice close-up was a thin strip.
- **L36 draft during the encode — saved time:** 5.3's requirement, ADR and design were read while 5.2 encoded.
- **L38 drive a ride on Playwright's clock — saved time:** it moved into a shared `startClassRide` helper.
- **L41 spec each step first — mostly:** steps 1 and 2 failed for the expected reasons before their code;
  step 3's behaviour (the notice) was written with step 1, so its specs were proved by switching it off.
- **Every other lesson — did not apply.**

**What slowed it down**

- The paused clock holding back the fake player's ready and the zoneless render (L43).
- Finding why `main` grew with the video library already lazy (L42).
- The design said tests bind a fake player to the token, which a browser test cannot do (L44).
- AGENTS.md gained a section on World rendering, uncommitted in the main checkout, while this slice
  also edits AGENTS.md (L45).

**New lessons**

- **L42 A first core API lands in `main`.**
- **L43 Step the paused clock until it renders.**
- **L44 Fake a third-party script at its URL.**
- **L45 Merge around another session's uncommitted change.**

### 5.2 Class ride screen (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L13 no linked `node_modules` — saved time.**
- **L2 port 4310 — saved time:** another checkout held 4300 again.
- **L3 format first; L17 verify by exit status; L25 all-or-nothing edits; L28 heredocs alone — saved time.**
- **L5 bundle — made it worse once, then caught:** the build failed its budget at +23.5 kB raw; the cause was
  `HttpClient` (L40), and the budget rose to 288/300 kB with the reason in the budgets design.
- **L6 track, L10 scene ids, L32 diagrams on a dark field, L34 render every diagram — saved time.**
- **L7 contact sheet — saved time:** it showed the header close-up as a thin strip, split into name and clock.
- **L35 check what earlier slices built — saved time:** the reconnect (2.4), the nudge (4.2) and the engine
  (5.1) were there; the screen only wires them.
- **L36 draft during the encode — saved time:** the mock's styles and the catalogue design were read while
  5.1 encoded.
- **L37 fake a hidden tab — saved time:** the same idea with Playwright's clock (L38).
- **Every other lesson — did not apply.**

**What slowed it down**

- Paused fake time: the ride needs a known start, but rendering and screenshots need frames (L38).
- The budget failure and finding why `HttpClient` lands in `main` (L40).
- A pre-existing flaky spec: the skip link could be pressed before Home's chunk rendered; it now waits.
- Steps 2 to 4 were specified after the components were written, so only step 1 was seen failing first
  (L41).

**New lessons**

- **L38 Drive a ride screen on Playwright's clock.**
- **L39 No `timeout` on macOS.**
- **L40 A new Angular entry point can land in `main`.**
- **L41 Spec each step before its code.**

### 5.1 Workout engine and ride clock (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L13 no linked `node_modules` — saved time.**
- **L3 format first; L17 verify by exit status; L25 all-or-nothing edits; L28 heredocs alone — saved time.**
- **L5 bundle — checked:** +0 kB; nothing in the app imports the engine yet.
- **L6 track, L10 scene ids, L32 diagrams on a dark field — saved time.**
- **L7 contact sheet — saved time:** it showed the opening kicker running under the browser window.
- **L31 screenless slice, L33 hosting screen — saved time:** the wake lock, the leave guard and the
  `MONOTONIC_TIME` binding went to 5.2 with the route that needs them.
- **L34 render every diagram — saved time:** seven diagrams in three designs, all rendered.
- **L35 check what earlier slices built — saved time:** `RideTotals` (3.2) already counts distance per
  running second, so `DistanceIntegrator` was not built.
- **Every other lesson — did not apply.**

**What slowed it down**

- Two designs described the engine differently (`stateAt` against `follow(plan, clock)`); they now share
  `planStateAt` and `WorkoutEngine.follow`, and three designs' diagrams still named `sendTarget`.
- Committing the clock and the engine as separate steps needed the public API files split by hand.

**New lessons**

- **L36 Draft the next slice during the encode.**
- **L37 Fake a hidden tab with `setSystemTime`.**

### 4.2 Take over resistance (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L13 no linked `node_modules` — saved time.**
- **L3 format first; L17 verify by exit status; L25 all-or-nothing edits; L28 heredocs alone — saved time.**
- **L5 bundle — checked:** +0 kB.
- **L6 track, L7 contact sheet, L10 scene ids, L32 diagrams on a dark field — saved time.**
- **L31 screenless slice, L33 hosting screen — saved time.**
- **L35 check what earlier slices built — saved time:** 4.1's controller already clamped and sent, so
  the slice was two methods and their table.
- **Every other lesson — did not apply.**

**What slowed it down**

- "Return to plan" in the slice's description has no control in any mock: L2-028 AC3 makes the next
  segment's plan level apply again, so that is the return.
- A nudge before any target had no rule; it starts from the bike's reported resistance, and the design
  says so.

**New lessons**

- None.

### 4.1 Send target resistance (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L13 no linked `node_modules` — saved time.**
- **L3 format first; L17 verify by exit status; L25 all-or-nothing edits — saved time.**
- **L5 bundle — checked:** +0 kB.
- **L6 track, L10 scene ids, L32 diagrams on a dark field — saved time.**
- **L7 contact sheet — saved time:** the sheet passed, and recomputing the frames' checksums caught a
  wrong `D2` byte before the encode.
- **L28 heredocs alone — skipped once:** a design edit went out with an empty heredoc and changed
  nothing; the render after it showed the diagrams unchanged.
- **L31 screenless slice, L33 hosting screen, L34 render every diagram — saved time.**
- **Every other lesson — did not apply.**

**What slowed it down**

- Most of L2-025 was built in slice 2.3 (the frame, the clamp, the FTMS mapping, the acknowledgement time)
  and L2-027 AC4 in 2.4 (the connection resends its last target). The design's `resend()` would have
  duplicated it; the slice was left with the controller's plan path (L35).
- `SentToBikeLog` rows carry the ride time, which needs slice 5.1's clock, and only Custom ride shows the
  log, so it moved to 21.3.

**New lessons**

- **L35 Check what earlier slices built** for the requirements before writing code.

### 3.3 Show heart rate (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L13 no linked `node_modules` — saved time.**
- **L3 format first; L17 verify by exit status; L25 all-or-nothing edits; L28 heredocs alone — saved time.**
- **L5 bundle — checked:** +0 kB; no screen imports the strap yet.
- **L6 track, L10 scene ids, L32 diagrams on a dark field — saved time.**
- **L7 contact sheet — saved time:** it caught two wrapped kickers and a `quiet` timeline whose times
  did not add up, fixed before the encode.
- **L31 screenless slice at the domain boundary — saved time:** a fake strap behind `navigator.bluetooth`
  proved the chooser's filter, the subscription, the reconnect and the retries.
- **L33 find the hosting screen — saved time:** connecting a strap needs Settings (20.1), so the action,
  its mock and the Playwright proof go there.
- **Every other lesson — did not apply.**

**What slowed it down**

- The heart-rate component diagram had not rendered since it was written: an escaped quote in a C4 label
  broke the macro (L34). The 3.2 design change met the same error.
- The design kept the strap in IndexedDB; the remembered bike already uses one localStorage record read
  at start-up, so the strap does the same and the design says so.

**New lessons**

- **L34 Render every diagram you touch**, and keep escaped quotes out of C4 labels.

### 3.2 Show live metrics (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L13 no linked `node_modules` — saved time.**
- **L3 format first; L17 verify by exit status; L25 all-or-nothing edits; L28 heredocs alone — saved time.**
- **L5 bundle — checked:** +0 kB; nothing a screen imports changed.
- **L6 track, L7 contact sheet, L10 scene ids, L32 diagrams on a dark field — saved time.** The sheet
  needed no fix.
- **L31 prove a screenless slice at the domain boundary — saved time:** stubs first, one case per row,
  and one run on the simulated bike.
- **Every other lesson — did not apply.**

**What slowed it down**

- The slice names readouts, but the three screens that host them (5.2, 7.3, 21.3) and the ride clock that
  ticks the totals (5.1) come later, and each family of readout carries its plan's target. Reading the
  design system's `ride-readout` page settled it: 3.2 builds what they share, and the design moves the
  markup to the screens (L33).
- Two designs disagreed on distance (per running second here, over notification timestamps in the ride
  clock's `DistanceIntegrator`); the requirement's per-second rule stands, and the design names the
  refinement.

**New lessons**

- **L33 Find the hosting screen before building UI**, and build only what every host shares when it
  comes later.

### 3.1 Decode bike notifications (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L13 no linked `node_modules` — saved time.**
- **L3 format first — saved time:** Prettier ran before every verify, and none failed on format.
- **L5 bundle — checked:** 260.46 kB (+0 kB); the decoders and `BikeTelemetry` are not imported by any
  screen yet.
- **L6 track, L7 contact sheet — saved time.** The sheet showed a diagram's arrows invisible on a light
  field (L32), fixed before the one encode.
- **L10 scene ids; L17 verify by exit status; L25 all-or-nothing edits; L28 heredocs alone — saved time.**
- **L4, L8, L9, L11, L12, L14 to L16, L18 to L24, L26, L27, L29, L30 — did not apply.** Time-driven
  rules ran on Vitest's fake clock in unit tests, not Playwright's.

**What slowed it down**

- No screen shows telemetry before 3.2, so the slice had no Playwright path: its acceptance tests are the
  requirement tables at the domain boundary (L31), and the design now says 3.2 brings the end-to-end proof.
- A relative `cd ../../..` from a deep folder landed one level short, and Prettier found no files; `cd`
  by absolute path.

**New lessons**

- **L31 Prove a screenless slice at the domain boundary**, stub first, and name the slice that brings
  the Playwright proof.
- **L32 Diagrams on a dark field.**

### 2.4 Keep the bike connected (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L13 no linked `node_modules` — saved time.**
- **L3 format first — saved time:** Prettier ran before every verify, and none failed on format.
- **L5 bundle — checked:** 260.46 kB (+0 kB); the status, the reconnector and the keepalive ride in
  the lazy route's chunks.
- **L6 track, L7 contact sheet — saved time.** The sheet showed one scene blank (L10), fixed before the
  one encode.
- **L10 scene ids — skipped once:** a scene named `errors` rendered nothing; renamed `retry`.
- **L17 verify by exit status; L18 bind on the lazy route; L20 Web Bluetooth types; L24 diagram names
  — saved time.**
- **L23 fake the browser — saved time.** The fake gained `getAvailability()`, `adapterOff()`,
  `drop()` and `switchOff()`/`switchOn()`.
- **L25 all-or-nothing edits — saved time.** Two scripts missed an anchor and wrote nothing.
- **L26 run the suite after a guard — saved time.** It caught the keepalive in the remembered bike's
  exact write log (L29).
- **L27 notify after the writes; L28 heredocs alone — saved time.**
- **L4, L8, L9, L11, L12, L14 to L16, L19, L21, L22 — did not apply.**

**What slowed it down**

- The design leaned on pieces later slices own: the worker ticker (18.2), the resistance controller
  (journey 4), the logger (25.2), the ride screens' banners and Custom ride's panel (5.x, 7.x, 21.3).
  The connection now keeps the last target itself and logs to the console, and the design says what
  arrives where.
- The keepalive first started at the end of initialisation, before pairing finished, which raced the
  specs that count exactly three init writes; it now starts once the bike is connected.

**New lessons**

- **L29 A periodic write joins every write log:** start it when its requirement says; filter it out.
- **L30 Move time with Playwright's clock** for keepalives and retries.

### 2.3 Pair a bike (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L13 no linked `node_modules` — saved time.**
- **L3 format first — skipped once:** a verify failed on format after a card edit; one rerun.
- **L5 bundle — checked:** 260.46 kB (+0.2 kB); the guard and the remembered bike ride in the lazy
  route's chunk.
- **L6 track, L7 contact sheet — saved time.** Mid-scene frames hid late cards, so a second sheet of
  late frames was checked before the one encode.
- **L10 scene ids, L24 diagram names — saved time.** The identity diagram names its boxes in words and
  puts `ECH-EX5S-141844` in the notes.
- **L12 zsh — skipped once:** an unquoted `--include=*.md` matched nothing and cost a command.
- **L17 verify by exit status — saved time.** It caught verify run from `frontend/`, where the script
  does not exist, before a commit.
- **L18 bind on the lazy route — saved time.** `REMEMBERED_BIKE` is bound beside the bike connection.
- **L20 Web Bluetooth types — saved time** for the two links and the write queue.
- **L22 stop on the first miss — partly.** Twice a Python edit script stopped on a missed anchor
  after writing the files before it; tests caught both before a commit (L25).
- **L23 fake the browser — saved time.** The fake gained chooser modes, `readValue`,
  `getPrimaryServices` and an ordered log of subscriptions, reads and writes.
- **L4, L9, L11, L14 to L16, L19, L21 — did not apply.**

**What slowed it down**

- The design paired in two presses (search, then pair), but the browser opens its chooser only for a
  user gesture and connects to what the rider picks, so the found step went and pairing is one press.
- The identifier rule was `<TO SUPPLY>` and the mocks showed a signal line no browser gives without a
  flag; the rule was settled from Echelon's advertised names and the mocks now show the identifier.
- The docs did not fix Set Target Resistance Level's byte layout; it follows the range's encoding
  (sint16 in 0.1) and the design records it.
- Home's new guard sent the app-shell and Back-to-Home specs to Connect Bike (L26).

**New lessons**

- **L25 All-or-nothing edit scripts:** assert every anchor, then write.
- **L26 A guard changes every spec that opens its screen:** give them their premise; run the suite.
- **L27 Notify after the app's writes,** not before initialisation has finished.
- **L28 Heredocs that write files go in a command of their own.**

### 2.2 Check browser support (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310; L13 no linked `node_modules` — saved time.**
- **L3 format first — little effect.**
- **L4 attribute components — saved time.** Connect Bike's Try again needed the design system's
  `btn--raised`, added as a `raised` variant of `wz-button`.
- **L5 bundle — checked:** 260.26 kB (+0.24 kB); the support check rides in the lazy route's chunk.
- **L6 track, L7 contact sheet — saved time.** The sheet caught capitalised code names in a diagram
  (L24), and the audio log a hook line read at 1.25×; both were fixed before the one encode.
- **L9 backend fixtures; L14 production-like runs — saved time.** `ProductionApi` is one
  `ConfigureWebHost` override; `dotnet run --no-launch-profile` in Production gave the film's curl.
- **L10 scene ids, L12 zsh — saved time.**
- **L17 verify by exit status — saved time,** but a Python edit that missed in the same command let a
  commit go without its template change (L22); it was amended.
- **L18 bind on the lazy route — saved time.** `BLUETOOTH_SUPPORT` sits beside the bike connection.
- **L11, L15, L16, L19, L20 — did not apply.**

**What slowed it down**

- Class Start, Custom workout and Custom ride, which L2-008 to L2-010 name, do not exist yet; their
  notices were left to the slices that build those pages, and the design says so.
- Chromium hides `navigator.bluetooth` on plain http, so the design's two checks had to be ordered
  (secure context first) and Connect Bike needed a `needs-https` state, its requirement and its mock.
- The HSTS test failed twice for reasons in the test: the client options reset the address to
  `localhost`, which HSTS leaves out (L21).

**New lessons**

- **L21 Test clients and HSTS:** set `BaseAddress` in the options passed to `CreateClient`; test HSTS
  at another host in Production.
- **L22 Stop a scripted edit on its first miss** before anything commits.
- **L23 Fake the browser's states** with `remove()`, `servePlainHttp()` and `restore()`.
- **L24 Code names go in a diagram node's note,** not its capitalised name.

### 2.1 Ride a simulated bike (2026-11-21)

**Applied from earlier**

- **L1 own worktree and install; L2 port 4310 — saved time.** The worktree's own `npm ci` took
  seconds, and the main checkout was left alone.
- **L3 format first — little effect.** Prettier rewrote new files; nothing failed on it.
- **L4 attribute components — saved time.** The pair button is `button[wz-button]` with a new
  `size="xl"` and `block`, not a new component.
- **L5 bundle — saved time.** The first build read 263.05 kB against a 257.46 kB baseline; the
  stats file showed the bike connection and its ticker in the main chunk, and binding them on a lazy
  parent route (L18) brought it to 260.02 kB.
- **L6 track, L7 contact sheet, L10 scene ids, L12 zsh — saved time.** One encode; the sheet caught a
  near-empty phone picture before it.
- **L11 prove a double from the outside — did not apply.** The fake Bluetooth was already proven; the
  production spec used it as it is.
- **L13 never link `node_modules` — saved time.** No reinstall touched the main checkout.
- **L14 to L16 — did not apply.** No backend change.

**What slowed it down**

- Verify's output was piped to `grep`, so a failing production build (library specs compiled into
  the app) still reached a commit; it was amended after the fix.
- The app's `tsconfig.app.json` excluded `**/*.spec.ts` relative to `projects/ride`, which never
  reached the libraries' specs; the first library unit test broke the build until the exclude named
  `../*/src/**/*.spec.ts`.
- Web Bluetooth types needed a reference in the one file that uses them, and the newer
  `Uint8Array<ArrayBufferLike>` would not pass as a `BufferSource`.
- `AGENTS.md` says the composition root binds every token, and lazy loading outranks that: the
  bike connection moved to the lazy parent route, and the design records why.

**New lessons**

- **L17 Judge verify by its exit status,** never by a `grep` of its output.
- **L18 App-wide services the first screen needs bind on the lazy parent route** in `ride.routes.ts`.
- **L19 Development-only behaviour gets a `*.development.spec.ts`** on Playwright's `development` project.
- **L20 Web Bluetooth types in `domain`:** a triple-slash reference, and `Uint8Array<ArrayBuffer>` encoders.

### 1.4 CI and hosting (2026-11-21)

**Applied from earlier**

- **L1 own worktree, links first; L2 port 4310 — saved time.** No nested link, no stale server.
- **L3 format first — little effect.** Prettier and `dotnet format` never failed.
- **L4 attribute components — did not apply.** **L5 bundle — checked: unchanged** at 257.46 kB, read
  from the CI log as well as locally.
- **L6 reuse the track — saved time. L7 contact sheet — partly.** The sheet's small tiles hid a
  clipped headline that a full-size frame of the encode showed, so the film was encoded twice.
- **L8 backend packages — saved time.** No package was needed: static files, fallbacks and headers are
  all in ASP.NET Core.
- **L9 backend fixtures — saved time.** `HostedAppApi` is one `ConfigureServices` override.
- **L10 scene ids, L12 zsh — saved time.** No blank scene and no shell trap.
- **L11 prove a double from the outside — saved time.** The in-memory web root was proven through the
  API, failing first with 401 for the right reason.
- **L13 lockfile — did not apply.** No package changed; the lesson itself was corrected at the start
  of this slice.

**What slowed it down**

- The host was open: Static Web Apps' linked backends route only `/api` and carry no WebSockets, which
  had to be confirmed before ADR 0026 could choose the API as the host.
- `dotnet run` took the launch profile's port and Development environment until
  `--no-launch-profile`.
- The tests' "no file" rule needed an in-memory `IFileProvider` for the web root.
- The pipeline could be proven only on GitHub: the branch was pushed to run it before the merge.
- A `headline--lg` title clipped its last letter's italic overhang inside the word reveal's mask;
  `headline--md`, as every other scene uses, does not.

**New lessons**

- **L14 Production-like local runs.** `dotnet run --no-launch-profile … -- --webroot <build>`.
- **L15 Prove a workflow on GitHub before merging.** Push the slice's branch, `gh run watch`, then
  delete the remote branch after the merge.
- **L16 In-memory web root.** `PostConfigure<StaticFileOptions>` with `InMemoryWebRoot`.

### 1.3 Test harness (2026-11-21)

**Applied from earlier**

- **L1 own worktree, links first — saved time.** Both links were made before anything ran, so nothing
  nested; the other session's checkout stayed untouched. Its one surprise is now L13.
- **L2 port 4310 — saved time.** No stale server.
- **L3 format first — little effect.** `prettier --write e2e` ran before every verify and the format
  check never failed; the one lint failure was missing types, which formatting cannot catch.
- **L4 attribute components, L5 bundle — did not apply.** No component and no app code changed.
- **L6 reuse the track, L7 contact sheet — saved time.** The sheet showed a clipped terminal line
  before the one encode.
- **L8 backend packages — saved time.** SignalR.Client 10.0.13 and TimeProvider.Testing 10.0.0 were
  chosen on the 10.x line and restored first time.
- **L9 backend fixtures — saved time.** The hub tests reused `SignedInProbeApi`; the span recorder
  became `EventProbe<T>` in one move, with every test green.
- **L10 scene ids — saved time.** Scenes were named for what they show (`strict`, `api`); none
  rendered blank.

**What slowed it down**

- zsh again: an unquoted `--include=*.cs` was globbed, and BSD `sed` ignored `\b`, so a rename did
  nothing until it was redone with perl.
- The e2e type check had no Web Bluetooth types; `@types/web-bluetooth` was added, and the lockfile
  change made verify install `node_modules` afresh in the worktree, in place of the link.
- With no app code calling Bluetooth, HTTP or the hub yet, each double needed an in-page driver
  (`AppCalls`) before its spec could fail for the right reason, and each guard needed `test.fail()`
  plus one run without it.

**New lessons**

- **L11 Prove a double from the outside.** Drive the browser API from the page through a helper until
  the app's client exists, prove each guard with `test.fail()`, and read the reason once without it.
- **L12 zsh and BSD tools.** Quote globs in arguments, and use `perl -pi -e` with `\b` for whole-word
  renames.
- **L13 A lockfile change gives the worktree its own install.** Verify's `npm ci` replaced the
  `node_modules` link with a fresh install in the worktree; the main checkout's copy was untouched.
  (First written as the reverse; corrected in 1.4 when `git worktree remove` met a real folder.
  Corrected again after 1.4: there, `npm ci` emptied the main checkout's `node_modules` through the
  link. Worktrees now get their own install; see L1 and L13.)

### 1.2 Backend skeleton (2026-11-21)

**Applied from earlier**

- **L1 own worktree — saved time.** The slice ran in
  `../wattzup-01-2-backend-skeleton` while another session kept editing the main checkout; nothing of
  theirs was staged, and verify ran there with `frontend/node_modules` symlinked. It cost two
  failed commands (zsh keeps `$VAR` as one word) and one nested link (the recorder had made `.cache/`
  before it was linked), so the lesson now says both.
- **L2 port 4310 — saved time.** No spec run met a stale server.
- **L3 format first — no effect.** `dotnet format` passed every time and the frontend did not change;
  kept for slices that edit configs.
- **L4 attribute components, L5 bundle — did not apply.** No component and no frontend import; the
  initial chunk stayed at 257.46 kB.
- **L6 reuse the track — saved time.** No search and no download.
- **L7 contact sheet, one encode — saved time.** The sheet showed a blank scene before any full
  encode, so the film was encoded once, at CRF 23.

**What slowed it down**

- .NET 10 tooling: EF Core 11 refuses .NET 10, xUnit v3 needs the Microsoft Testing Platform opt-in,
  `dotnet new` has no `-q`, and SqlClient's vulnerable `System.Security.Cryptography.Pkcs` failed
  the warnings-as-errors build.
- With no production endpoint behind authentication yet, the acceptance tests needed a test-only
  controller, a signed-in scheme and in-memory telemetry exporters before they could fail for the
  right reason.
- A scene named `errors` rendered blank: it collided with `#errors` in `film.css`.

**New lessons**

- **L8 Backend packages.** Pin EF Core to 10.0.x (`dotnet-ef` is 10.0.13), keep MediatR on 12.5.0,
  run tests with `dotnet test --solution Telo.Ride.slnx` (xUnit v3 needs the `test.runner` of
  `backend/global.json`), and add `System.Security.Cryptography.Pkcs`-style pins to
  `Directory.Packages.props` (transitive pinning is on). Try a package in a scratch class library
  before an ADR names it. Mark generated code (`Migrations/`) as `generated_code` in
  `backend/.editorconfig`.
- **L9 Backend acceptance tests.** One fixture per fault: subclass `TeloRideApi` and override
  `ConfigureServices` (for example `UnreachableDatabaseApi` replaces `IAppDbContext`). Until a
  feature brings its own endpoints and sign-in, `ProbeController` and `SignedInProbeApi` stand in.
  Await telemetry with `SpanRecorder.Await`, and check a guard is real by removing it once (without
  the `url.query` enrich the span held `?text=Redacted`). Capture a real response body for a film
  with a throwaway test, then delete it.
- **L10 Scene ids.** A scene's id becomes its DOM id, and `film.css` styles `#errors`, `#captions`,
  `#play`, `#frame` and `#stage`; name scenes for what they show (`refusals`, not `errors`).

### 1.1 Frontend workspace (2026-11-21)

**Applied from earlier:** none; this was the first slice.

**What slowed it down**

- Another session shared the checkout: it held port 4300, and its unstaged changes made
  `git rebase` refuse, so the rebase had to be redone in a separate worktree after the merge.
- The film took longer than the slice's code: finding and downloading a track behind Pixabay's
  bot check, two full encodes (the first, at CRF 21, came out at 16.6 MB, over the limit), and a
  round of frame fixes found only after rendering.
- Small check failures, each a separate verify run: Prettier on `angular.json`, `tsconfig.json` and
  `serve-dist.mjs`, `consistent-type-imports`, the component-selector rule, and the unit-test
  builder's "No tests found".

**New lessons**

- **L1 Shared checkout.** Other sessions edit the same working tree, push to the same branches and
  serve on the same ports. Next time, start in a worktree of your own:
  `git worktree add ../wattzup-<slice> -b journey/<slice> origin/telo-ride`, then
  `ln -s <repo>/frontend/node_modules ../wattzup-<slice>/frontend/node_modules`. Verify passes there
  as it does in the main checkout. Stage named paths (`git add <paths>`), never `git add -A`, and if
  the rebase meets someone else's changes, use a clean worktree rather than stashing their work.
- **L2 Ports.** `serve-dist` from another session often holds 4300, and Playwright reuses whatever
  answers there. Set `E2E_PORT=4310` for every spec and verify run from the start.
- **L3 Format first.** Angular CLI edits and hand edits to JSON configs fail Prettier, and new
  imports of types fail `consistent-type-imports`. Run `npm run format` and `npx eslint --fix` from
  `frontend/` before the first verify; each saves a whole verify cycle.
- **L4 Routing in presentation components.** `components` never imports the router, so the header's
  brand, its nav links and the button are attribute components: the host keeps the mock's BEM class
  (`app-header__nav-link`, `btn`), and the app adds `routerLink`, `routerLinkActive` and
  `ariaCurrentWhenActive="page"`. The ESLint selector rule accepts kebab-case `wz-` attributes. Reuse
  this for every link-like component instead of designing a new pattern. A 44 px hit area is a
  `::after` with `inset-block: min(0px, calc((100% - var(--target-comfortable)) / 2))`.
- **L5 Bundle.** Zoneless Angular with the router and the shell is already 257 kB raw (about 68 kB
  transferred) of a 264 kB warning and a 280 kB error. Anything a later slice adds goes in a lazy
  chunk; check `Initial total` in `npm run build` before committing a new import.
- **L6 Music.** Pixabay answers scripted downloads with 403. A headed Chromium opened through
  Playwright passes the check, and the file comes from `cdn.pixabay.com`. _Beautiful Boom Bap_ by
  Music_Unlimited is already in `docs/videos/assets/music/` and credited, measured at 92.99 BPM (a
  bar is 2.581 s, offset 0.009 s); reusing it saves the search.
- **L7 Film review.** One `--frame` render takes seconds and a full encode takes several minutes.
  Render one frame per scene and per act transition first, tile them into one sheet
  (`ffmpeg -i a.png -i b.png … -filter_complex hstack` or `tile`), fix, then encode once in the
  background with `--crf 23` while writing `README.md` and `script.md`. Known traps: on signal and
  bone fields `film.css` recolours the lockup, so do not put a lockup inside an ink card there; give
  `opening()` a `width` so the headline clears the device; the voice reads the purpose's
  parentheses as pauses while the picture and captions quote it exactly (`closing()` already does
  this).
