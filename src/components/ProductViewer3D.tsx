import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RotateCcw, Sun, Sparkles, Box } from 'lucide-react';
import type { Product } from '../data/products';
import {
  buildAgrimelaJar,
  detectSoftwareWebGL,
  isDefaultJarReady,
  subscribeDefaultJarReady,
  type BuiltJar,
  type CustomJarModel,
} from '../three/jarBuilder';

interface ProductViewer3DProps {
  product: Product;
  lang: 'en' | 'it';
  customJarModel: CustomJarModel | null;
  onOpenGltfImport: () => void;
}

export const ProductViewer3D: React.FC<ProductViewer3DProps> = ({
  product,
  lang,
  customJarModel,
  onOpenGltfImport,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [lightingMode, setLightingMode] = useState<'studio' | 'orchard'>('studio');
  const [autoSpin, setAutoSpin] = useState(true);
  const resetFnRef = useRef<() => void>(() => {});
  const lightingModeRef = useRef(lightingMode);
  const autoSpinRef = useRef(autoSpin);
  lightingModeRef.current = lightingMode;
  autoSpinRef.current = autoSpin;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 560;
    const height = container.clientHeight || 560;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 50);
    camera.position.set(0, 0.45, 7.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xf6f8ff, 0xe2d5c8, 1.2);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 2.0);
    keyLight.position.set(4, 6, 6);
    keyLight.castShadow = !isSoftwareGl;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 1.4);
    rimLight.position.set(-5, 4, -5);
    scene.add(rimLight);

    // Subtle grounded contact shadow beneath the jar
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext('2d')!;
    const grad = sCtx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, 'rgba(30, 14, 12, 0.32)');
    grad.addColorStop(0.55, 'rgba(30, 14, 12, 0.12)');
    grad.addColorStop(1, 'rgba(30, 14, 12, 0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 256, 256);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 2.6),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.54;
    scene.add(shadowPlane);

    let built: BuiltJar = buildAgrimelaJar(product, renderer, isSoftwareGl, customJarModel);
    built.group.scale.setScalar(1.12);
    scene.add(built.group);

    const unsubscribeDefaultJar =
      customJarModel || isDefaultJarReady()
        ? () => {}
        : subscribeDefaultJarReady(() => {
            if (disposed) return;
            scene.remove(built.group);
            built.disposables.forEach((d) => d.dispose());
            built = buildAgrimelaJar(product, renderer, isSoftwareGl, customJarModel);
            built.group.scale.setScalar(1.12);
            scene.add(built.group);
          });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 4.8;
    controls.maxDistance = 9.8;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.maxPolarAngle = Math.PI * 0.72;
    controls.target.set(0, 0, 0);

    resetFnRef.current = () => {
      camera.position.set(0, 0.45, 7.2);
      controls.target.set(0, 0, 0);
      built.group.rotation.set(0, 0, 0);
      controls.update();
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();

      if (lightingModeRef.current === 'orchard') {
        keyLight.color.setHex(0xffd699);
        keyLight.intensity = 2.35;
        hemi.color.setHex(0xffe6c2);
      } else {
        keyLight.color.setHex(0xfff5e8);
        keyLight.intensity = 2.0;
        hemi.color.setHex(0xf6f8ff);
      }

      if (autoSpinRef.current) {
        built.group.rotation.y += delta * 0.35;
      }
      built.group.position.y = Math.sin(elapsed * 1.4) * 0.04;

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      unsubscribeDefaultJar();
      window.removeEventListener('resize', onResize);
      controls.dispose();
      built.disposables.forEach((d) => d.dispose());
      shadowPlane.geometry.dispose();
      (shadowPlane.material as THREE.Material).dispose();
      shadowTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [product, customJarModel]);

  return (
    <div className="relative w-full h-[440px] sm:h-[560px] lg:h-[640px] rounded-2xl bg-[#F5F1EA] border border-[#E6DDD3] overflow-hidden">
      {/* Subtle radial studio backdrop */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            lightingMode === 'orchard'
              ? 'radial-gradient(circle at 50% 42%, #FFF5E5 0%, #EFE2CE 72%, #E5D4BE 100%)'
              : 'radial-gradient(circle at 50% 42%, #FFFFFF 0%, #F4EFE7 75%, #EAE1D6 100%)',
        }}
      />

      {/* WebGL Canvas */}
      <div ref={mountRef} className="relative z-10 w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Bottom Dock Controls (consolidated at bottom center per Three.js UX rules) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 p-1.5 rounded-full bg-white border border-[#E4D9CF] shadow-sm">
        <button
          type="button"
          onClick={() => setAutoSpin((v) => !v)}
          className={`px-3 py-1.5 rounded-full text-[11px] font-semibold tracking-wide transition-colors whitespace-nowrap cursor-pointer ${
            autoSpin
              ? 'bg-[#6E0F19] text-white'
              : 'text-[#5A4842] hover:text-[#1A1615]'
          }`}
        >
          {autoSpin
            ? lang === 'en'
              ? 'Auto Rotate'
              : 'Rotazione'
            : lang === 'en'
              ? 'Paused'
              : 'In pausa'}
        </button>

        <button
          type="button"
          onClick={() =>
            setLightingMode((m) => (m === 'studio' ? 'orchard' : 'studio'))
          }
          className="px-3 py-1.5 rounded-full text-[11px] font-semibold tracking-wide text-[#5A4842] hover:text-[#1A1615] hover:bg-[#F5F1EA] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          {lightingMode === 'studio' ? (
            <Sparkles className="w-3.5 h-3.5 text-[#D94126]" />
          ) : (
            <Sun className="w-3.5 h-3.5 text-[#D94126]" />
          )}
          <span>
            {lightingMode === 'studio'
              ? lang === 'en'
                ? 'Studio Light'
                : 'Luce Studio'
              : lang === 'en'
                ? 'Golden Orchard'
                : 'Luce Frutteto'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => resetFnRef.current()}
          aria-label="Reset 3D View"
          className="p-1.5 rounded-full text-[#5A4842] hover:text-[#D94126] hover:bg-[#F5F1EA] transition-colors cursor-pointer"
          title={lang === 'en' ? 'Reset angle' : 'Reimposta vista'}
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <span className="h-4 w-px bg-[#E6DDD3]" aria-hidden="true" />

        <button
          type="button"
          onClick={onOpenGltfImport}
          className="px-3 py-1.5 rounded-full text-[11px] font-semibold tracking-wide text-[#5A4842] hover:text-[#D94126] hover:bg-[#F5F1EA] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <Box className="w-3.5 h-3.5 text-[#D94126]" />
          <span>{lang === 'en' ? 'Import GLTF' : 'Importa GLTF'}</span>
        </button>
      </div>

      <div className="pointer-events-none absolute top-4 left-5 z-20 text-[11px] font-medium text-[#6B5A52]">
        {lang === 'en' ? 'Drag to rotate 360° · Scroll to zoom' : 'Trascina per ruotare 360° · Scorri per zoom'}
      </div>
    </div>
  );
};
