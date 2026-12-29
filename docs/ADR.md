# Architecture Decision Records

Architecture-related decisions extracted from the committed git history. Where a commit message gives no reason, the design documents under `openspec/changes/archive/` fill the gap. "Rationale unknown" means neither source records one; many of these decisions were inherited from the upstream project this repository was forked from.

---

## ADR-001: Tauri v2 + React + Bun — base stack of the desktop app

**Date**: 2026-06-02 (initial commit `5111102` onward)
**Status**: Accepted

**Context**: The goal is a desktop app that presents local Markdown files as a Kanban board. Rationale unknown for the choice of stack (inherited from upstream).

**Decision**: Combine Tauri v2, which uses a Rust backend and the system WebView, with a React + TypeScript + Vite frontend. Use Tailwind CSS v4 for styling (`4ea5bcc`), Bun as the package manager, and mise to manage tool versions (`08b9da7`).

**Consequences**: File operations and permission checks can be concentrated in Rust. Running only the frontend in a browser does not work, because the Tauri APIs are unavailable there.

---

## ADR-002: Markdown files as the single source of truth — tasks expressed in frontmatter

**Date**: 2026-06-02 (initial commit `7b1e0e7` onward)
**Status**: Accepted

**Context**: Tasks should be stored in a form that users can read and write directly with other editors and tools.

**Decision**: Store each task as one `.md` file: the file name is the title, the YAML frontmatter holds the attributes, and the body is the task content. There is no dedicated database.

**Consequences**: No data migration or export is needed, and the app coexists with external tools. In return, listing tasks requires scanning files (ADR-011), and external changes must be detected (ADR-003).

**Update-001 (2026-06-04, `ff4ab84`)**: Migrated from the deprecated `serde_yaml` to `yaml-rust2`.

**Update-002 (2026-06-12, `c8a9ffc`)**: Allowed `/` in task titles. It used to be replaced with `-`; it is now encoded as U+2215 (DIVISION SLASH) on disk and decoded for display.

---

## ADR-003: Auto-refresh with `tauri-plugin-fs` watch — following external changes

**Date**: 2026-06-02 (initial commit `4310b46` onward)
**Status**: Accepted

**Context**: Changes made in external editors should appear on the board automatically.

**Decision**: Use `watch` from the official `tauri-plugin-fs` plugin, driven by the frontend. It is cross-platform, has built-in debouncing, and protects access through scopes. In the same change, keep the selected directory in Rust state and have the backend verify that write targets are inside the workspace.

**Consequences**: No custom watcher is needed. Every watched directory must be registered with the fs scope.

**Update-001 (2026-06-03, `c9e6df2`)**: Fixed the watcher not working after a restart by also registering the fs scope when the workspace is restored.

---

## ADR-004: Adopt React Compiler — no manual memoization

**Date**: 2026-06-03 (initial commit `0a438ca` onward)
**Status**: Accepted

**Context**: The project needed an approach to optimizing re-renders. Rationale unknown for the adoption (inherited from upstream).

**Decision**: Add `babel-plugin-react-compiler` to the Vite build and remove manual memoization such as `useCallback` (`d6a9aff`).

**Consequences**: Components are simpler to write. The build depends on a Babel plugin, and tests run with the same transform enabled (ADR-018).

---

## ADR-005: Drag and drop with `@dnd-kit/react` — migration from `@hello-pangea/dnd`

**Date**: 2026-06-03 (initial commit `82c8e94` onward)
**Status**: Accepted

**Context**: Users should be able to change a task's status by moving its card between columns. `@hello-pangea/dnd` was chosen first for its declarative API and built-in animations, over `@dnd-kit` (more code), `@atlaskit/pragmatic-drag-and-drop` (too low-level), and `react-beautiful-dnd` (deprecated).

**Decision**: Migrate to `@dnd-kit/react` and `@dnd-kit/helpers` on the same day (`e2a343c`), and make the whole card the drag handle. Rationale unknown for the migration (inherited from upstream).

**Consequences**: The same library also covers column reordering (`0f6cc1e`) and reordering in the settings screen (`9e49931`).

---

## ADR-006: Persist task order as decimals — fractional indexing

**Date**: 2026-06-03 (initial commit `438e279` onward)
**Status**: Accepted

**Context**: Card order must be saved. Renumbering a whole column rewrites more files as the number of tasks grows. Lexorank is complex to implement and makes the frontmatter harder to read.

