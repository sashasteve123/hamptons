#!/usr/bin/env python3
"""Bake restyleable people from painted source art (development tool).

For every source person named in worlds/<world>/art/cast.json this writes, into worlds/<world>/art/people/:
  <Name>-walk.webp      nine walking frames in a row (front, side, back x three steps), painted pixels
  <Name>-walk-mask.png  a label for every pixel: 1 skin, 2 hair, 3 main garment, 4 second garment, 5 keep as painted
  <Name>-face.webp      the portrait, lifted off its background (transparent around the figure)
  <Name>-face-mask.png  the same labels for the portrait
  people.json           frame boxes, foot points and each label's reference colour
At runtime the engine repaints hair, skin and garments in a character's colours, keeping the painted light and shade.

Usage: python3 tools/bake-people.py hamptons
"""
import json, os, sys
import numpy as np
import cv2
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'tools', 'moors-src')
WORLD = sys.argv[1] if len(sys.argv) > 1 else 'hamptons'
OUT = os.path.join(ROOT, 'worlds', WORLD, 'art', 'people')
CAST = json.load(open(os.path.join(ROOT, 'worlds', WORLD, 'art', 'cast.json')))
M = json.load(open(os.path.join(SRC, 'manifest.json')))
WALK_SCALE = 0.5          # sources are painted large; half size is still sharper than the screen needs
FACE_SIZE = (360, 480)    # portrait size kept
FRAMES = [('front', 0), ('front', 1), ('front', -1), ('side', 0), ('side', 1), ('side', -1), ('back', 0), ('back', 1), ('back', -1)]
SKIN, HAIR, GA, GB, KEEP = 1, 2, 3, 4, 5

_sheets = {}
def sheet(path):
    if path not in _sheets: _sheets[path] = Image.open(os.path.join(SRC, 'sheets', os.path.basename(path))).convert('RGBA')
    return _sheets[path]

def lab(rgb):  # rgb uint8 (...,3) -> float Lab (L 0..100)
    a = cv2.cvtColor(rgb.reshape(-1, 1, 3).astype(np.uint8), cv2.COLOR_RGB2LAB).reshape(rgb.shape).astype(np.float32)
    a[..., 0] *= 100 / 255; a[..., 1] -= 128; a[..., 2] -= 128
    return a

def median_color(rgb, alpha, box):
    x0, y0, x1, y1 = [int(v) for v in box]
    r = rgb[max(0, y0):y1, max(0, x0):x1].reshape(-1, 3); a = alpha[max(0, y0):y1, max(0, x0):x1].reshape(-1)
    r = r[a > 200]
    return np.median(r, axis=0) if len(r) else None

def split_garments(labels, L):
    """Two garments when there really are two colours (a red gown under a black cloak, a coat over trousers):
    k-means on hue (light and shade count for little); the main garment is the one with more pixels."""
    idx = np.argwhere(labels == GA)
    if len(idx) < 40: return labels
    px = L[labels == GA].reshape(-1, 3).astype(np.float32)
    data = np.stack([px[:, 0] * .3, px[:, 1], px[:, 2]], 1).astype(np.float32)
    crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, .5)
    _, lab_k, centers = cv2.kmeans(data, 2, None, crit, 4, cv2.KMEANS_PP_CENTERS)
    lab_k = lab_k.reshape(-1)
    if np.linalg.norm(centers[0] - centers[1]) < 13: return labels
    counts = np.bincount(lab_k, minlength=2); main = int(np.argmax(counts))
    if counts[1 - main] < len(lab_k) * .06: return labels
    out = labels.copy(); ys, xs = idx[:, 0], idx[:, 1]
    out[ys[lab_k != main], xs[lab_k != main]] = GB
    return out

def components_touching(mask, seed_mask):
    n, lbl = cv2.connectedComponents(mask.astype(np.uint8), connectivity=8)
    keep = np.unique(lbl[seed_mask & mask]); keep = keep[keep > 0]
    return np.isin(lbl, keep)

