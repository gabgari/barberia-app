// Poste de barbería en 3D. Lo usan la portada y el video.
import * as T from './three.module.min.js';

function softbox(scene, w, h, x, y, z, power) {
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ color: new T.Color(power, power, power), side: T.DoubleSide }),
  );
  m.position.set(x, y, z);
  m.lookAt(0, 0, 0);
  scene.add(m);
}

// Estudio de foto: paredes grises, cajas de luz y paneles negros que dibujan el cromo.
function studio(renderer) {
  const s = new T.Scene();
  s.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.MeshBasicMaterial({ color: 0x606773, side: T.BackSide })));
  softbox(s, 5, 16, -9, 2, 5, 7);
  softbox(s, 2, 16, 8, 1, 7, 9);
  softbox(s, 12, 5, 0, 11, 2, 5);
  softbox(s, 5, 18, 12, 0, -3, 0.01);
  softbox(s, 4, 18, -3.5, 0, 12, 0.02);
  softbox(s, 14, 6, 0, -11, 0, 0.12);
  const p = new T.PMREMGenerator(renderer);
  const env = p.fromScene(s, 0.01).texture;
  p.dispose();
  return env;
}

function stripes() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#f7f7f5';
  g.fillRect(0, 0, 1024, 1024);
  // Franjas diagonales que cierran sin costura: suben justo una vuelta por giro.
  const band = (y, h, color) => {
    g.fillStyle = color;
    for (const k of [-2, -1, 0, 1]) {
      g.beginPath();
      g.moveTo(0, y + k * 1024);
      g.lineTo(1024, y + (k + 1) * 1024);
      g.lineTo(1024, y + h + (k + 1) * 1024);
      g.lineTo(0, y + h + k * 1024);
      g.fill();
    }
  };
  band(90, 250, '#a30613');
  band(600, 250, '#0a1c48');
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(1, 1.55);
  t.anisotropy = 8;
  return t;
}

export function createPole(canvas, { keep = false } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: keep });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  const scene = new T.Scene();
  scene.environment = studio(renderer);
  const camera = new T.PerspectiveCamera(22, 1, 0.1, 60);
  const pole = new T.Group();
  scene.add(pole);

  const chrome = new T.MeshStandardMaterial({ color: 0xe6e8ec, metalness: 1, roughness: 0.07, side: T.DoubleSide });
  const lathe = (pts) => new T.Mesh(new T.LatheGeometry(new T.SplineCurve(pts.map(([x, y]) => new T.Vector2(x, y))).getPoints(160).map((p) => p.setX(Math.max(0, p.x))), 128), chrome);
  const cap = [
    [0.56, -0.08], [0.66, -0.08], [0.72, -0.05], [0.72, 0.05], [0.64, 0.08], [0.64, 0.13], [0.7, 0.16], [0.7, 0.24],
    [0.66, 0.3], [0.5, 0.42], [0.26, 0.5], [0.2, 0.54], [0.22, 0.6], [0.2, 0.66], [0, 0.66],
  ];
  const top = lathe(cap);
  top.position.y = 1.75;
  const bottom = lathe(cap);
  bottom.position.y = -1.75;
  bottom.rotation.x = Math.PI;
  const ball = new T.Mesh(new T.SphereGeometry(0.34, 64, 48), chrome);
  ball.position.y = 2.7;
  const tip = new T.Mesh(new T.SphereGeometry(0.16, 48, 32), chrome);
  tip.position.y = -2.5;
  const core = new T.Mesh(
    new T.CylinderGeometry(0.5, 0.5, 3.5, 96, 1, true),
    new T.MeshPhysicalMaterial({ map: stripes(), roughness: 0.6, clearcoat: 0.5, clearcoatRoughness: 0.08, envMapIntensity: 0.75 }),
  );
  const glass = new T.Mesh(
    new T.CylinderGeometry(0.61, 0.61, 3.5, 96, 1, true),
    new T.MeshPhysicalMaterial({
      color: 0xffffff, transparent: true, opacity: 0.1, roughness: 0.02, metalness: 0, clearcoat: 1, envMapIntensity: 2.2, depthWrite: false,
    }),
  );
  pole.add(top, bottom, ball, tip, core, glass);
  const key = new T.DirectionalLight(0xffffff, 1.1);
  key.position.set(-3, 4, 5);
  scene.add(key);

  return {
    size(w, h, ratio = Math.min(devicePixelRatio, 2)) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = 16.6;
      camera.updateProjectionMatrix();
    },
    render(spin, tiltX, tiltZ) {
      core.rotation.y = spin;
      pole.rotation.set(tiltX, 0, tiltZ);
      renderer.render(scene, camera);
    },
  };
}
