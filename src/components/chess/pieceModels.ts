import * as THREE from 'three';
import type { ChessPieceKind } from './chessTypes';

/**
 * High-precision sculptural 3D chess geometry (88–96 radial segments + dense bezier profiles)
 * paired with a custom GLSL Fresnel Rim-Light Shader so every piece reads as museum-grade
 * obsidian ceramic.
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

/**
 * Classic carved Staunton Knight silhouette with beveled chest, tucked chin,
 * equine muzzle, dual ear notch, and sweeping arched mane spine.
 */
function createClassicKnightHeadGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.18, 0.43);
  shape.bezierCurveTo(-0.22, 0.58, -0.18, 0.78, -0.10, 0.96);
  shape.bezierCurveTo(-0.16, 1.00, -0.26, 1.00, -0.35, 1.04);
  shape.bezierCurveTo(-0.41, 1.07, -0.42, 1.15, -0.37, 1.21);
  shape.bezierCurveTo(-0.29, 1.30, -0.18, 1.39, -0.09, 1.48);
  shape.bezierCurveTo(-0.07, 1.56, -0.04, 1.63, -0.01, 1.66);
  shape.lineTo(0.03, 1.56);
  shape.lineTo(0.09, 1.64);
  shape.bezierCurveTo(0.22, 1.52, 0.30, 1.32, 0.30, 1.08);
  shape.bezierCurveTo(0.30, 0.84, 0.25, 0.61, 0.20, 0.43);
  shape.closePath();

  const depth = 0.16;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.052,
    bevelSize: 0.045,
    bevelSegments: 6,
    curveSegments: 32,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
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
    // Classic carved Staunton Knight pedestal + beveled horse head silhouette
    parts.push(latheFromControlPoints(KNIGHT_BASE_PROFILE, 96));

    const collar = new THREE.TorusGeometry(0.245, 0.032, 18, 64);
    collar.rotateX(Math.PI / 2);
    collar.translate(0, 0.43, 0);
    parts.push(collar);

    parts.push(createClassicKnightHeadGeometry());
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
