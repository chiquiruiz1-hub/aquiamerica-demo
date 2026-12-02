/**
 * Aquí América — Globo 3D Procedural (Three.js local)
 * - Puntos de tierra densos generados por código con gradiente dorado→turquesa y shader circular suave
 * - Doble halo atmosférico Fresnel (borde frontal luminoso + aura exterior suave sin cortes)
 * - Arco de luz dorado→turquesa con estela luminosa de 16 partículas desde España a 10 países de LATAM
 * - Pausa estricta de requestAnimationFrame cuando no es visible
 */
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BackSide,
  BufferGeometry,
  Clock,
  Color,
  Float32BufferAttribute,
  FrontSide,
  Group,
  Line,
  LineBasicMaterial,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  QuadraticBezierCurve3,
  RingGeometry,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  WebGLRenderer
} from './vendor/three.module.min.js';

export const SPAIN = { name: 'España', city: 'Madrid', lat: 40.42, lon: -3.70 };

export const DESTINATIONS = [
  { id: 'mexico', name: 'México', lat: 19.43, lon: -99.13 },
  { id: 'colombia', name: 'Colombia', lat: 4.71, lon: -74.07 },
  { id: 'peru', name: 'Perú', lat: -12.05, lon: -77.04 },
  { id: 'chile', name: 'Chile', lat: -33.45, lon: -70.67 },
  { id: 'argentina', name: 'Argentina', lat: -34.60, lon: -58.38 },
  { id: 'republica-dominicana', name: 'República Dominicana', lat: 18.49, lon: -69.93 },
  { id: 'costa-rica', name: 'Costa Rica', lat: 9.93, lon: -84.09 },
  { id: 'panama', name: 'Panamá', lat: 8.98, lon: -79.52 },
  { id: 'ecuador', name: 'Ecuador', lat: -0.18, lon: -78.47 },
  { id: 'uruguay', name: 'Uruguay', lat: -34.90, lon: -56.16 }
];

const LAND_POLYGONS = [
  // Iberian Peninsula & Western/Central Europe
  [[-9.5,37],[-9,43],[-1.5,43.5],[3,42.5],[6,43.5],[9,44],[14,45.5],[18,40],[24,38],[28,41],[30,47],[24,54],[18,55],[10,56],[8,54],[4,52],[-4,48],[-2,43.5],[-6,36.5]],
  // UK & Ireland
  [[-10,51.5],[-6,55],[-2,58.5],[1.8,52.5],[-5,50]],
  // Scandinavia
  [[5,59],[10,64],[18,69],[28,70],[30,61],[20,60],[12,56],[8,58]],
  // Eastern Europe & Asia (simplified)
  [[30,47],[42,41],[50,40],[62,36],[72,22],[80,8],[92,22],[102,10],[108,20],[120,24],[124,38],[135,44],[142,54],[165,64],[120,72],[60,70],[32,66]],
  // Africa
  [[-17,15],[-13,28],[-6,35.8],[10,37],[25,32],[33,31],[43,12],[51,11],[41,-2],[40,-16],[33,-26],[20,-35],[15,-28],[12,-15],[9,4],[2,6],[-8,5],[-16,11]],
  // Madagascar
  [[44,-25],[47,-13],[50,-15],[48,-24]],
  // Greenland
  [[-52,60],[-42,60],[-20,72],[-25,82],[-55,81],[-68,76],[-55,66]],
  // North America & Mexico
  [[-166,65],[-140,70],[-95,68],[-78,62],[-55,52],[-66,44],[-75,35],[-81,25],[-83,30],[-90,29],[-97,26],[-96,19],[-87,21],[-88,16],[-92,15],[-105,20],[-112,24],[-117,32],[-124,42],[-130,54],[-152,60]],
  // Central America
  [[-92,15.5],[-88,16],[-83.5,15],[-83,10],[-78,8.5],[-77.5,7.5],[-82,8.2],[-85.5,10.5],[-88,13],[-92,14.5]],
  // Caribbean (Cuba, Hispaniola, Puerto Rico)
  [[-85,22],[-79,23],[-74,20.2],[-77,19.8],[-82,21.5]],
  [[-74.5,19.8],[-68.3,18.7],[-68.5,17.8],[-72,18],[-74.2,18.5]],
  // South America
  [[-78,9],[-75.5,11],[-71.5,12],[-67,10.6],[-61.5,10],[-52,5],[-49,0],[-41,-2.8],[-35,-6],[-34.8,-9],[-39,-15],[-41,-22.8],[-48.5,-26],[-53.5,-34],[-58,-38.5],[-65,-43],[-68,-52],[-67,-55],[-73.5,-54],[-75.5,-46],[-73,-37],[-71.5,-30],[-70.5,-18.5],[-77.5,-12],[-81.3,-4.8],[-80,-1],[-78,2],[-78,7]],
  // Australia
  [[114,-22],[130,-12],[142,-11],[153,-26],[150,-37],[138,-35],[128,-32],[115,-34],[113,-26]]
];

