# Portfolio image-sequence optimization

The portfolio remains a 750-frame image sequence. Original WebP files are retained. No video player, synthesized frames, or replacement architectural imagery is introduced.

## Generated assets

| Set | Total encoded bytes | Reduction versus original |
| --- | ---: | ---: |
| Original | 59,769,564 | — |
| Mobile preview, up to 960 px | 27,704,992 | 53.6% |
| Desktop preview, up to 1280 px | 45,084,072 | 24.6% |

These are full-sequence totals, not initial page downloads. Original-quality frames downloaded during idle add to traffic. The encoder checks each output against the source size and retains the source if recompression is larger. `media/hero/manifest.json` records the source digest and measured totals. `tools/build_frame_variants.py` regenerates assets using Pillow 11.3.0. The user-approved temporary GitHub Actions writer was removed after generation; no automatic writer is required at runtime.

## Runtime behavior

- Variant chosen at startup at a 900 CSS-pixel breakpoint.
- Image decode completes before a frame becomes eligible for drawing.
- Directional look-ahead, maximum four requests in flight, bounded retries and request timeout.
- Preview cache sized from decoded bytes (32 MiB mobile, 64 MiB desktop), not compressed transfer size. This is not a claim about total browser RAM: the displayed image, in-flight decoding, renderer surface and browser caches add overhead.
- Original-quality current frame requested after scroll settles for at least 650 ms; disabled when the browser advertises Save-Data.
- Queue pauses outside the hero or when hidden. Existing requests may finish.
- Time-based smoothing keeps the same easing timescale on different refresh rates.
- Existing IMG renderer remains the default. `?heroRenderer=canvas` selects the Canvas comparison implementation; unsupported or failed Canvas drawing falls back to IMG.

## Verification and comparison

Run `node --test tests/hero-sequence.test.js`. Tests cover decode gating, direction changes, byte-bound cache convergence, original quality on idle, Save-Data, hidden/offscreen queue behavior, retries, original fallback, and request timeout.

`checks/frame-comparison.html` compares IMG → Canvas → Canvas → IMG against the same 24 fully decoded frames. It reports request/decode startup, frame-interval p95, stalls over 50 ms, rendering-call time, decoded sample size and Canvas backing-store size. Renderer-call time does not measure GPU completion. Network startup depends on cache state; the warm renderer comparison isolates rendering from loading.

Physical iPhone/Safari and Android/Chrome testing is still required. Desktop viewport resizing is not evidence of physical mobile performance. No unmeasured claim of smooth 60 fps or universal compatibility should be made.