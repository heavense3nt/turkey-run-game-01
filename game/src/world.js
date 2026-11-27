// Turkey Run — the world: turkey physics, obstacles, pickups, the chasing farmer,
// stages, scoring and the win/lose rules. No drawing here; render.js paints it.
'use strict';

const SCREEN_TITLE = 'title';
const SCREEN_PLAY = 'play';
const SCREEN_PAUSE = 'pause';
const SCREEN_CAUGHT = 'caught';
const SCREEN_ESCAPED = 'escaped';

const EVENT_NONE = 0;
const EVENT_HIT = 1;
const EVENT_OVER = 2;
const EVENT_ESCAPED = 4;
const EVENT_STAGE = 8;
const EVENT_PICKUP = 16;

function freshState(seed) {
  return {
    seed: seed,
    rng: makeRng(seed),
    time: 0,               // seconds since the run started
    distance: 0,           // metres run
    score: 0,
    lives: CONFIG.lives,
    speed: CONFIG.baseSpeed,
    stage: 0,              // 0 farmyard, 1 cornfield, 2 kitchen, 3 great escape
    screen: SCREEN_TITLE,
    // The turkey.
    turkey: {
      x: CONFIG.playerX, y: CONFIG.groundY - CONFIG.playerH,
      w: CONFIG.playerW, h: CONFIG.playerH,
      vy: 0, onGround: true, jumps: 0,
      sliding: 0,          // seconds of slide left
      invincible: 0,       // seconds of mercy left
      runPhase: 0,         // leg animation cycle
      squash: 0,           // landing squash timer
    },
    // The farmer stalks from the left edge; farmerX is his screen x (off-screen left = safe).
    farmerX: -160,
    farmerPhase: 0,
    obstacles: [],         // {kind, x, y, w, h, duck, passed, swing, swingT}
    pickups: [],           // {kind, x, y, w, h, taken, bob}
    particles: [],         // {x, y, vx, vy, life, maxLife, size, color, kind}
    leaves: [],            // drifting autumn leaves in the background
    clouds: [],            // slow background clouds
    spawnIn: 420,          // px until the next obstacle group spawns
    pickupIn: 260,         // px until the next pickup spawns
    combo: 0,              // consecutive corn without a hit
    bestCombo: 0,
    caught: 0,             // hits taken this run
    escaped: false,
    message: '',           // big centre banner text
    messageT: 0,
    shake: 0,              // screen shake timer
    gobbleT: 6,            // seconds until the turkey gobbles again
  };
}

