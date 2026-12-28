/** Makes a .glb three to five times smaller without a visible change: rounder numbers, then meshopt packing. The viewer unpacks it in a few milliseconds. */
import * as THREE from 'three';
import { MeshoptEncoder } from 'meshoptimizer/encoder';

/** Stores places in 16 bits and directions in 8. The shape shrinks to a cube of 1, and the mesh around it grows by as much, so parts that move or have something inside them get an inner mesh. */
export function round(meshes: THREE.Mesh[], moving: Set<string>) {
  const done = new Map<THREE.BufferGeometry, { g: THREE.BufferGeometry; mid: THREE.Vector3; half: number }>();
  for (const m of meshes) {
    const from = m.geometry; if ((m as THREE.SkinnedMesh).isSkinnedMesh || Object.keys(from.morphAttributes).length || Object.values(from.attributes).some((a: any) => a.isInterleavedBufferAttribute)) continue;
    if (!done.has(from)) {
      from.computeBoundingBox(); const mid = from.boundingBox!.getCenter(new THREE.Vector3()), size = from.boundingBox!.getSize(new THREE.Vector3()), half = Math.max(size.x, size.y, size.z) / 2 || 1, p = from.attributes.position, n = from.attributes.normal, uv = from.attributes.uv, g = from.clone(), P = new Int16Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { P[i * 3] = Math.round(((p.getX(i) - mid.x) / half) * 32767); P[i * 3 + 1] = Math.round(((p.getY(i) - mid.y) / half) * 32767); P[i * 3 + 2] = Math.round(((p.getZ(i) - mid.z) / half) * 32767); }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3, true));
      if (n) { const N = new Int8Array(n.count * 3), v = new THREE.Vector3(); for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i).normalize(); N.set([Math.round(v.x * 127), Math.round(v.y * 127), Math.round(v.z * 127)], i * 3); } g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); }
      if (uv) { let inside = true; const U = new Uint16Array(uv.count * 2); for (let i = 0; i < uv.count; i++) { const x = uv.getX(i), y = uv.getY(i); if (x < 0 || x > 1 || y < 0 || y > 1) inside = false; U[i * 2] = Math.round(x * 65535); U[i * 2 + 1] = Math.round(y * 65535); } if (inside) g.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); }
      done.set(from, { g, mid, half });
    }
    const { g, mid, half } = done.get(from)!; let inner = m;
    if (m.children.length || moving.has(m.name)) { inner = new THREE.Mesh(g, m.material); inner.name = `${m.name}_shape`; const shell = new THREE.Group(); shell.name = m.name; shell.position.copy(m.position); shell.quaternion.copy(m.quaternion); shell.scale.copy(m.scale); shell.userData = m.userData; m.parent!.add(shell); shell.add(...m.children, inner); m.removeFromParent(); }
    inner.geometry = g; inner.updateMatrix(); inner.position.copy(mid).applyMatrix4(inner.matrix); inner.scale.multiplyScalar(half);
  }
}

/** Puts points in the order they are used, which packs best and draws fastest. */
export function order(g: THREE.BufferGeometry) {
  if (!g.index || g.groups.length || Object.keys(g.morphAttributes).length || Object.values(g.attributes).some((a: any) => a.isInterleavedBufferAttribute)) return g;
  const idx = new Uint32Array(g.index.array), [to, used] = MeshoptEncoder.reorderMesh(idx, true, true), out = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) { const from = a.array as any, arr = new from.constructor(used * a.itemSize); for (let i = 0; i < a.count; i++) if (to[i] !== 0xffffffff) for (let c = 0; c < a.itemSize; c++) arr[to[i] * a.itemSize + c] = from[i * a.itemSize + c]; out.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize, a.normalized)); }
  out.setIndex(new THREE.BufferAttribute(used < 65536 ? new Uint16Array(idx) : idx, 1)); return out;
}

