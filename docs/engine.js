// A small perspective scene renderer. Geometry stays in world space until each frame.
const BASE_YAW = Math.atan2(5, 10);
const BASE_PITCH = Math.atan2(3.2, Math.hypot(5, 10));
const CAMERA_DISTANCE = 19;
const FACE_NORMALS = [
  [1, 0, 0], [-1, 0, 0], [0, 1, 0],
  [0, -1, 0], [0, 0, 1], [0, 0, -1],
];
// Key light above and left, with a softer fill from the front right.
const KEY = [-.42, .82, .39];
const FILL = [.44, .13, .79];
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

// One decode per source, shared by every film frame, crop and lesson.
const textureFiles = new Map();
const textureIds = new WeakMap();
let nextTextureId = 0;

export function loadTexture(url) {
  if (typeof Image === 'undefined' || !url) return null;
  const src = new URL(String(url), document.baseURI).href;
  if (textureFiles.has(src)) return textureFiles.get(src);
  const image = new Image();
  image.decoding = 'async';
  textureFiles.set(src, image);
  image.src = src;
  return image;
}

const pixelDistance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const cross2 = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

// Evaluate a point on the 3D bilinear patch before the perspective divide.
// The same function covers flat prints and slightly bent image tiles.
function surfacePoint(vertices, u, v, origin) {
  const weights = [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v];
  let depth = 0, xDepth = 0, yDepth = 0;
  for (let i = 0; i < 4; i++) {
    const weight = weights[i] * vertices[i].z;
    depth += weight;
    xDepth += (vertices[i].x - origin.x) * weight;
    yDepth += (vertices[i].y - origin.y) * weight;
  }
  return { x: xDepth / depth, y: yDepth / depth };
}

// The clipping triangle expands less than one device pixel to remove hairline
// seams. An outer clip retains the exact silhouette of the print.
function textureTriangle(ctx, image, a, b, c, basisX, basisY, origin, dest, bleed) {
  if (Math.abs(cross2(a, b, c)) < .0001) return;
  const cx = (a.x + b.x + c.x) / 3, cy = (a.y + b.y + c.y) / 3;
  const distanceToCenter = Math.abs(cross2(a, b, c)) /
    (3 * Math.max(pixelDistance(a, b), pixelDistance(b, c), pixelDistance(c, a)));
  const expand = 1 + Math.min(.18, bleed / Math.max(.01, distanceToCenter));
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx + (a.x - cx) * expand, cy + (a.y - cy) * expand);
  ctx.lineTo(cx + (b.x - cx) * expand, cy + (b.y - cy) * expand);
  ctx.lineTo(cx + (c.x - cx) * expand, cy + (c.y - cy) * expand);
  ctx.closePath();
  ctx.clip();
  ctx.transform(basisX.x, basisX.y, basisY.x, basisY.y, origin.x, origin.y);
  ctx.drawImage(image, dest.x, dest.y, dest.width, dest.height);
  ctx.restore();
}

function projectedPrint(stage, item, ratio) {
  const { image, points, crop } = item;
  const xs = points.map(p => p.x), ys = points.map(p => p.y);
  const origin = { x: Math.min(...xs) - 1, y: Math.min(...ys) - 1 };
  const width = Math.max(...xs) - origin.x + 1, height = Math.max(...ys) - origin.y + 1;
  if (width < 2.5 || height < 2.5) return null;
  // Cap a single offscreen photograph when zooming in on a high-DPI display.
  const density = Math.min(ratio, 1536 / Math.max(width, height), Math.sqrt(1050000 / (width * height)));
  const w = Math.max(1, Math.ceil(width * density)), h = Math.max(1, Math.ceil(height * density));
  const source = image.currentSrc || image.src || '';
  let texture = textureIds.get(image);
  if (!texture || texture.src !== source) {
    texture = { src: source, id: ++nextTextureId };
    textureIds.set(image, texture);
  }
  // Only immutable image sources are cached. A canvas may acquire new pixels each frame.
  const cacheable = !image.getContext && image.readyState === undefined;
  const key = cacheable && [texture.id, ...crop, w, h,
    ...points.flatMap(p => [Math.round((p.x - origin.x) * 12), Math.round((p.y - origin.y) * 12), Math.round(p.z * 256)])].join('/');
  const cached = key && stage.prints.get(key);
  if (cached) {
    // Refresh the oldest entry first when a pinch or orbit changes the entire gallery.
    stage.prints.delete(key);
    stage.prints.set(key, cached);
    return { tile: cached, origin, width, height };
  }
  const tile = stage.canvas.ownerDocument?.createElement('canvas');
  if (!tile) return null;
  tile.width = w; tile.height = h;
  const ctx = tile.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(w / width, 0, 0, h / height, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'medium';
  path(ctx, points.map(p => ({ x: p.x - origin.x, y: p.y - origin.y })), true);
  ctx.clip();

  // Mid-edge projective error determines mesh density. A straight-on print
  // requires two triangles. Surfaces at oblique angles receive more samples.
  function divisions(a, b, c, d) {
    const error = (p, q) => pixelDistance(p, q) * Math.abs(p.z - q.z) / (2 * (p.z + q.z));
    return clamp(Math.ceil(Math.sqrt(Math.max(error(a, b), error(c, d)) * density / .7)), 1, 12);
  }
  const columns = divisions(points[0], points[1], points[3], points[2]);
  const rows = divisions(points[0], points[3], points[1], points[2]);
  const vertices = Array.from({ length: rows + 1 }, (_, row) =>
    Array.from({ length: columns + 1 }, (_, col) => surfacePoint(points, col / columns, row / rows, origin)));
  const [u, v, uw, vh] = crop;
  const destWidth = columns / uw, destHeight = rows / vh;
  const bleed = .66 / density;
  const vector = (from, to) => ({ x: to.x - from.x, y: to.y - from.y });
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const a = vertices[row][col], b = vertices[row][col + 1];
      const c = vertices[row + 1][col + 1], d = vertices[row + 1][col];
      const dest = { x: -u * destWidth - col, y: -v * destHeight - row, width: destWidth, height: destHeight };
      textureTriangle(ctx, image, a, b, c, vector(a, b), vector(b, c), a, dest, bleed);
      textureTriangle(ctx, image, a, c, d, vector(d, c), vector(a, d), a, dest, bleed);
    }
  }
  if (key) {
    // Twelve MB of decoded RGBA surfaces, across all photos and crops.
    while (stage.prints.size && stage.printPixels + w * h > 3000000) {
      const oldest = stage.prints.keys().next().value;
      const evicted = stage.prints.get(oldest);
      stage.printPixels -= evicted.width * evicted.height;
      stage.prints.delete(oldest);
    }
    stage.prints.set(key, tile);
    stage.printPixels += w * h;
  }
  return { tile, origin, width, height };
}

