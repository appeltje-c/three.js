import * as THREE from "three";
import { makeNoise } from "./noise.js";

/**
 * Builds a heightmap terrain mesh and the matching Rapier trimesh collider.
 * The physics surface is generated from the exact same vertices as the visual
 * mesh, so the player can never float above or sink through the ground.
 */
export function createTerrain(RAPIER, world, {
  size = 400,
  segments = 200,
  height = 28,
} = {}) {
  const noise = makeNoise(1337);

  const geometry = new THREE.PlaneGeometry(size, size, segments, segments);
  geometry.rotateX(-Math.PI / 2); // lay flat with +Y up

  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);

    const n = noise((x / size) * 4 + 100, (z / size) * 4 + 100); // 0..1

    // Flatten a circular area around the spawn so the player starts on level
    // ground, then ramp up into the hills further out.
    const dist = Math.sqrt(x * x + z * z);
    const flat = THREE.MathUtils.smoothstep(dist, 10, 36);

    pos.setY(i, n * height * flat);
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({
    color: 0x4f7a3a,
    roughness: 1,
    metalness: 0,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  mesh.castShadow = false;

  // --- Physics collider (static trimesh from the same geometry) ---
  const vertices = new Float32Array(pos.array); // already displaced + rotated
  const indices = new Uint32Array(geometry.index.array);

  const bodyDesc = RAPIER.RigidBodyDesc.fixed();
  const body = world.createRigidBody(bodyDesc);
  const colliderDesc = RAPIER.ColliderDesc.trimesh(vertices, indices);
  world.createCollider(colliderDesc, body);

  return { mesh, geometry };
}