**Decision**: Store an `f64` in the frontmatter `order` field and assign the midpoint between the neighbors on each move. Renumber the whole column (`renumber_tasks`) only when precision runs out or `order` is missing.

**Consequences**: A normal move writes a single file. Existing files without `order` are sorted by title, which keeps backward compatibility.

---

## ADR-007: Store workspace settings in `.cork.json` — settings live next to the data

**Date**: 2026-06-03 (initial commit `901dc34` onward)
**Status**: Accepted

**Context**: Status definitions should be separate for each workspace. A directory such as `.cork/config.json` would invite unrelated files, and `cork.config.json` without the dot would be too prominent, so both were rejected.

**Decision**: Save settings as a JSON object in a single `.cork.json` file at the workspace root. App-wide settings stay in `tauri-plugin-store`.

**Consequences**: Settings move together with the workspace. Because users can edit the file directly, the app must cope with invalid content.

**Update-001 (2026-06-08, `cdb7599`)**: `.cork.json` is no longer created until the user changes a setting.

**Update-002 (2026-07-04, `a1e07e4`)**: Centralized reads and writes in `cork_config.rs` when the workspace name was added. A process-wide lock serializes writes so that multiple windows do not erase each other's keys, and malformed files are never overwritten.

---

## ADR-008: Structure the frontend with Atomic Design — dependency direction enforced by lint

**Date**: 2026-06-04 (initial commit `5cfaee9` onward)
**Status**: Accepted

**Context**: The dependency direction between components, and the places allowed to call Tauri APIs, needed to be explicit.

**Decision**: Split `src/` into atoms / molecules / organisms / templates / pages. Restrict `invoke()` and `listen()` to `src/api/` and plugin-fs to `src/hooks/`, and enforce these limits and the layer boundaries with lint rules.

**Consequences**: Violations are caught before review. Each new file requires a decision about which layer it belongs to.

---

## ADR-009: Split the Rust backend by domain — breaking up `lib.rs`

**Date**: 2026-06-05 (initial commit `6467e31` onward)
**Status**: Accepted

**Context**: Backend logic was concentrated in `lib.rs`.

**Decision**: Split it into modules such as `state`, `task`, `status`, `workspace`, `security`, `frontmatter`, and `error`, leaving `lib.rs` to register plugins and commands.

**Consequences**: Unit tests could be added per module (`9073287`). The bodies of `#[tauri::command]` functions need the Tauri runtime and are not covered by tests.

---

## ADR-010: Adopt oxlint + oxfmt — migration from Biome

**Date**: 2026-06-05 (initial commit `776d649` onward)
**Status**: Accepted

**Context**: Biome was originally used for linting and formatting (`3584580`). Rationale unknown for the migration (inherited from upstream).

**Decision**: Replace linting with oxlint and formatting with oxfmt, and move the import restrictions from ADR-008 to `.oxlintrc.json`.

**Consequences**: oxfmt also sorts imports and Tailwind classes. When an oxfmt upgrade changes its output, the `fmt:check` step in CI is affected.

**Update-001 (2026-12-30, `bce067c`, `8694426`)**: Upgraded oxfmt to 0.84.0 to pull in a patched `tinypool`, and reformatted the files whose output changed.

---

## ADR-011: Lighter task listing — partial reads and parallel processing

**Date**: 2026-06-05 (initial commit `33f9c8b` onward)
**Status**: Accepted

**Context**: Because files are the source of truth (ADR-002), listing tasks requires reading the files in the workspace.

**Decision**: `list_tasks` reads only the frontmatter and the beginning of the body; `get_task` fetches the full body when a task is opened. Files are processed in parallel with rayon (`4621b2e`).

**Consequences**: Listing performs less I/O. Because list data does not contain the full body, opening a task needs an additional fetch.

**Update-001 (2026-06-07, `87c62c9`)**: Changed the body preview from 2 lines to 100 characters.

---

## ADR-012: Build Modal on a `div` — moving away from native `<dialog>`

**Date**: 2026-06-06 (initial commit `a168736` onward)
**Status**: Accepted

**Context**: Modal was first migrated to the native `<dialog>` element for its focus trap and inert background. However, `showModal()` renders in the browser's top layer, so toast notifications were hidden behind the backdrop.

**Decision**: Rebuild Modal as a `div` with `role="dialog"` and `aria-modal="true"`, and implement the focus trap, Escape handling, and focus restoration manually (`527b2e5`).

**Consequences**: Toasts can appear above modals. The project now maintains the accessibility behavior itself, and follow-up fixes were needed, such as support for stacked modals (`5a7f0b3`).

