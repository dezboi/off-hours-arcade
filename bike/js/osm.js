// Real streets. Asks OpenStreetMap's free lookup service (Overpass) what is around a place, and turns the answer into the same
// points and lines the made-up neighborhood uses. Map data (c) OpenStreetMap contributors, openstreetmap.org/copyright
const { hypot, abs, cos, sin, atan2, PI } = Math;
export const SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
export const question = (lat, lon, m) => { const at = `(around:${m},${lat},${lon})`; return `[out:json][timeout:12];(way["highway"~"^(residential|living_street|unclassified|tertiary|secondary|primary)$"]["tunnel"!="yes"]${at};way["amenity"~"^(parking|school)$"]${at};way["leisure"~"^(park|playground)$"]${at};nwr["shop"~"^(convenience|supermarket|general)$"]${at};);out geom;`; };

export function toMap(json, lat, lon, reach = 800) { // reach: how far from the middle to keep, in feet
  const FT = 3.28084, kx = 111320 * cos(lat * PI / 180) * FT, kz = 110950 * FT, flat = (p) => [(p.lon - lon) * kx, (lat - p.lat) * kz], ways = json.elements.filter((e) => e.type === 'way' && e.geometry && e.tags?.highway);
  // Points shared by two streets are where they meet. Streets are cut off at the edge of the map.
  const pts = new Map(), near = new Map(), tie = (a, b) => { if (a === b) return; for (const [p, q] of [[a, b], [b, a]]) { if (!near.has(p)) near.set(p, new Set()); near.get(p).add(q); } };
  for (const w of ways) w.nodes.forEach((id, i) => { const g = w.geometry[i], h = w.geometry[i - 1]; if (!g) return; const p = flat(g); if (hypot(...p) <= reach) pts.set(id, p); if (!h) return; const q = flat(h), inP = hypot(...p) <= reach, inQ = hypot(...q) <= reach; if (inP && inQ) { tie(id, w.nodes[i - 1]); return; } if (inP === inQ) return;
    let lo = 0, hi = 1; const [A, B] = inP ? [p, q] : [q, p], at = (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]; for (let k = 0; k < 20; k++) { const t = (lo + hi) / 2; if (hypot(...at(t)) <= reach) lo = t; else hi = t; } const cut = `cut${w.id}:${i}`; pts.set(cut, at(lo)); tie(cut, inP ? id : w.nodes[i - 1]); });
  const drop = (id) => { for (const o of near.get(id) ?? []) near.get(o).delete(id); near.delete(id); pts.delete(id); };
  for (const id of [...pts.keys()]) if (!near.has(id)) drop(id);
  // Keep the biggest piece that joins up.
  const seen = new Set(); let best = []; for (const id of near.keys()) { if (seen.has(id)) continue; const part = [id]; seen.add(id); for (const p of part) for (const q of near.get(p)) if (!seen.has(q)) { seen.add(q); part.push(q); } if (part.length > best.length) best = part; } const keep = new Set(best); for (const id of [...near.keys()]) if (!keep.has(id)) drop(id);
  // Pull corners that nearly touch into one, and leave out points that hardly bend the street.
  for (let again = true; again;) { again = false; for (const a of [...near.keys()]) for (const b of near.get(a) ?? []) { const p = pts.get(a), q = pts.get(b); if (hypot(p[0] - q[0], p[1] - q[1]) > (near.get(a).size > 2 && near.get(b).size > 2 ? 34 : 12)) continue; pts.set(a, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]); const more = [...near.get(b)]; drop(b); for (const c of more) tie(a, c); again = true; break; } }
  for (let again = true; again;) { again = false; for (const a of [...near.keys()]) { const n = near.get(a); if (n?.size !== 2) continue; const [b, c] = n, P = pts.get(a), B = pts.get(b), C = pts.get(c), l = hypot(C[0] - B[0], C[1] - B[1]), off = l < 1 ? 99 : abs((C[0] - B[0]) * (B[1] - P[1]) - (B[0] - P[0]) * (C[1] - B[1])) / l; if (off > 4 || near.get(b).has(c)) continue; drop(a); tie(b, c); again = true; } }
  // Turn the whole map so most streets run along the two slants of the view.
  let X = 0, Y = 0; for (const [a, n] of near) for (const b of n) { const p = pts.get(a), q = pts.get(b), t = atan2(q[1] - p[1], q[0] - p[0]), l = hypot(q[0] - p[0], q[1] - p[1]); X += cos(4 * t) * l; Y += sin(4 * t) * l; } const spin = -atan2(Y, X) / 4, turn = ([x, z]) => [x * cos(spin) - z * sin(spin), x * sin(spin) + z * cos(spin)].map((v) => Math.round(v * 10) / 10);
  const ids = [...near.keys()], num = new Map(ids.map((id, i) => [id, i])), nodes = ids.map((id) => turn(pts.get(id))), edges = ids.flatMap((a) => [...near.get(a)].filter((b) => num.get(b) > num.get(a)).map((b) => [num.get(a), num.get(b)]));
  const places = json.elements.filter((e) => !e.tags?.highway && e.tags).flatMap((e) => { const g = e.geometry ?? (e.lat ? [e] : e.bounds ? [{ lat: (e.bounds.minlat + e.bounds.maxlat) / 2, lon: (e.bounds.minlon + e.bounds.maxlon) / 2 }] : []); if (!g.length) return []; const P = g.map(flat).map(turn), x = P.reduce((s, p) => s + p[0], 0) / P.length, z = P.reduce((s, p) => s + p[1], 0) / P.length; return hypot(x, z) > reach ? [] : [{ kind: e.tags.shop ? 'store' : e.tags.amenity ?? 'park', x: Math.round(x), z: Math.round(z), pts: P.length > 3 ? P : undefined }]; });
  return { nodes, edges, places, real: true };
}

// Only a rough position is sent, to about the nearest block, and nothing else about the player.
export async function lookUp(lat, lon, check) {
  const La = +lat.toFixed(3), Lo = +lon.toFixed(3); let why = 'offline';
  for (const [m, reach] of [[300, 800], [600, 1700]]) { let json = null;
    for (const s of [...SERVERS, ...SERVERS]) { try { const r = await fetch(s, { method: 'POST', body: new URLSearchParams({ data: question(La, Lo, m) }), signal: AbortSignal.timeout(15000) }); if (!r.ok) { why = 'busy'; continue; } json = await r.json(); break; } catch { /* try the next: they are free and often busy */ } }
    if (!json) throw new Error(why); const map = toMap(json, La, Lo, reach); if (check(map)) return map; } // few streets: look wider once
  throw new Error('few');
}
export const whereAmI = () => new Promise((ok, no) => { if (!navigator.geolocation) { no(new Error('place')); return; } navigator.geolocation.getCurrentPosition((p) => ok([p.coords.latitude, p.coords.longitude]), () => no(new Error('place')), { timeout: 15000, maximumAge: 600000 }); });
