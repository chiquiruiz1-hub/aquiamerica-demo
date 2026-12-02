/**
 * Aquí América — Globo 3D Procedural (Three.js local)
 * Puntos de tierra generados por código (polígonos continentales + esfera de Fibonacci),
 * atmósfera Fresnel turquesa-dorada, arco de luz animado desde España (Madrid)
 * hacia los 10 destinos de Latinoamérica y cámara que vuela de país en país.
 * Pausa estricta de requestAnimationFrame cuando no es visible.
 */
import {
  AdditiveBlending,
  BackSide,
  BufferGeometry,
  Clock,
  Color,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  QuadraticBezierCurve3,
  Quaternion,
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

/**
 * Simplified geographic continent polygons [lon, lat] for procedural land dot generation
 * (Zero external textures — crisp recognizable Americas, Europe/Spain, Africa, Eurasia, Oceania).
 */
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
  // South America (detailed coastline for LATAM focus)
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

/**
 * Computes target globe Euler rotation so a given (lat, lon) faces the camera nicely.
 */
function targetAnglesFor(lat, lon) {
  // Position on globe faces +Z when rotated by ry = -(lon + 90 deg) in our coordinate frame
  const ry = MathUtils.degToRad(-lon - 90);
  const rx = MathUtils.degToRad(MathUtils.clamp(lat * 0.58, -28, 28));
  return { rx, ry };
}

export function mountAtlanticGlobe(container, options = {}) {
  const isLite = Boolean(options.lite);
  const RADIUS = 2.05;

  const scene = new Scene();
  const width = container.clientWidth || 480;
  const height = container.clientHeight || 480;

  const camera = new PerspectiveCamera(38, width / height, 0.1, 100);
  camera.position.set(0, 0.12, 6.65);

  const renderer = new WebGLRenderer({
    antialias: !isLite,
    alpha: true,
    powerPreference: isLite ? 'low-power' : 'high-performance'
  });
  renderer.setPixelRatio(isLite ? 1 : Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('tabindex', '-1');
  container.appendChild(canvas);

  const globeRoot = new Group();
  scene.add(globeRoot);

  // 1. Deep nocturnal ocean core sphere
  const oceanGeo = new SphereGeometry(RADIUS * 0.992, isLite ? 32 : 56, isLite ? 24 : 44);
  const oceanMat = new MeshBasicMaterial({
    color: new Color('#071A1F'),
    transparent: true,
    opacity: 0.96
  });
  const oceanMesh = new Mesh(oceanGeo, oceanMat);
  globeRoot.add(oceanMesh);

  // 2. Subtle atmospheric Fresnel rim glow (desktop)
  if (!isLite) {
    const atmoGeo = new SphereGeometry(RADIUS * 1.13, 48, 36);
    const atmoMat = new ShaderMaterial({
      uniforms: {
        uColorInner: { value: new Color('#36C8B9') },
        uColorOuter: { value: new Color('#E4B254') }
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPosition.xyz;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 uColorInner;
        uniform vec3 uColorOuter;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 viewDir = normalize(vViewPos);
          float rim = clamp(0.62 + dot(vNormal, viewDir), 0.0, 1.0);
          float glow = pow(rim, 3.2);
          vec3 col = mix(uColorInner, uColorOuter, clamp(vNormal.y * 0.45 + 0.5, 0.0, 1.0));
          gl_FragColor = vec4(col, glow * 0.48);
        }
      `,
      side: BackSide,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false
    });
    globeRoot.add(new Mesh(atmoGeo, atmoMat));
  }

  // 3. Faint latitude/longitude cartographic rings
  const ringMat = new LineBasicMaterial({
    color: new Color('#296663'),
    transparent: true,
    opacity: 0.24
  });
  const latitudes = [-40, -20, 0, 20, 40];
  latitudes.forEach((latDeg) => {
    const latRad = MathUtils.degToRad(latDeg);
    const r = Math.cos(latRad) * (RADIUS * 1.001);
    const y = Math.sin(latRad) * (RADIUS * 1.001);
    const pts = [];
    const segs = isLite ? 48 : 72;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push(new Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    globeRoot.add(new Line(new BufferGeometry().setFromPoints(pts), ringMat));
  });

  // 4. Procedural Fibonacci land dots (zero image textures)
  const totalSamples = isLite ? 2200 : 6400;
  const positions = [];
  const colors = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const cGold = new Color('#E8C071');
  const cWarm = new Color('#C99A4E');
  const cTeal = new Color('#3ED1C0');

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
      const p = latLonToVector3(lat, normLon, RADIUS * 1.008);
      positions.push(p.x, p.y, p.z);

      // Highlight Latin America & Spain subtly warmer/brighter
      const isSpainArea = lat > 35 && lat < 44 && normLon > -10 && normLon < 4;
      const isLatamArea = lat < 32 && lat > -56 && normLon < -34 && normLon > -118;
      const col = isSpainArea ? cGold : isLatamArea ? cGold.clone().lerp(cTeal, 0.16) : cWarm;
      colors.push(col.r, col.g, col.b);
    }
  }

  const landGeo = new BufferGeometry();
  landGeo.setAttribute('position', new Float32BufferAttribute(positions, 3));
  landGeo.setAttribute('color', new Float32BufferAttribute(colors, 3));
  const landMat = new PointsMaterial({
    size: isLite ? 0.052 : 0.036,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    sizeAttenuation: true
  });
  globeRoot.add(new Points(landGeo, landMat));

  // 5. Origin Beacon (Spain)
  const spainPos = latLonToVector3(SPAIN.lat, SPAIN.lon, RADIUS * 1.015);
  const spainPin = new Mesh(
    new SphereGeometry(0.052, 16, 16),
    new MeshBasicMaterial({ color: new Color('#F7D98B') })
  );
  spainPin.position.copy(spainPos);
  globeRoot.add(spainPin);

  const spainHalo = new Mesh(
    new RingGeometry(0.075, 0.115, 28),
    new MeshBasicMaterial({
      color: new Color('#E4B254'),
      side: 2,
      transparent: true,
      opacity: 0.8
    })
  );
  spainHalo.position.copy(spainPos.clone().multiplyScalar(1.004));
  spainHalo.lookAt(spainPos.clone().multiplyScalar(2));
  globeRoot.add(spainHalo);

  // 6. Destination pins & subtle network arcs
  const pinMeshes = [];
  const arcCurves = [];
  const passiveArcMat = new LineBasicMaterial({
    color: new Color('#E4B254'),
    transparent: true,
    opacity: 0.2
  });

  DESTINATIONS.forEach((dest) => {
    const destPos = latLonToVector3(dest.lat, dest.lon, RADIUS * 1.015);
    const pin = new Mesh(
      new SphereGeometry(0.04, 14, 14),
      new MeshBasicMaterial({ color: new Color('#42D8C7') })
    );
    pin.position.copy(destPos);
    globeRoot.add(pin);
    pinMeshes.push(pin);

    // Geodesic midpoint lifted proportionally to distance
    const dist = spainPos.distanceTo(destPos);
    const mid = spainPos.clone().add(destPos).multiplyScalar(0.5);
    mid.normalize().multiplyScalar(RADIUS + Math.min(1.15, dist * 0.34));
    const curve = new QuadraticBezierCurve3(spainPos, mid, destPos);
    arcCurves.push(curve);

    const lineGeo = new BufferGeometry().setFromPoints(curve.getPoints(36));
    globeRoot.add(new Line(lineGeo, passiveArcMat));
  });

  // 7. Active luminous arc + traveling light comet + landing pulse ring
  let activeArcMesh = null;
  let activeIndex = 0;
  let arcProgress = 0;

  const activeArcMat = new MeshBasicMaterial({
    color: new Color('#F5CE7A'),
    transparent: true,
    opacity: 0.96
  });

  const cometMesh = new Mesh(
    new SphereGeometry(0.055, 14, 14),
    new MeshBasicMaterial({ color: new Color('#FFFFFF') })
  );
  globeRoot.add(cometMesh);

  const landingRing = new Mesh(
    new RingGeometry(0.06, 0.105, 32),
    new MeshBasicMaterial({
      color: new Color('#42D8C7'),
      side: 2,
      transparent: true,
      opacity: 0.9
    })
  );
  globeRoot.add(landingRing);

  // Midpoint camera target between Spain and the active destination so BOTH ends & the arc shine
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
    const tubeGeo = new TubeGeometry(curve, isLite ? 32 : 56, 0.018, 6, false);
    activeArcMesh = new Mesh(tubeGeo, activeArcMat);
    globeRoot.add(activeArcMesh);

    const dest = DESTINATIONS[safeIdx];
    const destPos = latLonToVector3(dest.lat, dest.lon, RADIUS * 1.018);
    landingRing.position.copy(destPos);
    landingRing.lookAt(destPos.clone().multiplyScalar(2));

    // Highlight active pin vs peers
    pinMeshes.forEach((pin, idx) => {
      const isAct = idx === safeIdx;
      pin.scale.setScalar(isAct ? 1.55 : 0.9);
      pin.material.color.set(isAct ? '#F8DC92' : '#42D8C7');
    });

    // Camera flies smoothly toward the destination while keeping Atlantic arc readable
    const focusLat = dest.lat * 0.72 + SPAIN.lat * 0.28;
    const focusLon = dest.lon * 0.74 + SPAIN.lon * 0.26;
    const angles = targetAnglesFor(focusLat, focusLon);
    targetRx = angles.rx;
    targetRy = angles.ry;
  }

  setDestination(0);

  // 8. Animation loop with strict pause when invisible / offscreen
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

    // Gentle damped orbit towards active destination + subtle breathing sway
    const swayY = Math.sin(t * 0.45) * 0.055;
    const swayX = Math.cos(t * 0.35) * 0.025;
    globeRoot.rotation.y += (targetRy + swayY - globeRoot.rotation.y) * Math.min(1, dt * 3.8);
    globeRoot.rotation.x += (targetRx + swayX - globeRoot.rotation.x) * Math.min(1, dt * 3.8);

    // Animate comet sweeping along active light arc from Spain -> LATAM
    arcProgress = (arcProgress + dt * 0.46) % 1;
    const activeCurve = arcCurves[activeIndex];
    if (activeCurve) {
      const pos = activeCurve.getPointAt(arcProgress);
      cometMesh.position.copy(pos);
      const pulse = 0.78 + Math.sin(arcProgress * Math.PI) * 0.55;
      cometMesh.scale.setScalar(pulse);
    }

    // Pulse landing beacon & Spain origin halo
    const ringWave = 1 + ((t * 1.15) % 1) * 1.15;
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

  // Render first frame right away & start loop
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
