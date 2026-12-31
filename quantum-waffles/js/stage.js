// The one camera, the one renderer and the lights that every view shares.
import { THREE } from './kit.js';
const FOV = 28, TAN = Math.tan(FOV / 2 * Math.PI / 180), P = new THREE.Vector3();
export const stage = {
  W: 1, H: 1, vw: 1, vh: 1, d: 1, mid: .5, cam: new THREE.PerspectiveCamera(FOV, 1, 20, 26000), r: null,
  start(canvas) { this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.r.shadowMap.enabled = true; this.r.localClippingEnabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.quality = 1; },
  size(W, H, dpr) { this.W = W; this.H = H; this.dpr = dpr; this.r.setPixelRatio(Math.min(2.5, dpr) * this.quality); this.r.setSize(W, H, false); this.cam.aspect = W / H; this.cam.updateProjectionMatrix(); this.tall = H > W; this.mid = H > W ? .56 : .57; this.vh = Math.max(430, 560 * H / W); if (H < W) this.vh = Math.max(430, Math.min(560, 860 * H / W)); this.vw = this.vh * W / H; this.d = this.vh / 2 / TAN; },
  // Look at a point on the playing plane (y counts down, as in the rest of the game). wide zooms out; lift tilts the view down a little.
  look(x, y, { wide = 1, turn = 0, lift = .34 } = {}) { const c = this.cam, d = this.d * wide, vh = this.vh * wide, ux = -Math.sin(turn), uy = Math.cos(turn), drop = (this.mid - .5) * vh, tx = x + ux * drop, ty = -y + uy * drop; c.up.set(ux, uy, 0); c.position.set(tx + ux * vh * lift, ty + uy * vh * lift, Math.sqrt(d * d - (vh * lift) ** 2)); c.lookAt(tx, ty, 0); this.wide = wide; c.updateMatrixWorld(); },
  spot(x, y, z = 0) { P.set(x, -y, z).project(this.cam); return [(P.x + 1) / 2 * this.W, (1 - P.y) / 2 * this.H, P.z < 1]; },
  render(s) { this.r.render(s, this.cam); },
};
export function lights(scene, { sky = '#cfe3f2', ground = '#7a5a4c', sun = '#fff0d4', a = 1.55, b = 2.3, from = [-420, 900, 760], reach = 620 } = {}) {
  const h = new THREE.HemisphereLight(sky, ground, a), d = new THREE.DirectionalLight(sun, b); d.castShadow = true; d.shadow.mapSize.set(1024, 1024); Object.assign(d.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 10, far: 3200 }); d.shadow.bias = -.0012; d.shadow.normalBias = 1.4; scene.add(h, d, d.target);
  return { h, d, a, b, follow(x, y) { if (stage.plain) d.castShadow = false; d.position.set(x + from[0], -y + from[1], from[2]); d.target.position.set(x, -y, 0); }, dim(k) { h.intensity = a * (1 - k * .62); d.intensity = b * (1 - k * .9); } };
}
