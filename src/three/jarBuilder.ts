import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import type { Product } from '../data/products';
import { DEFAULT_JAR_GLB_BASE64 } from './defaultJarAsset';

export interface CustomJarModel {
  id: string;
  fileName: string;
  templateGroup: THREE.Group;
  meshCount: number;
  materialCount: number;
  scope: 'all' | string;
  applyBrandTint: boolean;
  scaleMultiplier: number;
  rotationYDeg: number;
}

export interface ParsedGltfStats {
  templateGroup: THREE.Group;
  meshCount: number;
  materialCount: number;
}

export interface BuiltJar {
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  disposables: Array<{ dispose: () => void }>;
}

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function decodeBase64ToArrayBuffer(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function parseGlbBuffer(buffer: ArrayBuffer): Promise<THREE.Group> {
  const parseBuffer = (useDraco: boolean): Promise<THREE.Group> =>
    new Promise((resolve, reject) => {
      const loader = new GLTFLoader();
      let draco: DRACOLoader | null = null;
      if (useDraco) {
        draco = new DRACOLoader();
        draco.setDecoderPath(
          'https://www.gstatic.com/draco/versioned/decoders/1.5.6/',
        );
        loader.setDRACOLoader(draco);
      }

      loader.parse(
        buffer,
        '',
        (gltf) => {
          draco?.dispose();
          resolve(gltf.scene);
        },
        (err) => {
          draco?.dispose();
          reject(err instanceof Error ? err : new Error(String(err)));
        },
      );
    });

  try {
    return await parseBuffer(false);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/draco|KHR_draco_mesh_compression/i.test(msg)) {
      return await parseBuffer(true);
    }
    throw err;
  }
}

/**
 * Removes stray ground/plane helper meshes (like `"delete"` or huge flat floor planes)
 * so bounding-box centering and scaling only frame the actual 3D jar meshes.
 */
function stripStraySceneHelpers(root: THREE.Object3D): void {
  root.updateMatrixWorld(true);
  const meshInfos: Array<{
    mesh: THREE.Mesh;
    maxXZ: number;
    height: number;
  }> = [];

  root.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      const box = new THREE.Box3().setFromObject(mesh);
      const size = box.getSize(new THREE.Vector3());
      meshInfos.push({
        mesh,
        maxXZ: Math.max(size.x, size.z),
        height: size.y,
      });
    }
  });

  if (meshInfos.length <= 1) return;

  const sortedFootprints = meshInfos
    .map((m) => m.maxXZ)
    .sort((a, b) => a - b);
  const medianFootprint =
    sortedFootprints[Math.floor(sortedFootprints.length / 2)] || 1;

  for (const info of meshInfos) {
    const name = (info.mesh.name || '').trim();
    const isExplicitHelper = /^(delete|ground|floor|plane|backdrop|studio)$/i.test(
      name,
    );
    const isHugeFlatPlane =
      info.height < 0.015 * Math.max(info.maxXZ, 0.001) &&
      info.maxXZ > medianFootprint * 4.5;

    if (isExplicitHelper || isHugeFlatPlane) {
      info.mesh.removeFromParent();
      info.mesh.geometry?.dispose();
    }
  }
}

/**
 * Inspects a cylindrical label mesh (e.g., `Cylinder002`) to:
 * 1) Normalize its vertical UV `v` range to [0, 1] so full-height Agrimela artwork fits cleanly.
 * 2) Compute the azimuth angle of `u = 0.5` in normalized space so front artwork faces `+Z`.
 */
