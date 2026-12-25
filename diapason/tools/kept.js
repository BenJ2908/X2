// Test runs light the same rooms again and again. This keeps finished light on disk between runs (tools/serve.mjs, /kept/),
// filed by a fingerprint of everything that went into it, so a run after a change of script pays nothing for the lamps and a
// run after a change of geometry works it out afresh. Loaded by the test bot and the photo lab; never part of the game.
const enc = new TextEncoder();
const core = fetch('/src/gfx/bake-core.js').then((r) => (r.ok && /javascript/.test(r.headers.get('content-type')) ? r.text() : null));

async function fingerprint(job) {
  const how = await core;
  if (!how) return null;
  const { meshes, ...rest } = job;
  const parts = [enc.encode(how + JSON.stringify([rest, meshes.map((m) => [m.alb, m.pos.length])]))];
  for (const m of meshes) for (const a of [m.pos, m.nor, m.col]) parts.push(new Uint8Array(a.buffer, a.byteOffset, a.byteLength));
  const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) (all.set(p, at), (at += p.length));
  const d = await crypto.subtle.digest('SHA-1', all);
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const round4 = (n) => (n + 3) & ~3;
function pack({ meshes, probes }) {
  const { sh, ok, ...grid } = probes;
  const head = enc.encode(JSON.stringify({ lengths: meshes.map((m) => m.L0.length), grid }));
  const blobs = [...meshes.flatMap((m) => [m.L0, m.L1]), sh, ok];
  const out = new Uint8Array(4 + round4(head.length) + blobs.reduce((n, b) => n + round4(b.byteLength), 0));
  new DataView(out.buffer).setUint32(0, head.length, true);
  out.set(head, 4);
  let at = 4 + round4(head.length);
  for (const b of blobs) (out.set(new Uint8Array(b.buffer, b.byteOffset, b.byteLength), at), (at += round4(b.byteLength)));
  return out;
}
function unpack(buf) {
  const n = new DataView(buf).getUint32(0, true);
  const { lengths, grid } = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  let at = 4 + round4(n);
  const next = (Kind, len) => {
    const a = new Kind(buf, at, len);
    at += round4(a.byteLength);
    return a;
  };
  const meshes = lengths.map((len) => ({ L0: next(Uint8Array, len), L1: next(Int8Array, len) }));
  const np = grid.nx * grid.ny * grid.nz;
  return { meshes, probes: { sh: next(Float32Array, np * 13), ok: next(Uint8Array, np), ...grid } };
}

const known = new WeakMap(); // job -> fingerprint
globalThis.keptBakes = {
  async find(job) {
    const f = await fingerprint(job).catch(() => null);
    known.set(job, f);
    const r = f && (await fetch('/kept/' + f));
    return r?.status === 200 ? unpack(await r.arrayBuffer()) : null;
  },
  keep(job, out) {
    const f = known.get(job);
    if (f) fetch('/kept/' + f, { method: 'PUT', body: pack(out) }).catch(() => {});
  },
};
