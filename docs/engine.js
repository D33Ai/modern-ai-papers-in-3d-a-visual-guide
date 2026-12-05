// A small perspective scene renderer. Geometry stays in world space until each frame.
const BASE_YAW = Math.atan2(5, 10);
const BASE_PITCH = Math.atan2(3.2, Math.hypot(5, 10));
const CAMERA_DISTANCE = 19;
const FLOOR_Y = -2.45;
const FACE_NORMALS = [
  [1, 0, 0], [-1, 0, 0], [0, 1, 0],
  [0, -1, 0], [0, 0, 1], [0, 0, -1],
];
// Key light above and left, with a softer fill from the front right.
const KEY = [-.42, .82, .39];
const FILL = [.44, .13, .79];
const RIM_TINT = [4, 7, 14];
const BOX_FACES = [
  [1, 5, 7, 3], [4, 0, 2, 6], [2, 3, 7, 6],
  [4, 5, 1, 0], [5, 4, 6, 7], [0, 1, 3, 2],
];
const colorCache = new Map();
const shadeCache = new Map();
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const opacity = options => clamp(options.opacity ?? options.alpha ?? 1, 0, 1);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function channels(color) {
  if (colorCache.has(color)) return colorCache.get(color);
  const hex = typeof color === 'string' && color.match(/^#([0-9a-f]{3,8})$/i);
  let values;
  if (hex && [3, 4, 6, 8].includes(hex[1].length)) {
    let raw = hex[1];
    if (raw.length <= 4) raw = Array.from(raw, c => c + c).join('');
    values = [0, 2, 4].map(i => parseInt(raw.slice(i, i + 2), 16));
    values.push(raw.length === 8 ? parseInt(raw.slice(6, 8), 16) / 255 : 1);
  } else if (typeof color === 'string' && /^rgba?\(/i.test(color)) {
    const components = color.match(/[+-]?(?:\d*\.)?\d+%?/g);
    if (components && components.length >= 3) {
      values = components.slice(0, 3).map(c => parseFloat(c) * (c.endsWith('%') ? 2.55 : 1));
      const alpha = components[3];
      values.push(alpha ? parseFloat(alpha) * (alpha.endsWith('%') ? .01 : 1) : 1);
    }
  }
  // Browser CSS handles named, hsl, and other color spaces without approximation.
  if (!values) return null;
  if (colorCache.size < 2048) colorCache.set(color, values);
  return values;
}

function shade(color, light) {
  const key = color + '|' + light;
  if (shadeCache.has(key)) return shadeCache.get(key);
  const rgb = channels(color);
  if (!rgb) return color;
  const transformed = rgb.slice(0, 3).map(v => Math.round(
    light <= 1 ? v * light : v * light / (1 + v / 255 * (light - 1))
  ));
  const result = 'rgba(' + transformed.join(',') + ',' + rgb[3] + ')';
  if (shadeCache.size < 4096) shadeCache.set(key, result);
  return result;
}

function path(ctx, points, close = false) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  if (close) ctx.closePath();
}

function paintGlow(ctx, glow, color) {
  ctx.shadowBlur = glow ? (typeof glow === 'number' ? clamp(glow, 1, 30) : 9) : 0;
  if (glow) ctx.shadowColor = typeof glow === 'string' ? glow : color;
}

// Reuse a lit sphere stamp for nodes of the same material. Its light direction
// follows the camera basis, so rotating a graph changes the form shading.
function sphereStamp(stage, color, radius, light) {
  const rgb = channels(color);
  if (!rgb || !stage.canvas.ownerDocument) return null;
  const density = stage.canvas.width / stage.canvas.clientWidth;
  const diameter = radius * 2 * density;
  const size = diameter < 20 ? 24 : diameter < 44 ? 48 : diameter < 90 ? 96 : 144;
  const key = [color, size, ...light].join('/');
  const cached = stage.sphereStamps.get(key);
  if (cached) return cached;
  const tile = stage.canvas.ownerDocument.createElement('canvas');
  tile.width = tile.height = size;
  const ctx = tile.getContext('2d');
  if (!ctx?.createImageData || !ctx.putImageData) return null;
  const pixels = ctx.createImageData(size, size);
  const [lx, ly, lz] = light;
  const halfLength = Math.hypot(lx, ly, lz + 1) || 1;
  const hx = lx / halfLength, hy = ly / halfLength, hz = (lz + 1) / halfLength;
  const gain = Math.pow(Math.max(rgb[0], rgb[1], rgb[2]) / 255, .55);
  for (let y = 0; y < size; y++) {
    const ny = 1 - 2 * (y + .5) / size;
    for (let x = 0; x < size; x++) {
      const nx = 2 * (x + .5) / size - 1;
      const rr = nx * nx + ny * ny;
      if (rr > 1 + 2 / size) continue;
      const nz = Math.sqrt(Math.max(0, 1 - rr));
      const diffuse = Math.max(0, nx * lx + ny * ly + nz * lz);
      const rim = Math.pow(1 - nz, 2.1);
      const gloss = 65 * Math.pow(Math.max(0, nx * hx + ny * hy + nz * hz), 19);
      const illumination = .39 + .10 * (ny + 1) + .57 * diffuse + .16 * nz + .12 * rim;
      const idx = (y * size + x) * 4;
      for (let c = 0; c < 3; c++) {
        const reflected = (gloss + RIM_TINT[c] * rim) * gain;
        pixels.data[idx + c] = rgb[c] * illumination + reflected;
      }
      pixels.data[idx + 3] = 255 * rgb[3] * clamp(.5 + (1 - Math.sqrt(rr)) * size / 2, 0, 1);
    }
  }
  ctx.putImageData(pixels, 0, 0);
  // Bounded memory while continuously orbiting or changing a color slider.
  if (stage.sphereStamps.size >= 88) stage.sphereStamps.delete(stage.sphereStamps.keys().next().value);
  stage.sphereStamps.set(key, tile);
  return tile;
}

class Scene {
  constructor(stage, width, height, ctx) {
    this.stage = stage;
    this.ctx = ctx;
    this.width = width;
    this.height = height;
    this.items = [];
    this.labels = [];
    this.shadowCasters = [];
    const { yaw, pitch, zoom } = stage;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    this.normal = [sy * cp, sp, cy * cp];
    this.eye = this.normal.map(v => CAMERA_DISTANCE * v);
    this.right = [cy, 0, -sy];
    this.up = [-sy * sp, cp, -cy * sp];
    this.sphereLight = [this.right, this.up, this.normal].map(basis =>
      Math.round(dot(KEY, basis) * 16) / 16);
    this.screenLight = [dot(KEY, this.right), -dot(KEY, this.up)];
    // The ambient term retains visible silhouettes on the side away from the key.
    this.faceLight = FACE_NORMALS.map(n => {
      const sky = .5 + n[1] * .5;
      const diffuse = .55 + .18 * sky + .65 * Math.max(0, dot(n, KEY)) +
        .28 * Math.max(0, dot(n, FILL));
      const incidence = Math.abs(dot(n, this.normal));
      return Math.round((diffuse + .045 * (1 - incidence) ** 2) * 100) / 100;
    });
    this.focal = CAMERA_DISTANCE * zoom * Math.min(width / 11.55, height / 6.2);
  }

  project(p) {
    const depth = CAMERA_DISTANCE - dot(p, this.normal);
    if (depth <= .22) return null;
    const scale = this.focal / depth;
    return {
      x: this.width * .5 + dot(p, this.right) * scale,
      y: this.height * .5 - dot(p, this.up) * scale,
      z: depth,
      scale,
    };
  }

  queueFace(points, color, options, edge, material) {
    if (points.some(p => !p)) return;
    this.items.push({
      type: 'face', points, color, options, edge, material,
      depth: points.reduce((total, p) => total + p.z, 0) / points.length,
    });
  }

  box(center, size, color, options = {}) {
    const ext = Array.isArray(size) ? size : [size, size, size];
    const half = ext.map(v => Math.abs(v) * .5);
    // Broad bases locate apparatus against the grid. Small chart cells and
    // signal particles are excluded so a cluster has one coherent shadow.
    const floorGap = center[1] - half[1] - FLOOR_Y;
    if (options.shadow !== false && opacity(options) > .7 && half[0] * half[2] >= .26 &&
        floorGap >= -.15 && floorGap < 2.3 && this.shadowCasters.length < 18) {
      this.shadowCasters.push({ center, half, floorGap: Math.max(0, floorGap) });
    }
    const vertices = Array.from({ length: 8 }, (_, i) => this.project([
      center[0] + (i & 1 ? half[0] : -half[0]),
      center[1] + (i & 2 ? half[1] : -half[1]),
      center[2] + (i & 4 ? half[2] : -half[2]),
    ]));
    const explicitEdge = options.stroke ?? options.edge;
    for (let i = 0; i < 6; i++) {
      const normal = FACE_NORMALS[i];
      const axis = Math.floor(i / 2);
      if ((this.eye[axis] - center[axis]) * normal[axis] <= half[axis]) continue;
      const points = BOX_FACES[i].map(k => vertices[k]);
      const ink = shade(color, this.faceLight[i]);
      const edge = explicitEdge ?? shade(ink, 1.18);
      this.queueFace(points, ink, options, edge, options.flat !== true);
    }
  }

  sphere(center, radius, color, options = {}) {
    const point = this.project(center);
    if (!point || radius <= 0) return;
    this.items.push({ type: 'sphere', point, radius: point.scale * radius, color, options, depth: point.z });
  }

  poly(vertices, color, options = {}) {
    if (vertices.length < 3) return;
    this.queueFace(vertices.map(p => this.project(p)), color, options, options.stroke ?? options.edge);
  }

  line(points, color, width = 2, options = {}) {
    if (points.length < 2) return;
    // Small path sections allow a long cable to cross behind one face and in front of another.
    let current = [];
    let distance = 0, pixelOffset = 0;
    const flush = () => {
      if (current.length < 2) return;
      const projected = current.map(p => this.project(p));
      if (projected.every(Boolean)) {
        this.items.push({ type: 'line', points: projected, color, width, options, pixelOffset,
          depth: projected.reduce((n, p) => n + p.z, 0) / projected.length - .004 });
        for (let i = 1; i < projected.length; i++) {
          pixelOffset += Math.hypot(projected[i].x - projected[i - 1].x, projected[i].y - projected[i - 1].y);
        }
      }
      current = [current[current.length - 1]];
      distance = 0;
    };
    current.push(points[0]);
    for (let i = 1; i < points.length; i++) {
      const start = points[i - 1], end = points[i];
      const length = Math.hypot(end[0] - start[0], end[1] - start[1], end[2] - start[2]);
      const parts = Math.max(1, Math.ceil(length / .85));
      for (let k = 1; k <= parts; k++) {
        current.push(k === parts ? end : mix(start, end, k / parts));
        distance += length / parts;
        if (distance >= .82 || current.length >= 12) flush();
      }
    }
    flush();
    if (options.arrowEnd) {
      const tip = this.project(points[points.length - 1]);
      if (!tip) return;
      const size = clamp(options.arrowSize ?? 5 + width * 1.45, 4, 24);
      // Sample the last few screen pixels for a stable tangent on finely sampled curves.
      for (let i = points.length - 2; i >= 0; i--) {
        const prior = this.project(points[i]);
        if (!prior) continue;
        const dx = tip.x - prior.x, dy = tip.y - prior.y;
        const length = Math.hypot(dx, dy);
        if (length < 1 || (length < size * .55 && i > 0)) continue;
        const ux = dx / length, uy = dy / length;
        const along = Math.min(size, length * 1.5);
        const wing = along * .41;
        const corner = side => ({
          x: tip.x - ux * along - side * uy * wing,
          y: tip.y - uy * along + side * ux * wing,
          z: tip.z - .012,
        });
        this.queueFace([tip, corner(-1), corner(1)], color, options, false);
        break;
      }
    }
  }

  label(position, text, options = {}) {
    const point = this.project(position);
    if (point && text !== null && text !== undefined) this.labels.push({ point, text: String(text), options });
  }

  floor() {
    // Camera changes rebuild the projected plate; live simulation frames just reuse it.
    const { stage, ctx, width, height } = this;
    const key = [width, height, stage.canvas.width, stage.canvas.height, stage.yaw, stage.pitch, stage.zoom].join('/');
    let layer = stage.floorLayer;
    if (!layer && stage.canvas.ownerDocument) {
      layer = stage.canvas.ownerDocument.createElement('canvas');
      stage.floorLayer = layer;
    }
    const floorCtx = layer?.getContext('2d') || ctx;
    if (layer && stage.floorKey === key) {
      ctx.drawImage(layer, 0, 0, width, height);
      return;
    }
    if (layer) {
      if (layer.width !== stage.canvas.width || layer.height !== stage.canvas.height) {
        layer.width = stage.canvas.width;
        layer.height = stage.canvas.height;
      }
      floorCtx.setTransform(layer.width / width, 0, 0, layer.height / height, 0, 0);
      floorCtx.clearRect(0, 0, width, height);
    }
    floorCtx.save();
    // A soft pool of studio light locates the floor even when grid lines
    // converge near the horizon or the camera looks nearly straight down.
    const focus = this.project([0, FLOOR_Y, 0]);
    if (focus) {
      const spread = Math.max(width, height) * .57;
      const ambient = floorCtx.createRadialGradient(focus.x, focus.y, 0, focus.x, focus.y, spread);
      ambient.addColorStop(0, 'rgba(132,129,196,.072)');
      ambient.addColorStop(.53, 'rgba(112,121,166,.034)');
      ambient.addColorStop(1, 'rgba(94,106,152,0)');
      floorCtx.fillStyle = ambient;
      floorCtx.fillRect(0, 0, width, height);
    }
    const reach = 12.7, y = FLOOR_Y;
    const lineColor = alpha => 'rgba(149,158,197,' + alpha + ')';
    for (let i = -12; i <= 12; i++) {
      // Truncate each world-space line at a common radius, then taper it toward the edge.
      const half = Math.sqrt(reach * reach - i * i);
      const alpha = (i % 4 === 0 ? .18 : .09) * (1 - (Math.abs(i) / reach) ** 1.6);
      for (let axis = 0; axis < 2; axis++) {
        const gridPoint = value => axis === 0 ? [i, y, value] : [value, y, i];
        const a = this.project(gridPoint(-half)), mid = this.project(gridPoint(0)), b = this.project(gridPoint(half));
        if (!a || !mid || !b) continue;
        const length = Math.hypot(b.x - a.x, b.y - a.y);
        if (length < .1) continue;
        const peak = clamp(Math.hypot(mid.x - a.x, mid.y - a.y) / length, .01, .99);
        const ramp = floorCtx.createLinearGradient(a.x, a.y, b.x, b.y);
        ramp.addColorStop(0, lineColor(0));
        ramp.addColorStop(peak * .52, lineColor(alpha * .38));
        ramp.addColorStop(peak, lineColor(alpha));
        ramp.addColorStop(peak + (1 - peak) * .48, lineColor(alpha * .38));
        ramp.addColorStop(1, lineColor(0));
        floorCtx.lineWidth = i % 4 === 0 ? .82 : .62;
        floorCtx.strokeStyle = ramp;
        path(floorCtx, [a, b]);
        floorCtx.stroke();
      }
    }
    floorCtx.restore();
    if (layer) {
      stage.floorKey = key;
      ctx.drawImage(layer, 0, 0, width, height);
    }
  }

  paintGrounding() {
    const ctx = this.ctx;
    for (const { center, half, floorGap } of this.shadowCasters) {
      // A finite area light gives a broad, faint shadow to a floating tray
      // and a darker, tighter footprint to one resting close to the floor.
      const blur = .19 + floorGap * .20;
      const x = center[0] - KEY[0] / KEY[1] * (floorGap + half[1]) * .40;
      const z = center[2] - KEY[2] / KEY[1] * (floorGap + half[1]) * .40;
      const origin = this.project([x, FLOOR_Y, z]);
      const ax = this.project([x + half[0] * 1.55 + blur, FLOOR_Y, z]);
      const az = this.project([x, FLOOR_Y, z + half[2] * 1.55 + blur]);
      if (!origin || !ax || !az) continue;
      const xx = ax.x - origin.x, xy = ax.y - origin.y;
      const zx = az.x - origin.x, zy = az.y - origin.y;
      if (Math.abs(xx * zy - xy * zx) < 1) continue;
      ctx.save();
      ctx.transform(xx, xy, zx, zy, origin.x, origin.y);
      const gradient = ctx.createRadialGradient(0, 0, .05, 0, 0, 1);
      gradient.addColorStop(0, 'rgba(5,7,15,.43)');
      gradient.addColorStop(.55, 'rgba(5,7,15,.26)');
      gradient.addColorStop(1, 'rgba(5,7,15,0)');
      ctx.globalAlpha = 1 / (1 + .38 * floorGap);
      ctx.fillStyle = gradient;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
  }

  paint() {
    const ctx = this.ctx;
    this.floor();
    this.paintGrounding();
    this.items.sort((a, b) => b.depth - a.depth);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const item of this.items) {
      const { options, color } = item;
      // Gentle depth separation only behind the focal plane. Color continues
      // to identify the same quantity throughout the diagram.
      ctx.globalAlpha = opacity(options) * (1 - .105 * clamp((item.depth - CAMERA_DISTANCE) / 7, 0, 1));
      if (ctx.globalAlpha <= 0) continue;
      paintGlow(ctx, options.glow, color);
      if (item.type === 'face') {
        path(ctx, item.points, true);
        ctx.fillStyle = color;
        // Orient broad-face gradients to the projected light. Rows of bars
        // keep their color coding while instrument plates show a soft top rim.
        if (item.material) {
          const [lx, ly] = this.screenLight;
          const points = item.points;
          let bright = points[0], dark = points[0];
          let high = bright.x * lx + bright.y * ly, low = high;
          for (let j = 1; j < points.length; j++) {
            const p = points[j];
            const alongLight = p.x * lx + p.y * ly;
            if (alongLight > high) { high = alongLight; bright = p; }
            if (alongLight < low) { low = alongLight; dark = p; }
          }
          const length = Math.hypot(bright.x - dark.x, bright.y - dark.y);
          if (length > 16 && high - low > 8) {
            const gradient = ctx.createLinearGradient(bright.x, bright.y, dark.x, dark.y);
            gradient.addColorStop(0, shade(color, 1.38));
            gradient.addColorStop(Math.min(.20, 2.4 / length), shade(color, 1.11));
            gradient.addColorStop(.64, color);
            gradient.addColorStop(1, shade(color, .79));
            ctx.fillStyle = gradient;
          }
        }
        ctx.fill();
        if (item.edge) {
          ctx.shadowBlur = 0;
          ctx.lineWidth = options.edgeWidth ?? options.strokeWidth ?? .62;
          ctx.strokeStyle = item.edge === true ? shade(color, 1.2) : item.edge;
          ctx.stroke();
        }
      } else if (item.type === 'sphere') {
        const { x, y } = item.point;
        const r = item.radius;
        const stamp = r >= 2.5 && options.flat !== true && sphereStamp(this.stage, color, r, this.sphereLight);
        if (stamp) {
          ctx.drawImage(stamp, x - r, y - r, 2 * r, 2 * r);
        } else {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, 2 * Math.PI);
          ctx.fillStyle = color;
          ctx.fill();
        }
        // A narrow bright core makes existing moving signal beads legible
        // against wires. Nothing is emitted when a lesson supplies no bead.
        if (options.glow && r >= 1 && r <= 6 && options.flat !== true) {
          ctx.shadowBlur = 0;
          ctx.beginPath();
          ctx.arc(x - r * .12, y - r * .15, Math.max(.52, r * .27), 0, 2 * Math.PI);
          ctx.fillStyle = shade(color, 2.8);
          ctx.fill();
        }
      } else {
        const dash = options.dashed ?? options.dash;
        ctx.setLineDash(Array.isArray(dash) ? dash : dash ? [4, 5] : []);
        ctx.lineDashOffset = -item.pixelOffset;
        ctx.lineWidth = item.width;
        ctx.strokeStyle = color;
        path(ctx, item.points);
        ctx.stroke();
        if (dash) ctx.setLineDash([]);
      }
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    this.paintLabels();
  }

  paintLabels() {
    const ctx = this.ctx;
    const placed = [];
    const margin = 8;
    const overlap = (box, x, y, w, h) =>
      Math.max(0, Math.min(x + w + 3, box.x + box.w + 3) - Math.max(x - 3, box.x - 3)) *
      Math.max(0, Math.min(y + h + 2, box.y + box.h + 2) - Math.max(y - 2, box.y - 2));
    const pixelRatio = this.stage.canvas.width / this.width || 1;
    const snap = v => Math.round(v * pixelRatio) / pixelRatio;
    for (const { point, text, options } of this.labels) {
      // Once zoomed past an object, its annotation naturally leaves the viewport too.
      if (point.x < -margin * 4 || point.y < -margin * 4 ||
          point.x > this.width + margin * 4 || point.y > this.height + margin * 4) continue;
      const size = options.size ?? 12;
      const font = (options.weight || 550) + ' ' + size + 'px ' +
        (options.fontFamily || 'ui-monospace, SFMono-Regular, Consolas, monospace');
      ctx.font = font;
      const w = Math.max(1, Math.min(this.width - 2 * margin, ctx.measureText(text).width));
      const h = size * 1.32;
      let desiredX = point.x + (options.offsetX ?? 0);
      const desiredY = point.y + (options.offsetY ?? 0) - h / 2;
      if (options.align === 'right' || options.align === 'end') desiredX -= w;
      else if (!['left', 'start'].includes(options.align)) desiredX -= w / 2;
      const preferred = {
        x: clamp(desiredX, margin, this.width - w - margin),
        y: clamp(desiredY, margin, this.height - h - margin),
      };
      let best = { ...preferred, cost: Infinity };
      const consider = (dx, dy) => {
        const x = clamp(preferred.x + dx, margin, this.width - w - margin);
        const y = clamp(preferred.y + dy, margin, this.height - h - margin);
        const collision = placed.reduce((sum, p) => sum + overlap(p, x, y, w, h), 0);
        const cost = 100 * collision + Math.hypot(x - preferred.x, y - preferred.y);
        if (cost < best.cost) best = { x, y, cost };
      };
      consider(0, 0);
      if (options.avoidOverlap !== false && best.cost > 0) {
        const step = h + 5;
        for (let row = 1; row <= 4; row++) {
          for (const sign of [-1, 1]) {
            consider(0, sign * row * step);
            if (row <= 2) {
              consider(w * .44, sign * row * step);
              consider(-w * .44, sign * row * step);
            }
          }
        }
        consider(w + 6, 0);
        consider(-w - 6, 0);
      }
      const shifted = Math.hypot(best.x - desiredX, best.y - desiredY);
      placed.push({ x: snap(best.x), y: snap(best.y), w, h, font, text, point, options, shifted });
    }
    // Put leader lines under all labels, so no leader can cut through another caption.
    for (const { x, y, w, h, point, options, shifted } of placed) {
      if (options.leader === false || (!options.leader && shifted < 11)) continue;
      const nearX = clamp(point.x, x - 3, x + w + 3);
      const nearY = clamp(point.y, y - 1, y + h + 1);
      if (Math.hypot(nearX - point.x, nearY - point.y) < 4) continue;
      ctx.globalAlpha = opacity(options) * .6;
      ctx.strokeStyle = options.leaderColor || options.color || '#aeb7cf';
      ctx.lineWidth = .85;
      path(ctx, [point, { x: nearX, y: nearY }]);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(point.x, point.y, 1.45, 0, 2 * Math.PI);
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fill();
    }
    for (const { x, y, w, h, text, font, options } of placed) {
      ctx.globalAlpha = opacity(options);
      ctx.font = font;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      if (options.background) {
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x - 4, y - 1, w + 8, h + 2, 4);
        else ctx.rect(x - 4, y - 1, w + 8, h + 2);
        ctx.fillStyle = options.background === true ? 'rgba(20,23,39,.94)' : options.background;
        ctx.fill();
        ctx.lineWidth = .65;
        ctx.strokeStyle = 'rgba(180,190,224,.23)';
        ctx.stroke();
      } else {
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(21,21,34,.89)';
        ctx.strokeText(text, x, snap(y + h / 2), w);
      }
      ctx.fillStyle = options.color || '#e1dff1';
      ctx.fillText(text, x, snap(y + h / 2), w);
    }
    ctx.globalAlpha = 1;
  }

}

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.yaw = BASE_YAW;
    this.pitch = BASE_PITCH;
    this.zoom = 1;
    this.dirty = true;
    this.pointers = new Map();
    this.sphereStamps = new Map();
    this.events = new AbortController();
    const options = { signal: this.events.signal };
    canvas.style.touchAction = 'none';
    if (!canvas.hasAttribute('tabindex')) canvas.tabIndex = 0;
    this.observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => this.invalidate());
    this.observer?.observe(canvas);
    canvas.addEventListener('pointerdown', e => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      this.pointers.set(e.pointerId, [e.clientX, e.clientY]);
      canvas.setPointerCapture(e.pointerId);
      canvas.focus({ preventScroll: true });
      canvas.style.cursor = 'grabbing';
    }, options);
    canvas.addEventListener('pointermove', e => this.movePointer(e), options);
    const end = e => {
      this.pointers.delete(e.pointerId);
      if (!this.pointers.size) canvas.style.cursor = '';
    };
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(event, end, options);
    canvas.addEventListener('wheel', e => {
      if (document.activeElement !== canvas && !e.ctrlKey) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 15 : e.deltaMode === 2 ? 200 : 1;
      this.setZoom(Math.exp(-clamp(e.deltaY * unit * .0016, -.45, .45)));
    }, { ...options, passive: false });
    canvas.addEventListener('keydown', e => {
      const step = e.shiftKey ? .2 : .09;
      switch (e.key) {
        case 'ArrowLeft': this.orbit(-step, 0); break;
        case 'ArrowRight': this.orbit(step, 0); break;
        case 'ArrowUp': this.orbit(0, step); break;
        case 'ArrowDown': this.orbit(0, -step); break;
        case '+': case '=': this.setZoom(1.14); break;
        case '-': case '_': this.setZoom(1 / 1.14); break;
        case 'Home': this.reset(); break;
        default: return;
      }
      e.preventDefault();
    }, options);
  }

  movePointer(e) {
    const last = this.pointers.get(e.pointerId);
    if (!last) return;
    const next = [e.clientX, e.clientY];
    this.pointers.set(e.pointerId, next);
    if (this.pointers.size === 1) {
      const sensitivity = clamp(3.15 / Math.max(this.canvas.clientWidth, 1), .004, .011);
      this.orbit(-(next[0] - last[0]) * sensitivity, (next[1] - last[1]) * sensitivity * .86);
    } else if (this.pointers.size === 2) {
      const other = [...this.pointers.entries()].find(([id]) => id !== e.pointerId)[1];
      const before = Math.hypot(other[0] - last[0], other[1] - last[1]);
      const after = Math.hypot(other[0] - next[0], other[1] - next[1]);
      if (before > 4 && after > 4) this.setZoom(after / before);
    }
  }

  invalidate() {
    this.dirty = true;
    this.requestRender?.();
  }

  orbit(yawDelta, pitchDelta) {
    this.yaw = (this.yaw + yawDelta) % (2 * Math.PI);
    this.pitch = clamp(this.pitch + pitchDelta, -.14, 1.28);
    this.invalidate();
  }

  setZoom(factor) {
    if (!Number.isFinite(factor) || factor <= 0) return;
    this.zoom = clamp(this.zoom * factor, .55, 2.8);
    this.invalidate();
  }

  reset() {
    this.yaw = BASE_YAW;
    this.pitch = BASE_PITCH;
    this.zoom = 1;
    this.invalidate();
  }

  render(draw, state, time) {
    const { canvas, ctx } = this;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!ctx || width < 1 || height < 1) return;
    // Retain high-DPI detail on phones without creating two huge bitmaps
    // for the stage and its cached floor on expanded desktop screens.
    const ratio = Math.min(2, globalThis.devicePixelRatio || 1, Math.sqrt(5200000 / (width * height)));
    const bitmapWidth = Math.round(width * ratio), bitmapHeight = Math.round(height * ratio);
    if (canvas.width !== bitmapWidth || canvas.height !== bitmapHeight) {
      canvas.width = bitmapWidth;
      canvas.height = bitmapHeight;
    }
    ctx.setTransform(bitmapWidth / width, 0, 0, bitmapHeight / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const scene = new Scene(this, width, height, ctx);
    draw(scene, state, time);
    scene.paint();
    this.dirty = false;
  }

  destroy() {
    this.events.abort();
    this.observer?.disconnect();
    if (this.floorLayer) {
      this.floorLayer.width = this.floorLayer.height = 1;
      this.floorLayer = null;
    }
    this.pointers.clear();
    this.sphereStamps.clear();
  }
}
