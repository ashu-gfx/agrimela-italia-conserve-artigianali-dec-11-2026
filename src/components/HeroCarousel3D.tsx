import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronLeft, ChevronRight, ArrowUpRight, Box } from 'lucide-react';
import { PRODUCTS, type Product } from '../data/products';
import {
  buildAgrimelaJar,
  detectSoftwareWebGL,
  isDefaultJarReady,
  parseGltfJarFile,
  subscribeDefaultJarReady,
  type BuiltJar,
  type CustomJarModel,
} from '../three/jarBuilder';
import { HeroWaveBackdrop } from './HeroWaveBackdrop';

interface HeroCarousel3DProps {
  lang: 'en' | 'it';
  customJarModel: CustomJarModel | null;
  onApplyCustomModel: (model: CustomJarModel) => void;
  onOpenGltfImport: () => void;
  onSelectProduct: (product: Product) => void;
  onScrollDiscover: () => void;
}

const BASE_TILTS = [0.14, -0.11, 0.15, -0.12, 0.13, -0.14];

// Pre-allocated math helpers outside render loop
const _mouseVec = new THREE.Vector2();

export const HeroCarousel3D: React.FC<HeroCarousel3DProps> = ({
  lang,
  customJarModel,
  onApplyCustomModel,
  onOpenGltfImport,
  onSelectProduct,
  onScrollDiscover,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const onSelectRef = useRef(onSelectProduct);
  onSelectRef.current = onSelectProduct;

  const [hoveredProduct, setHoveredProduct] = useState<Product | null>(null);
  const [hoveredScreenPos, setHoveredScreenPos] = useState<{ x: number; y: number } | null>(
    null,
  );
  const [activeCenterIndex, setActiveCenterIndex] = useState<number>(0);
  const [isDraggingUI, setIsDraggingUI] = useState(false);
  const [cursorInside, setCursorInside] = useState(false);

  // Carousel target offset ref so React arrow buttons can drive Three.js smoothly
  const targetOffsetRef = useRef<number>(0.5);
  const currentOffsetRef = useRef<number>(0.5);
  const isVisibleRef = useRef<boolean>(true);
  const swapJarsRef = useRef<((model: CustomJarModel | null) => void) | null>(null);
  const customJarModelRef = useRef<CustomJarModel | null>(customJarModel);
  customJarModelRef.current = customJarModel;
  const [isFileDragOver, setIsFileDragOver] = useState(false);
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const shiftCarousel = (delta: number) => {
    targetOffsetRef.current += delta;
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 0.3, 12.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    // Mandatory studio environment reflection for brushed silver lids & glass
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    // 3-Point Warm/Cool Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xf2f6ff, 0xded3c8, 1.15);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 1.85);
    keyLight.position.set(5, 8, 9);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 1.35);
    rimLight.position.set(-6, 5, -7);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xffe9dc, 0.7);
    fillLight.position.set(-7, -2, 6);
    scene.add(fillLight);

    // Build all 6 Agrimela procedural or custom GLTF glass jars
    const builtJars: Array<{
      product: Product;
      built: BuiltJar;
      hoverScale: number;
      hoverRotY: number;
    }> = PRODUCTS.map((product, idx) => {
      const built = buildAgrimelaJar(product, renderer, isSoftwareGl, customJarModel);
      built.group.rotation.z = BASE_TILTS[idx % BASE_TILTS.length];
      scene.add(built.group);
      return {
        product,
        built,
        hoverScale: 1,
        hoverRotY: 0,
      };
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    let hitProxies = builtJars.map((j) => j.built.hitProxy);

    swapJarsRef.current = (nextModel: CustomJarModel | null) => {
      builtJars.forEach((entry, idx) => {
        const prevPos = entry.built.group.position.clone();
        const prevRot = entry.built.group.rotation.clone();
        const prevScale = entry.built.group.scale.clone();

        scene.remove(entry.built.group);
        entry.built.disposables.forEach((d) => d.dispose());

        const nextBuilt = buildAgrimelaJar(
          entry.product,
          renderer,
          isSoftwareGl,
          nextModel,
        );
        nextBuilt.group.position.copy(prevPos);
        nextBuilt.group.rotation.copy(prevRot);
        nextBuilt.group.rotation.z = BASE_TILTS[idx % BASE_TILTS.length];
        nextBuilt.group.scale.copy(prevScale);
        scene.add(nextBuilt.group);

        entry.built = nextBuilt;
      });
      hitProxies = builtJars.map((j) => j.built.hitProxy);
    };

    const unsubscribeDefaultJar = isDefaultJarReady()
      ? () => {}
      : subscribeDefaultJarReady(() => {
          if (!disposed && !customJarModelRef.current) {
            swapJarsRef.current?.(null);
          }
        });

    let pointerNDCX = 0;
    let pointerNDCY = 0;
    let pointerClientX = width / 2;
    let pointerClientY = height / 2;
    let hoveredId: string | null = null;
    let isPointerDown = false;
    let dragStartX = 0;
    let dragStartOffset = 0;
    let totalDragDist = 0;
    let lastRaycastTime = 0;

    const projectToScreen = (obj: THREE.Object3D) => {
      const worldPos = obj.position.clone();
      worldPos.y += 1.75;
      worldPos.project(camera);
      const rect = renderer.domElement.getBoundingClientRect();
      return {
        x: ((worldPos.x + 1) / 2) * rect.width,
        y: (-(worldPos.y - 1) / 2) * rect.height,
      };
    };

    const runRaycast = () => {
      _mouseVec.set(pointerNDCX, pointerNDCY);
      raycaster.setFromCamera(_mouseVec, camera);
      const intersects = raycaster.intersectObjects(hitProxies, false);
      if (intersects.length > 0) {
        const pid = intersects[0].object.userData.productId as string;
        if (pid !== hoveredId) {
          hoveredId = pid;
          const found = PRODUCTS.find((p) => p.id === pid) || null;
          setHoveredProduct(found);
          const entry = builtJars.find((j) => j.product.id === pid);
          if (entry) {
            setHoveredScreenPos(projectToScreen(entry.built.group));
          }
        }
      } else if (hoveredId !== null) {
        hoveredId = null;
        setHoveredProduct(null);
        setHoveredScreenPos(null);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerClientX = e.clientX - rect.left;
      pointerClientY = e.clientY - rect.top;
      pointerNDCX = (pointerClientX / rect.width) * 2 - 1;
      pointerNDCY = -(pointerClientY / rect.height) * 2 + 1;

      if (tooltipRef.current) {
        tooltipRef.current.style.transform = `translate3d(${pointerClientX + 16}px, ${pointerClientY - 18}px, 0)`;
      }

      if (isPointerDown) {
        const dx = e.clientX - dragStartX;
        totalDragDist = Math.abs(dx);
        const sensitivity = rect.width < 640 ? 180 : 280;
        targetOffsetRef.current = dragStartOffset - dx / sensitivity;
        return;
      }

      const now = performance.now();
      if (now - lastRaycastTime > 36) {
        lastRaycastTime = now;
        runRaycast();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      isPointerDown = true;
      dragStartX = e.clientX;
      dragStartOffset = targetOffsetRef.current;
      totalDragDist = 0;
      setIsDraggingUI(true);
    };

    const onPointerUp = () => {
      if (!isPointerDown) return;
      isPointerDown = false;
      setIsDraggingUI(false);

      if (totalDragDist < 8) {
        runRaycast();
        if (hoveredId) {
          const found = PRODUCTS.find((p) => p.id === hoveredId);
          if (found) {
            onSelectRef.current(found);
            return;
          }
        }
      } else {
        // Softly snap nearest half-step so 2 hero jars always frame cleanly
        targetOffsetRef.current = Math.round(targetOffsetRef.current * 2) / 2;
      }
    };

    const onPointerEnter = () => setCursorInside(true);
    const onPointerLeave = () => {
      setCursorInside(false);
      isPointerDown = false;
      setIsDraggingUI(false);
      hoveredId = null;
      setHoveredProduct(null);
      setHoveredScreenPos(null);
    };

    // Horizontal wheel/trackpad gesture support
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 4) {
        e.preventDefault();
        targetOffsetRef.current += e.deltaX * 0.0025;
      }
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointerenter', onPointerEnter);
    dom.addEventListener('pointerleave', onPointerLeave);
    dom.addEventListener('wheel', onWheel, { passive: false });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.position.z = w < 768 ? 14.8 : 12.2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    onResize();

    // Pause rendering when hero is scrolled out of view
    const observer = new IntersectionObserver(
      (entries) => {
        isVisibleRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    observer.observe(container);

    // Animation loop with Software-WebGL afterDraw pacing
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let lastReportedIdx = -1;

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

    const N = builtJars.length;

    const tick = () => {
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();

      if (isVisibleRef.current) {
        // Smooth damped carousel motion
        currentOffsetRef.current = THREE.MathUtils.damp(
          currentOffsetRef.current,
          targetOffsetRef.current,
          6.5,
          delta,
        );

        // Camera gentle cursor parallax
        const targetCamX = prefersReducedMotion ? 0 : pointerNDCX * 0.35;
        const targetCamY = prefersReducedMotion ? 0.3 : 0.3 + pointerNDCY * 0.22;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 4.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 4.5, delta);
        camera.lookAt(0, -0.05, 0);

        const w = container.clientWidth || window.innerWidth;
        const spacing = w < 768 ? 2.55 : 2.95;

        let closestDiff = 999;
        let closestIdx = 0;

        for (let i = 0; i < N; i++) {
          const item = builtJars[i];
          // Wrap index smoothly into [-N/2, N/2]
          let diff = (i - currentOffsetRef.current) % N;
          if (diff < -N / 2) diff += N;
          if (diff > N / 2) diff -= N;
          if (diff < -N / 2) diff += N;

          if (Math.abs(diff) < closestDiff) {
            closestDiff = Math.abs(diff);
            closestIdx = i;
          }

          const isHovered = hoveredId === item.product.id;

          // Curved horizontal arc layout matching the video
          const x = diff * spacing;
          const z = -Math.pow(Math.abs(diff), 1.35) * 1.18 + (isHovered ? 0.45 : 0);
          const bob = prefersReducedMotion
            ? 0
            : Math.sin(elapsed * 1.35 + i * 1.15) * 0.055;
          const y = -Math.pow(diff, 2) * 0.075 - 0.68 + bob;

          item.built.group.position.set(x, y, z);

          // Scale: center pair large, outer jars smaller, hovered scales up
          const perspectiveScale = Math.max(0.68, 1.08 - Math.abs(diff) * 0.13);
          const targetScale = perspectiveScale * (isHovered ? 1.07 : 1.0);
          item.hoverScale = THREE.MathUtils.damp(item.hoverScale, targetScale, 8, delta);
          item.built.group.scale.setScalar(item.hoverScale);

          // Signature playful editorial tilt + subtle cursor look-at
          const baseTilt = BASE_TILTS[i % BASE_TILTS.length];
          const cursorTiltZ = prefersReducedMotion ? 0 : -pointerNDCX * 0.05;
          item.built.group.rotation.z = baseTilt + cursorTiltZ;

          const targetRotY =
            (isHovered ? pointerNDCX * 0.35 : pointerNDCX * 0.14) - diff * 0.14;
          item.hoverRotY = THREE.MathUtils.damp(item.hoverRotY, targetRotY, 6, delta);
          item.built.group.rotation.y = item.hoverRotY;

          item.built.group.rotation.x = prefersReducedMotion
            ? 0.06
            : 0.06 - pointerNDCY * 0.12;
        }

        if (closestIdx !== lastReportedIdx) {
          lastReportedIdx = closestIdx;
          setActiveCenterIndex(closestIdx);
        }

        if (hoveredId) {
          const hoveredEntry = builtJars.find((j) => j.product.id === hoveredId);
          if (hoveredEntry) {
            setHoveredScreenPos(projectToScreen(hoveredEntry.built.group));
          }
        }

        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
    };
    dom.addEventListener('webglcontextlost', handleContextLost);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      observer.disconnect();
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointerenter', onPointerEnter);
      dom.removeEventListener('pointerleave', onPointerLeave);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('webglcontextlost', handleContextLost);
      window.removeEventListener('resize', onResize);

      swapJarsRef.current = null;
      unsubscribeDefaultJar();
      builtJars.forEach((j) => {
        j.built.disposables.forEach((d) => d.dispose());
      });
      envTexture.dispose();
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, [prefersReducedMotion]);

  // Hot-swap jars in-place when custom GLTF model changes
  useEffect(() => {
    swapJarsRef.current?.(customJarModel);
  }, [customJarModel]);

  const handleStageDrop = async (e: React.DragEvent<HTMLElement>) => {
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.glb') && !lower.endsWith('.gltf')) return;
    e.preventDefault();
    setIsFileDragOver(false);
    try {
      const parsed = await parseGltfJarFile(file);
      onApplyCustomModel({
        id: `${Date.now()}`,
        fileName: file.name,
        templateGroup: parsed.templateGroup,
        meshCount: parsed.meshCount,
        materialCount: parsed.materialCount,
        scope: 'all',
        applyBrandTint: false,
        scaleMultiplier: 1,
        rotationYDeg: 0,
      });
    } catch {
      onOpenGltfImport();
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') shiftCarousel(1);
      if (e.key === 'ArrowLeft') shiftCarousel(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <section
      aria-label="Agrimela 3D Artisanal Preserves Showcase"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          setIsFileDragOver(true);
        }
      }}
      onDragLeave={() => setIsFileDragOver(false)}
      onDrop={(e) => void handleStageDrop(e)}
      className="relative w-full h-[100svh] min-h-[640px] max-h-[1040px] bg-[#FCFBFA] overflow-hidden select-none"
    >
      {/* Subtle warm radial studio glow behind the jars */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(255,255,255,1) 0%, rgba(250,247,243,0.92) 60%, rgba(244,238,231,0.7) 100%)',
        }}
      />

      {/* Organic Deep Burgundy Wave & Curved Vermilion Typography */}
      <HeroWaveBackdrop lang={lang} onScrollDiscover={onScrollDiscover} />

      {/* Three.js WebGL Mount Container */}
      <div
        ref={mountRef}
        className={`relative z-10 w-full h-full ${
          hoveredProduct
            ? 'cursor-pointer'
            : isDraggingUI
              ? 'cursor-grabbing'
              : 'cursor-grab'
        }`}
      />

      {/* Floating Editorial Micro-Tag near hovered jar (matches video 00:04) */}
      {hoveredProduct && hoveredScreenPos && (
        <div
          className="pointer-events-none absolute z-20 hidden sm:flex items-center gap-2 px-3 py-1 bg-white/95 border border-[#E6DCD3] rounded-full shadow-sm transition-opacity duration-150"
          style={{
            left: `${Math.min(Math.max(hoveredScreenPos.x + 28, 80), window.innerWidth - 240)}px`,
            top: `${Math.max(hoveredScreenPos.y - 22, 92)}px`,
          }}
        >
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: hoveredProduct.accentHex }}
          />
          <span className="text-[10px] font-semibold tracking-[0.14em] uppercase text-[#5A4842] whitespace-nowrap">
            {lang === 'en' ? hoveredProduct.tagline : hoveredProduct.taglineIt}
          </span>
        </div>
      )}

      {/* Smooth Cursor-Following White Capsule Tooltip (matches video cursor pill) */}
      <div
        ref={tooltipRef}
        className={`pointer-events-none fixed top-0 left-0 z-30 hidden md:flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#E5DBD2] shadow-[0_10px_28px_rgba(32,18,14,0.14)] text-[11px] font-semibold tracking-[0.1em] uppercase text-[#1A1615] transition-opacity duration-150 ${
          cursorInside ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {hoveredProduct ? (
          <>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#D94126]" />
            <span>
              {lang === 'en' ? 'DISCOVER' : 'SCOPRI'} · {hoveredProduct.title}
            </span>
          </>
        ) : (
          <span className="text-[#5A4842]">
            {lang === 'en' ? '← DRAG TO EXPLORE →' : '← TRASCINA PER ESPLORARE →'}
          </span>
        )}
      </div>

      {/* Left / Right Subtle Stage Navigation Arrows */}
      <div className="pointer-events-none absolute inset-x-4 sm:inset-x-8 top-1/2 -translate-y-1/2 z-20 flex items-center justify-between">
        <button
          type="button"
          onClick={() => shiftCarousel(-1)}
          aria-label={lang === 'en' ? 'Previous jar' : 'Vasetto precedente'}
          className="pointer-events-auto w-10 h-10 rounded-full bg-white/90 border border-[#E4D9CF] text-[#1A1615] hover:border-[#D94126] hover:text-[#D94126] shadow-sm transition-colors flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D94126]"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => shiftCarousel(1)}
          aria-label={lang === 'en' ? 'Next jar' : 'Vasetto successivo'}
          className="pointer-events-auto w-10 h-10 rounded-full bg-white/90 border border-[#E4D9CF] text-[#1A1615] hover:border-[#D94126] hover:text-[#D94126] shadow-sm transition-colors flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D94126]"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Quick Flavor Index Strip (bottom-left minimal selector) */}
      <div className="hidden lg:flex items-center gap-3 absolute bottom-6 left-8 z-20 text-[11px] font-medium text-[#5A4842]">
        <span className="tabular-nums font-semibold text-[#1A1615]">
          0{activeCenterIndex + 1} / 0{PRODUCTS.length}
        </span>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => onSelectProduct(PRODUCTS[activeCenterIndex])}
          className="hover:text-[#D94126] transition-colors cursor-pointer underline-offset-4 hover:underline"
        >
          {PRODUCTS[activeCenterIndex].title}
        </button>
      </div>

      {/* Bottom-Right GLTF Import Trigger */}
      <div className="absolute bottom-5 right-5 sm:right-8 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenGltfImport}
          className="h-9 px-3.5 rounded-full bg-white border border-[#E4D9CF] hover:border-[#D94126] text-[#1A1615] hover:text-[#D94126] shadow-sm transition-colors inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.08em] uppercase cursor-pointer whitespace-nowrap"
        >
          <Box className="w-3.5 h-3.5 text-[#D94126]" />
          <span className="max-w-[140px] truncate">
            {customJarModel
              ? customJarModel.fileName
              : lang === 'en'
                ? 'Import GLTF'
                : 'Importa GLTF'}
          </span>
        </button>
      </div>

      {/* Drag-and-Drop Overlay Hint */}
      {isFileDragOver && (
        <div className="pointer-events-none absolute inset-0 z-30 bg-[#6E0F19]/15 border-4 border-dashed border-[#D94126] flex items-center justify-center">
          <div className="px-6 py-3 rounded-full bg-white shadow-lg text-xs font-semibold tracking-[0.14em] uppercase text-[#1A1615]">
            {lang === 'en'
              ? 'Drop .glb / .gltf to auto-replace 3D jars'
              : 'Rilascia .glb / .gltf per sostituire i vasetti 3D'}
          </div>
        </div>
      )}
    </section>
  );
};
