// Turkey Run — the game loop: screens, timing, input wiring and the test hooks.
// Owns the canvas and the world; the rules live in world.js, the art in render.js.
'use strict';

(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') || 7) >>> 0 || 7;
  const shot = params.get('shot') || '';

  const world = makeWorld(seed);
  let last = performance.now();
  let shotStaged = false;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const input = Input.consume();
    const state = world.state;

    if (shot) {
      // Deterministic screenshot mode: stage once, then hold the frame still.
      if (!shotStaged) {
        const screen = stageShot(shot, world, seed);
        world.state.screen = screen;
        shotStaged = true;
      }
      Renderer.draw(ctx, world.state, world.best || 0);
      return; // no loop: one painted frame is the screenshot
    }

    if (state.screen === SCREEN_TITLE) {
      if (input.any) { AudioSys.ensure(); AudioSys.click(); world.startRun(); }
      // Idle life behind the title: clouds and leaves drift.
      state.time += dt;
      for (let i = 0; i < state.clouds.length; i++) { const c = state.clouds[i]; c.x -= c.v * dt; if (c.x < -180) { c.x = CONFIG.width + 40; c.y = 30 + Math.random() * 120; } }
      for (let i = 0; i < state.leaves.length; i++) { const l = state.leaves[i]; l.x += l.vx * dt; l.y += l.vy * dt; l.rot += l.vr * dt; if (l.x < -30) { l.x = CONFIG.width + 20; l.y = Math.random() * 300; } }
      state.turkey.runPhase += dt * 8;
    } else if (state.screen === SCREEN_PLAY) {
      world.step(dt, { jump: input.jump, slide: input.slide });
    } else if (state.screen === SCREEN_PAUSE) {
      if (input.any) { state.screen = SCREEN_PLAY; AudioSys.click(); }
    } else if (state.screen === SCREEN_CAUGHT || state.screen === SCREEN_ESCAPED) {
      if (input.any) { AudioSys.click(); world.startRun(); }
      // Confetti feathers drift over the end screen.
      state.time += dt;
      if (state.screen === SCREEN_ESCAPED && Math.random() < dt * 20) {
        state.particles.push({ x: Math.random() * CONFIG.width, y: -10, vx: (Math.random() - 0.5) * 40, vy: 60 + Math.random() * 80, life: 2.5, maxLife: 2.5, size: 4 + Math.random() * 5, color: ['#ffd94a', '#e07b39', '#ffffff', '#7fb069'][Math.floor(Math.random() * 4)], kind: 'feather' });
      }
      for (let i = state.particles.length - 1; i >= 0; i--) {
        const p = state.particles[i];
        p.life -= dt;
        if (p.life <= 0) { state.particles.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt;
      }
    }

    Renderer.draw(ctx, state, world.best || 0);
    requestAnimationFrame(frame);
  }

  Input.init(canvas, {
    onPause() {
      const state = world.state;
      if (state.screen === SCREEN_PLAY) { state.screen = SCREEN_PAUSE; AudioSys.click(); }
      else if (state.screen === SCREEN_PAUSE) { state.screen = SCREEN_PLAY; AudioSys.click(); }
    },
    onMute() {
      AudioSys.muted = !AudioSys.muted;
      if (AudioSys.muted) AudioSys.stopMusic();
      else if (world.state.screen === SCREEN_PLAY) AudioSys.startMusic();
    },
    onConfirm() { /* Enter falls through to the screen's any-input handling. */ },
    onPointer() { /* Pointer input is consumed through Input.consume(). */ },
  });

  // Test hooks for the headless play-test: read the live state and force endings.
  // They only ever read or drive the same rules a player drives.
  window.TURKEY_RUN = {
    state: function () { return world.state; },
    best: function () { return world.best || 0; },
    version: 'turkey-run-1.0.0',
  };

  if (shot) {
    // Paint the staged shot immediately, without waiting for the loop.
    const screen = stageShot(shot, world, seed);
    world.state.screen = screen;
    shotStaged = true;
    Renderer.draw(ctx, world.state, world.best || 0);
  }
  requestAnimationFrame(frame);
})();
