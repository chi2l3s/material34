# Living Motion II — UI hotfix

**Everything flows.** UI motion is physical, interruptible and idle by default.

## Modules
- `scheduler.js`: shared on-demand animation frame queue.
- `spring.js`, `tokens.js`: interruptible spring values and mass presets.
- `morph.js`, `blur.js`: destination shell morphs and directional velocity blur.
- `dock.js`, `glass.js`: independent active indicators, compact scrolling mode and optional optical intensity changes.
- `gesture.js`: elastic range feedback; switches build on `living.js` drag behavior.
- `layout.js`: small stable-key FLIP groups; the infinite feed is deliberately excluded.

The previously existing settings-panel `SurfaceMorph` and pointer press engine share the same frame scheduler. The existing glass filters are used on floating chrome, not nested inputs. The card-to-detail transition animates the destination shell using clipping; it is not a morph between two media textures. Search presentation is restored to the pre-II dropdown. Toasts remain at their fixed position and fade without directional blur or spring motion. Reduced motion disables movement and native input semantics remain available. No npm installation or build is needed.

## Install
Unpack into the static site root. The archive retains the `material34-main/` prefix. Query, API, and stored state implementations are unchanged. No external API or media endpoint was accessed in validation.

## Validation
The hotfix restores the previous search open/close implementation and removes toast-origin tracking. Other motion modules are unchanged. No external API or media endpoint was accessed.