def classify(rgb, alpha, skin_ref, hair_ref, zones):
    """Label every pixel. zones: head (box where face/neck skin can be), chin (y), crown (box at the top of the head),
    hair_box (where long hair can fall), face (features kept as painted), fig_area (pixels in the figure)."""
    h, w = alpha.shape
    L = lab(rgb)
    sk = lab(np.array(skin_ref, np.uint8).reshape(1, 1, 3))[0, 0]; hr = lab(np.array(hair_ref, np.uint8).reshape(1, 1, 3))[0, 0]
    def dist(ref, lw):
        d = L - ref; return np.sqrt((d[..., 0] * lw) ** 2 + d[..., 1] ** 2 + d[..., 2] ** 2)
    dS, dH = dist(sk, .35), dist(hr, .4)
    yy, xx = np.mgrid[0:h, 0:w]
    box = lambda b: (xx >= b[0]) & (xx <= b[2]) & (yy >= b[1]) & (yy <= b[3])
    on = alpha > 30
    gref = zones.get('garment_ref')
    dG = dist(gref, .4) if gref is not None else np.full((h, w), 99.0)
    dB = np.full((h, w), 999.0)
    for c in zones.get('bg_centres', []): dB = np.minimum(dB, dist(c, .4))
    # skin: the face and neck (connected to the cheek), plus small patches anywhere (hands)
    cand = on & (dS < 11)
    head_skin = components_touching(on & (dS < 17) & (dS < dH) & (dS < dB) & box(zones['head']), box(zones['cheek']))
    n, lbl, stats, _ = cv2.connectedComponentsWithStats(cand.astype(np.uint8), connectivity=8)
    small = np.isin(lbl, [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] < zones['fig_area'] * .006])
    skin = head_skin | (cand & small & ~box(zones['head']))
    # hair grows from the crown; below the chin a pixel is hair only if nearer hair than the garment (and the room)
    hc = on & ~skin & (dH < dB + zones.get('hair_slack', -2)) & (((dH < 22) & (yy < zones['chin'])) | ((dH < 18) & (dH < dG - 3) & (yy >= zones['chin']) & box(zones['hair_box'])))
    if zones.get('hair_fence') is not None: hc &= zones['hair_fence']
    hair = components_touching(hc, box(zones['crown']))
    if 'face_core' in zones:  # the middle of the face is never hair
        fc = box(zones['face_core']); hair &= ~fc; skin |= on & fc & (dS < 24)
    lab_map = np.zeros((h, w), np.uint8)
    garment = on if 'bg_centres' not in zones else on & ((dG < dB + 4) | (dB > 14))
    lab_map[garment] = GA; lab_map[hair] = HAIR; lab_map[skin] = SKIN
    above = on & (yy < zones['chin']) & ~skin & ~hair
    lab_map[above] = KEEP if 'bg_centres' in zones else GA   # above the chin: the room stays as painted (portraits), a collar (figures)
    feats = above & box(zones['face'])
    lab_map[feats] = KEEP  # eyes, brows, lips stay as painted
    lab_map = split_garments(lab_map, L)
    lab_map = cv2.medianBlur(lab_map, 3); lab_map[~on] = 0
    lab_map[feats] = KEEP  # re-assert after the blur: eyes, brows and lips stay exactly as painted
    return lab_map

def frame_box(entry, fk):
    fr = entry['frames']
    return fr.get(fk) or fr.get(fk.replace('stand:', '').replace(':', '').replace('front', 'front').replace('side', 'side')) or None

def bake_walk_layers(name, spec):
    A = M['alive'].get(f'{name}-in')
    if not A or 'stand:front:0' not in A['frames']: return None
    S = Image.open(os.path.join(SRC, 'sheets', os.path.basename(A['file']))).convert('RGBA')
    order = [('hb', HAIR), ('body', GA), ('cl', GA), ('hd', SKIN), ('hf', HAIR)]
    crops, masks, metas = [], [], []
    for d, st in FRAMES:
        f = A['frames'][f'stand:{d}:{st}']; bx = f['box']; W, H = int(np.ceil(bx[2] - bx[0])) + 2, int(np.ceil(bx[3] - bx[1])) + 2; fx, fy = -bx[0] + 1, -bx[1] + 1
        img = Image.new('RGBA', (W, H), (0, 0, 0, 0)); lab_map = np.zeros((H, W), np.uint8)
        for key, cls in order:
            pc = f['pieces'].get(key)
            if not pc: continue
            piece = S.crop((pc['x'], pc['y'], pc['x'] + pc['w'], pc['y'] + pc['h']))
            px, py = int(round(fx + pc['dx'])), int(round(fy + pc['dy']))
            img.alpha_composite(piece, (px, py))
            a = np.array(piece)[..., 3] > 60
            sub = lab_map[py:py + pc['h'], px:px + pc['w']]; sub[a[:sub.shape[0], :sub.shape[1]]] = cls
        arr = np.array(img); rgb = arr[..., :3]
        if True:  # features on the head piece (eyes, brows, lips) stay as painted; garments split by colour
            Lb = lab(rgb); skin_px = Lb[lab_map == SKIN]; med = np.median(skin_px, axis=0)
            far = (np.sqrt(((Lb - med) ** 2).sum(-1)) > 22) & (lab_map == SKIN); lab_map[far] = KEEP
            lab_map = split_garments(lab_map, Lb)
        Ws, Hs = max(1, round(W * WALK_SCALE)), max(1, round(H * WALK_SCALE))
        crops.append(img.resize((Ws, Hs), Image.LANCZOS)); masks.append(np.array(Image.fromarray(lab_map).resize((Ws, Hs), Image.NEAREST)))
        metas.append({'dir': d, 'step': st, 'w': Ws, 'h': Hs, 'ox': round(fx * WALK_SCALE, 1), 'oy': round(fy * WALK_SCALE, 1)})
    f0 = np.array(crops[0]); m0 = masks[0]
    skin_ref = np.median(f0[..., :3][m0 == SKIN], axis=0); hair_ref = np.median(f0[..., :3][m0 == HAIR], axis=0)
    return crops, masks, metas, skin_ref, hair_ref