function calibrateLabelMesh(
  root: THREE.Object3D,
  centerWorld: THREE.Vector3,
): number {
  root.updateMatrixWorld(true);
  const labelCandidateNames = ['Cylinder002', 'label', 'Label'];
  let labelMesh: THREE.Mesh | null = null;

  root.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      if (
        labelCandidateNames.some((n) =>
          mesh.name.toLowerCase().includes(n.toLowerCase()),
        )
      ) {
        labelMesh = mesh;
      }
    }
  });

  if (!labelMesh) return 0;

  const mesh = labelMesh as THREE.Mesh;
  const geom = mesh.geometry as THREE.BufferGeometry;
  const uvAttr = geom.getAttribute('uv') as THREE.BufferAttribute | undefined;
  const posAttr = geom.getAttribute('position') as
    | THREE.BufferAttribute
    | undefined;
  if (!uvAttr || !posAttr) return 0;

  let minV = Infinity;
  let maxV = -Infinity;
  for (let i = 0; i < uvAttr.count; i++) {
    const v = uvAttr.getY(i);
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }

  // Remap partial cylinder V subrange (e.g. [0.1815, 0.8099]) to full [0, 1]
  const vSpan = maxV - minV;
  if (vSpan > 0.05 && (minV > 0.02 || maxV < 0.98)) {
    for (let i = 0; i < uvAttr.count; i++) {
      const v = uvAttr.getY(i);
      uvAttr.setY(i, THREE.MathUtils.clamp((v - minV) / vSpan, 0, 1));
    }
    uvAttr.needsUpdate = true;
  }

  // Average angle around Y where UV u ≈ 0.5
  let sumSin = 0;
  let sumCos = 0;
  let count = 0;
  const vPos = new THREE.Vector3();
  for (let i = 0; i < uvAttr.count; i++) {
    const u = uvAttr.getX(i);
    if (Math.abs(u - 0.5) < 0.04) {
      vPos.fromBufferAttribute(posAttr, i).applyMatrix4(mesh.matrixWorld);
      const dx = vPos.x - centerWorld.x;
      const dz = vPos.z - centerWorld.z;
      const len = Math.hypot(dx, dz);
      if (len > 0.001) {
        sumSin += dx / len;
        sumCos += dz / len;
        count += 1;
      }
    }
  }

  if (count === 0) return 0;
  return Math.atan2(sumSin / count, sumCos / count);
}

interface DefaultJarTemplate {
  alignedGroup: THREE.Group;
  bodyCenterLocal: THREE.Vector3;
  bodyParent: THREE.Object3D;
}

let cachedDefaultTemplate: DefaultJarTemplate | null = null;
let defaultLoadPromise: Promise<DefaultJarTemplate> | null = null;
const readyListeners = new Set<() => void>();

export function isDefaultJarReady(): boolean {
  return cachedDefaultTemplate !== null;
}

export function subscribeDefaultJarReady(cb: () => void): () => void {
  if (cachedDefaultTemplate) {
    cb();
    return () => {};
  }
  readyListeners.add(cb);
  void preloadDefaultJarTemplate();
  return () => {
    readyListeners.delete(cb);
  };
}

