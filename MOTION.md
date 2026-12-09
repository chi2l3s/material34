# Living Motion — UI update

The existing shared sheet is the animated shell for its four launch buttons. `js/surface-morph.js` interpolates its position, width, height, and corner radius using a spring with retained velocity. The inner layout stays at its final dimensions and is revealed progressively. A directional SVG Gaussian blur follows velocity during transitions and is removed at rest. The actual sheet returns to the normal responsive CSS layout when open. No server, npm dependencies, or build step are needed.

The original data, search, API, and playback modules were not changed. Custom select menus unfold with the existing spring scheduler. Reduced-motion mode skips the spring; keyboard Escape, focus return, and focus trapping are supported.

Tests: module syntax and isolated Chromium panel fixture (360px and 1024px), including open, close, reverse, reduced-motion, and scrolling content. Full-page navigation was blocked by the test environment; no external API/media was requested. Motion blur is a visual approximation, not physical shutter sampling.