def pack_walk(name, crops, masks, metas, skin_ref, hair_ref):
    Wt = sum(m['w'] for m in metas) + 2 * len(metas); Ht = max(m['h'] for m in metas)
    sheet_im = Image.new('RGBA', (Wt, Ht), (0, 0, 0, 0)); mask_im = Image.new('L', (Wt, Ht), 0); x = 0
    for im, mk, m in zip(crops, masks, metas):
        sheet_im.paste(im, (x, 0)); mask_im.paste(Image.fromarray((mk * 40).astype(np.uint8)), (x, 0)); m['x'] = x; x += m['w'] + 2
    sheet_im.save(os.path.join(OUT, f'{name}-walk.webp'), quality=92, method=6)
    mask_im.save(os.path.join(OUT, f'{name}-walk-mask.png'), optimize=True)
    return {'frames': metas, 'skin': [int(v) for v in skin_ref], 'hair': [int(v) for v in hair_ref], 'w': Wt, 'h': Ht}

STAND = [f'stand:{d}:{st}' for d, st in FRAMES]
EXTRA = ['sit:front:0', 'sit:side:0', 'sit:back:0']
EVE = [f'stand+eve:{d}:{st}' for d, st in FRAMES]

def flat_frames(name, spec, keys, skin_ref=None, hair_ref=None, Hs=None):
    """Cut and label frames from a person's flat sheet. Zones are sized from the standing height Hs, so seated frames work too."""
    e = M['people'].get(f'life-{name}-in'); pk = M['packs'].get(f'people/life-{name}-in.webp')
    if not e or not pk: return None
    S = sheet(pk[0]); ox0, oy0 = pk[1], pk[2]
    crops, metas = [], []
    for k in keys:
        f = e['frames'].get(k)
        if not f: return None
        im = S.crop((ox0 + f['x'], oy0 + f['y'], ox0 + f['x'] + f['w'], oy0 + f['y'] + f['h']))
        W, H = max(1, round(f['w'] * WALK_SCALE)), max(1, round(f['h'] * WALK_SCALE))
        parts = k.split(':'); d = parts[1] if len(parts) > 1 else 'front'; st = int(parts[2]) if len(parts) > 2 else 0
        crops.append(im.resize((W, H), Image.LANCZOS)); metas.append({'key': k, 'dir': d, 'step': st, 'w': W, 'h': H, 'ox': round(f['ox'] * WALK_SCALE, 1), 'oy': round(f['oy'] * WALK_SCALE, 1)})
    if skin_ref is None:  # reference colours from the first (front, standing) frame
        f0 = np.array(crops[0]); rgb0, a0 = f0[..., :3], f0[..., 3]
        ys = np.where(a0.max(axis=1) > 100)[0]; top = ys.min(); Hs = metas[0]['oy'] - top
        row = a0[int(top + Hs * .06)]; xs = np.where(row > 100)[0]; cx = (xs.min() + xs.max()) / 2 if len(xs) else metas[0]['ox']
        skin_ref = median_color(rgb0, a0, (cx - Hs * .012, top + Hs * .075, cx + Hs * .012, top + Hs * .09))
        hair_ref = median_color(rgb0, a0, (cx - Hs * .02, top + Hs * .004, cx + Hs * .02, top + Hs * .02))
        if skin_ref is None or hair_ref is None: return None
    long_hair = spec.get('hair') == 'long'
    masks = []
    for im, m in zip(crops, metas):
        a = np.array(im); rgb, al = a[..., :3], a[..., 3]
        ys = np.where(al.max(axis=1) > 100)[0]; t = ys.min()
        r = al[int(t + Hs * .06)]; xs = np.where(r > 100)[0]; hcx = (xs.min() + xs.max()) / 2 if len(xs) else m['ox']
        zones = {'head': (hcx - Hs * .06, t, hcx + Hs * .06, t + Hs * .2), 'cheek': (hcx - Hs * .02, t + Hs * .07, hcx + Hs * .02, t + Hs * .1) if m['dir'] != 'back' else (hcx - Hs * .02, t + Hs * .15, hcx + Hs * .02, t + Hs * .19),
                 'chin': t + Hs * .135, 'crown': (hcx - Hs * .03, t - 2, hcx + Hs * .03, t + Hs * .025),
                 'hair_box': (hcx - Hs * (.12 if long_hair else .05), t, hcx + Hs * (.12 if long_hair else .05), t + Hs * (.42 if long_hair else .15)),
                 'face': (hcx - Hs * .035, t + Hs * .05, hcx + Hs * .035, t + Hs * .12) if m['dir'] != 'back' else (0, 0, -1, -1), 'fig_area': int((al > 30).sum())}
        gr = median_color(rgb, al, (hcx - Hs * .025, t + Hs * .3, hcx + Hs * .025, t + Hs * .4))
        if gr is not None: zones['garment_ref'] = lab(np.array(gr, np.uint8).reshape(1, 1, 3))[0, 0]
        masks.append(classify(rgb, al, skin_ref, hair_ref, zones))
    return crops, masks, metas, skin_ref, hair_ref, Hs

