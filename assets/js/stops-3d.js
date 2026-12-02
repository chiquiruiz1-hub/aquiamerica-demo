/**
 * Aquí América — Escenario 3D de Estudio para "Tu mudanza en 6 paradas"
 * Carga diferida de 6 modelos GLB optimizados (meshopt + WebP CC0) en assets/models/:
 *   0: maleta.glb   (Elegir país — Poly Haven CC0)
 *   1: casa.glb     (Vivienda — Blender 5.3 PBR)
 *   2: maletin.glb  (Negocio e inversión — Blender 5.3 PBR)
 *   3: llave.glb    (Trámites — Blender 5.3 PBR)
 *   4: avion.glb    (Viaje — Blender 5.3 PBR)
 *   5: sol.glb      (Llegada — Blender 5.3 PBR)
 * Iluminación cinematográfica: ACESFilmic, sRGB, RoomEnvironment PBR, luz principal cálida
 * con sombra suave, contorno dorado/turquesa, sombra de contacto, reacción al ratón y pausa
 * automática de requestAnimationFrame cuando la sección no es visible.
 */
import {
  ACESFilmicToneMapping,
  AmbientLight,
  Box3,
  CanvasTexture,
  Clock,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PCFSoftShadowMap,
  PMREMGenerator,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  SRGBColorSpace,
  Scene,
  ShadowMaterial,
  Vector3,
  WebGLRenderer
} from './vendor/three.module.min.js';
import {
  GLTFLoader,
  MeshoptDecoder,
  RoomEnvironment
} from './vendor/three-addons.min.js';

const STOP_SPECS = [
  {
    url: '/assets/models/maleta.glb',
    scale: 2.18,
    baseRotX: 0.14,
    baseRotY: -0.45,
    baseRotZ: 0.0,
    yOffset: -0.02,
    spinSpeed: 0.24
  },
  {
    url: '/assets/models/casa.glb',
    scale: 2.02,
    baseRotX: 0.18,
    baseRotY: -0.58,
    baseRotZ: 0.0,
    yOffset: -0.05,
    spinSpeed: 0.22
  },
  {
    url: '/assets/models/maletin.glb',
    scale: 2.12,
    baseRotX: 0.10,
    baseRotY: 0.38,
    baseRotZ: 0.0,
    yOffset: -0.04,
    spinSpeed: 0.24
  },
  {
    url: '/assets/models/llave.glb',
    scale: 2.22,
    baseRotX: 0.12,
    baseRotY: -0.25,
    baseRotZ: 0.0,
    yOffset: 0.02,
    spinSpeed: 0.28
  },
  {
    url: '/assets/models/avion.glb',
    scale: 2.38,
    baseRotX: 0.14,
    baseRotY: -0.62,
    baseRotZ: 0.0,
    yOffset: 0.04,
    spinSpeed: 0.26
  },
  {
    url: '/assets/models/sol.glb',
    scale: 2.22,
    baseRotX: 0.06,
    baseRotY: -0.18,
    baseRotZ: 0.0,
    yOffset: 0.02,
    spinSpeed: 0.30
  }
];

function createContactShadowTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.04, size / 2, size / 2, size * 0.48);
  grad.addColorStop(0, 'rgba(2, 10, 12, 0.58)');
  grad.addColorStop(0.42, 'rgba(3, 14, 17, 0.30)');
  grad.addColorStop(0.75, 'rgba(4, 18, 21, 0.08)');
  grad.addColorStop(1, 'rgba(4, 18, 21, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

export function mountStopsShowcase(container, options = {}) {
  const isLite = Boolean(options.lite);
  const scene = new Scene();
  const width = container.clientWidth || 420;
  const height = container.clientHeight || 420;

  const camera = new PerspectiveCamera(33, width / height, 0.1, 40);
  camera.position.set(0, 0.48, 5.25);
  camera.lookAt(0, -0.04, 0);

  const renderer = new WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: isLite ? 'low-power' : 'high-performance'
  });
  renderer.setPixelRatio(isLite ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.setClearColor(0x000000, 0);

  if (!isLite) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFSoftShadowMap;
  }

  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('tabindex', '-1');
  container.appendChild(canvas);

  // Studio PBR reflection environment (RoomEnvironment, zero external HDRI file needed)
  const pmrem = new PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  if ('environmentIntensity' in scene) {
    scene.environmentIntensity = 0.85;
  }

  // Cinematic 3-point studio lighting: warm key + golden rim + turquoise accent
  scene.add(new AmbientLight('#FFF6E6', 0.35));
  scene.add(new HemisphereLight('#FFEAC2', '#0B2B30', 0.65));

  const keyLight = new DirectionalLight('#FFE6BA', 2.45);
  keyLight.position.set(3.8, 5.4, 4.4);
  if (!isLite) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    const d = 2.6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.radius = 4;
  }
  scene.add(keyLight);

  // Warm golden back-rim light
  const goldRim = new PointLight('#F2BE5A', 3.4, 14, 1.5);
  goldRim.position.set(-3.2, 2.8, -3.2);
  scene.add(goldRim);

  // Cool turquoise accent contour light
  const tealRim = new PointLight('#3CE0CE', 3.0, 14, 1.5);
  tealRim.position.set(3.4, -0.6, -2.6);
  scene.add(tealRim);

  // Grounded soft contact shadow disc + directional shadow receiver plane
  const shadowY = -1.24;
  const contactTex = createContactShadowTexture();
  const contactShadow = new Mesh(
    new PlaneGeometry(2.85, 2.85),
    new MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.92
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = shadowY;
  scene.add(contactShadow);

  if (!isLite) {
    const shadowCatcher = new Mesh(
      new PlaneGeometry(5.5, 5.5),
      new ShadowMaterial({ opacity: 0.28 })
    );
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = shadowY + 0.005;
    shadowCatcher.receiveShadow = true;
    scene.add(shadowCatcher);
  }

  // Stage & GLB lazy loader with MeshoptDecoder
  const stageRoot = new Group();
  scene.add(stageRoot);

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);

  const slots = STOP_SPECS.map(() => ({
    wrapper: new Group(),
    inner: null,
    loaded: false,
    loading: false,
    scale: 0,
    extraSpin: 0
  }));

  slots.forEach((slot) => {
    slot.wrapper.visible = false;
    stageRoot.add(slot.wrapper);
  });

  let activeIndex = 0;
  let hasNotifiedReady = false;
  const onFirstModelReady = typeof options.onReady === 'function' ? options.onReady : null;

  function loadModel(index) {
    if (index < 0 || index >= STOP_SPECS.length) return;
    const slot = slots[index];
    if (slot.loaded || slot.loading) return;
    slot.loading = true;

    const spec = STOP_SPECS[index];
    loader.load(
      spec.url,
      (gltf) => {
        if (isDisposed) return;
        const model = gltf.scene;

        // Normalize model bounding box so every object fills the studio stage consistently
        const box = new Box3().setFromObject(model);
        const size = new Vector3();
        const center = new Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const normScale = spec.scale / maxDim;
        model.scale.setScalar(normScale);
        model.position.set(
          -center.x * normScale,
          -center.y * normScale + spec.yOffset,
          -center.z * normScale
        );

        model.traverse((child) => {
          if (child.isMesh) {
            if (!isLite) {
              child.castShadow = true;
              child.receiveShadow = true;
            }
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            mats.forEach((mat) => {
              if (mat && 'envMapIntensity' in mat) {
                mat.envMapIntensity = 1.25;
              }
            });
          }
        });

        const pivot = new Group();
        pivot.rotation.set(spec.baseRotX, spec.baseRotY, spec.baseRotZ);
        pivot.add(model);

        slot.inner = pivot;
        slot.wrapper.add(pivot);
        slot.loaded = true;
        slot.loading = false;
        slot.scale = index === activeIndex ? 0.01 : 0;
        slot.extraSpin = index === activeIndex ? -0.9 : 0;

        if (!hasNotifiedReady && index === activeIndex) {
          hasNotifiedReady = true;
          if (onFirstModelReady) onFirstModelReady();
        }
      },
      undefined,
      () => {
        slot.loading = false;
      }
    );
  }

  function preloadNeighbors(idx) {
    if (idx + 1 < STOP_SPECS.length) loadModel(idx + 1);
    if (idx - 1 >= 0) loadModel(idx - 1);
  }

  function setStop(index) {
    const safeIdx = Math.max(0, Math.min(STOP_SPECS.length - 1, index));
    if (safeIdx !== activeIndex) {
      // Trigger subtle rotational entrance flourish on the incoming model
      slots[safeIdx].extraSpin = -0.85;
    }
    activeIndex = safeIdx;
    loadModel(safeIdx);
    window.setTimeout(() => preloadNeighbors(safeIdx), 250);
  }

  // Smooth mouse parallax reaction on fine-pointer devices
  let pointerX = 0;
  let pointerY = 0;
  let smoothPointerX = 0;
  let smoothPointerY = 0;

  const listenTarget = container.closest('.stops-3d-card') || container;
  const onPointerMove = (e) => {
    const rect = listenTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerX = MathUtils.clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    pointerY = MathUtils.clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
  };
  const onPointerLeave = () => {
    pointerX = 0;
    pointerY = 0;
  };
  listenTarget.addEventListener('pointermove', onPointerMove, { passive: true });
  listenTarget.addEventListener('pointerleave', onPointerLeave, { passive: true });

  // Animation loop with strict pause offscreen / tab hidden
  const clock = new Clock();
  let rafId = 0;
  let isVisible = true;
  let isDisposed = false;

  function renderFrame() {
    if (isDisposed || !isVisible) {
      rafId = 0;
      return;
    }

    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    // Damped mouse reaction
    smoothPointerX += (pointerX - smoothPointerX) * Math.min(1, dt * 5.2);
    smoothPointerY += (pointerY - smoothPointerY) * Math.min(1, dt * 5.2);
    stageRoot.rotation.y = smoothPointerX * 0.34;
    stageRoot.rotation.x = smoothPointerY * 0.16;

    // Gentle floating bob + turntable + elegant transition between stops
    const bob = Math.sin(t * 1.55) * 0.075;
    contactShadow.scale.setScalar(1 - bob * 0.65);

    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      if (!slot.loaded) continue;

      const isActive = i === activeIndex;
      const targetScale = isActive ? 1 : 0;
      const lerpRate = isActive ? 6.8 : 9.0;
      slot.scale += (targetScale - slot.scale) * Math.min(1, dt * lerpRate);
      slot.extraSpin += (0 - slot.extraSpin) * Math.min(1, dt * 5.2);

      if (slot.scale < 0.015) {
        slot.wrapper.visible = false;
      } else {
        slot.wrapper.visible = true;
        slot.wrapper.scale.setScalar(slot.scale);
        slot.wrapper.position.y = bob + (1 - slot.scale) * -0.22;
        if (slot.inner) {
          slot.inner.rotation.y += dt * STOP_SPECS[i].spinSpeed;
        }
        slot.wrapper.rotation.y = slot.extraSpin;
      }
    }

    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(renderFrame);
  }

  function start() {
    if (isDisposed || rafId) return;
    isVisible = true;
    clock.getDelta();
    rafId = window.requestAnimationFrame(renderFrame);
  }

  function pause() {
    isVisible = false;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  const resizeObserver = new ResizeObserver(() => {
    if (isDisposed) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w > 0 && h > 0) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
  });
  resizeObserver.observe(container);

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      if (!entry) return;
      if (entry.isIntersecting && !document.hidden) {
        start();
      } else {
        pause();
      }
    },
    { rootMargin: '160px 0px' }
  );
  intersectionObserver.observe(container);

  const onVisibility = () => {
    if (document.hidden) {
      pause();
    } else {
      start();
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  // Begin loading active stop immediately
  loadModel(0);
  window.setTimeout(() => preloadNeighbors(0), 350);
  start();

  return {
    setStop,
    pause,
    start,
    getActiveIndex: () => activeIndex,
    dispose() {
      isDisposed = true;
      pause();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      listenTarget.removeEventListener('pointermove', onPointerMove);
      listenTarget.removeEventListener('pointerleave', onPointerLeave);
      envTex.dispose();
      pmrem.dispose();
      contactTex.dispose();
      renderer.dispose();
    }
  };
}
