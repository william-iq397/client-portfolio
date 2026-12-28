import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import {
  CHESS_PIECES,
  getLegalMoveSquares,
  type ChessPieceSpec,
  type ChessSectionId,
} from './chessTypes';
import {
  createBoardTextures,
  createContactShadowTexture,
  createHoloRingTexture,
} from './boardTextures';
import { buildPieceGeometries, createFresnelRimMaterial } from './pieceModels';

export interface HoveredLabelState {
  piece: ChessPieceSpec;
  x: number;
  y: number;
}

interface ChessBoard3DProps {
  activeSection: ChessSectionId | null;
  focusedPieceId: string | null;
  /** Halts the R3F render loop while covered by a full-screen section page so scrolling is 100% GPU-free */
  paused?: boolean;
  onFocusPiece: (piece: ChessPieceSpec | null) => void;
  onSelectPiece: (piece: ChessPieceSpec) => void;
  onHoveredLabelChange: (state: HoveredLabelState | null) => void;
}

const BOARD_SURFACE_Y = 0;
const IDLE_CAM_POS = new THREE.Vector3(12.8, 10.4, 12.8);
const IDLE_TARGET = new THREE.Vector3(0, 0.36, 0);
// Unit screen-right vector for isometric camera along (+1, y, +1) -> cross(lookDir, up) = (+1, 0, -1) / sqrt(2)
const ISO_RIGHT = new THREE.Vector3(1, 0, -1).normalize();
const ISO_FORWARD_DIR = new THREE.Vector3(1, 0.8125, 1).normalize();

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

  const geoBundle = useMemo(() => buildPieceGeometries(spec.kind), [spec.kind]);
  const rimMat = useMemo(() => createFresnelRimMaterial(spec.accent), [spec.accent]);

  const ceramicMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#111318',
        roughness: 0.42,
        metalness: 0.18,
        clearcoat: 0.3,
        clearcoatRoughness: 0.36,
        transparent: true,
        opacity: 1,
      }),
    []
  );

  // Subtle upward inner base ring cylinder for intense ceramic neon base rim
  const baseGlowMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: spec.accent,
        transparent: true,
        opacity: 0.75,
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
      baseGlowMat.dispose();
    };
  }, [geoBundle, rimMat, ceramicMat, baseGlowMat]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const k = 1 - Math.exp(-delta * 8);

    // Slow staggered organic breathing rhythm
    const breathe = 0.5 + 0.5 * Math.sin(t * 1.45 + spec.pulsePhase);

    // Elevation target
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

    // Opacity & neon rim intensity
    const targetOpacity = isOtherSelected ? 0 : isDimmed ? 0.38 : 1;
    ceramicMat.opacity = THREE.MathUtils.lerp(ceramicMat.opacity, targetOpacity, k);
    ceramicMat.depthWrite = ceramicMat.opacity > 0.5;

    const targetRim = isActive
      ? 2.45 + breathe * 0.2
      : isHovered
      ? 1.48
      : isOtherSelected
      ? 0
      : isDimmed
      ? 0.32
      : 0.78 + breathe * 0.28;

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

    // Holographic floor projection ring scaling & glow
    if (ringRef.current && ringMatRef.current) {
      const targetRingScale = isActive
        ? 4.2
        : isHovered
        ? 2.25
        : 1.42 + breathe * 0.12;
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
        : 0.42 + breathe * 0.28;
      ringMatRef.current.opacity = THREE.MathUtils.lerp(
        ringMatRef.current.opacity,
        targetRingOpacity,
        k
      );

      // Slow hypnotic ring spin when hovered or active
      if (isHovered || isActive) {
        ringRef.current.rotation.z += delta * 0.28;
      }
    }

    if (pointLightRef.current) {
      const targetLight = isActive
        ? 5.2
        : isHovered
        ? 4.4
        : isOtherSelected
        ? 0.15
        : isDimmed
        ? 0.45
        : 1.65 + breathe * 0.85;
      pointLightRef.current.intensity = THREE.MathUtils.lerp(
        pointLightRef.current.intensity,
        targetLight,
        k
      );
    }

    baseGlowMat.opacity = THREE.MathUtils.lerp(
      baseGlowMat.opacity,
      isActive ? 0.95 : isHovered ? 0.92 : isOtherSelected ? 0.06 : isDimmed ? 0.2 : 0.48 + breathe * 0.22,
      k
    );
  });

  return (
    <group position={[spec.worldX, BOARD_SURFACE_Y, spec.worldZ]}>
      {/* Grounded contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <planeGeometry args={[1.25, 1.25]} />
        <meshBasicMaterial
          map={shadowTex}
          transparent
          opacity={isOtherSelected ? 0.15 : 0.88}
          depthWrite={false}
        />
      </mesh>

      {/* Razor-sharp holographic square ring + crosshairs */}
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

      {/* Subtle colored point light kissing the surrounding matte stone squares */}
      <pointLight
        ref={pointLightRef}
        position={[0, 0.42, 0]}
        color={spec.accent}
        intensity={2.0}
        distance={3.6}
        decay={2}
      />

      {/* Sculpted matte-black ceramic piece + Fresnel neon rim overlay */}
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
        {/* Invisible generous raycast hit cylinder so hovering feels effortless */}
        <mesh position={[0, 0.95, 0]} visible={false}>
          <cylinderGeometry args={[0.48, 0.52, 2.0, 16]} />
          <meshBasicMaterial />
        </mesh>

        {/* Crisp glowing base ring hugging the pedestal bottom */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.016, 0]}>
          <torusGeometry args={[0.445, 0.012, 12, 64]} />
          <primitive object={baseGlowMat} attach="material" />
        </mesh>

        {geoBundle.parts.map((geo, i) => (
          <React.Fragment key={i}>
            <mesh geometry={geo} material={ceramicMat} castShadow receiveShadow />
            <mesh geometry={geo} material={rimMat} />
          </React.Fragment>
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
  onHoveredLabelChange: (state: HoveredLabelState | null) => void;
}

const SceneContent: React.FC<SceneContentProps> = ({
  activeSection,
  focusedPieceId,
  onFocusPiece,
  onSelectPiece,
  onHoveredLabelChange,
}) => {
  const { camera, size, pointer } = useThree();
  const desiredPos = useRef(IDLE_CAM_POS.clone());
  const desiredTarget = useRef(IDLE_TARGET.clone());
  const currentTarget = useRef(IDLE_TARGET.clone());
  const projVec = useRef(new THREE.Vector3());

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

  // Set initial isometric pose cleanly on mount
  useEffect(() => {
    camera.position.copy(IDLE_CAM_POS);
    camera.lookAt(IDLE_TARGET);
  }, [camera]);

  useFrame((_, delta) => {
    const k = 1 - Math.exp(-delta * (activePiece ? 6.4 : 5.5));
    const aspectFit = size.width / Math.max(size.height, 1) < 1.25 ? 1.25 : 1.0;

    // On return from a section page, start centered & slightly pulled back so the full board is visible immediately
    const curActiveId = activePiece ? activePiece.id : null;
    if (prevActiveIdRef.current && !curActiveId) {
      currentTarget.current.copy(IDLE_TARGET);
      camera.position.copy(IDLE_CAM_POS).multiplyScalar(aspectFit * 1.12);
      camera.lookAt(currentTarget.current);
    }
    prevActiveIdRef.current = curActiveId;

    if (activePiece) {
      // Zoom-Through Portal: plunge directly into the clicked glowing piece center
      desiredTarget.current.set(
        activePiece.worldX,
        0.92,
        activePiece.worldZ
      );
      desiredPos.current
        .copy(desiredTarget.current)
        .addScaledVector(ISO_FORWARD_DIR, 4.1);
    } else {
      // Subtle responsive fit across aspect ratios + whisper-soft pointer parallax
      const pX = pointer.x * 0.42;
      const pY = pointer.y * 0.22;
      desiredTarget.current.set(
        IDLE_TARGET.x + pX * 0.35,
        IDLE_TARGET.y,
        IDLE_TARGET.z - pX * 0.35
      );
      desiredPos.current
        .copy(IDLE_CAM_POS)
        .multiplyScalar(aspectFit)
        .addScaledVector(ISO_RIGHT, pX * 0.85);
      desiredPos.current.y += pY * 0.45;
    }

    camera.position.lerp(desiredPos.current, k);
    currentTarget.current.lerp(desiredTarget.current, k);
    camera.lookAt(currentTarget.current);

    // Project exact screen coordinate for crisp semantic DOM hover label
    if (focusedPiece && !activePiece) {
      projVec.current.set(focusedPiece.worldX, 1.48, focusedPiece.worldZ);
      projVec.current.project(camera);
      const sx = (projVec.current.x * 0.5 + 0.5) * size.width;
      const sy = (-projVec.current.y * 0.5 + 0.5) * size.height;
      onHoveredLabelChange({ piece: focusedPiece, x: sx, y: sy });
    } else {
      onHoveredLabelChange(null);
    }
  });

  return (
    <>
      {/* Studio environment reflections for sculpted matte ceramic bevels */}
      <Environment resolution={256} frames={1} environmentIntensity={0.48}>
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#d7deea"
          position={[4, 10, 4]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[14, 14, 1]}
        />
        <Lightformer
          form="ring"
          intensity={0.85}
          color="#9aa3b2"
          position={[-8, 6, -8]}
          rotation={[0.6, 0.7, 0]}
          scale={[10, 10, 1]}
        />
      </Environment>

      {/* Balanced dark studio key + cool fill */}
      <ambientLight intensity={0.28} color="#c8d0dc" />
      <directionalLight
        position={[6, 14, 8]}
        intensity={1.15}
        color="#eef2f7"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={2}
        shadow-camera-far={34}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-9, 6, -6]} intensity={0.42} color="#8a96ab" />

      {/* Thick matte obsidian isometric slab with engraved coordinates */}
      <group>
        {/* Solid beveled obsidian body with engraved A-H / 1-8 coordinate rim */}
        <mesh position={[0, -0.29, 0]} receiveShadow castShadow>
          <boxGeometry args={[9.2, 0.56, 9.2]} />
          <meshStandardMaterial
            color="#15171d"
            roughness={0.64}
            metalness={0.22}
          />
        </mesh>

        {/* Engraved rim top plate */}
        <mesh position={[0, -0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[9.2, 9.2]} />
          <meshStandardMaterial
            map={textures.rimFrameMap}
            roughness={0.66}
            metalness={0.18}
          />
        </mesh>

        {/* 8x8 Matte dark stone playing squares (#1a1c22 & #252830) */}
        <mesh position={[0, BOARD_SURFACE_Y, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[8.0, 8.0]} />
          <meshStandardMaterial
            map={textures.albedoMap}
            roughnessMap={textures.roughnessMap}
            roughness={0.78}
            metalness={0.12}
          />
        </mesh>

        {/* Subtle legal move highlights when hovering a piece */}
        {legalSquares.map((sq) => (
          <LegalMoveTile
            key={`${focusedPiece?.id}-${sq.col}-${sq.row}`}
            col={sq.col}
            row={sq.row}
            color={focusedPiece?.accent || '#ffffff'}
            intensity={sq.intensity}
          />
        ))}

        {/* The 4 glowing matte-black ceramic chess pieces */}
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
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
      <img
        src="/src/assets/images/obsidian_isometric_board_1798414590314.jpg"
        alt="Obsidian isometric chessboard"
        className="w-full h-full object-cover opacity-85"
      />
      <div className="absolute inset-0 flex items-center justify-center gap-6 px-6">
        {CHESS_PIECES.map((piece) => (
          <button
            key={piece.id}
            type="button"
            onClick={() => props.onSelectPiece(piece)}
            className="px-5 py-3 bg-[#0e1015]/85 backdrop-blur-md text-xs font-mono-tabular tracking-[0.2em] uppercase text-white border transition-colors cursor-pointer"
            style={{ borderColor: piece.accentSoft }}
          >
            {piece.index} / {piece.label}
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
          camera={{ fov: 25, near: 0.1, far: 100, position: [12.8, 10.4, 12.8] }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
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