// A fresh world object holding the state plus the step/reset API main.js drives.
function makeWorld(seed) {
  const world = { state: freshState(seed) };
  const s = world.state;

  world.reset = function (seedOverride) {
    const keepBest = world.best || 0;
    // Mutate the same state object in place: step() and the particle helpers
    // close over it, so replacing it would leave them pointing at stale state.
    Object.assign(world.state, freshState(seedOverride === undefined ? (Date.now() % 2147483647) : seedOverride));
    world.best = keepBest;
    seedBackground(world.state);
  };

  world.best = 0;

  world.startRun = function () {
    world.reset();
    s.screen = SCREEN_PLAY;
    AudioSys.ensure();
    AudioSys.startMusic();
    AudioSys.gobble();
    world.state.message = 'RUN, GOBBLES, RUN!';
    world.state.messageT = 1.6;
  };

  // One fixed step of the simulation. `move` is -1/0/1 (unused, kept for autopilot
  // parity), `jump` and `slide` are the frame's inputs. Returns an event bitmask.
  world.step = function (dt, input) {
    if (s.screen !== SCREEN_PLAY) return EVENT_NONE;
    let events = EVENT_NONE;
    s.time += dt;
    const speed = Math.min(CONFIG.maxSpeed, CONFIG.baseSpeed + s.distance * CONFIG.speedPerMetre);
    s.speed = speed;
    const dx = speed * dt;
    s.distance += dx * CONFIG.meterPerPx;

    // Stage progression: every stageLength metres the farm changes around you.
    const stage = Math.min(3, Math.floor(s.distance / CONFIG.stageLength));
    if (stage !== s.stage) {
      s.stage = stage;
      events |= EVENT_STAGE;
      s.message = CONFIG.stageNames[stage];
      s.messageT = 2.0;
      AudioSys.stageUp();
    }

    // --- Turkey physics ---
    const t = s.turkey;
    if (input.jump && t.onGround) {
      t.vy = -CONFIG.jumpSpeed;
      t.onGround = false;
      t.jumps = 1;
      AudioSys.jump();
      puff(t.x + 20, CONFIG.groundY, 6, '#c9a06a');
    } else if (input.jump && !t.onGround && t.jumps === 1) {
      t.vy = -CONFIG.doubleJumpSpeed;
      t.jumps = 2;
      AudioSys.doubleJump();
      puff(t.x + 30, t.y + t.h, 8, '#ffffff');
    }
    if (input.slide && t.onGround && t.sliding <= 0) {
      t.sliding = CONFIG.slideTime;
      AudioSys.slide();
    }
    t.vy += CONFIG.gravity * dt;
    t.y += t.vy * dt;
    if (t.y >= CONFIG.groundY - t.h) {
      if (!t.onGround && t.vy > 500) { t.squash = 0.14; puff(t.x + 20, CONFIG.groundY, 5, '#c9a06a'); }
      t.y = CONFIG.groundY - t.h;
      t.vy = 0;
      t.onGround = true;
      t.jumps = 0;
    }
    if (t.sliding > 0) t.sliding -= dt;
    if (t.squash > 0) t.squash -= dt;
    if (t.invincible > 0) t.invincible -= dt;
    if (t.onGround) t.runPhase += dt * (speed / 28);
    t.h = t.sliding > 0 ? CONFIG.slideH : CONFIG.playerH;
    if (t.sliding > 0) t.y = CONFIG.groundY - t.h;

    // Idle gobble every few seconds, for comic timing.
    s.gobbleT -= dt;
    if (s.gobbleT <= 0) { s.gobbleT = 5 + s.rng() * 5; AudioSys.gobble(); }

    // --- Farmer: lunges closer on every hit, drifts back while you run clean ---
    s.farmerX = Math.max(-170, s.farmerX - CONFIG.farmerFallBack * dt);
    s.farmerPhase += dt * (speed / 34);

    // --- Spawning ---
    s.spawnIn -= dx;
    if (s.spawnIn <= 0) {
      spawnGroup(s);
      const gap = range(s.rng, CONFIG.spawnGapMin, CONFIG.spawnGapMax) * (1 + (speed - CONFIG.baseSpeed) / 1400);
      s.spawnIn = gap;
    }
    s.pickupIn -= dx;
    if (s.pickupIn <= 0) {
      spawnPickup(s);
      s.pickupIn = range(s.rng, 340, 760);
    }

    // --- Move obstacles / pickups, cull the ones behind the farmer ---
    for (let i = s.obstacles.length - 1; i >= 0; i--) {
      const o = s.obstacles[i];
      o.x -= dx;
      o.swingT = (o.swingT || 0) + dt;
      if (o.x + o.w < -80) s.obstacles.splice(i, 1);
    }
    for (let i = s.pickups.length - 1; i >= 0; i--) {
      const p = s.pickups[i];
      p.x -= dx;
      p.bob = (p.bob || 0) + dt;
      if (p.x + p.w < -60) s.pickups.splice(i, 1);
    }

    // --- Collisions ---
    const box = turkeyBox(t);
    for (let i = 0; i < s.obstacles.length; i++) {
      const o = s.obstacles[i];
      if (o.passed) continue;
      if (o.x + o.w < box.x) { o.passed = true; s.score += 2; continue; }
      // A mud puddle is only a splash: it slows you a touch, it never hurts.
      if (o.kind === 'puddle') {
        if (boxesOverlap(box, obstacleBox(o)) && !o.splashed) {
          o.splashed = true;
          for (let k = 0; k < 8; k++) s.particles.push({ x: box.x + box.w / 2, y: CONFIG.groundY - 4, vx: (s.rng() - 0.5) * 200, vy: -40 - s.rng() * 120, life: 0.4, maxLife: 0.4, size: 3 + s.rng() * 3, color: '#7fb3d5', kind: 'dust' });
        }
        continue;
      }
      if (boxesOverlap(box, obstacleBox(o))) {
        if (t.invincible > 0) continue;
        events |= EVENT_HIT;
        s.lives -= 1;
        s.caught += 1;
        s.combo = 0;
        t.invincible = CONFIG.invincibleTime;
        s.farmerX = Math.min(60, s.farmerX + CONFIG.farmerCatchUp);
        s.shake = 0.35;
        featherBurst(t.x + 30, t.y + 20);
        AudioSys.hit();
        if (s.lives <= 0) {
          events |= EVENT_OVER;
          s.screen = SCREEN_CAUGHT;
          AudioSys.stopMusic();
          AudioSys.caught();
          finishRun(world);
          return events;
        }
        break;
      }
    }
    for (let i = 0; i < s.pickups.length; i++) {
      const p = s.pickups[i];
      if (p.taken) continue;
      if (boxesOverlap(box, { x: p.x, y: p.y + Math.sin(p.bob * 4) * 5, w: p.w, h: p.h })) {
        p.taken = true;
        events |= EVENT_PICKUP;
        const def = PICKUPS[p.kind];
        s.score += def.score;
        if (p.kind === 'corn') {
          s.combo += 1;
          s.bestCombo = Math.max(s.bestCombo, s.combo);
          if (s.combo > 1) s.score += Math.min(20, s.combo * 2); // combo bonus
          AudioSys.pickup();
        } else if (p.kind === 'feather') {
          t.invincible = Math.max(t.invincible, 3);
          AudioSys.feather();
        } else if (p.kind === 'pie') {
          s.lives = Math.min(CONFIG.lives, s.lives + 1);
          AudioSys.pickup();
        }
        sparkle(p.x + p.w / 2, p.y + p.h / 2, p.kind === 'corn' ? '#ffd94a' : '#fff3b0');
      }
    }

    // --- Escape! Reaching the forest ends the run a winner. ---
    if (s.distance >= CONFIG.escapeDistance) {
      events |= EVENT_ESCAPED;
      s.screen = SCREEN_ESCAPED;
      s.escaped = true;
      AudioSys.stopMusic();
      AudioSys.escaped();
      finishRun(world);
      return events;
    }

    // --- Ambient particles: dust while running, leaves drifting down ---
    if (t.onGround && s.rng() < dt * 14) {
      s.particles.push({ x: t.x + 8, y: CONFIG.groundY - 2, vx: -40 - s.rng() * 40, vy: -20 - s.rng() * 30, life: 0.5, maxLife: 0.5, size: 3 + s.rng() * 4, color: '#d8b98a', kind: 'dust' });
    }
    if (s.rng() < dt * 2.2) {
      s.leaves.push({ x: CONFIG.width + 20, y: range(s.rng, -20, 300), vx: -(30 + s.rng() * 50), vy: 25 + s.rng() * 35, rot: s.rng() * 6.28, vr: (s.rng() - 0.5) * 3, size: 7 + s.rng() * 7, color: pick(s.rng, ['#e07b39', '#d9a441', '#b8452a', '#e8c15a']) });
    }
    updateParticles(s, dt);
    if (s.messageT > 0) s.messageT -= dt;
    if (s.shake > 0) s.shake -= dt;
    return events;
  };

  function finishRun(w) {
    const sc = w.state.score + Math.floor(w.state.distance) * 1;
    w.state.score = sc;
    if (sc > (w.best || 0)) w.best = sc;
  }

  function seedBackground(st) {
    st.clouds = [];
    for (let i = 0; i < 5; i++) st.clouds.push({ x: st.rng() * CONFIG.width, y: 30 + st.rng() * 120, s: 0.6 + st.rng() * 0.9, v: 8 + st.rng() * 10 });
    st.leaves = [];
    for (let i = 0; i < 14; i++) st.leaves.push({ x: st.rng() * CONFIG.width, y: st.rng() * 400, vx: -(30 + st.rng() * 50), vy: 25 + st.rng() * 35, rot: st.rng() * 6.28, vr: (st.rng() - 0.5) * 3, size: 7 + st.rng() * 7, color: pick(st.rng, ['#e07b39', '#d9a441', '#b8452a', '#e8c15a']) });
  }

  function spawnGroup(st) {
    const kinds = STAGE_OBSTACLES[st.stage];
    const kind = pick(st.rng, kinds);
    const def = OBSTACLES[kind];
    const x = CONFIG.width + 40 + st.rng() * 80;
    const y = CONFIG.groundY - def.h;
    st.obstacles.push({ kind: kind, x: x, y: y, w: def.w, h: def.h, duck: def.duck, passed: false, swingT: 0 });
    // Sometimes a second obstacle rides along, close behind the first.
    if (st.rng() < 0.22 && st.stage >= 1) {
      const kind2 = pick(st.rng, kinds);
      const def2 = OBSTACLES[kind2];
      st.obstacles.push({ kind: kind2, x: x + def.w + 150 + st.rng() * 60, y: CONFIG.groundY - def2.h, w: def2.w, h: def2.h, duck: def2.duck, passed: false, swingT: 0 });
    }
  }

  function spawnPickup(st) {
    const roll = st.rng();
    const kind = roll < 0.62 ? 'corn' : roll < 0.85 ? 'pie' : 'feather';
    const def = PICKUPS[kind];
    const x = CONFIG.width + 40;
    // Corn hangs low (grab while running), pie mid-air (jump for it), feather high (double jump).
    const y = kind === 'corn' ? CONFIG.groundY - 90 - st.rng() * 40
      : kind === 'pie' ? CONFIG.groundY - 190 - st.rng() * 60
      : CONFIG.groundY - 300 - st.rng() * 40;
    st.pickups.push({ kind: kind, x: x, y: y, w: def.w, h: def.h, taken: false, bob: 0 });
  }

  function turkeyBox(t) {
    // Forgiving hitbox: a little smaller than the drawing, so near-misses feel fair.
    return { x: t.x + 12, y: t.y + 8, w: t.w - 22, h: t.h - 10 };
  }

  function obstacleBox(o) {
    if (o.kind === 'knife') {
      // The swinging knife's danger is its blade tip: it sweeps low enough to
      // catch a standing turkey, but a sliding turkey ducks clean under it.
      const ang = Math.sin(o.swingT * 3.2) * 0.5;
      const tipX = o.x + o.w / 2 + Math.sin(ang) * 152;
      const tipY = o.y - 40 + Math.cos(ang) * 152;
      return { x: tipX - 18, y: tipY - 40, w: 36, h: 40 };
    }
    if (o.kind === 'puddle') return { x: o.x + 8, y: o.y + 4, w: o.w - 16, h: o.h };
    return { x: o.x + 8, y: o.y + 6, w: o.w - 16, h: o.h - 6 };
  }

  function boxesOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function puff(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      s.particles.push({ x: x, y: y, vx: -30 - s.rng() * 60, vy: -30 - s.rng() * 60, life: 0.45, maxLife: 0.45, size: 3 + s.rng() * 4, color: color, kind: 'dust' });
    }
  }

  function featherBurst(x, y) {
    const cols = ['#8a5a2b', '#a06a35', '#ffffff', '#c98f4a'];
    for (let i = 0; i < 16; i++) {
      s.particles.push({ x: x, y: y, vx: (s.rng() - 0.5) * 320, vy: -60 - s.rng() * 220, life: 0.9, maxLife: 0.9, size: 4 + s.rng() * 5, color: pick(s.rng, cols), kind: 'feather' });
    }
  }

  function sparkle(x, y, color) {
    for (let i = 0; i < 10; i++) {
      s.particles.push({ x: x, y: y, vx: (s.rng() - 0.5) * 200, vy: (s.rng() - 0.5) * 200, life: 0.5, maxLife: 0.5, size: 2 + s.rng() * 3, color: color, kind: 'spark' });
    }
  }

  function updateParticles(st, dt) {
    for (let i = st.particles.length - 1; i >= 0; i--) {
      const p = st.particles[i];
      p.life -= dt;
      if (p.life <= 0) { st.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'feather') p.vy += 500 * dt;
      if (p.kind === 'dust') { p.vx *= 0.98; p.vy *= 0.98; }
    }
    for (let i = st.leaves.length - 1; i >= 0; i--) {
      const l = st.leaves[i];
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      l.rot += l.vr * dt;
      if (l.x < -30 || l.y > CONFIG.height + 20) st.leaves.splice(i, 1);
    }
    for (let i = 0; i < st.clouds.length; i++) {
      const c = st.clouds[i];
      c.x -= c.v * dt;
      if (c.x < -180) { c.x = CONFIG.width + 40; c.y = 30 + st.rng() * 120; }
    }
  }

  seedBackground(s);
  return world;
}
