/**
 * Unified input for desktop (pointer lock + WASD) and mobile (on-screen
 * thumbstick, drag-to-look, jump button).
 *
 * Exposes:
 *   move        { x, y }   strafe / forward, each in -1..1
 *   jumpQueued  boolean    set true on press, cleared by Player when consumed
 *   isLocked    boolean    desktop: pointer is locked / mobile: playing
 *   consumeLook()          returns accumulated { dx, dy } and resets it
 */
export class InputController {
  constructor(domElement) {
    this.dom = domElement;

    this.move = { x: 0, y: 0 };
    this.look = { dx: 0, dy: 0 };
    this.jumpQueued = false;
    this.isLocked = false;

    this.keys = Object.create(null);

    this.isTouch =
      window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;

    if (this.isTouch) {
      document.body.classList.add("is-touch");
      this._initTouch();
    } else {
      this._initDesktop();
    }
  }

  consumeLook() {
    const out = { dx: this.look.dx, dy: this.look.dy };
    this.look.dx = 0;
    this.look.dy = 0;
    return out;
  }

  // ---------------------------------------------------------------- desktop
  _initDesktop() {
    const overlay = document.getElementById("overlay");

    overlay.addEventListener("click", () => {
      this.dom.requestPointerLock();
    });

    document.addEventListener("pointerlockchange", () => {
      this.isLocked = document.pointerLockElement === this.dom;
      overlay.classList.toggle("hidden", this.isLocked);
      document.getElementById("crosshair").classList.toggle("hidden", !this.isLocked);
    });

    document.addEventListener("mousemove", (e) => {
      if (!this.isLocked) return;
      this.look.dx += e.movementX;
      this.look.dy += e.movementY;
    });

    const setKey = (code, down) => {
      this.keys[code] = down;
      this._syncMoveFromKeys();
      if (down && code === "Space") this.jumpQueued = true;
    };

    window.addEventListener("keydown", (e) => setKey(e.code, true));
    window.addEventListener("keyup", (e) => setKey(e.code, false));
  }

  _syncMoveFromKeys() {
    const k = this.keys;
    const forward = (k["KeyW"] ? 1 : 0) - (k["KeyS"] ? 1 : 0);
    const strafe = (k["KeyD"] ? 1 : 0) - (k["KeyA"] ? 1 : 0);
    this.move.x = strafe;
    this.move.y = forward;
  }

  // ----------------------------------------------------------------- mobile
  _initTouch() {
    const overlay = document.getElementById("overlay");
    const touchUI = document.getElementById("touch-ui");
    const joystick = document.getElementById("joystick");
    const knob = document.getElementById("joystick-knob");
    const jumpBtn = document.getElementById("jump-btn");

    overlay.addEventListener(
      "touchstart",
      (e) => {
        e.preventDefault();
        this.isLocked = true;
        overlay.classList.add("hidden");
        touchUI.classList.remove("hidden");
        document.getElementById("crosshair").classList.remove("hidden");
      },
      { passive: false }
    );

    const RADIUS = 55; // px the knob can travel from center
    let moveId = null;
    let lookId = null;
    let lookLast = { x: 0, y: 0 };

    const joyCenter = () => {
      const r = joystick.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    };

    this.dom.addEventListener(
      "touchstart",
      (e) => {
        if (!this.isLocked) return;
        for (const t of e.changedTouches) {
          // Left half drives the joystick, right half looks around.
          if (t.clientX < window.innerWidth / 2 && moveId === null) {
            moveId = t.identifier;
          } else if (lookId === null) {
            lookId = t.identifier;
            lookLast = { x: t.clientX, y: t.clientY };
          }
        }
      },
      { passive: false }
    );

    this.dom.addEventListener(
      "touchmove",
      (e) => {
        if (!this.isLocked) return;
        e.preventDefault();
        for (const t of e.changedTouches) {
          if (t.identifier === moveId) {
            const c = joyCenter();
            let dx = t.clientX - c.x;
            let dy = t.clientY - c.y;
            const len = Math.hypot(dx, dy) || 1;
            if (len > RADIUS) {
              dx = (dx / len) * RADIUS;
              dy = (dy / len) * RADIUS;
            }
            knob.style.transform = `translate(${dx}px, ${dy}px)`;
            this.move.x = dx / RADIUS;
            this.move.y = -dy / RADIUS; // up = forward
          } else if (t.identifier === lookId) {
            this.look.dx += t.clientX - lookLast.x;
            this.look.dy += t.clientY - lookLast.y;
            lookLast = { x: t.clientX, y: t.clientY };
          }
        }
      },
      { passive: false }
    );

    const endTouch = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === moveId) {
          moveId = null;
          this.move.x = 0;
          this.move.y = 0;
          knob.style.transform = "translate(0px, 0px)";
        } else if (t.identifier === lookId) {
          lookId = null;
        }
      }
    };
    this.dom.addEventListener("touchend", endTouch);
    this.dom.addEventListener("touchcancel", endTouch);

    jumpBtn.addEventListener(
      "touchstart",
      (e) => {
        e.preventDefault();
        this.jumpQueued = true;
      },
      { passive: false }
    );
  }
}
