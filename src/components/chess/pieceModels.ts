import * as THREE from 'three';
import type { ChessPieceKind } from './chessTypes';

/**
 * High-precision sculptural 3D chess geometry (88–96 radial segments + dense bezier profiles)
 * paired with a parametric 3D anatomical lofted Staunton Knight and a custom GLSL
 * Fresnel Rim-Light Shader so every piece reads as museum-grade obsidian ceramic.
 */

function latheFromControlPoints(points: Array<[number, number]>, segments = 88): THREE.LatheGeometry {
  const vecs = points.map(([x, y]) => new THREE.Vector2(Math.max(0.002, x), y));
  const curve = new THREE.SplineCurve(vecs);
  const sampled = curve.getPoints(Math.max(72, points.length * 6)).map(
    (p) => new THREE.Vector2(Math.max(0.002, p.x), p.y)
  );
  sampled[0] = new THREE.Vector2(0.001, 0);
  sampled[sampled.length - 1].x = Math.max(0.001, sampled[sampled.length - 1].x);
  const geo = new THREE.LatheGeometry(sampled, segments);
  geo.computeVertexNormals();
  return geo;
}

const QUEEN_PROFILE: Array<[number, number]> = [
  [0.0, 0.0],
  [0.44, 0.0],
  [0.44, 0.045],
  [0.40, 0.09],
  [0.415, 0.14],
  [0.36, 0.19],
  [0.31, 0.24],
  [0.32, 0.27],
  [0.24, 0.34],
  [0.19, 0.54],
  [0.155, 0.80],
  [0.14, 1.02],
  [0.175, 1.09],
  [0.245, 1.13],
  [0.21, 1.18],
  [0.255, 1.22],
  [0.19, 1.27],
  [0.17, 1.38],
  [0.22, 1.54],
  [0.29, 1.66],
  [0.31, 1.72],
  [0.25, 1.70],
  [0.18, 1.62],
  [0.09, 1.56],
  [0.002, 1.56],
];

const KING_PROFILE: Array<[number, number]> = [
  [0.0, 0.0],
  [0.46, 0.0],
  [0.46, 0.05],
  [0.41, 0.10],
  [0.43, 0.15],
  [0.37, 0.21],
  [0.32, 0.26],
  [0.33, 0.30],
  [0.25, 0.38],
  [0.20, 0.62],
  [0.165, 0.90],
  [0.148, 1.14],
  [0.19, 1.21],
  [0.27, 1.25],
  [0.225, 1.30],
  [0.28, 1.34],
  [0.20, 1.40],
  [0.185, 1.50],
  [0.24, 1.68],
  [0.295, 1.80],
  [0.265, 1.86],
  [0.16, 1.90],
  [0.06, 1.92],
  [0.002, 1.92],
];

const ROOK_PROFILE: Array<[number, number]> = [
  [0.0, 0.0],
  [0.44, 0.0],
  [0.44, 0.05],
  [0.40, 0.10],
  [0.415, 0.15],
  [0.36, 0.21],
  [0.31, 0.27],
  [0.315, 0.31],
  [0.26, 0.38],
  [0.23, 0.64],
  [0.205, 0.88],
  [0.195, 1.02],
  [0.24, 1.08],
  [0.30, 1.14],
  [0.31, 1.20],
  [0.305, 1.28],
  [0.21, 1.28],
  [0.19, 1.14],
  [0.002, 1.14],
];

const KNIGHT_BASE_PROFILE: Array<[number, number]> = [
  [0.0, 0.0],
  [0.45, 0.0],
  [0.45, 0.05],
  [0.40, 0.10],
  [0.42, 0.15],
  [0.365, 0.21],
  [0.315, 0.27],
  [0.335, 0.31],
  [0.275, 0.36],
  [0.295, 0.405],
  [0.23, 0.455],
  [0.002, 0.455],
];

