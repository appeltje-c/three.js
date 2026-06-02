# three-fps

A first-person shooter built with [three.js](https://threejs.org), [Vite](https://vitejs.dev), and [Rapier](https://rapier.rs) physics.

This is the **walkable-world milestone**: a large procedural terrain you can
explore with standard FPS controls, full capsule collision, gravity, jumping,
and slope/step handling. Weapons, pickups, health and enemies build on top of
this foundation.

## Controls

**Desktop**

| Input | Action |
| ----- | ------ |
| `W` `A` `S` `D` | Move |
| Mouse | Look |
| `Space` | Jump |
| `Esc` | Release mouse |

Click the screen to lock the pointer and start playing.

**Mobile / touch**

- **Left thumbstick** — move
- **Drag on the right** — look
- **JUMP button** — jump

Tap the screen to start.

## Run it

```bash
npm install
npm run dev
```

Vite prints a local URL plus a LAN URL (because `server.host` is enabled) — open
the LAN URL on your phone (same Wi-Fi) to test the touch controls on a real
device.

```bash
npm run build    # production build into dist/
npm run preview  # serve the production build
```

## Project layout

```
src/
  main.js              # entry point
  Game.js              # renderer, scene, lights, physics world, main loop
  world/
    Terrain.js         # heightmap mesh + matching Rapier trimesh collider
    noise.js           # tiny fractal value-noise for the terrain
  player/
    Player.js          # capsule + Rapier character controller + camera
    InputController.js  # desktop (pointer lock + WASD) and mobile touch input
```

## How the pieces fit

- **Terrain** is a displaced `PlaneGeometry`. The Rapier collider is a
  `trimesh` built from the *exact same vertices*, so the player can never float
  above or fall through the visible ground.
- **The player** is a kinematic capsule moved by Rapier's
  `KinematicCharacterController`, which resolves collisions, climbs steps and
  slides along slopes. Gravity and jumping are applied manually to the
  controller's vertical velocity.
- **Input** is abstracted so desktop and touch feed the same movement/look
  values into the player.

## Roadmap

- [ ] Weapon viewmodel + hitscan/projectile shooting
- [ ] Pickups (weapons, ammo, health) with a HUD
- [ ] Enemies with simple AI
- [ ] Sound
