import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

const EnergyLatticeCore: React.FC = () => {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const nodePositions = useMemo(() => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i < 24; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 24);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 1.65;
      pts.push([
        r * Math.cos(theta) * Math.sin(phi),
        r * Math.sin(theta) * Math.sin(phi),
        r * Math.cos(phi),
      ]);
    }
    return pts;
  }, []);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.22;
      groupRef.current.rotation.x += delta * 0.08;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * 0.35;
    }
  });

  return (
    <group ref={groupRef}>
      <mesh>
        <icosahedronGeometry args={[1.45, 1]} />
        <meshBasicMaterial color="#B7F56A" wireframe transparent opacity={0.28} />
      </mesh>
      <mesh ref={ringRef} rotation={[Math.PI / 3, 0, 0]}>
        <torusGeometry args={[2.05, 0.02, 16, 80]} />
        <meshBasicMaterial color="#D8FF9A" transparent opacity={0.45} />
      </mesh>
      {nodePositions.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <sphereGeometry args={[0.045, 10, 10]} />
          <meshBasicMaterial color={idx % 3 === 0 ? "#D8FF9A" : "#B7F56A"} />
        </mesh>
      ))}
    </group>
  );
};

class WebGLErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; fallback: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export const SmartGrid3D: React.FC<{ className?: string }> = ({ className = "" }) => {
  const fallback = (
    <div className="flex h-full w-full items-center justify-center rounded-full border border-[#B7F56A]/30 bg-[#192019]/50">
      <div className="h-32 w-32 animate-pulse rounded-full border-2 border-dashed border-[#B7F56A]/60" />
    </div>
  );

  return (
    <div className={`relative ${className}`}>
      <WebGLErrorBoundary fallback={fallback}>
        <Canvas camera={{ position: [0, 0, 4.8], fov: 46 }} dpr={[1, 1.5]}>
          <ambientLight intensity={0.7} />
          <EnergyLatticeCore />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
};
