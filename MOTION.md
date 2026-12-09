# Living Motion II

**Everything flows.** UI motion is physical, interruptible and idle by default.

## Modules
- `scheduler.js`: shared on-demand animation frame queue.
- `spring.js`, `tokens.js`: interruptible spring values and mass presets.
- `morph.js`, `blur.js`: destination shell morphs and directional velocity blur.
- `search.js`: joined matte search surface.
- `dock.js`, `glass.js`: independent active indicators, compact scrolling mode and optional optical intensity changes.
- `gesture.js`: elastic range feedback; switches build on `living.js` drag behavior.
- `layout.js`: small stable-key FLIP groups; the infinite feed is deliberately excluded.

The previously existing settings-panel `SurfaceMorph` and pointer press engine share the same frame scheduler. The existing glass filters are used on floating chrome, not nested inputs. The card-to-detail transition animates the destination shell using clipping; it is not a morph between two media textures. The toast grows from the most recent interaction when available, otherwise from a compact fallback. Reduced motion disables movement and native input semantics remain available. No npm installation or build is needed.

## Install
Unpack into the static site root. The archive retains the `material34-main/` prefix. Query, API, and stored state implementations are unchanged. No external API or media endpoint was accessed in validation.

## Validation
ES-module syntax checks passed. Chromium component checks with a neutral offline fixture passed at 360 and 1024 px: search expansion and collapse, independently active dock pills, settings panel, range bubble, detail shell open/close, and toast cleanup. Full site navigation is blocked in the test environment. Network operation, playback and production FPS were not measured.
