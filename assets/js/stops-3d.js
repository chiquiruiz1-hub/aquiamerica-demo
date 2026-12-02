/**
 * Aquí América — Escenario 3D Procedural para "Tu mudanza en 6 paradas"
 * Un único WebGLRenderer compartido que construye los 6 objetos por código con formas simples:
 *   0: Maleta (Elegir país)
 *   1: Casa (Vivienda)
 *   2: Maletín (Negocio e inversión)
 *   3: Llave (Trámites)
 *   4: Avión (Viaje)
 *   5: Sol (Llegada)
 * Pausa automática de requestAnimationFrame cuando sale de pantalla.
 */
import {
  ACESFilmicToneMapping,
  AmbientLight,
  BoxGeometry,
  CapsuleGeometry,
  Clock,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PointLight,
  QuadraticBezierCurve3,
  SRGBColorSpace,
  Scene,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  WebGLRenderer
} from './vendor/three.module.min.js';

function createRoundedBoxShape(w, h, r) {
  const s = new Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

function makeMaterials() {
  return {
    terracotta: new MeshStandardMaterial({ color: '#B24924', roughness: 0.48, metalness: 0.08 }),
    leatherDark: new MeshStandardMaterial({ color: '#5A2413', roughness: 0.62, metalness: 0.08 }),
    turquoise: new MeshStandardMaterial({ color: '#146E68', roughness: 0.42, metalness: 0.14 }),
    turquoiseGlow: new MeshStandardMaterial({
      color: '#42D8C7',
      emissive: '#1D8B80',
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.15
    }),
    gold: new MeshStandardMaterial({ color: '#E4B254', roughness: 0.28, metalness: 0.78 }),
    goldSun: new MeshStandardMaterial({
      color: '#F3C76A',
      emissive: '#C97B18',
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.4
    }),
    cream: new MeshStandardMaterial({ color: '#F7EFE1', roughness: 0.55, metalness: 0.05 }),
    windowWarm: new MeshStandardMaterial({
      color: '#FCE1A6',
      emissive: '#E5A33A',
      emissiveIntensity: 0.55,
      roughness: 0.2
    }),
    slate: new MeshStandardMaterial({ color: '#173A3E', roughness: 0.42, metalness: 0.28 })
  };
}

/* 0. Maleta (Elegir país) */
function buildSuitcase(m) {
  const g = new Group();

  const bodyShape = createRoundedBoxShape(1.9, 1.38, 0.18);
  const bodyGeo = new ExtrudeGeometry(bodyShape, {
    depth: 0.64,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.06,
    bevelSegments: 4
  });
  bodyGeo.center();
  g.add(new Mesh(bodyGeo, m.terracotta));

  // Twin leather travel straps
  [-0.52, 0.52].forEach((x) => {
    const strap = new Mesh(new BoxGeometry(0.14, 1.54, 0.8), m.leatherDark);
    strap.position.set(x, 0, 0);
    g.add(strap);

    const buckle = new Mesh(new BoxGeometry(0.19, 0.14, 0.84), m.gold);
    buckle.position.set(x, 0.22, 0);
    g.add(buckle);
  });

  // Top curved handle
  const handle = new Mesh(new TorusGeometry(0.28, 0.055, 12, 24, Math.PI), m.leatherDark);
  handle.position.set(0, 0.76, 0);
  g.add(handle);

  // Brass corner caps
  [[-0.92, 0.66], [0.92, 0.66], [-0.92, -0.66], [0.92, -0.66]].forEach(([x, y]) => {
    const cap = new Mesh(new SphereGeometry(0.11, 10, 10), m.gold);
    cap.position.set(x, y, 0.34);
    g.add(cap);
    const capB = cap.clone();
    capB.position.z = -0.34;
    g.add(capB);
  });

  // Cream travel tag hanging on handle
  const tag = new Mesh(new BoxGeometry(0.22, 0.32, 0.03), m.cream);
  tag.position.set(0.32, 0.82, 0.2);
  tag.rotation.z = -0.35;
  g.add(tag);

  // Subtle turquoise travel stamp badge on front
  const sticker = new Mesh(new CylinderGeometry(0.18, 0.18, 0.03, 20), m.turquoiseGlow);
  sticker.rotation.x = Math.PI / 2;
  sticker.position.set(0, -0.1, 0.41);
  g.add(sticker);

  g.rotation.y = -0.35;
  return g;
}

/* 1. Casa (Vivienda) */
function buildHouse(m) {
  const g = new Group();

  // Base plinth
  const base = new Mesh(new CylinderGeometry(1.45, 1.55, 0.16, 36), m.slate);
  base.position.y = -0.78;
  g.add(base);

  // Main warm stucco volume
  const walls = new Mesh(new BoxGeometry(1.56, 1.04, 1.24), m.cream);
  walls.position.y = -0.18;
  g.add(walls);

  // Pitched terracotta roof
  const roof = new Mesh(new ConeGeometry(1.26, 0.78, 4), m.terracotta);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.06, 1, 0.9);
  roof.position.y = 0.71;
  g.add(roof);

  // Chimney
  const chimney = new Mesh(new BoxGeometry(0.22, 0.48, 0.22), m.terracotta);
  chimney.position.set(0.42, 0.78, -0.2);
  g.add(chimney);

  // Turquoise doorway
  const door = new Mesh(new BoxGeometry(0.36, 0.62, 0.08), m.turquoise);
  door.position.set(0, -0.38, 0.62);
  g.add(door);

  const knob = new Mesh(new SphereGeometry(0.032, 10, 10), m.gold);
  knob.position.set(0.11, -0.38, 0.68);
  g.add(knob);

  // Warm illuminated windows
  [-0.46, 0.46].forEach((x) => {
    const win = new Mesh(new BoxGeometry(0.3, 0.3, 0.06), m.windowWarm);
    win.position.set(x, -0.12, 0.62);
    g.add(win);
  });

  // Side window
  const sideWin = new Mesh(new BoxGeometry(0.06, 0.32, 0.36), m.windowWarm);
  sideWin.position.set(0.78, -0.12, 0);
  g.add(sideWin);

  // Small decorative cypress/tree beside house
  const trunk = new Mesh(new CylinderGeometry(0.05, 0.07, 0.32, 8), m.leatherDark);
  trunk.position.set(1.05, -0.54, 0.28);
  g.add(trunk);
  const foliage = new Mesh(new ConeGeometry(0.22, 0.62, 12), m.turquoise);
  foliage.position.set(1.05, -0.16, 0.28);
  g.add(foliage);

  g.rotation.y = -0.45;
  return g;
}