def bake_walk(name, spec):
    layered = bake_walk_layers(name, spec)
    if layered:
        crops, masks, metas, skin_ref, hair_ref = layered
        for m in metas: m['key'] = f"stand:{m['dir']}:{m['step']}"
        f0 = np.array(crops[0]); ys = np.where(f0[..., 3].max(axis=1) > 100)[0]; Hs = metas[0]['oy'] - ys.min()
    else:
        r = flat_frames(name, spec, STAND)
        if not r: print('  no walking frames for', name); return None
        crops, masks, metas, skin_ref, hair_ref, Hs = r
    for keys in (EXTRA, EVE):  # seated frames, and an evening dress when the person has one
        r = flat_frames(name, spec, keys, skin_ref, hair_ref, Hs)
        if r: crops += r[0]; masks += r[1]; metas += r[2]
    return pack_walk(name, crops, masks, metas, skin_ref, hair_ref)

def bake_face(name, spec):
    p = os.path.join(SRC, 'portraits', f'{name}.png')
    if not os.path.exists(p): print('  no portrait for', name); return None
    im = np.array(Image.open(p).convert('RGB')); H, W = im.shape[:2]
    # lift the figure off its painted background (GrabCut seeded with where a sitter always is)
    yy, xx = np.mgrid[0:H, 0:W]; long_h = spec.get('hair') == 'long'
    head = ((xx - W * .5) / (W * (.34 if long_h else .27))) ** 2 + ((yy - H * .4) / (H * (.36 if long_h else .27))) ** 2 <= 1
    hair_fall = long_h & (yy > H * .4) & (yy < H * .82) & (np.abs(xx - W * .5) < W * .33)
    body = (yy > H * .6) & (np.abs(xx - W * .5) < W * (.1 + (yy / H - .6) * .6))
    prior = head | hair_fall | body
    mask = np.full((H, W), cv2.GC_BGD, np.uint8)
    mask[prior] = cv2.GC_PR_FGD
    mask[int(H * .33):int(H * .55), int(W * .4):int(W * .6)] = cv2.GC_FGD   # the face
    mask[int(H * .86):, int(W * .38):int(W * .62)] = cv2.GC_FGD              # the chest
    fg = np.where(prior, 255, 0).astype(np.uint8)
    cut = None
    if spec.get('hair_slack', -2) > 0 and spec.get('fence', True):  # a figure cut, used only as a fence for hair recolouring
        gm = np.where(prior, cv2.GC_PR_FGD, cv2.GC_BGD).astype(np.uint8)
        gm[int(H * .33):int(H * .55), int(W * .4):int(W * .6)] = cv2.GC_FGD
        cv2.grabCut(cv2.cvtColor(im, cv2.COLOR_RGB2BGR), gm, None, np.zeros((1, 65)), np.zeros((1, 65)), 8, cv2.GC_INIT_WITH_MASK)
        cut = cv2.dilate(np.where((gm == cv2.GC_FGD) | (gm == cv2.GC_PR_FGD), 255, 0).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    for ex in spec.get('erase', []):
        fg[int(ex[1] * H):int(ex[3] * H), int(ex[0] * W):int(ex[2] * W)] = 0
    bgpx = im[~prior].reshape(-1, 3).astype(np.float32)
    sel = bgpx[np.random.default_rng(1).choice(len(bgpx), min(8000, len(bgpx)), replace=False)]
    _, _, centres = cv2.kmeans(sel, 8, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1), 2, cv2.KMEANS_PP_CENTERS)
    bg_centres = lab(centres.astype(np.uint8).reshape(-1, 1, 3)).reshape(-1, 3)
    alpha = cv2.GaussianBlur(fg, (7, 7), 1.6).astype(np.float32)
    fade = np.clip(1 - np.maximum(0, (yy / H - .82) / .18) * np.clip(np.abs(xx / W - .5) / .5 + .25, 0, 1), 0, 1)
    alpha = (alpha * fade).astype(np.uint8)
    # reference colours: the cheek and the crown
    ys = np.where(fg[:, W // 2] > 0)[0]; top = ys.min() if len(ys) else int(H * .12)
    skin_ref = median_color(im, fg, (W * .44, H * .43, W * .56, H * .5))
    hair_ref = median_color(im, fg, (W * .44, top + 6, W * .56, top + 26))
    if skin_ref is None or hair_ref is None: print('  could not sample face', name); return None
    long_hair = spec.get('hair') == 'long'
    zones = {'head': (W * .25, H * .2, W * .75, H * .82), 'cheek': (W * .45, H * .44, W * .55, H * .5), 'chin': H * .6,
             'crown': (W * .4, top - 2, W * .6, top + 14), 'hair_box': (0, 0, W, H * (.85 if long_hair else .55)),
             'face': (W * .36, H * .33, W * .64, H * .6), 'face_core': (W * .39, H * .38, W * .61, H * .58), 'fig_area': int((fg > 0).sum()), 'bg_centres': bg_centres,
             'hair_slack': spec.get('hair_slack', -2), 'hair_fence': cut}
    zones['garment_ref'] = lab(np.array(median_color(im, fg, (W * .35, H * .86, W * .65, H * .97)) if median_color(im, fg, (W * .35, H * .86, W * .65, H * .97)) is not None else [128, 128, 128], np.uint8).reshape(1, 1, 3))[0, 0]
    labels = classify(im, fg, skin_ref, hair_ref, zones)
    rgba = np.dstack([im, np.full_like(alpha, 255)])  # kept whole: the background is repainted light at runtime, not cut away
    out = Image.fromarray(rgba, 'RGBA').resize(FACE_SIZE, Image.LANCZOS)
    out.save(os.path.join(OUT, f'{name}-face.webp'), quality=92, method=6)
    Image.fromarray(labels * 40).resize(FACE_SIZE, Image.NEAREST).save(os.path.join(OUT, f'{name}-face-mask.png'), optimize=True)
    return {'w': FACE_SIZE[0], 'h': FACE_SIZE[1], 'skin': [int(v) for v in skin_ref], 'hair': [int(v) for v in hair_ref]}

def main():
    os.makedirs(OUT, exist_ok=True)
    names = sorted(set(CAST['core'].values()) | {n for v in CAST['pool'].values() for n in v})
    only = set(sys.argv[2:])
    out_path = os.path.join(OUT, 'people.json')
    data = json.load(open(out_path)) if os.path.exists(out_path) else {}
    for n in names:
        if only and n not in only: continue
        spec = CAST['sources'].get(n, {})
        print('baking', n)
        w = bake_walk(n, spec); f = bake_face(n, spec)
        if w or f: data[n] = {'sex': spec.get('sex', 'f'), 'hair': spec.get('hair', 'long'), 'walk': w, 'face': f}
    json.dump(data, open(out_path, 'w'), indent=1)
    print('wrote', out_path)

if __name__ == '__main__':
    main()
