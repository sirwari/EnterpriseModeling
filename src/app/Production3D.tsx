import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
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
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <sprite position={position} scale={[5.8, 1.74, 1]}>
      <spriteMaterial map={texture} transparent depthTest={false} toneMapped={false} />
    </sprite>
  );
}

function statusColor(value: number, good = 0.88, warn = 0.82): string {
  return value >= good ? "#5cc98a" : value >= warn ? "#e0a045" : "#e0645a";
}

function FlowScene({ result, paused }: { result: FlowLineResult; paused: boolean }) {
  const n = result.stations.length;
  const spacing = 4.4;
  const items = useMemo(() => new Array(36).fill(0).map((_, i) => ({ offset: (i / 36) * (n - 1) * spacing })), [n]);
  const itemRefs = useRef<(THREE.Mesh | null)[]>([]);
  const total = (n - 1) * spacing;
  const speed = result.goodPerHour / 60;

  useFrame((_, dt) => {
    if (paused) return;
    const d = Math.min(dt, 0.05);
    itemRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      mesh.position.x += d * speed * 0.7;
      if (mesh.position.x > total / 2 + 1) mesh.position.x = -total / 2 - 1;
    });
  });

  return (
    <>
      <ambientLight intensity={1.15} />
      <directionalLight position={[6, 12, 8]} intensity={2.2} castShadow />
      <gridHelper args={[48, 48, "#1e2937", "#141c26"]} position={[0, -0.01, 0]} />
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <boxGeometry args={[total + 4, 0.2, 1.0]} />
        <meshStandardMaterial color="#1c2734" />
      </mesh>
      {[-0.55, 0.55].map(z => <mesh key={z} position={[0, 0.3, z]}>
        <boxGeometry args={[total + 4, 0.08, 0.07]} /><meshStandardMaterial color="#78cdd0" />
      </mesh>)}
      {items.map((it, i) => (
        <mesh key={i} ref={(m) => { itemRefs.current[i] = m; }} position={[-total / 2 + it.offset, 0.45, 0]}>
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
            <mesh position={[0, 1.1, 0.97]}>
              <boxGeometry args={[1.85, 0.84, 0.08]} />
              <meshStandardMaterial color="#12354e" metalness={0.45} />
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
            <Label title={s.name} line1={"OEE " + (s.oee * 100).toFixed(1) + "%"} line2={"avail " + (s.availability * 100).toFixed(0) + "% · perf " + (s.performance * 100).toFixed(0) + "%"} color={color} position={[0, 3.55, 0]} />
          </group>
        );
      })}
      <OrbitControls enablePan={false} minZoom={4} maxZoom={140} makeDefault />
    </>
  );
}

function JobShopScene({ result, day }: { result: JobShopResult; day: number }) {
  const cols = 3;
  return (
    <>
      <ambientLight intensity={1.15} />
      <directionalLight position={[-6, 12, 8]} intensity={2.2} />
      <gridHelper args={[44, 44, "#1e2937", "#141c26"]} position={[0, -0.01, 0]} />
      <group>
        {result.stations.map((s, i) => {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const x = (col - 1) * 6.4;
          const z = (row - 0.5) * 6.5;
          const color = s.utilization > 0.95 ? "#f3a257" : "#62c6bf";
          const waiting = s.queueHistory[day];
          const queueCubes = Math.ceil(waiting / 5);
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
              {Array.from({ length: s.servers }, (_, k) => <mesh key={"server" + k} position={[(k % 5 - 2) * 0.48, 0.62 + Math.floor(k / 5) * 0.45, 1.24]}>
                <boxGeometry args={[0.32, 0.32, 0.12]} />
                <meshStandardMaterial color="#b5decc" emissive="#62c6bf" emissiveIntensity={0.45} />
              </mesh>)}
              {Array.from({ length: queueCubes }).map((_, k) => (
                <mesh key={k} position={[-1.95 - (k % 2) * 0.48, 0.23 + Math.floor(k / 6) * 0.45, -0.5 + (Math.floor(k / 2) % 3) * 0.48]}>
                  <boxGeometry args={[0.4, 0.4, 0.4]} />
                  <meshStandardMaterial color="#5fb3c9" emissive="#1c4652" emissiveIntensity={0.4} />
                </mesh>
              ))}
              <Label title={s.name} line1={"util " + (s.utilization * 100).toFixed(0) + "% · " + s.servers + " srv"} line2={waiting + " waiting · avg " + s.queueAvg.toFixed(1)} color={color} position={[0, 2.85, 0]} />
            </group>
          );
        })}
      </group>
      <OrbitControls enablePan={false} minZoom={4} maxZoom={140} makeDefault />
    </>
  );
}

function Fit({ line }: { line: "a" | "b" }) {
  const { camera, size, invalidate } = useThree();
  useEffect(() => {
    camera.zoom = Math.min(size.width / (line === "a" ? 33 : 20), size.height / (line === "a" ? 9 : 12));
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size, line, invalidate]);
  return null;
}

export function Production3D({ line, flow, shop }: { line: "a" | "b"; flow: FlowLineResult; shop: JobShopResult }) {
  const days = shop.stations[0].queueHistory.length;
  const [day, setDay] = useState(days - 1);
  const [paused, setPaused] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [supported] = useState(() => {
    try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; }
  });
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setPaused(media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    if (line === "a" || paused) return;
    const timer = setInterval(() => setDay(i => (i + 1) % days), 1200);
    return () => clearInterval(timer);
  }, [line, paused, days]);
  return <>
    {supported && <div className="stage">
      <Canvas key={line} orthographic camera={{ position: line === "a" ? [0, 9, 19] : [0, 16, 15], zoom: 25 }}
        frameloop={paused || line === "b" ? "demand" : "always"} dpr={[1, 1.5]}>
        <Fit line={line} />
        {line === "a" ? <FlowScene result={flow} paused={paused} /> : <JobShopScene result={shop} day={day} />}
      </Canvas>
    </div>}
    <div className="playback">
      {!supported && <div>3D unavailable · station readings below</div>}
      <div className="tools">
        {(supported || line === "b") && <button onClick={() => setPaused(!paused)}>{paused ? "Play" : "Pause"}</button>}
        {line === "b" ? <>
          <span>Day {day + 1} · end of day</span>
          <input type="range" min={1} max={days} aria-label="Queue day" value={day + 1}
            onChange={e => { setPaused(true); setDay(+e.target.value - 1); }} />
          {supported && <small>1 cube per 5 waiting, rounded up · utilization over 30 days</small>}
        </> : supported && <span>Illustrative flow · drag to orbit</span>}
      </div>
      {line === "b" ? <div className="readings">{shop.stations.map(s =>
        <span key={s.id}>{s.name} · {s.queueHistory[day]}</span>)}</div>
        : !supported && flow.stations.map(s => <div key={s.id}>{s.name} · {(s.oee * 100).toFixed(1)}% OEE</div>)}
    </div>
  </>;
}