export function preloadDefaultJarTemplate(): Promise<DefaultJarTemplate> {
  if (cachedDefaultTemplate) {
    return Promise.resolve(cachedDefaultTemplate);
  }
  if (defaultLoadPromise) {
    return defaultLoadPromise;
  }

  defaultLoadPromise = (async () => {
    const buffer = decodeBase64ToArrayBuffer(DEFAULT_JAR_GLB_BASE64);
    const rawScene = await parseGlbBuffer(buffer);

    stripStraySceneHelpers(rawScene);
    rawScene.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(rawScene);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    // Measure local center of `Cylinder` so our inner preserve core nests cleanly inside the glass shell
    let bodyParent: THREE.Object3D = rawScene;
    const bodyCenterLocal = new THREE.Vector3(-0.086249, 0, 0.790472);
    rawScene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh && child.name === 'Cylinder') {
        const mesh = child as THREE.Mesh;
        mesh.geometry.computeBoundingBox();
        const b = mesh.geometry.boundingBox;
        if (b) {
          bodyCenterLocal.set(
            (b.min.x + b.max.x) * 0.5,
            0,
            (b.min.z + b.max.z) * 0.5,
          );
        }
        if (mesh.parent) {
          bodyParent = mesh.parent;
        }
      }
    });

    const frontAngleRad = calibrateLabelMesh(rawScene, center);

    const targetHeight = 2.886;
    const uniformScale =
      targetHeight / (size.y > 0.001 ? size.y : Math.max(size.x, size.z, 0.001));

    const centeredHolder = new THREE.Group();
    rawScene.position.set(
      -center.x * uniformScale,
      -center.y * uniformScale + 0.065,
      -center.z * uniformScale,
    );
    rawScene.scale.setScalar(uniformScale);
    centeredHolder.add(rawScene);

    const alignedGroup = new THREE.Group();
    // Rotate centered jar around Y so UV u=0.5 faces straight at +Z toward camera
    centeredHolder.rotation.y = -frontAngleRad;
    alignedGroup.add(centeredHolder);

    cachedDefaultTemplate = {
      alignedGroup,
      bodyCenterLocal,
      bodyParent,
    };

    readyListeners.forEach((fn) => fn());
    readyListeners.clear();
    return cachedDefaultTemplate;
  })();

  return defaultLoadPromise;
}

// Kick off instant in-memory GLB decode immediately on startup
if (typeof window !== 'undefined') {
  void preloadDefaultJarTemplate();
}

export async function parseGltfJarFile(file: File): Promise<ParsedGltfStats> {
  const buffer = await file.arrayBuffer();
  const rawScene = await parseGlbBuffer(buffer);

  stripStraySceneHelpers(rawScene);
  rawScene.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(rawScene);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  const frontAngleRad = calibrateLabelMesh(rawScene, center);

  const maxDim = Math.max(size.x, size.y, size.z, 0.0001);
  const targetHeight = 2.886;
  const uniformScale = targetHeight / (size.y > 0.001 ? size.y : maxDim);

  const centeredHolder = new THREE.Group();
  rawScene.position.set(
    -center.x * uniformScale,
    -center.y * uniformScale + 0.065,
    -center.z * uniformScale,
  );
  rawScene.scale.setScalar(uniformScale);
  centeredHolder.add(rawScene);
  centeredHolder.rotation.y = -frontAngleRad;

  const normalizedWrapper = new THREE.Group();
  normalizedWrapper.add(centeredHolder);

  let meshCount = 0;
  const uniqueMaterials = new Set<THREE.Material>();

  rawScene.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      meshCount += 1;
      const mesh = child as THREE.Mesh;
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => uniqueMaterials.add(m));
      } else if (mesh.material) {
        uniqueMaterials.add(mesh.material);
      }
    }
  });

  if (meshCount === 0) {
    throw new Error('The imported GLTF/GLB file contains no 3D meshes.');
  }

  return {
    templateGroup: normalizedWrapper,
    meshCount,
    materialCount: uniqueMaterials.size,
  };
}

