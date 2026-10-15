/* Image-only scroll sequence. No video player or generated intermediate frames. */
(function (root) {
  'use strict';
  function create(options) {
    const total = options.total, now = options.now || (() => performance.now());
    const budget = options.byteBudget || 64 * 1024 * 1024;
    const maxConcurrent = options.maxConcurrent || 4;
    const cache = new Map(), failures = new Map(), retryAt = new Map(), pending = new Map();
    let center = 1, direction = 1, active = false, moving = true, disposed = false;
    let queue = [], bytes = 0, peakBytes = 0, averageMs = 0, completed = 0, generation = 0;
    let retryTimer = null, lastSignature = '', previewBytes = options.frameBytes || 960 * 540 * 4;
    const clamp = n => Math.max(1, Math.min(total, Math.round(n)));
    const keyFor = (id, quality) => `${quality}:${id}`;
    const concurrency = () => Math.min(maxConcurrent, averageMs && averageMs < 350 ? 4 : 2);
    function prune() {
      const protectedEntry = nearest(center);
      const victims = [...cache.values()].filter(entry => entry !== protectedEntry).sort((a, b) => Math.abs(b.id - center) - Math.abs(a.id - center));
      while (bytes > budget && victims.length) {
        const entry = victims.shift();
        cache.delete(entry.key); bytes -= entry.bytes;
      }
      peakBytes = Math.max(peakBytes, bytes);
    }
    function rebuild() {
      if (!active || disposed) { queue = []; return; }
      const ids = [center];
      // Nearby reverse frames stay available; most look-ahead follows the user's direction.
      for (let d = 1; d <= 12; d++) {
        ids.push(center + direction * d);
        if (d <= 4) ids.push(center - direction * d);
      }
      const capacity = Math.max(1, Math.min(17, Math.floor((budget - (options.originalFor ? 1920 * 1080 * 4 : 0)) / previewBytes)));
      queue = ids.filter(id => id >= 1 && id <= total).slice(0, capacity).map(id => ({id, quality: 'preview'}));
      if (!moving && options.originalFor && !options.saveData) queue.splice(1, 0, {id: center, quality: 'original'});
      queue = queue.filter(job => {
        job.key = keyFor(job.id, job.quality);
        return !cache.has(job.key) && !pending.has(job.key) && (failures.get(job.key) || 0) < 3;
      });
    }
    function pump() {
      if (!active || disposed) return;
      while (pending.size < concurrency() && queue.length) {
        const index = queue.findIndex(job => (retryAt.get(job.key) || 0) <= now());
        if (index < 0) {
          if (!retryTimer) retryTimer = setTimeout(() => { retryTimer = null; rebuild(); pump(); }, 800);
          break;
        }
        const job = queue.splice(index, 1)[0];
        const image = new root.Image(), started = now();
        const fallback = job.quality === 'preview' && (failures.get(job.key) || 0) >= 2 && options.originalFor;
        let settled = false;
        const timer = setTimeout(() => finish(false), options.timeoutMs || 15000);
        const request = {id: job.id, image, timer, cancel: () => { settled = true; clearTimeout(timer); image.onload = image.onerror = null; image.src = ''; }};
        pending.set(job.key, request);
        image.decoding = 'async';
        image.fetchPriority = job.id === center ? 'high' : 'low';
        function finish(ok) {
          if (settled || disposed) return;
          settled = true; clearTimeout(timer); image.onload = image.onerror = null; pending.delete(job.key);
          if (!ok) {
            image.src = '';
            const count = (failures.get(job.key) || 0) + 1;
            failures.set(job.key, count); retryAt.set(job.key, now() + count * 800);
          } else {
            const elapsed = now() - started;
            averageMs = averageMs ? averageMs * .8 + elapsed * .2 : elapsed;
            completed++;
            const entry = {...job, image, bytes: image.naturalWidth * image.naturalHeight * 4, generation: ++generation};
            if (job.quality === 'preview') previewBytes = Math.max(previewBytes, entry.bytes);
            cache.set(job.key, entry); bytes += entry.bytes;
            failures.delete(job.key); retryAt.delete(job.key); prune();
            options.onReady?.(entry);
          }
          rebuild(); pump();
        }
        image.onload = async () => {
          try { if (image.decode) await image.decode(); finish(image.naturalWidth > 0); }
          catch { finish(false); }
        };
        image.onerror = () => finish(false);
        image.src = job.quality === 'original' || fallback ? options.originalFor(job.id) : options.srcFor(job.id);
      }
    }
    function plan(n, settings = {}) {
      const next = clamp(n), nextActive = settings.active !== false, nextMoving = settings.moving !== false;
      const signature = `${next}:${nextActive}:${nextMoving}`;
      if (signature === lastSignature || disposed) return;
      lastSignature = signature;
      if (next !== center) direction = next > center ? 1 : -1;
      center = next; active = nextActive; moving = nextMoving;
      // Large jumps must not wait for obsolete downloads to finish or time out.
      for (const [key, request] of pending) if (active && Math.abs(request.id - center) > 36) {
        request.cancel(); pending.delete(key);
      }
      prune(); rebuild(); pump();
    }
    function nearest(n) {
      n = clamp(n);
      const original = cache.get(keyFor(n, 'original')), preview = cache.get(keyFor(n, 'preview'));
      if (original) return original;
      if (preview) return preview;
      let best = null;
      for (const entry of cache.values()) if (!best || Math.abs(entry.id - n) < Math.abs(best.id - n)) best = entry;
      return best;
    }
    function dispose() {
      disposed = true; if (retryTimer) clearTimeout(retryTimer);
      for (const request of pending.values()) request.cancel();
      pending.clear(); cache.clear(); queue = []; bytes = 0;
    }
    return {plan, nearest, dispose, stats: () => ({center, direction, inFlight: pending.size, queued: queue.length, decodedBytes: bytes, peakDecodedBytes: peakBytes, completed, averageLoadAndDecodeMs: averageMs, concurrency: concurrency()})};
  }

  function createRenderer(image, options = {}) {
    let mode = options.mode || 'img', canvas = null, context = null, last = '', draws = 0;
    let lastWidth = 0, lastHeight = 0, drawMs = 0;
    if (mode === 'canvas') {
      canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
      canvas.style.filter = getComputedStyle(image).filter;
      context = canvas.getContext('2d', {alpha: false});
      if (context) image.before(canvas); else { canvas = null; mode = 'img'; }
    }
    function draw(entry) {
      if (!entry) return false;
      const token = `${entry.key || entry.id}:${entry.generation || 0}`;
      const box = image.parentElement.getBoundingClientRect();
      const resized = mode === 'canvas' && (lastWidth !== box.width || lastHeight !== box.height);
      if (token === last && !resized) return false;
      const started = performance.now();
      if (mode === 'canvas') {
        if (box.width < 1 || box.height < 1) return false;
        if (resized) {
          const scale = Math.min(root.devicePixelRatio || 1, options.maxDpr || 1.5, Math.sqrt(3000000 / (box.width * box.height)));
          canvas.width = Math.round(box.width * scale); canvas.height = Math.round(box.height * scale);
          lastWidth = box.width; lastHeight = box.height;
        }
        const source = entry.image, ratio = Math.max(canvas.width / source.naturalWidth, canvas.height / source.naturalHeight);
        const width = source.naturalWidth * ratio, height = source.naturalHeight * ratio;
        try { context.drawImage(source, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height); image.style.visibility = 'hidden'; }
        catch { canvas.remove(); canvas = null; mode = 'img'; image.style.visibility = ''; image.removeAttribute('srcset'); image.src = entry.image.src; }
      } else { image.removeAttribute('srcset'); image.src = entry.image.src; }
      image.dataset.frame = String(entry.id); image.dataset.quality = entry.quality || 'preview';
      image.dataset.renderer = mode;
      last = token; draws++; drawMs += performance.now() - started;
      return true;
    }
    return {draw, stats: () => ({mode, draws, submissionMs: drawMs, canvasBytes: canvas ? canvas.width * canvas.height * 4 : 0}), dispose: () => {canvas?.remove(); image.style.visibility = '';}};
  }
  root.RTHero = {create, createRenderer};
})(globalThis);