/* 2. Maletín (Negocio e inversión) */
function buildBriefcase(m) {
  const g = new Group();

  const bodyShape = createRoundedBoxShape(1.96, 1.32, 0.14);
  const bodyGeo = new ExtrudeGeometry(bodyShape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 3
  });
  bodyGeo.center();
  g.add(new Mesh(bodyGeo, m.slate));

  // Flap seam line
  const seam = new Mesh(new BoxGeometry(2.02, 0.045, 0.54), m.gold);
  seam.position.set(0, 0.22, 0);
  g.add(seam);

  // Twin brushed-gold locks
  [-0.5, 0.5].forEach((x) => {
    const lock = new Mesh(new BoxGeometry(0.18, 0.22, 0.08), m.gold);
    lock.position.set(x, 0.18, 0.27);
    g.add(lock);
  });

  // Sculpted top handle
  const handle = new Mesh(new TorusGeometry(0.24, 0.048, 12, 24, Math.PI), m.gold);
  handle.position.set(0, 0.71, 0);
  g.add(handle);

  // Subtle ascending investment bars emerging behind briefcase
  const barHeights = [0.38, 0.62, 0.88];
  barHeights.forEach((h, idx) => {
    const bar = new Mesh(
      new BoxGeometry(0.18, h, 0.12),
      idx === 2 ? m.gold : m.turquoiseGlow
    );
    bar.position.set(-0.34 + idx * 0.34, -0.62 + h / 2 + 0.05, -0.42);
    g.add(bar);
  });

  g.rotation.y = 0.32;
  return g;
}