---

## ADR-013: Automate releases with release-please — single source for the version

**Date**: 2026-06-08 (initial commit `1df6161` onward)
**Status**: Superseded (ADR-021)

**Context**: Version bumps and the release procedure should be automated.

**Decision**: Create releases with release-please and publish the Homebrew Cask automatically (`4bcc046`). Keep the version only in `package.json`, which `tauri.conf.json` references (`e562a40`, `753084d`).

**Consequences**: Versions cannot drift apart. Keeping the version in `package.json` is still in effect.

**Update-001 (2026-07-11, `06d0dbf`)**: Removed the release-please workflow in the same commit that removed the in-app updater (ADR-017). Rationale unknown.

---

## ADR-014: Multiple windows in one process — state separated by window label

**Date**: 2026-06-09 (initial commit `a640fa4` onward)
**Status**: Accepted

**Context**: Users should be able to open several workspaces at once. Keying state by workspace path was rejected because two windows on the same workspace would affect each other. One `AppState` per window is not possible because Tauri manages only one instance per type.

**Decision**: Hold a `Mutex<HashMap<String, WindowState>>` in `AppState`, keyed by `WebviewWindow::label()`. The workspace, cache, and reconciliation snapshot are guarded by a single lock.

**Consequences**: Windows work independently, and the way the frontend calls commands is unchanged. Commands that use the workspace must take a `WebviewWindow` argument.

---

## ADR-015: Embed an MCP server in the app — Streamable HTTP with Bearer authentication

**Date**: 2026-06-10 (initial commit `503fb49` onward)
**Status**: Accepted

**Context**: AI clients should be able to work with tasks. The stdio transport assumes that the client spawns the server as a child process, which does not fit a long-running GUI app. A separate bridge binary would add distribution and maintenance work.

**Decision**: Embed a Streamable HTTP server built with `rmcp` and `axum`. Listen only on `127.0.0.1` at the fixed port 8569, and require a static Bearer token. An HTTP header specifies the target workspace. The server is off by default, and if the port cannot be bound, the app shows an error instead of falling back to another port.

**Consequences**: The server is exposed only when the user explicitly enables it. Because the port is fixed, the server cannot start if another app is using it.

**Update-001 (2026-06-12, `aa64d7b`)**: Clarified in the server instructions that tasks are updated by editing files directly, not through an MCP tool.

**Update-002 (2026-06-14, `3dcb33b`)**: Added a dedicated `update_task_title` tool, because titles follow a file name encoding (ADR-002) and cannot be renamed by editing the file.

**Update-003 (2026-09-17, `a8ebc77`)**: Upgraded `rmcp` from 1.7.0 to 2.1.0.

---

## ADR-016: Use Lexical for the body editor — the storage format stays Markdown

**Date**: 2026-06-11 (initial commit `05f7875` onward)
**Status**: Accepted

**Context**: The task body should be edited as WYSIWYG instead of in a `<textarea>`, without changing the file format or the backend commands.

**Decision**: Build `MarkdownEditor` as a molecule on top of Lexical and exchange only Markdown strings with the outside. A fully controlled component that syncs its value on every render was rejected as fragile (for example, cursor jumps), so the initial value is passed only once, on mount.

**Consequences**: Tables (`cfa40b1`), task lists (`e1a2982`), and syntax highlighting (`3c6973e`) could be added while keeping the storage format. The bundle is larger, and saving may normalize Markdown notation. Several fixes were needed to preserve content across load and save (`8609842`, `d517bff`).

---

## ADR-017: In-app auto-updater — introduced, then removed

**Date**: 2026-06-26 (initial commit `c57fdba` onward)
**Status**: Deprecated

**Context**: Updating relied on downloading the DMG again or running `brew upgrade`, and the app could not prompt users to update. Sparkle was rejected because it needs a Swift bridge, and a custom implementation because it would reinvent signature verification and similar work.

**Decision**: Adopt `tauri-plugin-updater`, reading `latest.json` from GitHub Releases.

**Consequences**: Users could check for updates in the app, but signing keys and update artifacts had to be managed.

**Update-001 (2026-07-11, `06d0dbf`, `a81d484`)**: Removed the auto-updater, along with the remaining menu item and updater configuration. Rationale unknown. The app currently has no in-app update mechanism.

---

## ADR-018: Test the frontend with Vitest browser mode — verification in a real browser

**Date**: 2026-06-27 (initial commit `b98098f` onward)
**Status**: Accepted

