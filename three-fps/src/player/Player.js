import * as THREE from "three";
import { InputController } from "./InputController.js";

/**
 * A capsule-shaped first-person player driven by Rapier's kinematic character
 * controller. Handles gravity, jumping, slope/step handling and mouse/touch
 * look. The camera rides at eye height on top of the body.
 */
export class Player {
  constructor(RAPIER, world, camera, domElement, spawn = new THREE.Vector3(0, 6, 0)) {
    this.RAPIER = RAPIER;
    this.world = world;
    this.camera = camera;

    // Capsule dimensions (total height = 2*halfHeight + 2*radius = 2.0m).
    this.radius = 0.4;
    this.halfHeight = 0.6;
    this.eyeHeight = 1.65;
    // Offset from capsule center to the eye.
    this.cameraOffset = this.eyeHeight - (this.halfHeight + this.radius);

    this.moveSpeed = 6.5;
    this.jumpSpeed = 8.0;
    this.gravity = -22.0;
    this.lookSpeed = 0.0022;

    this.verticalVel = 0;
    this.grounded = false;
    this.yaw = 0;
    this.pitch = 0;

    // --- Rigid body + capsule collider ---
    const bodyDesc = RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(
      spawn.x,
      spawn.y,
      spawn.z
    );
    this.body = world.createRigidBody(bodyDesc);
    const colliderDesc = RAPIER.ColliderDesc.capsule(this.halfHeight, this.radius);
    this.collider = world.createCollider(colliderDesc, this.body);

    // --- Character controller ---
    this.controller = world.createCharacterController(0.02);
    this.controller.enableAutostep(0.5, 0.2, true);
    this.controller.enableSnapToGround(0.5);
    this.controller.setMaxSlopeClimbAngle((55 * Math.PI) / 180);
    this.controller.setMinSlopeSlideAngle((40 * Math.PI) / 180);
    this.controller.setApplyImpulsesToDynamicBodies(true);

    this.input = new InputController(domElement);

    this._dir = new THREE.Vector3();
    this._euler = new THREE.Euler(0, 0, 0, "YXZ");
  }

  update(dt) {
    // Clamp dt so a tab-switch hitch can't fling the player through the world.
    dt = Math.min(dt, 1 / 30);

    // ---- Look ----
    const look = this.input.consumeLook();
    this.yaw -= look.dx * this.lookSpeed;
    this.pitch -= look.dy * this.lookSpeed;
    const maxPitch = Math.PI / 2 - 0.05;
    this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch));

    // ---- Horizontal movement (relative to facing yaw) ----
    const { x: strafe, y: forward } = this.input.move;
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    // forward = -Z at yaw 0; right = +X at yaw 0.
    this._dir.set(-sin * forward + cos * strafe, 0, -cos * forward - sin * strafe);
    if (this._dir.lengthSq() > 1) this._dir.normalize();
    const horiz = this._dir.multiplyScalar(this.moveSpeed * dt);

    // ---- Vertical (gravity / jump) ----
    if (this.grounded && this.verticalVel <= 0) {
      this.verticalVel = -2; // small downward bias keeps us snapped to ground
      if (this.input.jumpQueued) this.verticalVel = this.jumpSpeed;
    } else {
      this.verticalVel += this.gravity * dt;
    }
    this.input.jumpQueued = false;

    // ---- Resolve movement against the world ----
    const desired = { x: horiz.x, y: this.verticalVel * dt, z: horiz.z };
    this.controller.computeColliderMovement(this.collider, desired);
    this.grounded = this.controller.computedGrounded();

    const mv = this.controller.computedMovement();
    const t = this.body.translation();
    const next = { x: t.x + mv.x, y: t.y + mv.y, z: t.z + mv.z };
    this.body.setNextKinematicTranslation(next);

    // ---- Drive the camera ----
    this.camera.position.set(next.x, next.y + this.cameraOffset, next.z);
    this._euler.set(this.pitch, this.yaw, 0);
    this.camera.quaternion.setFromEuler(this._euler);
  }
}