/** Packs what the exporter wrote, and keeps equal pieces only once. */
export async function pack(glb: ArrayBuffer): Promise<Uint8Array> {
  await MeshoptEncoder.ready; const view = new DataView(glb), long = view.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(glb, 20, long))), bin = new Uint8Array(glb, 28 + long);
  const use = new Map<number, { count: number; bytes: number; index: boolean }>(), BYTES: Record<number, number> = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }, WIDE: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, many = new Set<number>();
  const indices = new Set(j.meshes.flatMap((m: any) => m.primitives.map((p: any) => p.indices)));
  j.accessors.forEach((a: any, i: number) => { if (a.bufferView === undefined) return; if (use.has(a.bufferView) || a.byteOffset || a.sparse) many.add(a.bufferView); use.set(a.bufferView, { count: a.count, bytes: j.bufferViews[a.bufferView].byteStride ?? BYTES[a.componentType] * WIDE[a.type], index: indices.has(i) }); });
  const parts: Uint8Array[] = [], views: any[] = [], seen = new Map<string, number>(), to: number[] = []; let at = 0, plain = 0;
  const put = (b: Uint8Array) => { const from = at; parts.push(b); at += b.length; if (at % 4) { const pad = new Uint8Array(4 - (at % 4)); parts.push(pad); at += pad.length; } return from; };
  for (let i = 0; i < j.bufferViews.length; i++) {
    const v = j.bufferViews[i], raw = bin.slice(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength), key = `${v.byteStride} ${v.target} ${[...new Uint8Array(await crypto.subtle.digest('SHA-1', raw))].join()}`;
    if (seen.has(key)) { to.push(seen.get(key)!); continue; } seen.set(key, views.length); to.push(views.length);
    const u = use.get(i), fits = u && !many.has(i) && u.bytes % (u.index ? 2 : 4) === 0 && raw.length >= u.count * u.bytes && (!u.index || u.count % 3 === 0);
    if (!fits) { views.push({ ...v, byteOffset: put(raw) }); continue; }
    const data = raw.slice(0, u.count * u.bytes), small = u.index ? MeshoptEncoder.encodeIndexBuffer(data, u.count, u.bytes) : MeshoptEncoder.encodeVertexBuffer(data, u.count, u.bytes);
    if (small.length >= data.length) { views.push({ ...v, byteOffset: put(raw) }); continue; }
    views.push({ ...v, buffer: 1, byteOffset: plain, byteLength: data.length, extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: put(small), byteLength: small.length, byteStride: u.bytes, count: u.count, mode: u.index ? 'TRIANGLES' : 'ATTRIBUTES' } } }); plain += data.length + ((4 - (data.length % 4)) % 4);
  }
  for (const a of j.accessors) if (a.bufferView !== undefined) a.bufferView = to[a.bufferView]; for (const p of j.images ?? []) if (p.bufferView !== undefined) p.bufferView = to[p.bufferView];
  j.bufferViews = views; j.buffers = [{ byteLength: at }]; if (plain) { j.buffers.push({ byteLength: plain, extensions: { EXT_meshopt_compression: { fallback: true } } }); for (const k of ['extensionsUsed', 'extensionsRequired']) j[k] = [...new Set([...(j[k] ?? []), 'EXT_meshopt_compression'])]; }
  let text = new TextEncoder().encode(JSON.stringify(j)); if (text.length % 4) { const t = new Uint8Array(text.length + 4 - (text.length % 4)).fill(32); t.set(text); text = t; }
  const out = new Uint8Array(28 + text.length + at), w = new DataView(out.buffer); w.setUint32(0, 0x46546c67, true); w.setUint32(4, 2, true); w.setUint32(8, out.length, true); w.setUint32(12, text.length, true); w.setUint32(16, 0x4e4f534a, true); out.set(text, 20); w.setUint32(20 + text.length, at, true); w.setUint32(24 + text.length, 0x004e4942, true);
  let p = 28 + text.length; for (const b of parts) { out.set(b, p); p += b.length; } return out;
}
