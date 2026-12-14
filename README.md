# dsh-camera-button

A camera button for the [DeepSeek Harness](https://github.com/deepseek-ai/DeepSeek-Harness) conversation composer. It adds a 📷 button to `conversation.input.left`; tapping it opens the device camera (`capture="environment"`) and the photo becomes a normal image attachment in the current draft.

> Installable from npm as [`dsh-camera-button`](https://www.npmjs.com/package/dsh-camera-button).

## Screenshot

The button sits to the right of the `+` button in the composer tool row. A captured photo appears as an image chip above the input; the `×` on the chip removes it.

![Camera button and captured photo attachment in the DSH composer](camera-verified.png)

## Features

- Camera button rendered into `conversation.input.left` via the Client slot API.
- Hidden `<input type="file" accept="image/*" capture="environment">`; on mobile this opens the camera directly.
- Uses the normal draft-attachment pipeline (`createDrafts` + `addAttachments`), so photos behave like any other uploaded image.
- Respects upload permission, session mode (continuable subagent only), busy phase, and the installed `imageLimits` (media types, per-image size, total size, count).
- Locale dictionaries for zh/en/ja/es/fr/de/ru/pt; no runtime network calls, timers, workers, or listeners.

## Requirements

- DeepSeek Harness `^0.3.0-rc.1`
- Web UI profile with image upload enabled and an `imageLimits` projection available.

## Install

Install from npm through the Plugin Manager:

```bash
dsh plugin install dsh-camera-button
```

Or add it to the profile and link a local checkout:

```bash
pnpm add link:/path/to/dsh-camera-button
```

Either way, add `dsh-camera-button` to `dsh.profile.bundles` in the profile `package.json`, then reload the Web UI. The camera button appears in the composer toolbar.

## Files

| Path | Purpose |
| --- | --- |
| `index.js` | Host entry, empty `apply()` (UI-only plugin) |
| `client.js` | Client module: locale, styles, slot injection, camera input |
| `cordis.patch.yml` | Registers `composer-camera` in the profile |
| `locale/*.json` | UI strings and plugin metadata |
| `docs/preview.svg` | Text-free feature illustration for the DSH detail page |
| `docs/DETAIL.md`, `docs/DETAIL.zh.md` | Detail documents referencing the illustration |
| `camera-verified.png` | Screenshot used by this README |
| `icon.svg` | Plugin Manager icon |

## Verification

Verified on DSH 0.3.0-rc.1 with headless Chromium + CDP against the live Web UI:

- button renders in `conversation.input.left`
- clicking the button triggers the hidden camera input
- injecting a PNG creates an image attachment chip
- removing the chip clears the attachment

Actual system-camera invocation on a phone was not verified by the author.
