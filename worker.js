// HTML-страница с описанием библиотеки (откроется на главной)
const LANDING_HTML = `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>JS Libary — DanyaM 3D-библиотека </title>
  <style>
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; max-width: 720px; margin: 40px auto; padding: 20px; line-height: 1.6; }
    h1 { color: #38bdf8; }
    pre { background: #1e293b; padding: 16px; border-radius: 8px; overflow-x: auto; border: 1px solid #334155; }
    code { color: #a5f3fc; font-family: monospace; }
    .badge { background: #0284c7; padding: 4px 10px; border-radius: 99px; font-size: 14px; }
  </style>
</head>
<body>
  <span class="badge">v1.0 • Работает на Three.js</span>
  <h1>Simple3D Library</h1>
  <p>Лёгкая JS-библиотека для быстрого создания 3D-сцен в браузере без лишнего кода.</p>

  <h2>1. Подключение</h2>
  <p>Добавь этот тег на свою HTML-страницу (корневой домен отдаёт только эту справку, библиотека лежит по специальному пути):</p>
  <pre><code>&lt;script src="https://libaryjs.danyam.workers.dev/libary/3d/js/"&gt;&lt;/script&gt;</code></pre>

  <h2>2. Быстрый старт</h2>
  <pre><code>&lt;script&gt;
  const app = new Simple3D();
  const cube = app.addBox({ color: 0x38bdf8 });

  app.onUpdate((delta) =&gt; {
    cube.rotation.x += delta;
    cube.rotation.y += delta;
  });
&lt;/script&gt;</code></pre>
</body>
</html>`;

// Код самой 3D-библиотеки (автоматически подгружает Three.js и регистрирует window.Simple3D)
const LIBRARY_JS = `
(async function() {
  // Подгружаем Three.js из надежного CDN, чтобы не собирать бандл вручную
  const THREE = await import('https://unpkg.com/three@0.170.0/build/three.module.js');

  class Simple3D {
    constructor(container = document.body) {
      this.container = container;
      this.scene = new THREE.Scene();
      this.updatables = [];
      this.THREE = THREE; // Оставляем доступ к оригинальному Three.js на всякий случай

      this._initCamera();
      this._initRenderer();
      this._initLights();
      this._bindEvents();

      this.clock = new THREE.Clock();
      this._animate();
    }

    _initCamera() {
      const width = this.container.clientWidth || window.innerWidth;
      const height = this.container.clientHeight || window.innerHeight;
      this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
      this.camera.position.set(0, 2, 5);
      this.camera.lookAt(0, 0, 0);
    }

    _initRenderer() {
      const width = this.container.clientWidth || window.innerWidth;
      const height = this.container.clientHeight || window.innerHeight;
      this.renderer = new THREE.WebGLRenderer({ antialias: true });
      this.renderer.setSize(width, height);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.container.appendChild(this.renderer.domElement);
    }

    _initLights() {
      const ambient = new THREE.AmbientLight(0xffffff, 0.6);
      const directional = new THREE.DirectionalLight(0xffffff, 0.8);
      directional.position.set(5, 10, 7);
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
    }

    addBox({ size = 1, color = 0x00ff88, position = [0, 0, 0] } = {}) {
      const geometry = new THREE.BoxGeometry(size, size, size);
      const material = new THREE.MeshStandardMaterial({ color });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...position);
      this.scene.add(mesh);
      return mesh;
    }

    addSphere({ radius = 0.5, color = 0xff0055, position = [0, 0, 0] } = {}) {
      const geometry = new THREE.SphereGeometry(radius, 32, 32);
      const material = new THREE.MeshStandardMaterial({ color });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...position);
      this.scene.add(mesh);
      return mesh;
    }

    onUpdate(callback) {
      this.updatables.push(callback);
    }

    _animate() {
      requestAnimationFrame(() => this._animate());
      const delta = this.clock.getDelta();
      for (const fn of this.updatables) fn(delta);
      this.renderer.render(this.scene, this.camera);
    }
  }

  // Делаем класс доступным глобально
  window.Simple3D = Simple3D;
  // Сообщаем странице, что библиотека загрузилась и готова к работе
  window.dispatchEvent(new Event('Simple3DReady'));
})();
`;

export default {
  async fetch(request) {
    const url = new URL(request.url);
    // Убираем лишний слеш в конце, чтобы работали оба варианта: /libary/3d/js/ и /libary/3d/js
    const path = url.pathname.replace(/\/+$/, '') || '/';

    // 1. Роут для самой 3D-библиотеки
    if (path === '/libary/3d/js') {
      return new Response(LIBRARY_JS, {
        headers: {
          'Content-Type': 'application/javascript; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=3600',
        },
      });
    }

    // 2. Главная страница с описанием
    if (path === '/') {
      return new Response(LANDING_HTML, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
        },
      });
    }

    // 3. Любой другой неверный путь отдаст ошибку 404
    return new Response('404 Not Found. Используй путь /libary/3d/js/', { status: 404 });
  },
};