function pointInPolygon(lon, lat, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect = (yi > lat) !== (yj > lat) &&
      lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function isLand(lon, lat) {
  for (let i = 0; i < LAND_POLYGONS.length; i++) {
    if (pointInPolygon(lon, lat, LAND_POLYGONS[i])) return true;
  }
  return false;
}

function latLonToVector3(lat, lon, radius) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new Vector3(x, y, z);
}

function targetAnglesFor(lat, lon) {
  const ry = MathUtils.degToRad(-lon - 90);
  const rx = MathUtils.degToRad(MathUtils.clamp(lat * 0.56, -28, 28));
  return { rx, ry };
}

export function mountAtlanticGlobe(container, options = {}) {
  const isLite = Boolean(options.lite);
  const RADIUS = 2.04;

  const scene = new Scene();
  const width = container.clientWidth || 480;
  const height = container.clientHeight || 480;

  const camera = new PerspectiveCamera(38, width / height, 0.1, 100);
  camera.position.set(0, 0.12, 7.35);

  const renderer = new WebGLRenderer({
    antialias: !isLite,
    alpha: true,
    powerPreference: isLite ? 'low-power' : 'high-performance'
  });
  const dpr = isLite ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setClearColor(0x000000, 0);

  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('tabindex', '-1');
  container.appendChild(canvas);

  const globeRoot = new Group();
  scene.add(globeRoot);

  // 1. Deep nocturnal ocean sphere with built-in Fresnel atmospheric limb shading
  const oceanGeo = new SphereGeometry(RADIUS * 0.992, isLite ? 36 : 64, isLite ? 28 : 48);
  const oceanMat = new ShaderMaterial({
    uniforms: {
      uDeep: { value: new Color('#051216') },
      uMid: { value: new Color('#0B272D') },
      uRimTeal: { value: new Color('#36CEBE') },
      uRimGold: { value: new Color('#E8B85C') }
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uDeep;
      uniform vec3 uMid;
      uniform vec3 uRimTeal;
      uniform vec3 uRimGold;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        float ndotv = max(dot(vNormal, vViewDir), 0.0);
        vec3 base = mix(uDeep, uMid, pow(ndotv, 0.75) * 0.85);
        float fresnel = pow(1.0 - ndotv, 3.4);
        vec3 rimCol = mix(uRimTeal, uRimGold, smoothstep(-0.35, 0.75, vNormal.y + vNormal.x * 0.45));
        vec3 col = base + rimCol * fresnel * 0.72;
        gl_FragColor = vec4(col, 0.98);
      }
    `,
    side: FrontSide,
    transparent: true
  });
  globeRoot.add(new Mesh(oceanGeo, oceanMat));

  // 2. Outer soft Gaussian Fresnel atmosphere halo (zero hard crescent edges)
  if (!isLite) {
    const atmoGeo = new SphereGeometry(RADIUS * 1.18, 56, 42);
    const atmoMat = new ShaderMaterial({
      uniforms: {
        uTeal: { value: new Color('#34CEBE') },
        uGold: { value: new Color('#E8B85A') }
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uTeal;
        uniform vec3 uGold;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float rim = clamp(dot(-vNormal, vViewDir), 0.0, 1.0);
          float aura = pow(1.0 - rim, 2.8) * smoothstep(0.0, 0.48, rim);
          vec3 col = mix(uTeal, uGold, smoothstep(-0.4, 0.65, vNormal.y + vNormal.x * 0.35));
          gl_FragColor = vec4(col, aura * 0.82);
        }
      `,
      side: BackSide,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false
    });
    globeRoot.add(new Mesh(atmoGeo, atmoMat));
  }

  // 3. Faint latitude/longitude cartographic graticule
  const ringMat = new LineBasicMaterial({
    color: new Color('#2D7470'),
    transparent: true,
    opacity: 0.2
  });
  [-45, -20, 0, 20, 45].forEach((latDeg) => {
    const latRad = MathUtils.degToRad(latDeg);
    const r = Math.cos(latRad) * (RADIUS * 1.002);
    const y = Math.sin(latRad) * (RADIUS * 1.002);
    const pts = [];
    const segs = isLite ? 48 : 80;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push(new Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    globeRoot.add(new Line(new BufferGeometry().setFromPoints(pts), ringMat));
  });

  // 4. High-density procedural Fibonacci land dots with warm gold -> turquoise gradient shader
  const totalSamples = isLite ? 2800 : 12500;
  const positions = [];
  const colors = [];
  const sizes = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const cSpainGold = new Color('#FCE096');
  const cWarmGold = new Color('#E5B65E');
  const cOchre = new Color('#B98944');
  const cTurquoise = new Color('#44DCCB');

  for (let i = 0; i < totalSamples; i++) {
    const y = 1 - (i / (totalSamples - 1)) * 2;
    const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    const x = Math.cos(theta) * radiusAtY;
    const z = Math.sin(theta) * radiusAtY;

    const lat = Math.asin(y) * (180 / Math.PI);
    const lon = Math.atan2(z, -x) * (180 / Math.PI) - 180;
    const normLon = ((lon + 540) % 360) - 180;

    if (isLand(normLon, lat)) {
      const p = latLonToVector3(lat, normLon, RADIUS * 1.007);
      positions.push(p.x, p.y, p.z);

      const isSpainArea = lat > 35 && lat < 44.5 && normLon > -10 && normLon < 4.5;
      const isLatamArea = lat < 32 && lat > -56 && normLon < -34 && normLon > -118;

      let col;
      let ptSize = 1.0;
      if (isSpainArea) {
        col = cSpainGold;
        ptSize = 1.35;
      } else if (isLatamArea) {
        // Warm-gold to luminous-turquoise north-to-south & coast gradient across LATAM
        const gradT = MathUtils.clamp((32 - lat) / 88, 0, 1);
        col = cWarmGold.clone().lerp(cTurquoise, 0.22 + gradT * 0.56);
        ptSize = 1.15;
      } else {
        col = cOchre;
        ptSize = 0.85;
      }
      colors.push(col.r, col.g, col.b);
      sizes.push(ptSize);
    }
  }

  const landGeo = new BufferGeometry();
  landGeo.setAttribute('position', new Float32BufferAttribute(positions, 3));
  landGeo.setAttribute('aColor', new Float32BufferAttribute(colors, 3));
  landGeo.setAttribute('aSize', new Float32BufferAttribute(sizes, 1));

  const landMat = new ShaderMaterial({
    uniforms: {
      uBaseSize: { value: (isLite ? 4.4 : 3.4) * dpr }
    },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      uniform float uBaseSize;
      varying vec3 vColor;
      varying float vFade;
      void main() {
        vColor = aColor;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * normalize(position));
        vec3 viewDir = normalize(-mvPos.xyz);
        vFade = smoothstep(-0.18, 0.45, dot(n, viewDir));
        gl_PointSize = uBaseSize * aSize * (6.2 / max(-mvPos.z, 1.0));
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vFade;
      void main() {
        float dist = length(gl_PointCoord - vec2(0.5));
        if (dist > 0.5) discard;
        float alpha = smoothstep(0.5, 0.12, dist) * (0.28 + 0.72 * vFade);
        gl_FragColor = vec4(vColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false
  });
  globeRoot.add(new Points(landGeo, landMat));

  // 5. Origin Beacon (Spain)
  const spainPos = latLonToVector3(SPAIN.lat, SPAIN.lon, RADIUS * 1.016);
  const spainPin = new Mesh(
    new SphereGeometry(0.056, 16, 16),
    new MeshBasicMaterial({ color: new Color('#FCE094') })
  );
  spainPin.position.copy(spainPos);
  globeRoot.add(spainPin);

  const spainHalo = new Mesh(
    new RingGeometry(0.075, 0.12, 32),
    new MeshBasicMaterial({
      color: new Color('#E8B654'),
      side: 2,
      transparent: true,
      opacity: 0.85
    })
  );
  spainHalo.position.copy(spainPos.clone().multiplyScalar(1.005));
  spainHalo.lookAt(spainPos.clone().multiplyScalar(2));
  globeRoot.add(spainHalo);

  // 6. Destination pins & subtle Atlantic network arcs
  const pinMeshes = [];
  const arcCurves = [];
  const passiveArcMat = new LineBasicMaterial({
    color: new Color('#E4B254'),
    transparent: true,
    opacity: 0.17
  });

  DESTINATIONS.forEach((dest) => {
    const destPos = latLonToVector3(dest.lat, dest.lon, RADIUS * 1.016);
    const pin = new Mesh(
      new SphereGeometry(0.04, 14, 14),
      new MeshBasicMaterial({ color: new Color('#42D8C7') })
    );
    pin.position.copy(destPos);
    globeRoot.add(pin);
    pinMeshes.push(pin);

    const dist = spainPos.distanceTo(destPos);
    const mid = spainPos.clone().add(destPos).multiplyScalar(0.5);
    mid.normalize().multiplyScalar(RADIUS + Math.min(1.12, dist * 0.34));
    const curve = new QuadraticBezierCurve3(spainPos, mid, destPos);
    arcCurves.push(curve);

    globeRoot.add(new Line(new BufferGeometry().setFromPoints(curve.getPoints(40)), passiveArcMat));
  });

  // 7. Active gradient light arc + luminous 16-particle trailing comet tail (estela)
  let activeArcMesh = null;
  let activeIndex = 0;
  let arcProgress = 0;

  const activeArcMat = new ShaderMaterial({
    uniforms: {
      uStart: { value: new Color('#FCE090') },
      uEnd: { value: new Color('#42E0CE') },
      uHead: { value: 0.0 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uStart;
      uniform vec3 uEnd;
      uniform float uHead;
      varying vec2 vUv;
      void main() {
        vec3 baseCol = mix(uStart, uEnd, vUv.x);
        float d = uHead - vUv.x;
        float wrapD = d < 0.0 ? d + 1.0 : d;
        float trailBoost = smoothstep(0.26, 0.0, wrapD);
        vec3 col = mix(baseCol, vec3(1.0, 0.98, 0.90), trailBoost * 0.72);
        float alpha = 0.42 + trailBoost * 0.58;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false
  });

  // Multi-particle glowing comet tail (estela)
  const TRAIL_COUNT = isLite ? 8 : 16;
  const trailPositions = new Float32Array(TRAIL_COUNT * 3);
  const trailScales = new Float32Array(TRAIL_COUNT);
  const trailAlphas = new Float32Array(TRAIL_COUNT);
  for (let i = 0; i < TRAIL_COUNT; i++) {
    const frac = 1 - i / TRAIL_COUNT;
    trailScales[i] = 0.45 + Math.pow(frac, 1.6) * 1.35;
    trailAlphas[i] = Math.pow(frac, 2.0);
  }
  const trailGeo = new BufferGeometry();
  trailGeo.setAttribute('position', new Float32BufferAttribute(trailPositions, 3));
  trailGeo.setAttribute('aScale', new Float32BufferAttribute(trailScales, 1));
  trailGeo.setAttribute('aAlpha', new Float32BufferAttribute(trailAlphas, 1));

  const trailMat = new ShaderMaterial({
    uniforms: {
      uPointSize: { value: 14.0 * dpr },
      uHeadColor: { value: new Color('#FFFFFF') },
      uTailColor: { value: new Color('#F4C462') }
    },
    vertexShader: `
      attribute float aScale;
      attribute float aAlpha;
      uniform float uPointSize;
      varying float vAlpha;
      void main() {
        vAlpha = aAlpha;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = uPointSize * aScale * (5.6 / max(-mvPos.z, 1.0));
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uHeadColor;
      uniform vec3 uTailColor;
      varying float vAlpha;
      void main() {
        float dist = length(gl_PointCoord - vec2(0.5));
        if (dist > 0.5) discard;
        float glow = pow(1.0 - dist * 2.0, 2.2);
        vec3 col = mix(uTailColor, uHeadColor, vAlpha);
        gl_FragColor = vec4(col, glow * vAlpha);
      }
    `,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false
  });
  const trailPoints = new Points(trailGeo, trailMat);
  globeRoot.add(trailPoints);

  const landingRing = new Mesh(
    new RingGeometry(0.06, 0.11, 32),
    new MeshBasicMaterial({
      color: new Color('#42E0CE'),
      side: 2,
      transparent: true,
      opacity: 0.9
    })
  );
  globeRoot.add(landingRing);

  const initialFocus = targetAnglesFor(22, -48);
  let targetRx = initialFocus.rx;
  let targetRy = initialFocus.ry;
  globeRoot.rotation.x = targetRx;
  globeRoot.rotation.y = targetRy;

  function setDestination(index) {
    const safeIdx = Math.max(0, Math.min(DESTINATIONS.length - 1, index));
    activeIndex = safeIdx;
    arcProgress = 0;

    if (activeArcMesh) {
      globeRoot.remove(activeArcMesh);
      activeArcMesh.geometry.dispose();
    }

    const curve = arcCurves[safeIdx];
    const tubeGeo = new TubeGeometry(curve, isLite ? 36 : 64, 0.02, 8, false);
    activeArcMesh = new Mesh(tubeGeo, activeArcMat);
    globeRoot.add(activeArcMesh);

    const dest = DESTINATIONS[safeIdx];
    const destPos = latLonToVector3(dest.lat, dest.lon, RADIUS * 1.02);
    landingRing.position.copy(destPos);
    landingRing.lookAt(destPos.clone().multiplyScalar(2));

    pinMeshes.forEach((pin, idx) => {
      const isAct = idx === safeIdx;
      pin.scale.setScalar(isAct ? 1.65 : 0.92);
      pin.material.color.set(isAct ? '#FCE092' : '#42D8C7');
    });

    const focusLat = dest.lat * 0.72 + SPAIN.lat * 0.28;
    const focusLon = dest.lon * 0.74 + SPAIN.lon * 0.26;
    const angles = targetAnglesFor(focusLat, focusLon);
    targetRx = angles.rx;
    targetRy = angles.ry;
  }

  setDestination(0);

  // 8. Animation loop with strict pause offscreen / tab hidden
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

    const swayY = Math.sin(t * 0.45) * 0.055;
    const swayX = Math.cos(t * 0.35) * 0.025;
    globeRoot.rotation.y += (targetRy + swayY - globeRoot.rotation.y) * Math.min(1, dt * 3.8);
    globeRoot.rotation.x += (targetRx + swayX - globeRoot.rotation.x) * Math.min(1, dt * 3.8);

    // Animate glowing arc highlight & trailing comet estela
    arcProgress = (arcProgress + dt * 0.42) % 1;
    activeArcMat.uniforms.uHead.value = arcProgress;

    const activeCurve = arcCurves[activeIndex];
    if (activeCurve) {
      const posAttr = trailGeo.attributes.position;
      for (let i = 0; i < TRAIL_COUNT; i++) {
        const sampleT = Math.max(0, arcProgress - i * 0.015);
        const pt = activeCurve.getPointAt(sampleT);
        posAttr.setXYZ(i, pt.x, pt.y, pt.z);
      }
      posAttr.needsUpdate = true;
    }

    const ringWave = 1 + ((t * 1.15) % 1) * 1.25;
    landingRing.scale.setScalar(ringWave);
    landingRing.material.opacity = Math.max(0, 1 - ((t * 1.15) % 1));

    const spainWave = 1 + Math.sin(t * 2.2) * 0.14;
    spainHalo.scale.setScalar(spainWave);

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
    { rootMargin: '120px 0px' }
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
    setDestination,
    pause,
    start,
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