/* 3. Llave (Trámites, gestión y financiación) */
function buildKey(m) {
  const g = new Group();

  // Ornate circular key bow (ring)
  const bowOuter = new Mesh(new TorusGeometry(0.46, 0.095, 16, 36), m.gold);
  bowOuter.position.set(-0.78, 0, 0);
  g.add(bowOuter);

  const bowInner = new Mesh(new TorusGeometry(0.24, 0.04, 12, 24), m.turquoiseGlow);
  bowInner.position.set(-0.78, 0, 0);
  g.add(bowInner);

  // Collar rings
  [-0.28, -0.18].forEach((x) => {
    const collar = new Mesh(new CylinderGeometry(0.13, 0.13, 0.06, 18), m.gold);
    collar.rotation.z = Math.PI / 2;
    collar.position.set(x, 0, 0);
    g.add(collar);
  });

  // Key shaft
  const shaft = new Mesh(new CylinderGeometry(0.075, 0.075, 1.56, 18), m.gold);
  shaft.rotation.z = Math.PI / 2;
  shaft.position.set(0.45, 0, 0);
  g.add(shaft);

  // Rounded tip
  const tip = new Mesh(new SphereGeometry(0.085, 14, 14), m.gold);
  tip.position.set(1.22, 0, 0);
  g.add(tip);

  // Architectural key teeth (bit)
  const tooth1 = new Mesh(new BoxGeometry(0.18, 0.38, 0.09), m.gold);
  tooth1.position.set(0.95, -0.22, 0);
  g.add(tooth1);

  const tooth2 = new Mesh(new BoxGeometry(0.14, 0.26, 0.09), m.gold);
  tooth2.position.set(0.66, -0.16, 0);
  g.add(tooth2);

  g.rotation.z = 0.38;
  g.rotation.y = -0.25;
  return g;
}

/* 4. Avión (Viaje a medida) */
function buildPlane(m) {
  const g = new Group();
  const plane = new Group();

  // Fuselage
  const fuselage = new Mesh(new CapsuleGeometry(0.19, 1.42, 12, 24), m.cream);
  fuselage.rotation.z = Math.PI / 2;
  plane.add(fuselage);

  // Golden cockpit stripe
  const cockpit = new Mesh(new BoxGeometry(0.32, 0.1, 0.24), m.slate);
  cockpit.position.set(0.62, 0.09, 0);
  plane.add(cockpit);

  // Swept main wings
  const wingGeo = new BoxGeometry(0.46, 0.055, 2.08);
  const wings = new Mesh(wingGeo, m.cream);
  wings.position.set(0.05, -0.02, 0);
  plane.add(wings);

  // Golden wingtips
  [-1.04, 1.04].forEach((z) => {
    const tip = new Mesh(new BoxGeometry(0.34, 0.16, 0.05), m.gold);
    tip.position.set(-0.04, 0.05, z);
    plane.add(tip);
  });

  // Underwing turbines
  [-0.45, 0.45].forEach((z) => {
    const eng = new Mesh(new CylinderGeometry(0.08, 0.07, 0.34, 14), m.gold);
    eng.rotation.z = Math.PI / 2;
    eng.position.set(0.16, -0.13, z);
    plane.add(eng);
  });

  // Tail vertical fin
  const fin = new Mesh(new BoxGeometry(0.36, 0.46, 0.055), m.terracotta);
  fin.position.set(-0.68, 0.24, 0);
  fin.rotation.z = 0.3;
  plane.add(fin);

  // Tail horizontal stabilizers
  const stab = new Mesh(new BoxGeometry(0.24, 0.045, 0.78), m.cream);
  stab.position.set(-0.72, 0.04, 0);
  plane.add(stab);

  plane.rotation.z = 0.24;
  plane.rotation.x = 0.16;
  plane.position.y = 0.18;
  g.add(plane);

  // Subtle curved turquoise flight arc beneath the airliner
  const trailCurve = new QuadraticBezierCurve3(
    new Vector3(-1.35, -0.65, 0.35),
    new Vector3(-0.15, -0.15, 0),
    new Vector3(1.15, 0.12, -0.25)
  );
  const trail = new Mesh(new TubeGeometry(trailCurve, 32, 0.028, 8, false), m.turquoiseGlow);
  g.add(trail);

  g.rotation.y = -0.38;
  return g;
}