export function buildCustomJarInstance(
  product: Product,
  customModel: CustomJarModel,
  isSoftwareGl: boolean,
): BuiltJar {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const clonedModel = customModel.templateGroup.clone(true);
  clonedModel.scale.setScalar(customModel.scaleMultiplier);
  clonedModel.rotation.y = THREE.MathUtils.degToRad(customModel.rotationYDeg);

  const accentColor = new THREE.Color(product.accentHex);

  clonedModel.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = !isSoftwareGl;

      const processMat = (mat: THREE.Material): THREE.Material => {
        const clonedMat = mat.clone();
        const std = clonedMat as THREE.MeshStandardMaterial &
          THREE.MeshPhysicalMaterial;

        if ('envMapIntensity' in std) {
          std.envMapIntensity = 1.45;
        }
        if (isSoftwareGl && 'transmission' in std && (std.transmission ?? 0) > 0) {
          std.transmission = 0;
          std.transparent = true;
          std.opacity = Math.min(std.opacity ?? 1, 0.35);
        }
        if (customModel.applyBrandTint && 'color' in std && std.color) {
          const isMetallic = (std.metalness ?? 0) > 0.65;
          if (!isMetallic) {
            std.color.lerp(accentColor, 0.38);
          }
        }
        disposables.push(clonedMat);
        return clonedMat;
      };

      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map(processMat);
      } else if (mesh.material) {
        mesh.material = processMat(mesh.material);
      }
    }
  });

  group.add(clonedModel);

  const proxyGeo = new THREE.CylinderGeometry(
    1.06 * customModel.scaleMultiplier,
    1.06 * customModel.scaleMultiplier,
    3.12 * customModel.scaleMultiplier,
    16,
  );
  const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitProxy = new THREE.Mesh(proxyGeo, proxyMat);
  hitProxy.position.y = 0.065;
  hitProxy.layers.set(1);
  hitProxy.userData.productId = product.id;
  group.add(hitProxy);
  disposables.push(proxyGeo, proxyMat);

  return { group, hitProxy, disposables };
}

