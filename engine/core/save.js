// Saving: one packed JSON blob per slot in localStorage. Every read and write is guarded,
// so the game runs normally when storage is blocked (private windows, previews).
import { pack, unpack } from './lz.js';

export function makeStore(prefix) {
  const key = slot => `${prefix}:${slot}`;
  return {
    load(slot = 'auto') {
      try { const raw = localStorage.getItem(key(slot)); if (!raw) return null; const txt = raw.startsWith('{') ? raw : unpack(raw); return txt ? JSON.parse(txt) : null; }
      catch (e) { console.warn('save unreadable', e); return null; }
    },
    save(slot, data) { try { localStorage.setItem(key(slot), pack(JSON.stringify(data))); return true; } catch (e) { console.warn('save failed', e); return false; } },
    clear(slot = 'auto') { try { localStorage.removeItem(key(slot)); } catch (e) { } },
    get(k, d) { try { const v = localStorage.getItem(`${prefix}~${k}`); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(`${prefix}~${k}`, JSON.stringify(v)); } catch (e) { } },
  };
}
