import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import {
  CHESS_PIECES,
  getLegalMoveSquares,
  type ChessPieceKind,
  type ChessPieceSpec,
  type ChessSectionId,
} from './chessTypes';
import {
  createBoardTextures,
  createContactShadowTexture,
  createHoloRingTexture,
} from './boardTextures';
import { buildPieceGeometries, createFresnelRimMaterial } from './pieceModels';

export interface ProjectedLabelPoint {
  x: number;
  y: number;
  visible: boolean;
}

export type ProjectedLabelsMap = Record<ChessPieceKind, ProjectedLabelPoint>;

interface ChessBoard3DProps {
  activeSection: ChessSectionId | null;
  focusedPieceId: string | null;
  /** Halts the R3F render loop while covered by a full-screen section page so scrolling is 100% GPU-free */
  paused?: boolean;
  onFocusPiece: (piece: ChessPieceSpec | null) => void;
  onSelectPiece: (piece: ChessPieceSpec) => void;
  onProjectLabels: (labels: ProjectedLabelsMap) => void;
}

const BOARD_SURFACE_Y = 0;

// Exact corners of the full 9.2x9.2 board + elevated piece crown/title headroom
const BOARD_BOUNDS_CORNERS: ReadonlyArray<THREE.Vector3> = [
  new THREE.Vector3(-4.65, -0.58, -4.65),
  new THREE.Vector3(4.65, -0.58, -4.65),
  new THREE.Vector3(-4.65, -0.58, 4.65),
  new THREE.Vector3(4.65, -0.58, 4.65),
  new THREE.Vector3(-4.65, 0.12, -4.65),
  new THREE.Vector3(4.65, 0.12, -4.65),
  new THREE.Vector3(-4.65, 0.12, 4.65),
  new THREE.Vector3(4.65, 0.12, 4.65),
  new THREE.Vector3(-3.6, 2.75, -3.6),
  new THREE.Vector3(3.6, 2.75, -3.6),
  new THREE.Vector3(-3.6, 2.75, 3.6),
  new THREE.Vector3(3.6, 2.75, 3.6),
];

// Reusable module-scope math scratchpads (zero GC in render loop)
const _dir = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();
const _delta = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);

const CLASSIC_IDLE_CAM_POS = new THREE.Vector3(13.6, 10.9, 13.6);
const CLASSIC_IDLE_TARGET = new THREE.Vector3(0, 0.34, 0);

/**
 * Computes responsive camera look angle & framing distance:
 * - Portrait mobile (width < 640 or aspect < 0.68): rotates smoothly to a sleek ~24° studio angle
 *   with lifted elevation + exact corner bounding projection so the square board fits completely.
 * - Tablet & Desktop: preserves the classic 45° isometric diamond framing cleanly scaled by aspect.
 */
function computeResponsiveCameraPose(
  width: number,
  height: number,
  fovDeg: number,
  outPos: THREE.Vector3,
  outTarget: THREE.Vector3
) {
  const aspect = width / Math.max(height, 1);
  const isMobilePortrait = aspect < 0.68 || width < 640;

  if (!isMobilePortrait) {
    const aspectFit = aspect < 1.0 ? 1.46 : aspect < 1.28 ? 1.2 : 1.0;
    outTarget.copy(CLASSIC_IDLE_TARGET);
    outPos.copy(CLASSIC_IDLE_CAM_POS).multiplyScalar(aspectFit);
    return;
  }

  const azimuth = THREE.MathUtils.degToRad(24);
  const pitch = THREE.MathUtils.degToRad(44);
  outTarget.set(0, 0.62, 0);

  const cosPitch = Math.cos(pitch);
  _dir
    .set(Math.sin(azimuth) * cosPitch, Math.sin(pitch), Math.cos(azimuth) * cosPitch)
    .normalize();
  _right.crossVectors(_worldUp, _dir).normalize();
  _up.crossVectors(_dir, _right).normalize();

  const tanHalfFovY = Math.tan(THREE.MathUtils.degToRad(fovDeg * 0.5));
  const tanHalfFovX = tanHalfFovY * Math.max(aspect, 0.35);

  const fillX = 0.91;
  const fillY = 0.84;

  let requiredDist = 20.5;
  for (let i = 0; i < BOARD_BOUNDS_CORNERS.length; i++) {
    _delta.subVectors(BOARD_BOUNDS_CORNERS[i], outTarget);
    const rx = Math.abs(_delta.dot(_right));
    const ry = Math.abs(_delta.dot(_up));
    const rz = _delta.dot(_dir);

    const distX = rz + rx / (tanHalfFovX * fillX);
    const distY = rz + ry / (tanHalfFovY * fillY);
    if (distX > requiredDist) requiredDist = distX;
    if (distY > requiredDist) requiredDist = distY;
  }

  outPos.copy(outTarget).addScaledVector(_dir, requiredDist);
}