const BISHOP_PROFILE: Array<[number, number]> = [
  [0.0, 0.0],
  [0.43, 0.0],
  [0.43, 0.045],
  [0.39, 0.09],
  [0.405, 0.14],
  [0.35, 0.19],
  [0.30, 0.24],
  [0.31, 0.275],
  [0.23, 0.35],
  [0.185, 0.56],
  [0.15, 0.80],
  [0.135, 0.98],
  [0.18, 1.04],
  [0.24, 1.08],
  [0.195, 1.13],
  [0.215, 1.17],
  [0.155, 1.21],
  [0.175, 1.32],
  [0.24, 1.46],
  [0.22, 1.60],
  [0.15, 1.72],
  [0.075, 1.80],
  [0.002, 1.82],
];

function gaussian(u: number, center: number, width: number): number {
  const d = (u - center) / width;
  return Math.exp(-d * d);
}

/**
 * True parametric 3D anatomical lofted Staunton Knight body:
 * Sweeps continuously along a 3D cubic spine from the turned collar pedestal,
 * swelling across a proud stallion chest, pinching into a dorsal carved mane keel,
 * sculpting concave cheek planes, zygomatic brow arches, tucked jaw, flared nostrils,
 * and tapering smoothly to a rounded equine muzzle.
 */
function createSculptedKnightBodyGeometry(): THREE.BufferGeometry {
  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.01, 0.34, 0),
    new THREE.Vector3(0.03, 0.62, 0),
    new THREE.Vector3(0.08, 0.96, 0),
    new THREE.Vector3(0.10, 1.28, 0),
    new THREE.Vector3(0.03, 1.49, 0),
    new THREE.Vector3(-0.12, 1.41, 0),
    new THREE.Vector3(-0.27, 1.22, 0),
    new THREE.Vector3(-0.40, 1.04, 0),
    new THREE.Vector3(-0.455, 0.96, 0),
  ]);

  const uSegs = 60;
  const vSegs = 48;

  // Profile tables parameterized cleanly along u in [0, 1]
  const lerpKeyframes = (u: number, keys: Array<[number, number]>): number => {
    if (u <= keys[0][0]) return keys[0][1];
    if (u >= keys[keys.length - 1][0]) return keys[keys.length - 1][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const [u0, v0] = keys[i];
      const [u1, v1] = keys[i + 1];
      if (u >= u0 && u <= u1) {
        const t = (u - u0) / (u1 - u0);
        const s = t * t * (3 - 2 * t); // smoothstep
        return v0 + (v1 - v0) * s;
      }
    }
    return keys[keys.length - 1][1];
  };

  // Dorsal spine radius (back of neck -> crown -> Roman nose bridge -> tip)
  const dorsalKeys: Array<[number, number]> = [
    [0.0, 0.235],
    [0.14, 0.26],
    [0.32, 0.255],
    [0.48, 0.21],
    [0.62, 0.16],
    [0.74, 0.125],
    [0.86, 0.105],
    [0.95, 0.075],
    [1.0, 0.002],
  ];

  // Ventral profile radius (broad chest -> tucked throat -> deep jaw -> tapered snout)
  const ventralKeys: Array<[number, number]> = [
    [0.0, 0.235],
    [0.16, 0.29],
    [0.34, 0.165],
    [0.48, 0.195],
    [0.60, 0.235],
    [0.71, 0.165],
    [0.83, 0.115],
    [0.94, 0.075],
    [1.0, 0.002],
  ];

  // Lateral half-width (circular at pedestal -> muscular shoulder -> carved jowl -> slender snout)
  const widthKeys: Array<[number, number]> = [
    [0.0, 0.235],
    [0.15, 0.225],
    [0.32, 0.165],
    [0.50, 0.172],
    [0.63, 0.155],
    [0.76, 0.108],
    [0.87, 0.105], // subtle nostril width preservation
    [0.95, 0.074],
    [1.0, 0.002],
  ];

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iu = 0; iu <= uSegs; iu++) {
    const u = iu / uSegs;
    const center = spineCurve.getPoint(u);
    const tangent = spineCurve.getTangent(u).normalize();

    // Planar dorsal normal pointing outward along mane -> crown -> nasal bridge
    const dorsalX = tangent.y;
    const dorsalY = -tangent.x;

    const rDorsalBase = lerpKeyframes(u, dorsalKeys);
    const rVentralBase = lerpKeyframes(u, ventralKeys);
    const rWidthBase = lerpKeyframes(u, widthKeys);

    // Sculpted anatomical features along spine:
    // 1) Crisp Staunton dorsal mane ridge + rhythmic sculpted waves down the neck
    const maneZone = Math.max(0, 1 - Math.abs(u - 0.26) / 0.22);
    const maneWave = maneZone * (0.018 + 0.012 * Math.sin(u * Math.PI * 16));

    // 2) Tucked chin / jaw notch step beneath cheek
    const chinStep = -0.032 * gaussian(u, 0.72, 0.065);

    // 3) Subtle Roman nasal crest arch
    const noseBridge = 0.015 * gaussian(u, 0.73, 0.10);

    for (let iv = 0; iv < vSegs; iv++) {
      const theta = (iv / vSegs) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Vertical radius blends smoothly between dorsal (cosT >= 0) and ventral (cosT < 0)
      let rVert = cosT >= 0 ? rDorsalBase + maneWave * cosT * cosT + noseBridge * cosT : rVentralBase + chinStep * Math.pow(-cosT, 3);

      // Taper lateral width cleanly into a crisp dorsal mane spine along back of neck
      const dorsalSharpness = 1 - 0.48 * maneZone * Math.max(0, cosT) * Math.pow(cosT, 2);
      // Slight jaw/cheekbone concavity mid-flank and subtle nostril boss near snout
      const cheekHollow =
        -0.022 * gaussian(u, 0.68, 0.10) * Math.pow(Math.abs(sinT), 2) * Math.max(0, -cosT + 0.4);
      const browShelf =
        0.018 * gaussian(u, 0.58, 0.06) * Math.max(0, cosT) * Math.pow(Math.abs(sinT), 1.4);
      const nostrilFlare =
        0.02 * gaussian(u, 0.87, 0.045) * Math.pow(Math.abs(sinT), 2) * Math.max(0, cosT + 0.35);

      const rLat = Math.max(0.002, rWidthBase * dorsalSharpness + cheekHollow + browShelf + nostrilFlare);
      rVert = Math.max(0.002, rVert);

      const radialSag = rVert * cosT;
      const x = center.x + dorsalX * radialSag;
      const y = center.y + dorsalY * radialSag;
      const z = rLat * sinT;

      positions.push(x, y, z);
      uvs.push(iv / vSegs, u);
    }
  }

  // Indexed quad strip with outward CCW winding and zero seam across vSegs
  for (let iu = 0; iu < uSegs; iu++) {
    for (let iv = 0; iv < vSegs; iv++) {
      const ivNext = (iv + 1) % vSegs;
      const a = iu * vSegs + iv;
      const b = iu * vSegs + ivNext;
      const c = (iu + 1) * vSegs + ivNext;
      const d = (iu + 1) * vSegs + iv;
      indices.push(a, c, b);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Twin sculpted 3D carved Staunton horse ears with subtle outer sweep & inner conch bevel,
 * seated cleanly on the crown crest on either side of the forelock.
 */
function createKnightEarGeometry(side: 1 | -1): THREE.BufferGeometry {
  const height = 0.28;
  const rSegs = 20;
  const hSegs = 12;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let ih = 0; ih <= hSegs; ih++) {
    const t = ih / hSegs;
    const taper = Math.pow(1 - t, 0.72);
    const rx = 0.056 * taper + 0.002;
    const rz = 0.038 * taper + 0.002;
    const y = t * height;
    const tiltX = -0.055 * t; // ears point alertly forward
    for (let ir = 0; ir < rSegs; ir++) {
      const a = (ir / rSegs) * Math.PI * 2;
      // Subtle concave inner face facing forward-outward
      const cup = Math.cos(a) < -0.2 ? 0.72 : 1.0;
      const x = tiltX + Math.cos(a) * rx * cup;
      const z = Math.sin(a) * rz;
      positions.push(x, y, z);
    }
  }

  for (let ih = 0; ih < hSegs; ih++) {
    for (let ir = 0; ir < rSegs; ir++) {
      const irNext = (ir + 1) % rSegs;
      const a = ih * rSegs + ir;
      const b = ih * rSegs + irNext;
      const c = (ih + 1) * rSegs + irNext;
      const d = (ih + 1) * rSegs + ir;
      indices.push(a, c, b, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.rotateX(side * 0.24);
  geo.rotateZ(-0.18);
  geo.translate(0.01, 1.56, side * 0.072);
  geo.computeVertexNormals();
  return geo;
}

/** Sculpted forelock crest tuft nestled between the twin ears */
function createKnightForelockGeometry(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(0.058, 22, 16);
  g.scale(1.35, 1.1, 0.72);
  g.rotateZ(-0.45);
  g.translate(-0.04, 1.58, 0);
  return g;
}

/** Delicate sculpted eye & brow beads flanking the cranium */
function createKnightEyeDetail(side: 1 | -1): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(0.025, 16, 12);
  g.scale(1.35, 0.85, 0.55);
  g.rotateY(side * -0.25);
  g.translate(-0.145, 1.385, side * 0.145);
  return g;
}

export interface PieceGeometryBundle {
  parts: THREE.BufferGeometry[];
  accentParts?: THREE.BufferGeometry[];
  dispose: () => void;
}

export function buildPieceGeometries(kind: ChessPieceKind): PieceGeometryBundle {
  const parts: THREE.BufferGeometry[] = [];
  const accentParts: THREE.BufferGeometry[] = [];

  if (kind === 'queen') {
    parts.push(latheFromControlPoints(QUEEN_PROFILE, 96));

    const beadCount = 8;
    const beadRadius = 0.042;
    const ringRadius = 0.285;
    for (let i = 0; i < beadCount; i++) {
      const a = (i / beadCount) * Math.PI * 2;
      const g = new THREE.SphereGeometry(beadRadius, 24, 18);
      g.translate(Math.cos(a) * ringRadius, 1.76, Math.sin(a) * ringRadius);
      parts.push(g);
    }

    const cap = new THREE.SphereGeometry(0.088, 32, 24);
    cap.scale(1, 0.72, 1);
    cap.translate(0, 1.62, 0);
    parts.push(cap);

    const finial = new THREE.SphereGeometry(0.056, 28, 22);
    finial.translate(0, 1.74, 0);
    parts.push(finial);
  } else if (kind === 'king') {
    parts.push(latheFromControlPoints(KING_PROFILE, 96));

    const stemShape = new THREE.Shape();
    stemShape.moveTo(-0.045, 0);
    stemShape.lineTo(0.045, 0);
    stemShape.lineTo(0.038, 0.28);
    stemShape.lineTo(-0.038, 0.28);
    stemShape.closePath();

    const stem = new THREE.ExtrudeGeometry(stemShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 4,
    });
    stem.translate(0, 1.88, -0.0275);
    parts.push(stem);

    const barShape = new THREE.Shape();
    barShape.moveTo(-0.13, -0.038);
    barShape.lineTo(0.13, -0.038);
    barShape.lineTo(0.125, 0.038);
    barShape.lineTo(-0.125, 0.038);
    barShape.closePath();

    const bar = new THREE.ExtrudeGeometry(barShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 4,
    });
    bar.translate(0, 2.045, -0.0275);
    parts.push(bar);
  } else if (kind === 'rook') {
    parts.push(latheFromControlPoints(ROOK_PROFILE, 96));

    const count = 6;
    for (let i = 0; i < count; i++) {
      const startAngle = (i / count) * Math.PI * 2 + 0.06;
      const arcSpan = (Math.PI * 2) / count - 0.24;
      const innerR = 0.205;
      const outerR = 0.308;

      const merlon = new THREE.Shape();
      merlon.absarc(0, 0, outerR, startAngle, startAngle + arcSpan, false);
      merlon.absarc(0, 0, innerR, startAngle + arcSpan, startAngle, true);
      merlon.closePath();

      const g = new THREE.ExtrudeGeometry(merlon, {
        depth: 0.165,
        bevelEnabled: true,
        bevelThickness: 0.018,
        bevelSize: 0.014,
        bevelSegments: 3,
        curveSegments: 16,
      });
      g.rotateX(-Math.PI / 2);
      g.translate(0, 1.275, 0);
      g.computeVertexNormals();
      parts.push(g);
    }
  } else if (kind === 'bishop') {
    parts.push(latheFromControlPoints(BISHOP_PROFILE, 96));

    const finial = new THREE.SphereGeometry(0.068, 28, 22);
    finial.translate(0, 1.88, 0);
    parts.push(finial);

    const band = new THREE.TorusGeometry(0.19, 0.012, 12, 48);
    band.rotateX(Math.PI / 2 + 0.42);
    band.translate(0, 1.56, 0.02);
    parts.push(band);
  } else {
    // Grandmaster-sculpted anatomical Staunton Knight
    parts.push(latheFromControlPoints(KNIGHT_BASE_PROFILE, 96));

    const collar = new THREE.TorusGeometry(0.245, 0.032, 18, 64);
    collar.rotateX(Math.PI / 2);
    collar.translate(0, 0.43, 0);
    parts.push(collar);

    const upperCollar = new THREE.TorusGeometry(0.228, 0.018, 14, 56);
    upperCollar.rotateX(Math.PI / 2);
    upperCollar.translate(0, 0.475, 0);
    parts.push(upperCollar);

    parts.push(createSculptedKnightBodyGeometry());
    parts.push(createKnightEarGeometry(1));
    parts.push(createKnightEarGeometry(-1));
    parts.push(createKnightForelockGeometry());

    accentParts.push(createKnightEyeDetail(1));
    accentParts.push(createKnightEyeDetail(-1));
  }

  return {
    parts,
    accentParts,
    dispose: () => {
      parts.forEach((g) => g.dispose());
      accentParts.forEach((g) => g.dispose());
    },
  };
}

/**
 * Custom GLSL Fresnel Rim-Light Shader wrapped around every ceramic piece.
 * Produces the razor-sharp luminous edge contour & soft sculptural studio grazing.
 */
export function createFresnelRimMaterial(hexColor: string, sculptBoost = 0.09): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(hexColor) },
      uIntensity: { value: 0.95 },
      uOpacity: { value: 1.0 },
      uPower: { value: 2.15 },
      uBaseHeight: { value: 1.65 },
      uSculptBoost: { value: sculptBoost },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying float vLocalY;

      void main() {
        vLocalY = position.y;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPosition.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uOpacity;
      uniform float uPower;
      uniform float uBaseHeight;
      uniform float uSculptBoost;

      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying float vLocalY;

      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);

        float rim = pow(1.0 - ndotv, uPower);
        float sharpCore = pow(1.0 - ndotv, uPower * 2.1) * 1.2;
        float baseBounce = smoothstep(uBaseHeight, 0.0, vLocalY) * 0.45;
        float topRim = smoothstep(0.18, 1.0, N.y) * 0.30;
        float sideSculpt = smoothstep(0.05, 0.9, 1.0 - ndotv) * uSculptBoost;

        float strength = ((rim + sharpCore) * (0.76 + baseBounce + topRim) + sideSculpt) * uIntensity;
        float alpha = clamp(strength * uOpacity, 0.0, 1.0);

        vec3 col = mix(uColor, vec3(1.0), clamp(sharpCore * 0.48 * uIntensity, 0.0, 0.62));
        gl_FragColor = vec4(col * (1.12 + sharpCore * 0.55), alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
}
