// === ЧАСТЬ 1: ГЛАВНАЯ СТРАНИЦА ===
const LANDING_HTML = `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>JS Libary - DanyaM 3D-Библиотека</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; max-width: 820px; margin: 40px auto; padding: 20px; line-height: 1.6; }
    h1, h2 { color: #38bdf8; }
    pre { background: #1e293b; padding: 16px; border-radius: 8px; overflow-x: auto; border: 1px solid #334155; }
    code { color: #a5f3fc; font-family: monospace; }
    .badge { background: #0284c7; padding: 4px 10px; border-radius: 99px; font-size: 14px; }
  </style>
</head>
<body>
  <span class="badge">v2.1 • DanyaM 3D Engine (Three.js + Particles + WASD)</span>
  <h1>JS Libary - DanyaM 3D-Библиотека</h1>
  <p>DanyaM 3D-библиотека: простые методы для игр и сцен + полный доступ ко всему API <code>window.THREE</code>.</p>

  <h2>1. Подключение</h2>
  <pre><code>&lt;script src="https://libaryjs.danyam.workers.dev/libary/3d/js/"&gt;&lt;/script&gt;</code></pre>
  <h2>2. Пример игры (WASD + Частицы + 3D-текст)</h2>
  <pre><code>&lt;script&gt;
  window.addEventListener('Simple3DReady', async () =&gt; {
    const app = new Simple3D();
    app.setSky(0x0f172a, true);
    app.addFloor({ size: 40, color: 0x1e293b });

    // Игрок с управлением WASD / Стрелки + Пробел
    const player = app.addBox({ color: 0x38bdf8, position: [0, 0.5, 0] });
    app.enableKeyboard(player, { speed: 6, jumpForce: 7 });

    // Падающий снег / частицы
    app.addParticles({ count: 1500, color: 0xffffff, speedY: -1.5, area: 30 });

    // 3D Текст
    await app.addText('DANYAM 3D', { position: [-2.4, 2.5, -3], color: 0xf43f5e });
  });
&lt;/script&gt;</code></pre>
</body>
</html>`;
// === ЧАСТЬ 2: ЯДРО 3D-БИБЛИОТЕКИ (НАЧАЛО) ===
const LIBRARY_JS = `
(async function() {
  const [
    THREE,
    { OrbitControls },
    { GLTFLoader },
    { FontLoader },
    { TextGeometry }
  ] = await Promise.all([
    import('https://esm.sh'),
    import('https://esm.sh'),
    import('https://esm.sh'),
    import('https://esm.sh'),
    import('https://esm.sh')
  ]);

  window.THREE = THREE;

  class Simple3D {
    constructor(container = document.body) {
      this.container = container;
      this.scene = new THREE.Scene();
      this.updatables = [];
      this.clickables = new Map();
      this.physicsBodies = [];
      this.particleSystems = [];
      this.keyboardControllers = [];
      this.keys = {};
      this.THREE = THREE;

      this.gltfLoader = new GLTFLoader();
      this.textureLoader = new THREE.TextureLoader();
      this.fontLoader = new FontLoader();
      this.raycaster = new THREE.Raycaster();
      this.mouse = new THREE.Vector2();

      this._initCamera();
      this._initRenderer();
      this._initControls();
      this._initLights();
      this._bindEvents();

      this.clock = new THREE.Clock();
      this._animate();
    }

    _initCamera() {
      const width = this.container.clientWidth || window.innerWidth;
      const height = this.container.clientHeight || window.innerHeight;
      this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 2000);
      this.camera.position.set(0, 5, 10);
      this.camera.lookAt(0, 0, 0);
    }

    _initRenderer() {
      const width = this.container.clientWidth || window.innerWidth;
      const height = this.container.clientHeight || window.innerHeight;
      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      this.renderer.setSize(width, height);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.container.appendChild(this.renderer.domElement);
    }

    _initControls() {
      this.controls = new OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
    }

    _initLights() {
      const ambient = new THREE.AmbientLight(0xffffff, 0.5);
      const directional = new THREE.DirectionalLight(0xffffff, 0.9);
      directional.position.set(8, 15, 10);
      directional.castShadow = true;
      directional.shadow.mapSize.width = 2048;
      directional.shadow.mapSize.height = 2048;
      this.scene.add(ambient, directional);
    }

    _bindEvents() {
      window.addEventListener('resize', () => {
        const width = this.container.clientWidth || window.innerWidth;
        const height = this.container.clientHeight || window.innerHeight;
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
      });

      // Отслеживание нажатий клавиш (WASD / Стрелки / Пробел)
      window.addEventListener('keydown', (e) => { this.keys[e.code] = true; });
      window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });

      // Клики по 3D-объектам
      this.renderer.domElement.addEventListener('pointerdown', (event) => {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        this.raycaster.setFromCamera(this.mouse, this.camera);
        const objects = Array.from(this.clickables.keys());
        const intersects = this.raycaster.intersectObjects(objects, true);

        if (intersects.length > 0) {
          let hit = intersects[0].object;
          while (hit && !this.clickables.has(hit)) {
            hit = hit.parent;
          }
          if (hit && this.clickables.has(hit)) {
            this.clickables.get(hit)(hit, intersects[0]);
          }
        }
      });
    }
// === ЧАСТЬ 3: ФИГУРЫ, ЧАСТИЦЫ, КЛАВИАТУРА И СЕРВЕР ===
    setSky(color = 0x87ceeb, fog = false) {
      this.scene.background = new THREE.Color(color);
      if (fog) {
        this.scene.fog = new THREE.FogExp2(color, 0.03);
      }
    }

    addFloor({ size = 30, color = 0x475569, y = 0, textureUrl = null } = {}) {
      const geometry = new THREE.PlaneGeometry(size, size);
      const matParams = { color, side: THREE.DoubleSide };
      if (textureUrl) {
        const tex = this.textureLoader.load(textureUrl);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(size / 2, size / 2);
        matParams.map = tex;
      }
      const material = new THREE.MeshStandardMaterial(matParams);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = y;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      return mesh;
    }

    addLight({ type = 'point', color = 0xffffff, intensity = 2, position = [0, 4, 0] } = {}) {
      let light;
      if (type === 'directional') light = new THREE.DirectionalLight(color, intensity);
      else if (type === 'spot') light = new THREE.SpotLight(color, intensity);
      else light = new THREE.PointLight(color, intensity);

      light.position.set(...position);
      light.castShadow = true;
      this.scene.add(light);
      return light;
    }

    _createMesh(geometry, { color = 0x00ff88, textureUrl = null, wireframe = false, metalness = 0.1, roughness = 0.6, position = [0, 0.5, 0] } = {}) {
      const matParams = { color, wireframe, metalness, roughness };
      if (textureUrl) {
        matParams.map = this.textureLoader.load(textureUrl);
      }
      const material = new THREE.MeshStandardMaterial(matParams);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...position);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      return mesh;
    }

    addBox(opts = {}) {
      const s = opts.size || 1;
      return this._createMesh(new THREE.BoxGeometry(s, s, s), opts);
    }

    addSphere(opts = {}) {
      const r = opts.radius || 0.5;
      return this._createMesh(new THREE.SphereGeometry(r, 32, 32), opts);
    }

    addCylinder(opts = {}) {
      const rTop = opts.radiusTop ?? 0.5;
      const rBot = opts.radiusBottom ?? 0.5;
      const h = opts.height || 1;
      return this._createMesh(new THREE.CylinderGeometry(rTop, rBot, h, 32), opts);
    }

    addTorus(opts = {}) {
      const r = opts.radius || 0.5;
      const tube = opts.tube || 0.2;
      return this._createMesh(new THREE.TorusGeometry(r, tube, 16, 48), opts);
    }

    // --- Система частиц (снег, звёзды, искры) ---
    addParticles({ count = 1000, color = 0xffffff, size = 0.12, area = 25, speedY = 0 } = {}) {
      const geometry = new THREE.BufferGeometry();
      const positions = new Float32Array(count * 3);

      for (let i = 0; i < count * 3; i += 3) {
        positions[i] = (Math.random() - 0.5) * area;
        positions[i + 1] = Math.random() * (area / 2);
        positions[i + 2] = (Math.random() - 0.5) * area;
      }

      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const material = new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.85 });
      const points = new THREE.Points(geometry, material);
      this.scene.add(points);

      if (speedY !== 0) {
        this.particleSystems.push({ points, speedY, area });
      }
      return points;
    }

    // --- Управление объектом с клавиатуры (WASD / Стрелки / Пробел) ---
    enableKeyboard(mesh, { speed = 5, jumpForce = 6, floorY = 0.5, followCamera = false } = {}) {
      this.keyboardControllers.push({
        mesh,
        speed,
        jumpForce,
        floorY,
        followCamera,
        velocityY: 0,
        isGrounded: true
      });
    }

    async addText(text, { size = 0.6, height = 0.15, color = 0xffffff, position =, fontUrl = 'https://esm.sh' } = {}) {
      return new Promise((resolve, reject) => {
        this.fontLoader.load(fontUrl, (font) => {
          const geometry = new TextGeometry(text, {
            font: font,
            size: size,
            height: height,
            curveSegments: 12,
            bevelEnabled: true,
            bevelThickness: 0.02,
            bevelSize: 0.015,
            bevelSegments: 3
          });
          const mesh = this._createMesh(geometry, { color, position });
          resolve(mesh);
        }, undefined, reject);
      });
    }

    async loadModel(url, { position =, scale = 1 } = {}) {
      return new Promise((resolve, reject) => {
        this.gltfLoader.load(url, (gltf) => {
          const model = gltf.scene;
          model.position.set(...position);
          model.scale.set(scale, scale, scale);
          model.traverse((child) => {
            if (child.isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
            }
          });
          this.scene.add(model);
          resolve(model);
        }, undefined, reject);
      });
    }

    onClick(mesh, callback) {
      this.clickables.set(mesh, callback);
    }

    enableGravity(mesh, { bounce = 0.6, gravity = -9.8, floorY = 0.5 } = {}) {
      this.physicsBodies.push({ mesh, velocityY: 0, bounce, gravity, floorY });
    }

    add(object3D) {
      this.scene.add(object3D);
      return object3D;
    }

    onUpdate(callback) {
      this.updatables.push(callback);
    }

    _animate() {
      requestAnimationFrame(() => this._animate());
      const delta = Math.min(this.clock.getDelta(), 0.1);

      // 1. Обновляем управление с клавиатуры
      for (const ctrl of this.keyboardControllers) {
        let moveX = 0;
        let moveZ = 0;
        if (this.keys['KeyW'] || this.keys['ArrowUp']) moveZ -= 1;
        if (this.keys['KeyS'] || this.keys['ArrowDown']) moveZ += 1;
        if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveX -= 1;
        if (this.keys['KeyD'] || this.keys['ArrowRight']) moveX += 1;

        ctrl.mesh.position.x += moveX * ctrl.speed * delta;
        ctrl.mesh.position.z += moveZ * ctrl.speed * delta;

        if (this.keys['Space'] && ctrl.isGrounded) {
          ctrl.velocityY = ctrl.jumpForce;
          ctrl.isGrounded = false;
        }

        ctrl.velocityY += -18 * delta;
        ctrl.mesh.position.y += ctrl.velocityY * delta;

        if (ctrl.mesh.position.y <= ctrl.floorY) {
          ctrl.mesh.position.y = ctrl.floorY;
          ctrl.velocityY = 0;
          ctrl.isGrounded = true;
        }

        if (ctrl.followCamera && this.controls) {
          this.controls.target.copy(ctrl.mesh.position);
        }
      }

      // 2. Обновляем движение частиц
      for (const sys of this.particleSystems) {
        const pos = sys.points.geometry.attributes.position.array;
        const maxY = sys.area / 2;
        for (let i = 1; i < pos.length; i += 3) {
          pos[i] += sys.speedY * delta;
          if (pos[i] < 0) pos[i] = maxY;
          if (pos[i] > maxY) pos[i] = 0;
        }
        sys.points.geometry.attributes.position.needsUpdate = true;
      }

      // 3. Обновляем физику отскоков
      for (const body of this.physicsBodies) {
        body.velocityY += body.gravity * delta;
        body.mesh.position.y += body.velocityY * delta;
        if (body.mesh.position.y <= body.floorY) {
          body.mesh.position.y = body.floorY;
          body.velocityY = -body.velocityY * body.bounce;
          if (Math.abs(body.velocityY) < 0.2) body.velocityY = 0;
        }
      }

      if (this.controls) this.controls.update();
      for (const fn of this.updatables) fn(delta);

      this.renderer.render(this.scene, this.camera);
    }
  }

  window.Simple3D = Simple3D;
  window.dispatchEvent(new Event('Simple3DReady'));
})();
`;

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (path === '/libary/3d/js') {
      return new Response(LIBRARY_JS, {
        headers: {
          'Content-Type': 'application/javascript; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=3600',
        },
      });
    }

    if (path === '/') {
      return new Response(LANDING_HTML, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
        },
      });
    }

    return new Response('404 Not Found. Используй путь /libary/3d/js/', { status: 404 });
  },
};
