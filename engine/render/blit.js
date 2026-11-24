// Crisp and cheap: pictures that don't change from frame to frame (the ground's chunks, the sprites of buildings, props
// and furniture) are scaled to the screen's own pixels once, at the quality of the moment, then copied pixel for pixel
// every frame instead of being resampled every frame. The copy looks the same as drawing the picture scaled (it's the
// same scaling, done once), and costs a fraction: resampling a full screen of pictures at the best quality was most of
// a frame. Only while the zoom holds still (a zoom in motion draws the old way); a few new copies a frame, in strips,
// so arriving somewhere never stalls on them; the least recently seen are let go past a budget of pixels.
const LIMIT = 24e6, PER_FRAME = 520e3, STRIP = 260e3; // pixels kept, pixels scaled per frame, pixels per strip
export function makeBlit() {
  const M = new Map(); let kept = 0, k = 0, still = 0, q = 'high', spent = 0, on = true;
  const flush = document.createElement('canvas'); flush.width = flush.height = 1;
  const drop = e => { kept -= e.W * e.H; e.c.width = e.c.height = 0; };
  const B = {
    // once a frame: the scale (canvas pixels per world unit) and the smoothing quality the frame draws at
    frame(scale, quality, enabled = true, share = 1) { if (Math.abs(scale - k) > 1e-9 || quality !== q) { k = scale; q = quality; still = 0; } else still++; spent = PER_FRAME * (1 - share); on = enabled; }, // share: of the per-frame pixels (less while frames run long)
    // the picture `src` at exactly W x H device pixels, or null: then draw it the old way this frame (it is being made)
    get(src, W, H) {
      if (!on || !(W > 0 && H > 0)) return null;
      let e = M.get(src);
      if (e && e.W === W && e.H === H && e.q === q && e.done) { M.delete(src); M.set(src, e); return e.c; }
      if (still < 2 || spent >= PER_FRAME || W * H > 4e6) return null; /* the zoom is still moving, or this frame has done its share */
      if (!e || e.W !== W || e.H !== H || e.q !== q) { if (e) { M.delete(src); drop(e); }
        const c = document.createElement('canvas'); c.width = W; c.height = H; e = { c, g: c.getContext('2d'), W, H, q, row: 0, done: false }; M.set(src, e); kept += W * H;
        while (kept > LIMIT && M.size > 1) { const [s0, e0] = M.entries().next().value; if (e0 === e) break; M.delete(s0); drop(e0); } }
      // scale it in strips (each clipped out of the whole picture, so there are no seams), a frame's share at a time
      const g = e.g; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = q;
      while (e.row < H && spent < PER_FRAME) { const rows = Math.max(1, Math.min(H - e.row, Math.floor(STRIP / W)));
        g.save(); g.beginPath(); g.rect(0, e.row, W, rows); g.clip(); g.drawImage(src, 0, 0, W, H); g.restore(); e.row += rows; spent += W * rows; }
      flush.getContext('2d').drawImage(e.c, 0, 0, 1, 1); flush.width = 1; /* paint the strips now, inside this frame's share, not all at once later */
      if (e.row < H) return null; e.done = true; return e.c;
    },
    clear() { for (const e of M.values()) drop(e); M.clear(); },
    stable: () => on && still >= 2,
    stats: () => ({ n: M.size, mpx: +(kept / 1e6).toFixed(1), still, k }),
  };
  return B;
}

// The ground under the camera as one screen-sized picture. Holding still it is a single copy; when the camera moves,
// what is still on screen slides over (one copy) and only the strip that came into view is drawn from the chunks.
// paint(g, x, y, w, h) draws the ground for that rectangle of the screen into g (clipped to it by the caller).
export function makeGroundLayer() {
  let A = null, Bk = null, key = null, ox = 0, oy = 0;
  const fresh = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const strip = (c, x, y, w, h, paint) => { if (w <= 0 || h <= 0) return; const g = c.getContext('2d'); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); paint(g, x, y, w, h); g.restore(); };
  return {
    // returns the layer to copy onto the screen at 0,0, or null (draw the ground the old way this frame)
    draw(w, h, camX, camY, k, paint) {
      if (!A || A.width !== w || A.height !== h) { A = fresh(w, h); Bk = fresh(w, h); key = null; }
      const dx = camX - ox, dy = camY - oy;
      if (k !== key || Math.abs(dx) >= w || Math.abs(dy) >= h) { strip(A, 0, 0, w, h, paint); key = k; }
      else if (dx || dy) { const g = Bk.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'copy'; g.drawImage(A, -dx, -dy); g.restore();
        if (dx > 0) strip(Bk, w - dx, 0, dx, h, paint); else if (dx < 0) strip(Bk, 0, 0, -dx, h, paint);
        if (dy > 0) strip(Bk, 0, h - dy, w, dy, paint); else if (dy < 0) strip(Bk, 0, 0, w, -dy, paint);
        [A, Bk] = [Bk, A]; }
      ox = camX; oy = camY; return A;
    },
    reset() { key = null; },
  };
}