/** Subtle legal-move square glow tile directly flush on top of the stone board */
const LegalMoveTile: React.FC<{
  col: number;
  row: number;
  color: string;
  intensity: number;
}> = ({ col, row, color, intensity }) => {
  const x = col - 3.5;
  const z = row - 3.5;
  const matRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const borderMatRef = useRef<THREE.LineBasicMaterial | null>(null);

  const borderGeo = useMemo(() => {
    const h = 0.45;
    const pts = [
      new THREE.Vector3(-h, 0, -h),
      new THREE.Vector3(h, 0, -h),
      new THREE.Vector3(h, 0, h),
      new THREE.Vector3(-h, 0, h),
      new THREE.Vector3(-h, 0, -h),
    ];
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, []);

  useEffect(() => () => borderGeo.dispose(), [borderGeo]);

  useFrame((_, delta) => {
    const lerpK = 1 - Math.exp(-delta * 10);
    if (matRef.current) {
      matRef.current.opacity = THREE.MathUtils.lerp(
        matRef.current.opacity,
        intensity * 0.14,
        lerpK
      );
    }
    if (borderMatRef.current) {
      borderMatRef.current.opacity = THREE.MathUtils.lerp(
        borderMatRef.current.opacity,
        intensity * 0.65,
        lerpK
      );
    }
  });

  return (
    <group position={[x, BOARD_SURFACE_Y + 0.008, z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.9, 0.9]} />
        <meshBasicMaterial
          ref={matRef}
          color={color}
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <lineSegments geometry={borderGeo}>
        <lineBasicMaterial
          ref={borderMatRef}
          color={color}
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>
    </group>
  );
};

interface CeramicPieceProps {
  spec: ChessPieceSpec;
  isHovered: boolean;
  isActive: boolean;
  isDimmed: boolean;
  isOtherSelected: boolean;
  ringTex: THREE.CanvasTexture;
  shadowTex: THREE.CanvasTexture;
  onHoverStart: () => void;
  onHoverEnd: () => void;
  onClick: () => void;
}

const CeramicPiece: React.FC<CeramicPieceProps> = ({
  spec,
  isHovered,
  isActive,
  isDimmed,
  isOtherSelected,
  ringTex,
  shadowTex,
  onHoverStart,
  onHoverEnd,
  onClick,
}) => {
  const groupRef = useRef<THREE.Group | null>(null);
  const ringRef = useRef<THREE.Mesh | null>(null);
  const ringMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const pointLightRef = useRef<THREE.PointLight | null>(null);

  const isKnight = spec.kind === 'knight';
  const geoBundle = useMemo(() => buildPieceGeometries(spec.kind), [spec.kind]);
  const rimMat = useMemo(
    () => createFresnelRimMaterial(spec.accent, isKnight ? 0.24 : 0.1),
    [spec.accent, isKnight]
  );

  const ceramicMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: isKnight ? '#282f3d' : '#1e232d',
        roughness: isKnight ? 0.28 : 0.36,
        metalness: isKnight ? 0.36 : 0.28,
        clearcoat: isKnight ? 0.62 : 0.44,
        clearcoatRoughness: isKnight ? 0.18 : 0.28,
        transparent: true,
        opacity: 1,
      }),
    [isKnight]
  );

  const accentDetailMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: spec.accent,
        transparent: true,
        opacity: 0.55,
      }),
    [spec.accent]
  );

  const baseGlowMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: spec.accent,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [spec.accent]
  );

  useEffect(() => {
    return () => {
      geoBundle.dispose();
      rimMat.dispose();
      ceramicMat.dispose();
      accentDetailMat.dispose();
      baseGlowMat.dispose();
    };
  }, [geoBundle, rimMat, ceramicMat, accentDetailMat, baseGlowMat]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const k = 1 - Math.exp(-delta * 8);
    const breathe = 0.5 + 0.5 * Math.sin(t * 1.45 + spec.pulsePhase);

    const targetY = isActive
      ? 0.14
      : isHovered
      ? 0.24
      : isOtherSelected
      ? -0.18
      : 0;

    if (groupRef.current) {
      groupRef.current.position.y = THREE.MathUtils.lerp(
        groupRef.current.position.y,
        targetY,
        k
      );
      const targetScale = isActive ? 1.04 : isHovered ? 1.03 : 1;
      const nextS = THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, k);
      groupRef.current.scale.setScalar(nextS);
    }

    const targetOpacity = isOtherSelected ? 0 : isDimmed ? 0.42 : 1;
    ceramicMat.opacity = THREE.MathUtils.lerp(ceramicMat.opacity, targetOpacity, k);
    ceramicMat.depthWrite = ceramicMat.opacity > 0.5;
    accentDetailMat.opacity = THREE.MathUtils.lerp(
      accentDetailMat.opacity,
      isOtherSelected ? 0 : isDimmed ? 0.18 : isHovered || isActive ? 0.95 : 0.62,
      k
    );

    const baseRim = isKnight ? 1.02 : 0.84;
    const targetRim = isActive
      ? 2.45 + breathe * 0.2
      : isHovered
      ? 1.58
      : isOtherSelected
      ? 0
      : isDimmed
      ? 0.34
      : baseRim + breathe * 0.28;

    rimMat.uniforms.uIntensity.value = THREE.MathUtils.lerp(
      rimMat.uniforms.uIntensity.value,
      targetRim,
      k
    );
    rimMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(
      rimMat.uniforms.uOpacity.value,
      targetOpacity,
      k
    );

    if (ringRef.current && ringMatRef.current) {
      const targetRingScale = isActive
        ? 4.2
        : isHovered
        ? 2.25
        : 1.44 + breathe * 0.12;
      const rs = THREE.MathUtils.lerp(ringRef.current.scale.x, targetRingScale, k);
      ringRef.current.scale.set(rs, rs, 1);

      const targetRingOpacity = isActive
        ? 1.0
        : isHovered
        ? 0.92
        : isOtherSelected
        ? 0
        : isDimmed
        ? 0.18
        : 0.44 + breathe * 0.28;
      ringMatRef.current.opacity = THREE.MathUtils.lerp(
        ringMatRef.current.opacity,
        targetRingOpacity,
        k
      );

      if (isHovered || isActive) {
        ringRef.current.rotation.z += delta * 0.28;
      }
    }

    if (pointLightRef.current) {
      const idleLight = isKnight ? 2.65 : 1.75;
      const targetLight = isActive
        ? 5.4
        : isHovered
        ? 4.6
        : isOtherSelected
        ? 0.15
        : isDimmed
        ? 0.45
        : idleLight + breathe * 0.85;
      pointLightRef.current.intensity = THREE.MathUtils.lerp(
        pointLightRef.current.intensity,
        targetLight,
        k
      );
    }

    baseGlowMat.opacity = THREE.MathUtils.lerp(
      baseGlowMat.opacity,
      isActive ? 0.95 : isHovered ? 0.92 : isOtherSelected ? 0.06 : isDimmed ? 0.2 : 0.5 + breathe * 0.22,
      k
    );
  });

  return (
    <group position={[spec.worldX, BOARD_SURFACE_Y, spec.worldZ]}>
      {/* Grounded contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <planeGeometry args={[1.32, 1.32]} />
        <meshBasicMaterial
          map={shadowTex}
          transparent
          opacity={isOtherSelected ? 0.15 : 0.88}
          depthWrite={false}
        />
      </mesh>

      {/* Holographic square ring + crosshairs */}
      <mesh
        ref={ringRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.011, 0]}
      >
        <planeGeometry args={[1.0, 1.0]} />
        <meshBasicMaterial
          ref={ringMatRef}
          map={ringTex}
          color={spec.accent}
          transparent
          opacity={0.55}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Soft colored point light kissing surrounding matte stone squares */}
      <pointLight
        ref={pointLightRef}
        position={[0, isKnight ? 0.85 : 0.46, 0]}
        color={spec.accent}
        intensity={isKnight ? 2.65 : 1.8}
        distance={isKnight ? 4.2 : 3.6}
        decay={2}
      />

      {/* Sculpted piece + Fresnel neon rim overlay */}
      <group
        ref={groupRef}
        rotation={[0, spec.rotationY, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverStart();
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onHoverEnd();
        }}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        {/* Generous invisible hit cylinder for effortless touch & mouse selection */}
        <mesh position={[0, 1.02, 0]} visible={false}>
          <cylinderGeometry args={[0.62, 0.66, 2.35, 16]} />
          <meshBasicMaterial />
        </mesh>

        {/* Glowing base ring hugging pedestal bottom */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.016, 0]}>
          <torusGeometry args={[0.45, 0.013, 12, 64]} />
          <primitive object={baseGlowMat} attach="material" />
        </mesh>

        {geoBundle.parts.map((geo, i) => (
          <React.Fragment key={i}>
            <mesh geometry={geo} material={ceramicMat} castShadow receiveShadow />
            <mesh geometry={geo} material={rimMat} />
          </React.Fragment>
        ))}

        {/* Subtle sculpted eye highlights */}
        {geoBundle.accentParts?.map((geo, i) => (
          <mesh key={`accent-${i}`} geometry={geo} material={accentDetailMat} />
        ))}
      </group>
    </group>
  );
};

