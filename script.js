let scene, camera, renderer, controls;
let player = { health: 100, alive: true };
let aliens = [];
let bullets = [];
let clock = new THREE.Clock();
let gameActive = false;
let timeLeft = 60;

const keys = {};

init();

function init() {
  // Scene
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  // Camera
  camera = new THREE.PerspectiveCamera(75, window.innerWidth/window.innerHeight, 0.1, 1000);
  camera.position.y = 2;

  // Renderer
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  document.body.appendChild(renderer.domElement);

  // Lighting
  const light = new THREE.DirectionalLight(0xffffff, 1);
  light.position.set(5, 10, 7);
  scene.add(light);
  scene.add(new THREE.AmbientLight(0x404040));

  // Terrain (low-poly plane)
  const terrainGeo = new THREE.PlaneGeometry(200, 200, 16, 16);
  terrainGeo.verticesNeedUpdate = true;
  for (let i = 0; i < terrainGeo.attributes.position.count; i++) {
    const y = Math.random() * 2 - 1;
    terrainGeo.attributes.position.setY(i, y);
  }
  const terrainMat = new THREE.MeshLambertMaterial({ color: 0x224422, flatShading: true });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.rotation.x = -Math.PI / 2;
  scene.add(terrain);

  // Controls
  controls = new THREE.PointerLockControls(camera, document.body);
  document.getElementById('startButton').onclick = () => {
    controls.lock();
    document.getElementById('overlay').style.display = 'none';
    document.getElementById('ui').style.display = 'block';
    startGame();
  };

  // Movement
  document.addEventListener('keydown', e => keys[e.code] = true);
  document.addEventListener('keyup', e => keys[e.code] = false);

  // Shooting
  document.addEventListener('click', () => {
    if (!gameActive) return;
    shoot();
  });

  window.addEventListener('resize', onWindowResize);
}

function startGame() {
  gameActive = true;
  player.health = 100;
  timeLeft = 60;
  aliens = [];
  spawnGoongiant();

  animate();
  const timer = setInterval(() => {
    if (!gameActive) return clearInterval(timer);
    timeLeft--;
    document.getElementById('timer').innerText = timeLeft;
    if (timeLeft <= 0) endGame(true);
  }, 1000);
}

function spawnGoongiant() {
  const geometry = new THREE.BoxGeometry(5, 8, 5);
  const material = new THREE.MeshLambertMaterial({ color: 0xff0000 });
  const goon = new THREE.Mesh(geometry, material);
  goon.position.set(Math.random()*100-50, 4, Math.random()*100-50);
  goon.health = 100;
  goon.type = 'goongiant';
  scene.add(goon);
  aliens.push(goon);
}

function spawnGleem(origin) {
  const geo = new THREE.SphereGeometry(1, 8, 8);
  const mat = new THREE.MeshLambertMaterial({ color: 0x00ffcc });
  const gleem = new THREE.Mesh(geo, mat);
  gleem.position.copy(origin.clone().add(new THREE.Vector3(Math.random()*10-5, 3, Math.random()*10-5)));
  gleem.health = 10;
  gleem.type = 'gleem';
  scene.add(gleem);
  aliens.push(gleem);
}

function shoot() {
  const bullet = {
    pos: camera.position.clone(),
    dir: new THREE.Vector3(),
    mesh: new THREE.Mesh(new THREE.SphereGeometry(0.1), new THREE.MeshBasicMaterial({color:0xffff00}))
  };
  camera.getWorldDirection(bullet.dir);
  bullet.mesh.position.copy(bullet.pos);
  scene.add(bullet.mesh);
  bullets.push(bullet);
}

function movePlayer(delta) {
  const speed = 10 * delta;
  const dir = new THREE.Vector3();

  if (keys['KeyW']) dir.z -= 1;
  if (keys['KeyS']) dir.z += 1;
  if (keys['KeyA']) dir.x -= 1;
  if (keys['KeyD']) dir.x += 1;

  dir.normalize();
  controls.moveRight(dir.x * speed);
  controls.moveForward(dir.z * speed);
}

function animate() {
  if (!gameActive) return;
  requestAnimationFrame(animate);
  const delta = clock.getDelta();

  movePlayer(delta);
  updateAliens(delta);
  updateBullets(delta);

  renderer.render(scene, camera);
}

function updateAliens(delta) {
  for (let alien of aliens) {
    if (alien.type === 'goongiant' && Math.random() < 0.01) spawnGleem(alien.position);
    if (alien.type === 'gleem') {
      const dir = camera.position.clone().sub(alien.position).normalize();
      alien.position.addScaledVector(dir, delta * 5);
      if (alien.position.distanceTo(camera.position) < 2) {
        player.health -= 5;
        document.getElementById('health').innerText = `❤️ ${player.health}`;
        if (player.health <= 0) endGame(false);
      }
    }
  }
}

function updateBullets(delta) {
  for (let b of bullets) {
    b.mesh.position.addScaledVector(b.dir, delta * 100);
    for (let alien of aliens) {
      if (b.mesh.position.distanceTo(alien.position) < 2) {
        alien.health -= 10;
        if (alien.health <= 0) {
          scene.remove(alien);
          aliens.splice(aliens.indexOf(alien), 1);
        }
      }
    }
  }
}

function endGame(win) {
  gameActive = false;
  document.getElementById('overlay').style.display = 'flex';
  document.getElementById('overlay').innerHTML = `<h1>${win ? 'You Survived!' : 'Game Over'}</h1>
  <button id="restart">Restart</button>`;
  document.getElementById('restart').onclick = () => location.reload();
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}