import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { createTerrain } from "./world/Terrain.js";
import { Player } from "./player/Player.js";

export class Game {
  constructor(container) {
    this.container = container;
  }

  async start() {
    // Rapier ships as WASM and must be initialised before use.
    await RAPIER.init();

    this._initRenderer();
    this._initScene();
    this._initPhysics();

    this.clock = new THREE.Clock();
    window.addEventListener("resize", () => this._onResize());

    this.renderer.setAnimationLoop(() => this._tick());
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87b3d6);
    this.scene.fog = new THREE.Fog(0x87b3d6, 60, 320);

    this.camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );

    // Lighting: soft sky/ground fill + a sun that casts shadows.
    const hemi = new THREE.HemisphereLight(0xbfdcff, 0x4a5a3a, 0.9);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffffff, 2.0);
    sun.position.set(60, 120, 40);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 400;
    const s = 120;
    sun.shadow.camera.left = -s;
    sun.shadow.camera.right = s;
    sun.shadow.camera.top = s;
    sun.shadow.camera.bottom = -s;
    this.scene.add(sun);
  }

  _initPhysics() {
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });

    const { mesh } = createTerrain(RAPIER, this.world, {
      size: 400,
      segments: 200,
      height: 28,
    });
    this.scene.add(mesh);

    // A few reference boxes so motion through the world is readable.
    this._addProps();

    this.player = new Player(RAPIER, this.world, this.camera, this.renderer.domElement);
  }

  _addProps() {
    const geo = new THREE.BoxGeometry(2, 2, 2);
    const mat = new THREE.MeshStandardMaterial({ color: 0xb5651d, roughness: 0.8 });
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(geo, mat);
      const angle = (i / 12) * Math.PI * 2;
      const r = 14 + (i % 4) * 4;
      m.position.set(Math.cos(angle) * r, 1, Math.sin(angle) * r);
      m.castShadow = true;
      m.receiveShadow = true;
      this.scene.add(m);

      const body = this.world.createRigidBody(
        RAPIER.RigidBodyDesc.fixed().setTranslation(m.position.x, m.position.y, m.position.z)
      );
      this.world.createCollider(RAPIER.ColliderDesc.cuboid(1, 1, 1), body);
    }
  }

  _tick() {
    const dt = this.clock.getDelta();
    this.player.update(dt);
    this.world.step();
    this.renderer.render(this.scene, this.camera);
  }

  _onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}
