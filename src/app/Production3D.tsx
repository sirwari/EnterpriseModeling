import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { FlowLineResult, JobShopResult } from "../model/optics/simulator.ts";

function Label({ title, line1, line2, color, position }: { title: string; line1: string; line2: string; color: string; position: [number, number, number] }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 640; canvas.height = 192;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.textAlign = "center";
      ctx.font = "600 40px Inter, Arial, sans-serif";
      ctx.fillStyle = "#e8eef5";
      ctx.fillText(title, 320, 52);
      ctx.font = "500 34px Inter, Arial, sans-serif";
      ctx.fillStyle = color;
      ctx.fillText(line1, 320, 112);
      ctx.font = "400 28px Inter, Arial, sans-serif";
      ctx.fillStyle = "#8b9aab";
      ctx.fillText(line2, 320, 160);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [title, line1, line2, color]);
  return (
    <sprite position={position} scale={[5.6, 1.68, 1]}>
      <spriteMaterial map={texture} transparent depthTest={false} />
    </sprite>
  );
}

function statusColor(value: number, good = 0.88, warn = 0.82): string {
  return value >= good ? "#5cc98a" : value >= warn ? "#e0a045" : "#e0645a";
}

function FlowScene({ result }: { result: FlowLineResult }) {
  const n = result.stations.length;
  const spacing = 4.4;
  const items = useMemo(() => new Array(36).fill(0).map((_, i) => ({ offset: (i / 36) * (n - 1) * spacing })), [n]);
  const itemRefs = useRef<(THREE.Mesh | null)[]>([]);
  const total = (n - 1) * spacing;
  const speed = result.goodPerHour / 60;

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);
    itemRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      mesh.position.x += d * (0.6 + speed * 0.06);
      if (mesh.position.x > total / 2 + 1) mesh.position.x = -total / 2 - 1;
    });
  });

  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[6, 12, 8]} intensity={1.1} castShadow />
      <gridHelper args={[48, 48, "#1e2937", "#141c26"]} position={[0, -0.01, 0]} />
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <boxGeometry args={[total + 4, 0.2, 1.0]} />
        <meshStandardMaterial color="#1c2734" />
      </mesh>
      {items.map((it, i) => (
        <mesh key={i} ref={(m) => { itemRefs.current[i] = m; }} position={[-total / 2 - 1, 0.45, 0]}>
          <sphereGeometry args={[0.16, 12, 12]} />
          <meshStandardMaterial color="#e0a045" emissive="#8a5510" emissiveIntensity={0.55} />
        </mesh>
      ))}
      {result.stations.map((s, i) => {
        const x = (i - (n - 1) / 2) * spacing;
        const color = statusColor(s.oee);
        const isBottleneck = s.id === result.bottleneck;
        return (
          <group key={s.id} position={[x, 0, 0]}>
            <mesh position={[0, 1.0, 0]} castShadow>
              <boxGeometry args={[2.5, 1.7, 1.9]} />
              <meshStandardMaterial color="#2a3645" roughness={0.55} metalness={0.25} />
            </mesh>
            <mesh position={[0, 1.95, 0]}>
              <boxGeometry args={[2.3, 0.12, 1.7]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.7} />
            </mesh>
            {isBottleneck && (
              <mesh position={[0, 2.25, 0]} rotation={[0, 0, Math.PI]}>
                <coneGeometry args={[0.22, 0.4, 4]} />
                <meshStandardMaterial color="#e0a045" emissive="#e0a045" emissiveIntensity={0.5} />
              </mesh>
            )}
            <Label title={s.name} line1={"OEE " + (s.oee * 100).toFixed(1) + "%"} line2={"avail " + (s.availability * 100).toFixed(0) + "% · perf " + (s.performance * 100).toFixed(0) + "%"} color={color} position={[0, 3.0, 0]} />
          </group>
        );
      })}
      <OrbitControls enablePan={false} minDistance={8} maxDistance={34} makeDefault />
    </>
  );
}

function JobShopScene({ result }: { result: JobShopResult }) {
  const cols = 3;
  const maxQueue = Math.max(1, ...result.stations.map((s) => s.queueAvg));
  const pulse = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (pulse.current) pulse.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.25) * 0.05;
  });
  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[-6, 12, 8]} intensity={1.05} />
      <gridHelper args={[44, 44, "#1e2937", "#141c26"]} position={[0, -0.01, 0]} />
      <group ref={pulse}>
        {result.stations.map((s, i) => {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const x = (col - 1) * 5.2;
          const z = (row - 0.5) * 5.0;
          const color = statusColor(s.utilization, 0.85, 0.7);
          const queueCubes = Math.min(6, Math.round((s.queueAvg / maxQueue) * 6));
          return (
            <group key={s.id} position={[x, 0, z]}>
              <mesh position={[0, 0.9, 0]} castShadow>
                <boxGeometry args={[3.0, 1.5, 2.4]} />
                <meshStandardMaterial color="#26323f" roughness={0.6} metalness={0.2} />
              </mesh>
              <mesh position={[0, 1.75, 0]}>
                <boxGeometry args={[2.8, 0.1, 2.2]} />
                <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.65} />
              </mesh>
              {Array.from({ length: queueCubes }).map((_, k) => (
                <mesh key={k} position={[-1.9 - (k % 2) * 0.45, 0.2 + Math.floor(k / 2) * 0.32, -0.5 + (k % 3) * 0.45]}>
                  <boxGeometry args={[0.28, 0.28, 0.28]} />
                  <meshStandardMaterial color="#5fb3c9" emissive="#1c4652" emissiveIntensity={0.4} />
                </mesh>
              ))}
              <Label title={s.name} line1={"util " + (s.utilization * 100).toFixed(0) + "% · " + s.completed + " ops"} line2={"queue " + s.queueAvg.toFixed(1)} color={color} position={[0, 2.85, 0]} />
            </group>
          );
        })}
      </group>
      <OrbitControls enablePan={false} minDistance={8} maxDistance={34} makeDefault />
    </>
  );
}

export function Production3D({ line, flow, shop }: { line: "a" | "b"; flow: FlowLineResult; shop: JobShopResult }) {
  return (
    <div className="stage">
      <Canvas camera={{ position: [0, 10, 17], fov: 42 }} shadows dpr={[1, 1.5]}>
        {line === "a" ? <FlowScene result={flow} /> : <JobShopScene result={shop} />}
      </Canvas>
    </div>
  );
}
