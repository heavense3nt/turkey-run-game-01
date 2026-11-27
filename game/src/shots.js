// Turkey Run — deterministic screenshot scenes behind ?shot=start|play|caught|escaped.
// Each one plays the real rules forward from a fresh seeded world, steered by a
// simple autopilot, so the frame is what a short real game looks like and the same
// seed always gives the same frame. No screenshot is staged by hand.
'use strict';

const SHOT_SECONDS = { start: 4, play: 22, caught: 600, escaped: 600 };
const STEP = 1 / 60;

// The autopilot: jump when an obstacle is close and low enough to clear, slide
// under a swinging knife, and grab corn by jumping when it hangs above.
// Jump is edge-triggered: each obstacle is jumped for once (pilotJumped), and
// the double jump is spent once, and only on a *different* obstacle than the
// one the first jump was for (pilotJumpTarget) — so a held jump signal never
// wastes the second jump on the obstacle already being cleared.
function autopilot(state, skill) {
  const t = state.turkey;
  // How far ahead the pilot can see grows with speed; a clumsy pilot sees less.
  const horizon = skill * (260 + state.speed * 0.6);
  // Jump so the turkey is above the obstacle through the whole overlap window.
  const jumpLead = (64 + state.speed * 0.30) * (0.3 + 0.7 * skill);
  let wantJump = false;
  let wantSlide = false;
  let nearest = null;
  let next = null; // nearest obstacle that is not the one being jumped over
  for (let i = 0; i < state.obstacles.length; i++) {
    const o = state.obstacles[i];
    if (o.x + o.w < t.x || o.x > t.x + horizon) continue;
    if (o.duck) { if (o.x - t.x < 150) wantSlide = true; continue; }
    if (o.kind === 'puddle') continue; // a puddle is only a splash: run through it
    if (nearest === null || o.x < nearest.x) nearest = o;
    if (o !== state.pilotJumpTarget && (next === null || o.x < next.x)) next = o;
  }
  if (nearest !== null) {
    if (t.onGround && nearest.x - t.x < jumpLead && !nearest.pilotJumped) {
      wantJump = true;
      nearest.pilotJumped = true;
      state.pilotJumpTarget = nearest;
    } else if (!t.onGround && t.jumps === 1 && next !== null
        && next.x - t.x < 130 && next.x + next.w > t.x && !next.pilotDouble) {
      // Tight sequence: spend the double jump on the next obstacle — but only
      // when the current arc would NOT clear it. A double jump spent while
      // already high enough just stretches the flight into the obstacle after.
      const distToBox = Math.max(0, next.x - (t.x + 64));
      const tArr = distToBox / state.speed;
      const feetH = CONFIG.groundY - (t.y + t.h);
      const hNow = feetH + (-t.vy) * tArr - 0.5 * CONFIG.gravity * tArr * tArr;
      const hDouble = feetH + CONFIG.doubleJumpSpeed * tArr - 0.5 * CONFIG.gravity * tArr * tArr;
      const need = next.h + 24;
      if (hNow < need && hDouble >= need) {
        wantJump = true;
        next.pilotDouble = true;
      }
    }
  }
  if (!wantJump && t.onGround) {
    // Only chase a high pickup when nothing dangerous is coming: a jump spent
    // on corn lands the turkey right on the next obstacle.
    let dangerNear = false;
    for (let i = 0; i < state.obstacles.length; i++) {
      const o = state.obstacles[i];
      if (o.kind !== 'puddle' && o.x + o.w > t.x && o.x - t.x < 500) { dangerNear = true; break; }
    }
    if (!dangerNear) {
      for (let i = 0; i < state.pickups.length; i++) {
        const p = state.pickups[i];
        if (p.taken) continue;
        if (p.y < CONFIG.groundY - 200 && p.x > t.x && p.x - t.x < 130) { wantJump = true; state.pilotJumpTarget = null; break; }
      }
    }
  }
  return { jump: wantJump, slide: wantSlide };
}

// Run the world forward for one shot and return the screen to draw over it.
function stageShot(name, world, seed) {
  world.reset(seed);
  const state = world.state;
  if (name !== 'play' && name !== 'caught' && name !== 'escaped') {
    // Title: let the farm idle behind the panel for a few seconds.
    state.screen = SCREEN_TITLE;
    for (let i = 0; i < SHOT_SECONDS.start / STEP; i++) {
      state.time += STEP;
      state.turkey.runPhase += STEP * 8;
      for (let j = 0; j < state.clouds.length; j++) { const c = state.clouds[j]; c.x -= c.v * STEP; if (c.x < -180) c.x = CONFIG.width + 40; }
      for (let j = 0; j < state.leaves.length; j++) { const l = state.leaves[j]; l.x += l.vx * STEP; l.y += l.vy * STEP; l.rot += l.vr * STEP; }
    }
    return SCREEN_TITLE;
  }
  state.screen = SCREEN_PLAY;
  const skill = name === 'caught' ? 0.25 : 1.0; // a clumsy pilot gets caught
  // 2,000 m at ~500 px/s is ~200 s of simulation: give the escape run room.
  const limit = name === 'escaped' ? 20000 : SHOT_SECONDS[name] / STEP;
  for (let i = 0; i < limit; i++) {
    const events = world.step(STEP, autopilot(state, skill));
    if (events & EVENT_OVER) return SCREEN_CAUGHT;
    if (events & EVENT_ESCAPED) return SCREEN_ESCAPED;
  }
  return state.screen;
}