**Context**: The editor depends on selection and focus and needs tests. jsdom requires several polyfills, and happy-dom has similar fidelity gaps. Jest and `bun test` cannot share the Vite configuration.

**Decision**: Use Vitest 4 browser mode and run tests in Chromium through Playwright. Keep test files next to the source they cover.

**Consequences**: There are no polyfills to maintain. CI must install Chromium. `vitest` and `@vitest/browser-playwright` must stay on the same version.

**Update-001 (2026-12-26, `052e578`)**: Aligned the mixed Vitest package versions to 4.1.11.

**Update-002 (2026-12-30, `bce067c`)**: Upgraded both packages together to 4.1.12, which contains security fixes.

---

## ADR-019: Ship the CLI inside the app — arguments forwarded to the running instance

**Date**: 2026-06-13 (initial commit `81ad0a7` onward)
**Status**: Accepted

**Context**: Users should be able to open a workspace from the terminal, without version drift between the app and the CLI and without a separate installation.

**Decision**: Make the CLI a separate crate with few dependencies and bundle it through Tauri's `externalBin`. The CLI only launches the app executable next to it, and `tauri-plugin-single-instance` forwards the arguments to the running app (`bd357b8`). The version is embedded from `package.json` at build time.

**Consequences**: Installing the app also installs the CLI. `tauri-plugin-single-instance` must be the first plugin registered. The CLI is built only for the host, so each architecture needs its own build environment (ADR-021).

---

## ADR-020: Supported platforms — from macOS-only to cross-platform

**Date**: 2026-06-09 (initial commit `5f98970` onward)
**Status**: Accepted

**Context**: The app was originally macOS-only, and code for Windows, Linux, and mobile was removed. The Corkly fork later widened the scope.

**Decision**: Support Windows (NSIS), Linux (deb / AppImage), and macOS (app / dmg) (`a81d484`). Gate macOS-specific code with `#[cfg(target_os = "macos")]`. On Windows, install per user so that administrator rights are not needed.

**Consequences**: The app runs in more environments, but must be built and verified on three operating systems. The installers are not signed with a trusted certificate, so the OS shows a warning on first launch.

**Update-001 (2026-07-11, `030a167`, `5301f3c`, `13b5563`)**: Renamed Cork to Corkly in the icons, frontend identifiers, and documentation. `.cork.json` and the app identifier `me.koki.cork` keep their original names.

---

## ADR-021: Tag-triggered draft releases — artifacts for every OS in one release

**Date**: 2026-12-26 (initial commit `b5d38c5` onward)
**Status**: Accepted

**Context**: After release-please was removed (ADR-013), the project needed a way to publish installers for several operating systems together. If each OS job created its own draft, releases would be duplicated.

**Decision**: Run CI only when a version tag is pushed. After linting and tests, the `draft` job creates a single draft release, and each OS build attaches its installers to it. If any build fails or is cancelled, the `cleanup` job deletes the draft (`02fb73b`). macOS is built separately for Apple Silicon and Intel.

**Consequences**: Releases with missing artifacts are prevented, and a person can review the draft before publishing. However, CI does not run linting or tests on pushes to main or on pull requests, and a failure requires re-running all jobs.

---

## ADR-022: Supply chain protection — pinned dependencies and delayed updates

**Date**: 2026-06-02 (initial commit `b6b9ad4` onward)
**Status**: Accepted

**Context**: Attacks through dependencies or GitHub Actions, and unintended updates, should be prevented.

**Decision**: Pin npm packages to exact versions and do not install versions published less than 7 days ago (`3eeb20a`). Scan for secrets with gitleaks before each commit (`a174358`). Pin GitHub Actions to commit SHAs (`f66d195`).

**Consequences**: Builds are more reproducible. However, a newly published fix cannot be installed for 7 days, and pinned versions need continuous updates.

**Update-001 (2026-07-11, `a81d484`)**: Added `setup-takumi-guard-npm` to CI. GitHub Actions temporarily went back to tag references in this commit.

**Update-002 (2026-12-26, `b5d38c5`)**: Pinned the GitHub Actions used in CI to commit SHAs again.

**Update-003 (2026-12-30, `bce067c`)**: Forced patched versions of `happy-dom` and `minimatch` through `overrides`, because the ranges declared by their parent packages do not include the fixes. The overrides can be removed once the parents support the patched versions.

**Update-004 (2026-12-30, `02dccde`, `238ac1f`)**: Also pinned the GitHub Actions used by the React Doctor workflow to commit SHAs.
