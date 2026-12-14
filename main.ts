// Top-10 word frequency (v2: single-pass byte scan + open-addressing table).
//
// Input: the only file in MAKEFUN_INPUT_DIR (fallback /input). Per the rules
// it is ASCII: lowercase words of letters a-z separated by whitespace
// (space, tab, LF, CR) in any runs, possibly at either end, possibly with
// no trailing newline. So every byte > 32 is a word byte and every byte
// <= 32 is a separator.
// Output: MAKEFUN_OUTPUT_DIR (fallback /output)/<id>.out, up to ten lines
// "word count": highest count first, equal counts in ascending
// lexicographic (byte) order, a word that begins another coming first.
// Fewer than ten distinct words: all of them; no words: empty file.
//
// Why not split + Map (v1)? That allocates one string per occurrence plus a
// big array, then sorts every distinct word. Here the file is scanned once
// as bytes: each word is hashed while scanning and counted in a custom
// open-addressing table keyed by (hash, length, offset into the buffer).
// A slot only matches after the actual bytes compare equal, so hash
// collisions (the rules plant words colliding under FNV/djb2/Java/sdbm/
// MurmurHash3) and the word "constructor" count correctly, and no string
// is allocated per occurrence. Long words (up to 3,000 letters, sharing a
// 2,999-letter prefix) compare through Buffer.compare (native memcmp);
// total compared bytes are bounded by the input size. Finally only the
// top ten are kept by insertion, never a full sort of the distinct words.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const files = readdirSync(inDir);
const inName = files.find((f) => f.endsWith('.in')) || files[0];
const buf = readFileSync(join(inDir, inName));
const n = buf.length;

// Hash table, parallel typed arrays; starts[i] < 0 marks an empty slot.
let cap = 1 << 15;
while (cap < n >> 4) cap <<= 1; // rough distinct-word estimate, grows below
let mask = cap - 1;
let starts = new Int32Array(cap).fill(-1);
let lens = new Int32Array(cap);
let counts = new Int32Array(cap);
let hashes = new Uint32Array(cap);
let size = 0;
let growAt = (cap * 7) / 10;

function grow() {
  const oldStarts = starts, oldLens = lens, oldCounts = counts, oldHashes = hashes;
  cap <<= 1;
  mask = cap - 1;
  starts = new Int32Array(cap).fill(-1);
  lens = new Int32Array(cap);
  counts = new Int32Array(cap);
  hashes = new Uint32Array(cap);
  growAt = (cap * 7) / 10;
  for (let i = 0; i < oldStarts.length; i++) {
    const s = oldStarts[i];
    if (s < 0) continue;
    const h = oldHashes[i];
    let idx = (Math.imul(h ^ (h >>> 16), 2246822519) >>> 0) & mask;
    while (starts[idx] >= 0) idx = (idx + 1) & mask;
    starts[idx] = s;
    lens[idx] = oldLens[i];
    counts[idx] = oldCounts[i];
    hashes[idx] = h;
  }
}

let i = 0;
while (i < n) {
  if (buf[i] <= 32) { i++; continue; }
  const start = i;
  let h = 5381;
  while (i < n && buf[i] > 32) {
    h = (Math.imul(h, 137) ^ buf[i]) >>> 0;
    i++;
  }
  const len = i - start;
  let idx = (Math.imul(h ^ (h >>> 16), 2246822519) >>> 0) & mask;
  for (;;) {
    const s = starts[idx];
    if (s < 0) {
      if (size >= growAt) { grow(); idx = (Math.imul(h ^ (h >>> 16), 2246822519) >>> 0) & mask; continue; }
      starts[idx] = start;
      lens[idx] = len;
      counts[idx] = 1;
      hashes[idx] = h;
      size++;
      break;
    }
    if (hashes[idx] === h && lens[idx] === len) {
      // Same hash and length: only the bytes themselves decide identity.
      let same;
      if (len <= 24) {
        same = true;
        for (let k = 0; k < len; k++) {
          if (buf[s + k] !== buf[start + k]) { same = false; break; }
        }
      } else {
        same = buf.compare(buf, start, start + len, s, s + len) === 0;
      }
      if (same) { counts[idx]++; break; }
    }
    idx = (idx + 1) & mask;
  }
}

// Keep the best ten by insertion; most slots are rejected by count alone.
const topSlot = new Int32Array(10);
const topCount = new Int32Array(10);
let filled = 0;
for (let idx = 0; idx < cap; idx++) {
  if (starts[idx] < 0) continue;
  const c = counts[idx];
  if (filled === 10 && c < topCount[9]) continue;
  // Lexicographic compare of this word against a kept slot's word.
  const s = starts[idx], l = lens[idx];
  if (filled === 10 && c === topCount[9]) {
    const ws = starts[topSlot[9]], wl = lens[topSlot[9]];
    if (buf.compare(buf, ws, ws + wl, s, s + l) >= 0) continue;
  }
  let pos = filled < 10 ? filled : 9;
  while (pos > 0) {
    const pc = topCount[pos - 1];
    if (c < pc) break;
    if (c === pc) {
      const ps = starts[topSlot[pos - 1]], pl = lens[topSlot[pos - 1]];
      // compare(source=this word, target=kept word): >0 means this word
      // sorts after the kept one, so it stays below it.
      if (buf.compare(buf, ps, ps + pl, s, s + l) > 0) break;
    }
    if (pos < 10) { topSlot[pos] = topSlot[pos - 1]; topCount[pos] = pc; }
    pos--;
  }
  topSlot[pos] = idx;
  topCount[pos] = c;
  if (filled < 10) filled++;
}

let out = '';
for (let k = 0; k < filled; k++) {
  const idx = topSlot[k];
  out += buf.toString('latin1', starts[idx], starts[idx] + lens[idx]) + ' ' + counts[idx] + '\n';
}
try {
  mkdirSync(outDir, { recursive: true });
} catch { /* output dir already there in grading */ }
const outName = inName.endsWith('.in') ? inName.slice(0, -3) + '.out' : inName + '.out';
writeFileSync(join(outDir, outName), out);