// A cropped photograph and its annotations can share a steeply angled mount.
// Their average camera depths alone would put a near-side grain or an outline
// behind the whole print. Reciprocal depth is linear on a projected plane.
function sortMountedPrints(items, scene) {
  const shapes = items.map((item, sequence) => {
    const points = item.points || [item.point];
    const pad = item.radius || (item.width || 0) / 2;
    const xs = points.map(p => p.x), ys = points.map(p => p.y);
    let plane;
    if ((item.type === 'image' || item.type === 'face') && points.length >= 3) {
      const [a, b, c] = points;
      const area = cross2(a, b, c);
      if (Math.abs(area) > .20) {
        const ab = 1 / b.z - 1 / a.z, ac = 1 / c.z - 1 / a.z;
        const u = (ab * (c.y - a.y) - ac * (b.y - a.y)) / area;
        const v = (ac * (b.x - a.x) - ab * (c.x - a.x)) / area;
        const intercept = 1 / a.z - u * a.x - v * a.y;
        const orientation = [u * scene.focal, v * scene.focal, intercept + u * scene.width / 2 + v * scene.height / 2];
        const length = Math.hypot(...orientation);
        plane = { u, v, intercept, normal: orientation.map(value => value / length) };
      }
    }
    return { item, points, sequence, plane, before: [], mark: 0,
      left: Math.min(...xs) - pad, right: Math.max(...xs) + pad,
      top: Math.min(...ys) - pad, bottom: Math.max(...ys) + pad };
  });
  const sideOf = (reference, object) => {
    const { u, v, intercept } = reference.plane;
    let near = false, far = false;
    for (const p of object.points) {
      const delta = 1 / p.z - (u * p.x + v * p.y + intercept);
      if (delta > 1e-7) near = true;
      else if (delta < -1e-7) far = true;
      if (near && far) return 0;
    }
    if (near) return 1;
    if (far) return -1;
    return Math.sign(object.sequence - reference.sequence);
  };
  // Sweep only from faces. An exhibit with one print and hundreds of thin
  // paths never has to compare every path with every other path.
  for (const a of shapes) {
    if (!a.plane) continue;
    for (const b of shapes) {
      if (b.plane && b.sequence <= a.sequence) continue;
      if (!b.plane && a.item.type !== 'image') continue;
      if (a.right < b.left || a.left > b.right || a.top > b.bottom || a.bottom < b.top) continue;
      // Perpendicular edges keep their standard far-to-near order. Their thin
      // silhouettes may touch the bounding boxes of several separate mounts.
      if (b.plane && Math.abs(dot(a.plane.normal, b.plane.normal)) < .98) continue;
      const side = sideOf(a, b) || (b.plane && -sideOf(b, a));
      if (side > 0) b.before.push(a);
      else if (side < 0) a.before.push(b);
    }
  }
  const sorted = [];
  const place = shape => {
    // Intersecting polygons can form a painter cycle. Keep the ordinary
    // far-to-near order inside that cycle rather than repeating a surface.
    if (shape.mark) return;
    shape.mark = 1;
    shape.before.forEach(place);
    sorted.push(shape.item);
  };
  shapes.sort((a, b) => b.item.depth - a.item.depth).forEach(place);
  return sorted;
}

