// Client-only 3D hero scene ("futuristic glass" direction): a spatial glass
// hotel-tower with floating glass cards, brass accent edges and a wireframe
// grid floor. Imported dynamically from src/routes/index.tsx — never statically.
import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Float, Grid, Lightformer } from "@react-three/drei";
import * as THREE from "three";

// Mirror of the design tokens (deep navy / brass). WebGL materials cannot read
// CSS variables, so these constants track the values in src/styles.css.
const NAVY_DEEP = "#0a1226";
const BRASS = "#d9a44a";
const GLASS = "#cfe0ff";
const EDGE_COOL = "#6f8cc4";

type Vec3 = [number, number, number];
type Size3 = [number, number, number];

function GlassCard({
  position,
  rotation,
  size,
  accent = false,
}: {
  position: Vec3;
  rotation?: Vec3;
  size: Size3;
  accent?: boolean;
}) {
  const geom = useMemo(() => new THREE.BoxGeometry(size[0], size[1], size[2]), [size[0], size[1], size[2]]);
  const edges = useMemo(() => new THREE.EdgesGeometry(geom), [geom]);
  useEffect(
    () => () => {
      geom.dispose();
      edges.dispose();
    },
    [geom, edges],
  );
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geom}>
        <meshPhysicalMaterial
          color={GLASS}
          transparent
          opacity={0.16}
          roughness={0.08}
          metalness={0.35}
          envMapIntensity={1.8}
        />
      </mesh>
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={accent ? BRASS : EDGE_COOL} transparent opacity={accent ? 0.95 : 0.38} />
      </lineSegments>
      {accent && (
        <mesh position={[0, size[1] / 2 + 0.03, 0]}>
          <boxGeometry args={[size[0] * 0.82, 0.015, 0.015]} />
          <meshStandardMaterial color={BRASS} emissive={BRASS} emissiveIntensity={2.4} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

/** The hotel tower: stacked glass floors, slightly exploded and slowly turning. */
function GlassTower() {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.09;
  });
  const floors = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => ({
        y: i * 0.82,
        r: i * 0.05,
        s: 2.7 - i * 0.16,
        accent: i === 4,
      })),
    [],
  );
  return (
    <group position={[0, -1.4, 0]}>
      <group ref={ref}>
        {floors.map((f, i) => (
          <GlassCard key={i} position={[0, f.y, 0]} rotation={[0, f.r, 0]} size={[f.s, 0.3, f.s]} accent={f.accent} />
        ))}
      </group>
    </group>
  );
}

/** Floating glass chips orbiting the tower — the "cards in space" feel. */
function FloatingChips() {
  const chips: { position: Vec3; rotation: Vec3; size: Size3; accent?: boolean; speed: number }[] = [
    { position: [3.6, 1.9, 1.4], rotation: [0.08, -0.55, 0.04], size: [1.7, 1.05, 0.12], accent: true, speed: 1.3 },
    { position: [-3.8, 2.6, 0.6], rotation: [0.05, 0.6, 0.03], size: [1.45, 0.9, 0.12], speed: 1.7 },
    { position: [2.9, -0.4, 2.6], rotation: [0.1, -0.9, 0.05], size: [1.2, 0.75, 0.12], speed: 1.1 },
    { position: [-2.6, 0.2, 2.9], rotation: [0.06, 0.85, 0.02], size: [1.05, 0.65, 0.12], accent: true, speed: 1.9 },
  ];
  return (
    <>
      {chips.map((c, i) => (
        <Float key={i} speed={c.speed} rotationIntensity={0.22} floatIntensity={1.15}>
          <GlassCard position={c.position} rotation={c.rotation} size={c.size} accent={c.accent} />
        </Float>
      ))}
    </>
  );
}

export default function HeroScene() {
  return (
    <Canvas dpr={[1, 1.6]} camera={{ position: [7, 3.6, 9], fov: 42 }} gl={{ antialias: true }}>
      <color attach="background" args={[NAVY_DEEP]} />
      <fog attach="fog" args={[NAVY_DEEP, 15, 36]} />
      <ambientLight intensity={0.45} color="#9db8e8" />
      <directionalLight position={[6, 10, 4]} intensity={1.5} color="#e8d5a8" />
      <Suspense fallback={null}>
        <GlassTower />
        <FloatingChips />
        <Grid
          position={[0, -1.45, 0]}
          args={[40, 40]}
          cellSize={0.9}
          cellThickness={0.6}
          cellColor="#27436e"
          sectionSize={3.6}
          sectionThickness={1}
          sectionColor={BRASS}
          fadeDistance={30}
          fadeStrength={1.4}
          infiniteGrid
        />
        <Environment resolution={256}>
          <Lightformer intensity={2} position={[0, 5, 0]} scale={[12, 12, 1]} color="#9db8e8" />
          <Lightformer intensity={1.6} position={[-6, 1, -2]} rotation-y={Math.PI / 2} scale={[12, 2, 1]} color={BRASS} />
          <Lightformer intensity={1.2} position={[6, 2, 1]} rotation-y={-Math.PI / 2} scale={[12, 2, 1]} color="#7fb0ff" />
        </Environment>
      </Suspense>
    </Canvas>
  );
}
