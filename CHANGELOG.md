# Changelog

All notable changes to `typescript_local_ai` are documented here. The project
follows [Semantic Versioning](https://semver.org); while it is `0.x`, minor
versions may contain breaking changes.

## 0.2.0

- **Node:** the `@typescript_local_ai/native` addon now exists (in `native/`),
  so `typescript_local_ai` runs on Node through `rust_local_ai`: Apple
  Foundation Models, the Windows language model, Ubuntu inference snaps, Ollama
  and OpenAI-compatible local servers. Install it next to this package; without
  it Node still reports `unavailable` with the reason.
- Errors from the native addon keep their category (`cancelled`,
  `unsupported`, `invalid-input`, ...) instead of becoming `generation-failed`.
- First version published to npm. 0.1.0 was tagged on GitHub only.

## 0.1.0

First release.

- Core: `LocalAi`, `LocalAiSession`, typed `LocalAiError`, and the
  framework-neutral `LocalAiController`.
- Backends: the Chrome Prompt API in browsers, and a Node adapter for the
  planned `@typescript_local_ai/native` addon (reports `unavailable` until the
  addon ships).
- Subpaths: `/react` (`useLocalAi`, `"use client"`), `/vue` (`useLocalAi`),
  `/svelte` (`localAi` store), `/next` (`createLocalAiRoute`, `server-only`),
  `/testing` (`FakeBackend`).