class Scene {
  constructor(stage, width, height, ctx) {
    this.stage = stage;
    this.ctx = ctx;
    this.width = width;
    this.height = height;
    this.items = [];
    this.labels = [];
    const { yaw, pitch, zoom } = stage;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    this.normal = [sy * cp, sp, cy * cp];
    this.eye = this.normal.map(v => CAMERA_DISTANCE * v);
    this.right = [cy, 0, -sy];
    this.up = [-sy * sp, cp, -cy * sp];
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

  // TL, TR, BR, BL in world space. srcRect is [left, top, width, height]
  // in normalized image coordinates, so individual patches retain real detail.
  imageQuad(corners, image, options = {}) {
    if (!image || !Array.isArray(corners) || corners.length !== 4) return;
    if ('complete' in image && !image.complete) {
      this.stage.watchTexture(image);
      return;
    }
    const width = image.naturalWidth ?? image.videoWidth ?? image.width;
    const height = image.naturalHeight ?? image.videoHeight ?? image.height;
    if (!(width > 0 && height > 0)) return;
    const points = corners.map(p => this.project(p));
    if (!points.every(Boolean)) return;
    const area = cross2(points[0], points[1], points[2]) + cross2(points[0], points[2], points[3]);
    if (Math.abs(area) < .5 || (options.doubleSided === false && area <= 0)) return;
    if (points.every(p => p.x < 0) || points.every(p => p.x > this.width) ||
        points.every(p => p.y < 0) || points.every(p => p.y > this.height)) return;
    const [u, v, w, h] = options.srcRect ?? [0, 0, 1, 1];
    const left = clamp(u, 0, 1), top = clamp(v, 0, 1);
    const crop = [left, top, Math.min(u + w, 1) - left, Math.min(v + h, 1) - top];
    if (!(crop[2] > 0 && crop[3] > 0)) return;
    this.items.push({ type: 'image', points, image, crop, options,
      depth: points.reduce((total, p) => total + p.z, 0) / 4 - (options.depthBias ?? .002) });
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
    const reach = 12.7, y = -2.45;
    const lineColor = alpha => 'rgba(149,158,197,' + alpha + ')';
    for (let i = -12; i <= 12; i++) {
      // Truncate each world-space line at a common radius, then taper it toward the edge.
      const half = Math.sqrt(reach * reach - i * i);
      const alpha = (i % 4 === 0 ? .24 : .14) * (1 - (Math.abs(i) / reach) ** 1.6);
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

  paint() {
    const ctx = this.ctx;
    this.floor();
    const ordered = this.items.some(item => item.type === 'image')
      ? sortMountedPrints(this.items, this)
      : this.items.sort((a, b) => b.depth - a.depth);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const item of ordered) {
      const { options, color } = item;
      ctx.globalAlpha = opacity(options);
      if (ctx.globalAlpha <= 0) continue;
      paintGlow(ctx, options.glow, color);
      if (item.type === 'image') {
        const print = projectedPrint(this.stage, item, this.stage.canvas.width / this.width);
        if (print) {
          // Exposure and transparency apply once to the assembled print.
          ctx.globalAlpha = opacity(options);
          ctx.drawImage(print.tile, print.origin.x, print.origin.y, print.width, print.height);
        }
      } else if (item.type === 'face') {
        path(ctx, item.points, true);
        ctx.fillStyle = color;
        // A broad face gets a gentle material gradient. Tiny cells retain their exact face tint.
        if (item.material) {
          const top = item.points.reduce((a, b) => a.y + a.x * .18 < b.y + b.x * .18 ? a : b);
          const bottom = item.points.reduce((a, b) => a.y + a.x * .18 > b.y + b.x * .18 ? a : b);
          if (Math.abs(bottom.y - top.y) > 17 && Math.hypot(bottom.x - top.x, bottom.y - top.y) > 24) {
            const gradient = ctx.createLinearGradient(top.x, top.y, bottom.x, bottom.y);
            gradient.addColorStop(0, shade(color, 1.14));
            gradient.addColorStop(1, shade(color, .9));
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
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        if (r >= 3 && options.flat !== true) {
          const gradient = ctx.createRadialGradient(x - r * .32, y - r * .40, r * .08, x + r * .12, y + r * .16, r * 1.18);
          gradient.addColorStop(0, shade(color, 1.46));
          gradient.addColorStop(.5, color);
          gradient.addColorStop(1, shade(color, .57));
          ctx.fillStyle = gradient;
        } else ctx.fillStyle = color;
        ctx.fill();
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
        ctx.fillStyle = options.background === true ? 'rgba(24,25,40,.91)' : options.background;
        ctx.fill();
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
    this.prints = new Map();
    this.printPixels = 0;
    this.loading = new WeakSet();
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

  watchTexture(image) {
    if (this.loading.has(image)) return;
    this.loading.add(image);
    const ready = () => {
      this.loading.delete(image);
      this.invalidate();
    };
    const options = { once: true, signal: this.events.signal };
    image.addEventListener('load', ready, options);
    image.addEventListener('error', ready, options);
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
    this.prints.clear();
    this.printPixels = 0;
  }
}
