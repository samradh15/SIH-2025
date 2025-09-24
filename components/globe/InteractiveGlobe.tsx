"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as THREE from "three";

const Globe = dynamic(() => import("react-globe.gl"), { ssr: false });

type Ocean = { name: string; lat: number; lng: number };

const OCEANS: Ocean[] = [
  { name: "Pacific Ocean",  lat:   0,  lng: -140 },
  { name: "Atlantic Ocean", lat:   5,  lng:  -30 },
  { name: "Indian Ocean",   lat: -20,  lng:   80 },
  { name: "Southern Ocean", lat: -60,  lng:    0 },
  { name: "Arctic Ocean",   lat:  75,  lng:    0 },
];

export default function InteractiveGlobe({
  onSelect,
  headerOffsetPx = 80
}: {
  onSelect?: (oceanName: string) => void;
  headerOffsetPx?: number;
}) {
  const router = useRouter();
  const globeRef = useRef<any>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const [dims, setDims] = useState(() => ({
    w: 0,
    h: 0,
    dpr: Math.min(typeof window !== "undefined" ? window.devicePixelRatio : 1, 2)
  }));
  const [ready, setReady] = useState(false); // <-- waits for Globe to mount once

  // Fit the viewport behind the header
  useEffect(() => {
    const update = () => {
      if (!wrapRef.current) return;
      const r = wrapRef.current.getBoundingClientRect();
      setDims((d) => ({
        ...d,
        w: Math.max(320, Math.floor(r.width)),
        h: Math.max(300, Math.floor(r.height)),
        dpr: Math.min(window.devicePixelRatio || 1, 2)
      }));
    };
    update();
    const ro = new ResizeObserver(update);
    if (wrapRef.current) ro.observe(wrapRef.current);
    window.addEventListener("orientationchange", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  // Wait until react-globe.gl instance is actually ready (first paint)
  useEffect(() => {
    let t: any;
    const probe = () => {
      const g = globeRef.current;
      if (g && typeof g.scene === "function" && typeof g.controls === "function") {
        setReady(true);
        return;
      }
      t = setTimeout(probe, 40);
    };
    probe();
    return () => clearTimeout(t);
  }, []);

  // One-time globe setup (controls, lights, tone mapping, POV)
  useEffect(() => {
    if (!ready) return;
    const g = globeRef.current;
    if (!g) return;

    // Controls
    const controls = g.controls();
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.45;
    controls.autoRotate = true;          // always rotate
    controls.autoRotateSpeed = 0.22;     // slow & premium
    controls.minDistance = 160;
    controls.maxDistance = 420;

    // Keep controls smooth every frame so autoRotate doesn't stall
    let raf = 0;
    const tick = () => { controls.update(); raf = requestAnimationFrame(tick); };
    tick();

    // Scene / lights — only once per mount
    const scene: THREE.Scene = g.scene();
    if (!scene.userData.__oiInit) {
      // remove reloaded lights if any
      scene.children = scene.children.filter((o: any) => !(o.isLight && o.userData?.__oi));
      const hemi = new THREE.HemisphereLight(0xdff3ff, 0x0b1b2d, 1.0);
      (hemi as any).userData = { __oi: true }; scene.add(hemi);

      const key = new THREE.DirectionalLight(0xffffff, 1.18);
      key.position.set(-2.2, 1.0, 0.9);
      (key as any).userData = { __oi: true }; scene.add(key);

      const fill = new THREE.DirectionalLight(0xffffff, 0.5);
      fill.position.set(1.8, -0.7, -1.1);
      (fill as any).userData = { __oi: true }; scene.add(fill);

      const amb = new THREE.AmbientLight(0xffffff, 0.55);
      (amb as any).userData = { __oi: true }; scene.add(amb);

      scene.userData.__oiInit = true;
    }

    // Renderer color pipeline (vibrant globe)
    const renderer: THREE.WebGLRenderer | undefined = g.renderer && g.renderer();
    if (renderer) {
      renderer.setPixelRatio(dims.dpr);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.55;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    }

    // Initial framing like Earth
    g.pointOfView({ lat: 12, lng: 80, altitude: 2.0 }, 1200);

    return () => cancelAnimationFrame(raf);
  }, [ready, dims.dpr]);

  return (
    <div
      ref={wrapRef}
      className="fixed inset-x-0 bottom-0 w-screen"
      style={{
        top: headerOffsetPx,
        height: `calc(100svh - ${headerOffsetPx}px)`
      }}
    >
      <Globe
        ref={globeRef}
        width={dims.w || undefined}
        height={dims.h || undefined}

        /* Starfield background */
        backgroundColor="#000000"
        backgroundImageUrl="https://unpkg.com/three-globe/example/img/night-sky.png"

        /* Brighter Earth textures */
        globeImageUrl="https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
        bumpImageUrl="https://unpkg.com/three-globe/example/img/earth-topology.png"

        showAtmosphere
        atmosphereColor="#9fd7ff"
        atmosphereAltitude={0.44}
        showGraticules={false}

        /* Subtle clickable ocean labels */
        labelsData={OCEANS as unknown as object[]}
        labelText="name"
        labelLat="lat"
        labelLng="lng"
        labelIncludeDot
        labelDotRadius={0.55}
        labelDotOrientation="bottom"
        labelAltitude={0.02}
        labelSize={(d) => 1.25 + (((d as any).name?.length ?? 0) < 12 ? 0.15 : 0)}
        labelColor={() => "rgba(255,255,255,0.96)"}
        labelResolution={2}
        onLabelHover={(label) => { document.body.style.cursor = label ? "pointer" : ""; }}
        onLabelClick={(label) => {
          const name = (label as any)?.name as string | undefined;
          if (!name) return;
          onSelect ? onSelect(name) : router.push(`/search?ocean=${encodeURIComponent(name)}`);
        }}
      />
    </div>
  );
}