interface SceneContentProps {
  activeSection: ChessSectionId | null;
  focusedPieceId: string | null;
  onFocusPiece: (piece: ChessPieceSpec | null) => void;
  onSelectPiece: (piece: ChessPieceSpec) => void;
  onProjectLabels: (labels: ProjectedLabelsMap) => void;
}

const SceneContent: React.FC<SceneContentProps> = ({
  activeSection,
  focusedPieceId,
  onFocusPiece,
  onSelectPiece,
  onProjectLabels,
}) => {
  const { camera, size, pointer } = useThree();
  const baseIdlePos = useRef(new THREE.Vector3());
  const baseIdleTarget = useRef(new THREE.Vector3());
  const desiredPos = useRef(new THREE.Vector3());
  const desiredTarget = useRef(new THREE.Vector3());
  const currentTarget = useRef(new THREE.Vector3(0, 0.36, 0));
  const projVec = useRef(new THREE.Vector3());
  const parallaxRight = useRef(new THREE.Vector3());

  const labelsBuf = useRef<ProjectedLabelsMap>({
    queen: { x: 0, y: 0, visible: false },
    knight: { x: 0, y: 0, visible: false },
    rook: { x: 0, y: 0, visible: false },
    king: { x: 0, y: 0, visible: false },
    bishop: { x: 0, y: 0, visible: false },
  });

  const textures = useMemo(() => createBoardTextures(), []);
  const ringTex = useMemo(() => createHoloRingTexture(), []);
  const shadowTex = useMemo(() => createContactShadowTexture(), []);

  useEffect(() => {
    return () => {
      textures.dispose();
      ringTex.dispose();
      shadowTex.dispose();
    };
  }, [textures, ringTex, shadowTex]);

  const activePiece = useMemo(
    () => (activeSection ? CHESS_PIECES.find((p) => p.section === activeSection) || null : null),
    [activeSection]
  );

  const focusedPiece = useMemo(
    () =>
      !activeSection && focusedPieceId
        ? CHESS_PIECES.find((p) => p.id === focusedPieceId) || null
        : null,
    [activeSection, focusedPieceId]
  );

  const legalSquares = useMemo(
    () => (focusedPiece ? getLegalMoveSquares(focusedPiece) : []),
    [focusedPiece]
  );

  const prevActiveIdRef = useRef<string | null>(null);
  const initializedRef = useRef(false);

  // Immediately seat camera on first mount or size change to responsive bounding pose
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    const fov = (camera as THREE.PerspectiveCamera).fov || 25;
    computeResponsiveCameraPose(
      size.width,
      size.height,
      fov,
      baseIdlePos.current,
      baseIdleTarget.current
    );
    camera.position.copy(baseIdlePos.current);
    currentTarget.current.copy(baseIdleTarget.current);
    camera.lookAt(currentTarget.current);
  }, [camera, size.width, size.height]);

  useFrame((_, delta) => {
    const k = 1 - Math.exp(-delta * (activePiece ? 6.4 : 5.5));
    const fov = (camera as THREE.PerspectiveCamera).fov || 25;
    const aspect = size.width / Math.max(size.height, 1);

    computeResponsiveCameraPose(
      size.width,
      size.height,
      fov,
      baseIdlePos.current,
      baseIdleTarget.current
    );

    // Reset centered camera immediately when returning from a full-screen section page
    const curActiveId = activePiece ? activePiece.id : null;
    if (prevActiveIdRef.current && !curActiveId) {
      currentTarget.current.copy(baseIdleTarget.current);
      camera.position
        .copy(baseIdlePos.current)
        .sub(baseIdleTarget.current)
        .multiplyScalar(1.08)
        .add(baseIdleTarget.current);
      camera.lookAt(currentTarget.current);
    }
    prevActiveIdRef.current = curActiveId;

    if (activePiece) {
      desiredTarget.current.set(activePiece.worldX, 0.92, activePiece.worldZ);
      _dir
        .copy(baseIdlePos.current)
        .sub(baseIdleTarget.current)
        .normalize();
      desiredPos.current.copy(desiredTarget.current).addScaledVector(_dir, 4.1);
    } else {
      const pStrength = aspect < 1.0 ? 0.08 : 0.34;
      const pX = pointer.x * pStrength;
      const pY = pointer.y * (aspect < 1.0 ? 0.05 : 0.18);

      _dir.copy(baseIdlePos.current).sub(baseIdleTarget.current).normalize();
      parallaxRight.current.crossVectors(_worldUp, _dir).normalize();

      desiredTarget.current
        .copy(baseIdleTarget.current)
        .addScaledVector(parallaxRight.current, pX * 0.42);
      desiredPos.current
        .copy(baseIdlePos.current)
        .addScaledVector(parallaxRight.current, pX * 0.78);
      desiredPos.current.y += pY * 0.4;
    }

    camera.position.lerp(desiredPos.current, k);
    currentTarget.current.lerp(desiredTarget.current, k);
    camera.lookAt(currentTarget.current);

    // Project screen positions for all 5 persistent clickable titles directly above each piece
    const buf = labelsBuf.current;
    const hideAll = Boolean(activePiece);
    for (let i = 0; i < CHESS_PIECES.length; i++) {
      const p = CHESS_PIECES[i];
      const hoverBoost = focusedPieceId === p.id && !activePiece ? 0.22 : 0;
      projVec.current.set(p.worldX, p.labelY + hoverBoost, p.worldZ);
      projVec.current.project(camera);
      const sx = (projVec.current.x * 0.5 + 0.5) * size.width;
      const sy = (-projVec.current.y * 0.5 + 0.5) * size.height;
      buf[p.id].x = sx;
      buf[p.id].y = sy;
      buf[p.id].visible =
        !hideAll &&
        projVec.current.z >= -1 &&
        projVec.current.z <= 1 &&
        sx >= -60 &&
        sx <= size.width + 60 &&
        sy >= -60 &&
        sy <= size.height + 60;
    }
    onProjectLabels(buf);
  });

  return (
    <>
      {/* Studio environment reflections designed to sculpt obsidian ceramic & Knight anatomy */}
      <Environment resolution={256} frames={1} environmentIntensity={0.72}>
        <Lightformer
          form="rect"
          intensity={2.1}
          color="#e4eaf5"
          position={[4, 11, 5]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[16, 16, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.75}
          color="#cfe4f8"
          position={[7, 5, 9]}
          rotation={[0.25, -0.75, 0]}
          scale={[12, 8, 1]}
        />
        <Lightformer
          form="ring"
          intensity={1.05}
          color="#b8c4d9"
          position={[-8, 6, -8]}
          rotation={[0.6, 0.7, 0]}
          scale={[12, 12, 1]}
        />
      </Environment>

      {/* Balanced studio 3-point + cool hemisphere fill */}
      <hemisphereLight args={['#c8d6eb', '#1b202b', 0.62]} />
      <directionalLight
        position={[7, 14, 9]}
        intensity={1.55}
        color="#f4f7fb"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={2}
        shadow-camera-far={34}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <directionalLight position={[10, 4.5, 11]} intensity={0.72} color="#dce8f8" />
      <directionalLight position={[-9, 7, -8]} intensity={0.62} color="#8fa4c4" />

      {/* Thick matte obsidian isometric slab with engraved coordinates */}
      <group>
        <mesh position={[0, -0.29, 0]} receiveShadow castShadow>
          <boxGeometry args={[9.2, 0.56, 9.2]} />
          <meshStandardMaterial
            color="#15171d"
            roughness={0.62}
            metalness={0.22}
          />
        </mesh>

        <mesh position={[0, -0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[9.2, 9.2]} />
          <meshStandardMaterial
            map={textures.rimFrameMap}
            roughness={0.64}
            metalness={0.18}
          />
        </mesh>

        <mesh position={[0, BOARD_SURFACE_Y, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[8.0, 8.0]} />
          <meshStandardMaterial
            map={textures.albedoMap}
            roughnessMap={textures.roughnessMap}
            roughness={0.78}
            metalness={0.12}
          />
        </mesh>

        {/* Subtle legal move highlights when hovering or focusing a piece */}
        {legalSquares.map((sq) => (
          <LegalMoveTile
            key={`${focusedPiece?.id}-${sq.col}-${sq.row}`}
            col={sq.col}
            row={sq.row}
            color={focusedPiece?.accent || '#ffffff'}
            intensity={sq.intensity}
          />
        ))}

        {/* Five sculpted glowing chess pieces */}
        {CHESS_PIECES.map((spec) => (
          <CeramicPiece
            key={spec.id}
            spec={spec}
            isHovered={focusedPieceId === spec.id && !activeSection}
            isActive={activeSection === spec.section}
            isDimmed={Boolean(focusedPieceId && focusedPieceId !== spec.id && !activeSection)}
            isOtherSelected={Boolean(activeSection && activeSection !== spec.section)}
            ringTex={ringTex}
            shadowTex={shadowTex}
            onHoverStart={() => {
              if (!activeSection) onFocusPiece(spec);
            }}
            onHoverEnd={() => {
              if (!activeSection) onFocusPiece(null);
            }}
            onClick={() => {
              if (!activeSection) onSelectPiece(spec);
            }}
          />
        ))}
      </group>
    </>
  );
};

class SceneErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export const ChessBoard3D: React.FC<ChessBoard3DProps> = (props) => {
  const [contextLost, setContextLost] = useState(false);

  const fallbackView = (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden bg-[#090a0f]">
      <div className="flex flex-wrap items-center justify-center gap-4 px-6">
        {CHESS_PIECES.map((piece) => (
          <button
            key={piece.id}
            type="button"
            onClick={() => props.onSelectPiece(piece)}
            className="px-5 py-3 bg-[#101218] text-sm font-sans-swiss text-white border rounded-lg transition-colors cursor-pointer"
            style={{ borderColor: piece.accentSoft }}
          >
            {piece.label}
          </button>
        ))}
      </div>
    </div>
  );

  if (contextLost) return fallbackView;

  return (
    <SceneErrorBoundary fallback={fallbackView}>
      <div
        className="w-full h-full"
        style={{
          cursor: props.focusedPieceId && !props.activeSection ? 'pointer' : 'default',
        }}
      >
        <Canvas
          frameloop={props.paused ? 'never' : 'always'}
          shadows
          dpr={[1, 2]}
          camera={{ fov: 25, near: 0.1, far: 140, position: [13.6, 10.9, 13.6] }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.18,
          }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            const handleLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const handleRestored = () => setContextLost(false);
            canvas.addEventListener('webglcontextlost', handleLost, false);
            canvas.addEventListener('webglcontextrestored', handleRestored, false);
          }}
          onPointerMissed={() => {
            if (!props.activeSection) props.onFocusPiece(null);
          }}
        >
          <SceneContent {...props} />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
};