/* 5. Sol (Llegada) */
function buildSun(m) {
  const g = new Group();

  const core = new Mesh(new IcosahedronGeometry(0.62, 1), m.goldSun);
  g.add(core);

  // 12 sculpted golden rays around the core
  const rayGeo = new ConeGeometry(0.11, 0.44, 6);
  const rayCount = 12;
  for (let i = 0; i < rayCount; i++) {
    const angle = (i / rayCount) * Math.PI * 2;
    const ray = new Mesh(rayGeo, m.gold);
    ray.position.set(Math.cos(angle) * 0.94, Math.sin(angle) * 0.94, 0);
    ray.rotation.z = angle - Math.PI / 2;
    g.add(ray);
  }

  // Inclined turquoise horizon ring
  const horizon = new Mesh(new TorusGeometry(1.26, 0.032, 12, 48), m.turquoiseGlow);
  horizon.rotation.x = Math.PI / 2.6;
  horizon.rotation.y = 0.25;
  g.add(horizon);

  return g;
}

export function mountStopsShowcase(container) {
  const scene = new Scene();
  const width = container.clientWidth || 380;
  const height = container.clientHeight || 380;

  const camera = new PerspectiveCamera(36, width / height, 0.1, 50);
  camera.position.set(0, 0.35, 5.15);
  camera.lookAt(0, 0, 0);

  const renderer = new WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setClearColor(0x000000, 0);

  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('tabindex', '-1');
  container.appendChild(canvas);

  // Studio warm-gold + cool-turquoise lighting
  scene.add(new AmbientLight('#FFF3DC', 0.85));
  scene.add(new HemisphereLight('#FCE6B8', '#0D3338', 0.9));

  const keyLight = new DirectionalLight('#FFE7B8', 2.2);
  keyLight.position.set(4, 5, 5);
  scene.add(keyLight);

  const fillLight = new PointLight('#42D8C7', 2.4, 14);
  fillLight.position.set(-4, -1.5, 3.5);
  scene.add(fillLight);

  const rimLight = new PointLight('#E4B254', 1.8, 12);
  rimLight.position.set(0, 3.5, -4);
  scene.add(rimLight);

  const materials = makeMaterials();
  const models = [
    buildSuitcase(materials),
    buildHouse(materials),
    buildBriefcase(materials),
    buildKey(materials),
    buildPlane(materials),
    buildSun(materials)
  ];

  const stageGroup = new Group();
  scene.add(stageGroup);

  models.forEach((model, idx) => {
    model.visible = idx === 0;
    model.scale.setScalar(idx === 0 ? 1 : 0.01);
    stageGroup.add(model);
  });

  let activeIndex = 0;
  let targetIndex = 0;
  const scales = models.map((_, idx) => (idx === 0 ? 1 : 0));

  function setStop(index) {
    targetIndex = Math.max(0, Math.min(models.length - 1, index));
    activeIndex = targetIndex;
  }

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

    for (let i = 0; i < models.length; i++) {
      const targetScale = i === targetIndex ? 1 : 0;
      scales[i] += (targetScale - scales[i]) * Math.min(1, dt * 7.5);
      const s = scales[i];
      const model = models[i];
      if (s < 0.02) {
        model.visible = false;
      } else {
        model.visible = true;
        model.scale.setScalar(s);
        model.position.y = Math.sin(t * 1.65 + i) * 0.09;
        model.rotation.y += dt * (i === 5 ? 0.55 : 0.42);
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
    { rootMargin: '140px 0px' }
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

  renderer.render(scene, camera);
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
      renderer.dispose();
    }
  };
}