function createPreserveTextures(
  product: Product,
  maxAnisotropy: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const width = 512;
  const height = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, product.jarSecondaryColor);
  grad.addColorStop(0.45, product.jarBodyColor);
  grad.addColorStop(1, product.jarBodyColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, width, height);

  let seed = product.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0) * 17, 13);
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  if (product.jarSeedStyle === 'strawberry') {
    for (let i = 0; i < 65; i++) {
      const x = rand() * width;
      const y = rand() * height;
      const rx = 14 + rand() * 26;
      const ry = 10 + rand() * 20;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rand() * Math.PI);
      ctx.fillStyle = rand() > 0.4 ? 'rgba(92, 6, 14, 0.55)' : 'rgba(205, 38, 48, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      bCtx.fillStyle = 'rgba(215,215,215,0.4)';
      bCtx.beginPath();
      bCtx.arc(x, y, rx * 0.7, 0, Math.PI * 2);
      bCtx.fill();
    }
    for (let i = 0; i < 420; i++) {
      const x = rand() * width;
      const y = rand() * height;
      ctx.fillStyle = 'rgba(246, 205, 130, 0.72)';
      ctx.beginPath();
      ctx.ellipse(x, y, 1.4, 2.4, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (product.jarSeedStyle === 'pistachio') {
    for (let i = 0; i < 120; i++) {
      const x = rand() * width;
      const y = rand() * height;
      const r = 6 + rand() * 22;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(65, 84, 15, 0.48)' : 'rgba(176, 198, 72, 0.35)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 240; i++) {
      const x = rand() * width;
      const y = rand() * height;
      ctx.fillStyle = rand() > 0.3 ? '#3B4B10' : '#D2DC8B';
      ctx.fillRect(x, y, 3 + rand() * 4, 2 + rand() * 3);
      bCtx.fillStyle = '#B8B8B8';
      bCtx.fillRect(x, y, 4, 4);
    }
  } else if (product.jarSeedStyle === 'mulberry') {
    for (let i = 0; i < 140; i++) {
      const x = rand() * width;
      const y = rand() * height;
      const r = 5 + rand() * 14;
      ctx.fillStyle = rand() > 0.45 ? 'rgba(10, 12, 28, 0.65)' : 'rgba(66, 44, 98, 0.45)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      bCtx.fillStyle = 'rgba(220,220,220,0.45)';
      bCtx.beginPath();
      bCtx.arc(x, y, r * 0.85, 0, Math.PI * 2);
      bCtx.fill();
    }
  } else if (product.jarSeedStyle === 'onion') {
    for (let i = 0; i < 95; i++) {
      const x = rand() * width;
      const y = rand() * height;
      const len = 35 + rand() * 65;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((rand() - 0.5) * 1.4);
      ctx.strokeStyle =
        rand() > 0.35 ? 'rgba(232, 168, 76, 0.62)' : 'rgba(130, 42, 22, 0.58)';
      ctx.lineWidth = 4 + rand() * 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-len / 2, 0);
      ctx.quadraticCurveTo(0, (rand() - 0.5) * 26, len / 2, (rand() - 0.5) * 10);
      ctx.stroke();
      ctx.restore();

      bCtx.save();
      bCtx.translate(x, y);
      bCtx.strokeStyle = 'rgba(215,215,215,0.5)';
      bCtx.lineWidth = 5;
      bCtx.beginPath();
      bCtx.moveTo(-len / 2, 0);
      bCtx.lineTo(len / 2, 0);
      bCtx.stroke();
      bCtx.restore();
    }
  } else if (product.jarSeedStyle === 'citrus') {
    for (let i = 0; i < 80; i++) {
      const x = rand() * width;
      const y = rand() * height;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rand() * Math.PI);
      ctx.fillStyle = rand() > 0.3 ? 'rgba(244, 152, 54, 0.68)' : 'rgba(170, 38, 18, 0.55)';
      ctx.fillRect(-16, -2.5, 32, 5);
      ctx.restore();

      bCtx.save();
      bCtx.translate(x, y);
      bCtx.fillStyle = 'rgba(210,210,210,0.4)';
      bCtx.fillRect(-16, -2.5, 32, 5);
      bCtx.restore();
    }
  } else {
    for (let i = 0; i < 55; i++) {
      const x = rand() * width;
      const y = rand() * height;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(128, 74, 88, 0.45)' : 'rgba(42, 18, 28, 0.5)';
      ctx.beginPath();
      ctx.arc(x, y, 10 + rand() * 18, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 380; i++) {
      const x = rand() * width;
      const y = rand() * height;
      ctx.fillStyle = 'rgba(236, 198, 128, 0.78)';
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;

  return { map, bumpMap };
}

function drawCrest(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  primary: string,
  accent: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.bezierCurveTo(13, -18, 22, -4, 15, 11);
  ctx.bezierCurveTo(10, 20, 2, 22, 0, 18);
  ctx.bezierCurveTo(-2, 22, -10, 20, -15, 11);
  ctx.bezierCurveTo(-22, -4, -13, -18, 0, -14);
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.ellipse(-4, -2, 4.5, 8, -0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.ellipse(5, -20, 6, 3, -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Generates a full 360°-seamless (3:1 aspect) label CanvasTexture matching
 * the `Cylinder002` circumference-to-height proportions (~2.88:1), keeping the
 * hero emblem + title crisp on `u = 0.5` (+Z front) and subtle artisan details on the back.
 */
function createLabelTexture(product: Product, maxAnisotropy: number): THREE.CanvasTexture {
  const width = 1536;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = product.labelBgHex;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = 'rgba(0,0,0,0.022)';
  for (let i = 0; i < 2400; i++) {
    const gx = (i * 197) % width;
    const gy = (i * 311) % height;
    ctx.fillRect(gx, gy, 2, 1);
  }

  const cx = width / 2;

  if (product.labelStyle === 'terracotta') {
    ctx.fillStyle = product.labelBandHex || '#D77D60';
    ctx.beginPath();
    ctx.moveTo(0, 182);
    ctx.bezierCurveTo(width * 0.25, 152, width * 0.36, 222, cx, 196);
    ctx.bezierCurveTo(width * 0.65, 170, width * 0.82, 152, width, 182);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx + 185, 340, 130, 0, Math.PI * 2);
    ctx.stroke();

    drawCrest(ctx, cx, 66, 1.15, '#D94126', '#E8A54B');

    ctx.fillStyle = '#231915';
    ctx.textAlign = 'center';
    ctx.font = '600 26px "Playfair Display", Georgia, serif';
    ctx.fillText('AGRIMELA', cx, 114);
    ctx.font = 'italic 16px "Playfair Display", Georgia, serif';
    ctx.fillStyle = '#6E5A50';
    ctx.fillText('Italia', cx, 136);

    ctx.fillStyle = '#FFF9F2';
    ctx.font = 'italic 600 56px "Playfair Display", Georgia, serif';
    ctx.fillText('Cipolla', cx, 290);
    ctx.font = '600 52px "Playfair Display", Georgia, serif';
    ctx.fillText('in Agrodolce', cx, 352);

    ctx.fillStyle = 'rgba(255, 249, 242, 0.9)';
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('300g  ·  CONSERVA ARTIGIANALE', cx, 452);
  } else if (product.labelStyle === 'botanical') {
    const bandColor = product.labelBandHex || '#354212';
    ctx.fillStyle = bandColor;
    ctx.fillRect(0, 188, width, 116);

    ctx.fillStyle = 'rgba(99, 118, 30, 0.14)';
    for (let i = 0; i < 10; i++) {
      ctx.save();
      ctx.translate(90 + i * 150, 412);
      ctx.rotate((i % 2 === 0 ? 1 : -1) * 0.4);
      ctx.beginPath();
      ctx.ellipse(0, 0, 38, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawCrest(ctx, cx, 62, 1.15, '#D94126', '#E8A54B');

    ctx.fillStyle = '#202612';
    ctx.textAlign = 'center';
    ctx.font = '600 28px "Playfair Display", Georgia, serif';
    ctx.fillText('AGRIMELA', cx, 110);
    ctx.font = 'italic 16px "Playfair Display", Georgia, serif';
    ctx.fillText('Italia', cx, 134);

    ctx.fillStyle = '#536027';
    ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('CONSERVA ARTIGIANALE', cx, 170);

    ctx.fillStyle = '#F7F3EA';
    ctx.font = '700 62px "Playfair Display", Georgia, serif';
    ctx.fillText(product.title, cx, 268);

    ctx.fillStyle = '#202612';
    ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Olive Verdi · Basilico · Pistacchio', cx, 365);

    ctx.fillStyle = '#5C6444';
    ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('300g  ·  PRODOTTO IN ITALIA', cx, 450);
  } else if (product.labelStyle === 'crimson' || product.labelStyle === 'midnight') {
    const isCrimson = product.labelStyle === 'crimson';
    ctx.strokeStyle = isCrimson ? 'rgba(249,244,236,0.24)' : 'rgba(247,243,234,0.22)';
    ctx.lineWidth = 2;
    // Continuous wrap-around horizontal border bands (no seam break at u=0/1)
    ctx.beginPath();
    ctx.moveTo(0, 26);
    ctx.lineTo(width, 26);
    ctx.moveTo(0, height - 26);
    ctx.lineTo(width, height - 26);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    for (const side of [-1, 1]) {
      const bx = cx + side * 340;
      ctx.beginPath();
      ctx.arc(bx, 256, 78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(bx, 256, 36, 62, side * 0.4, 0, Math.PI * 2);
      ctx.stroke();
    }

    drawCrest(
      ctx,
      cx,
      72,
      1.2,
      isCrimson ? '#F4B56A' : '#E29E56',
      isCrimson ? '#FFFFFF' : '#F8E3B8',
    );

    ctx.fillStyle = product.labelTextHex;
    ctx.textAlign = 'center';
    ctx.font = '600 28px "Playfair Display", Georgia, serif';
    ctx.fillText('AGRIMELA', cx, 122);
    ctx.font = 'italic 16px "Playfair Display", Georgia, serif';
    ctx.fillText('Italia', cx, 146);

    ctx.fillStyle = 'rgba(249, 244, 236, 0.8)';
    ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(product.italianSubtitle, cx, 206);

    ctx.fillStyle = product.labelTextHex;
    ctx.font = '700 66px "Playfair Display", Georgia, serif';
    ctx.fillText(product.title, cx, 286);

    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(cx - 110, 324);
    ctx.lineTo(cx + 110, 324);
    ctx.stroke();

    ctx.font = 'italic 23px "Playfair Display", Georgia, serif';
    ctx.fillText(product.taglineIt, cx, 366);

    ctx.fillStyle = 'rgba(249, 244, 236, 0.78)';
    ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('BIOLOGICHE  ·  300g', cx, 444);
  } else {
    const bandColor = product.labelBandHex || '#B84B27';
    ctx.fillStyle = bandColor;
    ctx.fillRect(0, 330, width, 182);

    ctx.fillStyle = 'rgba(184, 75, 39, 0.1)';
    ctx.beginPath();
    ctx.arc(cx - 320, 190, 95, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 320, 190, 95, 0, Math.PI * 2);
    ctx.fill();

    drawCrest(ctx, cx, 66, 1.15, '#D94126', '#E8A54B');

    ctx.fillStyle = product.labelTextHex;
    ctx.textAlign = 'center';
    ctx.font = '600 28px "Playfair Display", Georgia, serif';
    ctx.fillText('AGRIMELA', cx, 114);
    ctx.font = 'italic 16px "Playfair Display", Georgia, serif';
    ctx.fillText('Italia', cx, 138);

    ctx.fillStyle = bandColor;
    ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(product.italianSubtitle, cx, 194);

    ctx.fillStyle = product.labelTextHex;
    ctx.font = '700 58px "Playfair Display", Georgia, serif';
    ctx.fillText(product.title, cx, 268);

    ctx.fillStyle = '#F9F4EC';
    ctx.font = 'italic 23px "Playfair Display", Georgia, serif';
    ctx.fillText(product.taglineIt, cx, 392);
    ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('300g  ·  PICCOLI LOTTI ARTIGIANALI', cx, 452);
  }

  // Subtle heritage side notes on the rear-facing flanks of the 360° wrap
  const isDarkBg =
    product.labelStyle === 'crimson' || product.labelStyle === 'midnight';
  ctx.fillStyle = isDarkBg ? 'rgba(249,244,236,0.52)' : 'rgba(58,44,36,0.52)';
  ctx.textAlign = 'center';
  ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('AGRIMELA ITALIA · PICCOLI LOTTI', 220, 118);
  ctx.fillText('RACCOLTA A MANO · 100% NATURALE', width - 220, 118);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function buildAgrimelaJar(
  product: Product,
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  customJarModel?: CustomJarModel | null,
): BuiltJar {
  if (
    customJarModel &&
    (customJarModel.scope === 'all' || customJarModel.scope === product.id)
  ) {
    return buildCustomJarInstance(product, customJarModel, isSoftwareGl);
  }

  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  if (!cachedDefaultTemplate) {
    // Template finishes parsing asynchronously within ~15ms on first mount,
    // triggering subscribeDefaultJarReady -> swapJars seamlessly.
    const proxyGeo = new THREE.CylinderGeometry(0.88, 0.88, 2.93, 16);
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitProxy = new THREE.Mesh(proxyGeo, proxyMat);
    hitProxy.position.y = 0.065;
    hitProxy.layers.set(1);
    hitProxy.userData.productId = product.id;
    group.add(hitProxy);
    disposables.push(proxyGeo, proxyMat);
    return { group, hitProxy, disposables };
  }

  // Clone the normalized, pre-aligned attached 3D jar GLTF scene
  const clonedModel = cachedDefaultTemplate.alignedGroup.clone(true);

  const { map: preserveMap, bumpMap: preserveBump } = createPreserveTextures(
    product,
    maxAnisotropy,
  );
  const labelTex = createLabelTexture(product, maxAnisotropy);
  disposables.push(preserveMap, preserveBump, labelTex);

  // Amber glass sheen blended delicately with each Agrimela preserve's signature palette
  const amberGlassColor = new THREE.Color('#9E4A16').lerp(
    new THREE.Color(product.jarBodyColor),
    0.34,
  );

  // Inner fruit preserve core tucked neatly inside `Cylinder`'s local shell bounds
  const corePoints = [
    new THREE.Vector2(0.0, 0.572),
    new THREE.Vector2(0.172, 0.572),
    new THREE.Vector2(0.205, 0.6),
    new THREE.Vector2(0.21, 0.63),
    new THREE.Vector2(0.21, 1.105),
    new THREE.Vector2(0.194, 1.145),
    new THREE.Vector2(0.155, 1.175),
    new THREE.Vector2(0.0, 1.172),
  ];
  const coreGeo = new THREE.LatheGeometry(corePoints, 48);
  const coreMat = new THREE.MeshStandardMaterial({
    map: preserveMap,
    bumpMap: preserveBump,
    bumpScale: 0.014,
    roughness: 0.34,
    metalness: 0.04,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.position.set(
    cachedDefaultTemplate.bodyCenterLocal.x,
    0,
    cachedDefaultTemplate.bodyCenterLocal.z,
  );
  coreMesh.castShadow = !isSoftwareGl;
  coreMesh.receiveShadow = !isSoftwareGl;
  disposables.push(coreGeo, coreMat);

  let targetParentForCore: THREE.Object3D | null = null;

  clonedModel.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      const lowerName = (mesh.name || '').toLowerCase();

      if (lowerName === 'cylinder') {
        // Attached Amber Glass Jar Body (`Material.006`)
        targetParentForCore = mesh.parent;
        const glassMat = new THREE.MeshPhysicalMaterial({
          color: amberGlassColor,
          roughness: 0.07,
          metalness: 0.02,
          ior: 1.52,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          envMapIntensity: 1.75,
          transparent: true,
          opacity: isSoftwareGl ? 0.36 : 0.46,
          transmission: isSoftwareGl ? 0 : 0.62,
          thickness: 0.28,
          depthWrite: false,
        });
        mesh.material = glassMat;
        mesh.renderOrder = 2;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        disposables.push(glassMat);
      } else if (lowerName === 'cylinder001') {
        // Attached Black Cap / Lid (`Material.002`)
        const blackLidMat = new THREE.MeshPhysicalMaterial({
          color: 0x161618,
          metalness: 0.78,
          roughness: 0.24,
          clearcoat: 0.45,
          clearcoatRoughness: 0.18,
          envMapIntensity: 1.55,
        });
        mesh.material = blackLidMat;
        mesh.castShadow = !isSoftwareGl;
        mesh.receiveShadow = !isSoftwareGl;
        disposables.push(blackLidMat);
      } else if (lowerName === 'cylinder002') {
        // Attached Full-Wrap Cylindrical Label (`material24`)
        const labelMat = new THREE.MeshStandardMaterial({
          map: labelTex,
          roughness: 0.5,
          metalness: 0.03,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        mesh.material = labelMat;
        mesh.renderOrder = 3;
        mesh.castShadow = !isSoftwareGl;
        mesh.receiveShadow = !isSoftwareGl;
        disposables.push(labelMat);
      }
    }
  });

  if (targetParentForCore) {
    (targetParentForCore as THREE.Object3D).add(coreMesh);
  } else {
    clonedModel.add(coreMesh);
  }

  group.add(clonedModel);

  const proxyGeo = new THREE.CylinderGeometry(0.91, 0.91, 2.99, 16);
  const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitProxy = new THREE.Mesh(proxyGeo, proxyMat);
  hitProxy.position.y = 0.065;
  hitProxy.layers.set(1);
  hitProxy.userData.productId = product.id;
  group.add(hitProxy);
  disposables.push(proxyGeo, proxyMat);

  return { group, hitProxy, disposables };
}
