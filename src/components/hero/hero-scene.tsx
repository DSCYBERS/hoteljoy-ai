import { useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Color, InstancedMesh, Matrix4, Quaternion, Vector3 } from "three";

import { hotelModel } from "./pavilion-model";

function Pavilion({ level }: { level: number }) {
  const parts = useMemo(() => hotelModel(level), [level]);
  const ref = useRef<InstancedMesh>(null);
  const invalidate = useThree((state) => state.invalidate);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const matrix = new Matrix4(), rotation = new Quaternion(), position = new Vector3(), size = new Vector3(), color = new Color();
    parts.forEach((part, i) => {
      mesh.setMatrixAt(i, matrix.compose(position.set(part.x, part.y, part.z), rotation, size.set(part.w, part.h, part.d)));
      mesh.setColorAt(i, color.set(part.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    invalidate();
  }, [parts, invalidate]);
  return <instancedMesh ref={ref} args={[undefined, undefined, parts.length]}>
    <boxGeometry /><meshStandardMaterial roughness={.78} />
  </instancedMesh>;
}

export default function HeroScene({ level, onFailure }: { level: number; onFailure: () => void }) {
  return <Canvas frameloop="demand" dpr={[1, 1.5]} camera={{ position: [13.6, 10.5, 17], fov: 38 }}
    gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
    onCreated={({ gl }) => { gl.domElement.addEventListener("webglcontextlost", onFailure, { once: true }); }}>
    <hemisphereLight color="#fff2d9" groundColor="#849c95" intensity={2} />
    <directionalLight position={[-5, 9, 8]} intensity={2.7} color="#ffddad" />
    <Pavilion level={level} />
    <OrbitControls target={[0, 1.65, 0]} enableDamping={false} enablePan={false} enableZoom={false}
      minPolarAngle={.35} maxPolarAngle={Math.PI * .48} />
  </Canvas>;
}
