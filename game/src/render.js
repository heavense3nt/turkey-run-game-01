// Turkey Run — every pixel the game draws: sky, farm, kitchen, turkey, farmer,
// obstacles, pickups, particles, HUD and all four screens. Pure canvas, no images.
'use strict';

const Renderer = {
  draw(ctx, state, best) {
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake * 30, (Math.random() - 0.5) * state.shake * 22);
    }
    this.drawSky(ctx, state);
    this.drawBackdrop(ctx, state);
    this.drawGround(ctx, state);
    this.drawLeaves(ctx, state);
    this.drawPickups(ctx, state);
    this.drawObstacles(ctx, state);
    this.drawTurkey(ctx, state);
    this.drawFarmer(ctx, state);
    this.drawParticles(ctx, state);
    ctx.restore();
    if (state.screen === SCREEN_PLAY || state.screen === SCREEN_PAUSE) this.drawHUD(ctx, state, best);
    if (state.screen === SCREEN_TITLE) this.drawTitle(ctx, state, best);
    if (state.screen === SCREEN_PAUSE) this.drawPause(ctx, state);
    if (state.screen === SCREEN_CAUGHT) this.drawCaught(ctx, state, best);
    if (state.screen === SCREEN_ESCAPED) this.drawEscaped(ctx, state, best);
    if (state.messageT > 0 && state.screen === SCREEN_PLAY) this.drawBanner(ctx, state);
  },

  // --- Scenery ---

  drawSky(ctx, state) {
    const g = ctx.createLinearGradient(0, 0, 0, CONFIG.height);
    if (state.stage >= 2) {
      g.addColorStop(0, '#3a2a1a'); g.addColorStop(0.55, '#7a4a28'); g.addColorStop(1, '#c97e3f');
    } else if (state.stage === 1) {
      g.addColorStop(0, '#f7b733'); g.addColorStop(0.6, '#f9d976'); g.addColorStop(1, '#e8912d');
    } else {
      g.addColorStop(0, '#8ec9ee'); g.addColorStop(0.6, '#cfeef7'); g.addColorStop(1, '#f6c453');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    // Sun (or the kitchen's warm lamp glow in stage 2+).
    ctx.fillStyle = state.stage >= 2 ? '#ffdf8a' : '#fff3b0';
    ctx.beginPath();
    ctx.arc(state.stage >= 2 ? 1080 : 1050, state.stage >= 2 ? 120 : 90, state.stage >= 2 ? 46 : 52, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,243,176,0.35)';
    ctx.beginPath();
    ctx.arc(state.stage >= 2 ? 1080 : 1050, state.stage >= 2 ? 120 : 90, state.stage >= 2 ? 70 : 78, 0, 6.29);
    ctx.fill();
    for (let i = 0; i < state.clouds.length; i++) this.drawCloud(ctx, state.clouds[i]);
  },

  drawCloud(ctx, c) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(c.x, c.y, 26 * c.s, 0, 6.29);
    ctx.arc(c.x + 26 * c.s, c.y - 8 * c.s, 20 * c.s, 0, 6.29);
    ctx.arc(c.x + 52 * c.s, c.y, 24 * c.s, 0, 6.29);
    ctx.fill();
  },

  drawBackdrop(ctx, state) {
    const scroll = state.distance * 50; // px scrolled, for parallax layers
    if (state.stage >= 2) {
      // Kitchen: warm wall, hanging pots and a window with autumn outside.
      ctx.fillStyle = '#5a3a22';
      ctx.fillRect(0, 300, CONFIG.width, 40);
      ctx.fillStyle = '#6e4a2c';
      for (let x = 0; x < CONFIG.width; x += 90) ctx.fillRect(x, 300, 4, 40);
      ctx.fillStyle = '#2c1c10';
      ctx.fillRect(80, 90, 220, 180);
      ctx.fillStyle = '#f6c453';
      ctx.fillRect(92, 102, 196, 156);
      ctx.fillStyle = '#e07b39';
      ctx.beginPath(); ctx.arc(150, 200, 34, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(186, 228, 8, 30);
      // Hanging copper pots.
      for (let i = 0; i < 4; i++) {
        const px = 480 + i * 170;
        ctx.fillStyle = '#b0703a';
        ctx.beginPath(); ctx.arc(px, 150, 34, 0, 3.15); ctx.fill();
        ctx.fillRect(px - 34, 150, 68, 10);
      }
      ctx.fillStyle = '#3a2412';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.fillText('~ THE KITCHEN ~', 560, 330);
      return;
    }
    // Farm: rolling hills, barn, fence line and corn rows.
    ctx.fillStyle = state.stage === 1 ? '#c98a2e' : '#7fb069';
    ctx.beginPath();
    ctx.moveTo(0, 470);
    for (let x = 0; x <= CONFIG.width; x += 80) ctx.lineTo(x, 470 - Math.sin((x + scroll * 0.3) * 0.008) * 26);
    ctx.lineTo(CONFIG.width, CONFIG.groundY);
    ctx.lineTo(0, CONFIG.groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = state.stage === 1 ? '#a86f1f' : '#5d9b4a';
    ctx.beginPath();
    ctx.moveTo(0, 520);
    for (let x = 0; x <= CONFIG.width; x += 80) ctx.lineTo(x, 520 - Math.sin((x + scroll * 0.5) * 0.01) * 18);
    ctx.lineTo(CONFIG.width, CONFIG.groundY);
    ctx.lineTo(0, CONFIG.groundY);
    ctx.closePath();
    ctx.fill();
    // The red barn, drifting by in parallax.
    const barnX = 980 - ((scroll * 0.4) % 1600);
    ctx.fillStyle = '#a63d2f';
    ctx.fillRect(barnX, 380, 170, 130);
    ctx.fillStyle = '#7e2c20';
    ctx.beginPath(); ctx.moveTo(barnX - 12, 384); ctx.lineTo(barnX + 85, 310); ctx.lineTo(barnX + 182, 384); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f3e2c7';
    ctx.fillRect(barnX + 62, 430, 46, 80);
    ctx.strokeStyle = '#7e2c20'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(barnX + 62, 430); ctx.lineTo(barnX + 108, 510); ctx.moveTo(barnX + 108, 430); ctx.lineTo(barnX + 62, 510); ctx.stroke();
    // Fence line.
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, 560); ctx.lineTo(CONFIG.width, 560); ctx.stroke();
    ctx.fillStyle = '#8a5a2b';
    for (let x = 20 - (scroll % 90); x < CONFIG.width; x += 90) ctx.fillRect(x, 528, 8, 44);
    if (state.stage === 1) {
      // Corn rows leaning in the wind.
      ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 5;
      for (let i = 0; i < 9; i++) {
        const cx = 60 + i * 140 - (scroll * 0.6 % 140);
        const lean = Math.sin(state.time * 2 + i) * 8;
        ctx.beginPath(); ctx.moveTo(cx, 540); ctx.quadraticCurveTo(cx + lean, 470, cx + lean * 2, 420); ctx.stroke();
        ctx.fillStyle = '#e8c15a';
        ctx.beginPath(); ctx.ellipse(cx + lean * 2, 430, 10, 22, 0.3, 0, 6.29); ctx.fill();
      }
    }
  },

  drawGround(ctx, state) {
    const scroll = state.distance * 50;
    ctx.fillStyle = state.stage >= 2 ? '#4a2c17' : '#b07a3e';
    ctx.fillRect(0, CONFIG.groundY, CONFIG.width, CONFIG.height - CONFIG.groundY);
    ctx.fillStyle = state.stage >= 2 ? '#5d3a20' : '#c98f4a';
    ctx.fillRect(0, CONFIG.groundY, CONFIG.width, 10);
    // Dirt speckles scrolling with the world.
    ctx.fillStyle = state.stage >= 2 ? '#6e4526' : '#a06a35';
    for (let i = 0; i < 40; i++) {
      const x = ((i * 173) % 1300 - (scroll % 1300) + 1300) % 1300 - 10;
      const y = CONFIG.groundY + 22 + ((i * 47) % 80);
      ctx.fillRect(x, y, 14, 5);
    }
    if (state.stage < 2) {
      // Grass tufts at the ground line.
      ctx.strokeStyle = '#5d9b4a'; ctx.lineWidth = 3;
      for (let i = 0; i < 26; i++) {
        const x = ((i * 211) % 1300 - (scroll % 1300) + 1300) % 1300 - 10;
        ctx.beginPath(); ctx.moveTo(x, CONFIG.groundY); ctx.lineTo(x - 4, CONFIG.groundY - 12); ctx.moveTo(x + 5, CONFIG.groundY); ctx.lineTo(x + 9, CONFIG.groundY - 11); ctx.stroke();
      }
    }
  },

  drawLeaves(ctx, state) {
    for (let i = 0; i < state.leaves.length; i++) {
      const l = state.leaves[i];
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(l.rot);
      ctx.fillStyle = l.color;
      ctx.beginPath(); ctx.ellipse(0, 0, l.size, l.size * 0.55, 0, 0, 6.29); ctx.fill();
      ctx.restore();
    }
  },

  // --- Actors ---

  drawTurkey(ctx, state) {
    const t = state.turkey;
    if (t.invincible > 0 && Math.floor(state.time * 12) % 2 === 0 && state.screen === SCREEN_PLAY) return; // mercy blink
    const squashY = t.squash > 0 ? 1 - t.squash * 1.6 : 1;
    const squashX = t.squash > 0 ? 1 + t.squash * 1.2 : 1;
    const legSwing = t.onGround ? Math.sin(t.runPhase * 6) * 10 : 6;
    const sliding = t.sliding > 0;
    ctx.save();
    ctx.translate(t.x + t.w / 2, t.y + t.h);
    ctx.scale(squashX, squashY);
    if (sliding) ctx.rotate(0.12);
    // Fanned tail feathers.
    ctx.fillStyle = '#8a5a2b';
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.32 - 0.1);
      ctx.beginPath(); ctx.ellipse(-26, -46, 9, 30, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = i === 0 ? '#c98f4a' : '#8a5a2b';
      ctx.restore();
    }
    ctx.fillStyle = '#a06a35';
    ctx.beginPath(); ctx.ellipse(-14, -34, 9, 26, -0.5, 0, 6.29); ctx.fill();
    // Body.
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath(); ctx.ellipse(0, -30, 30, 26, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#a06a35';
    ctx.beginPath(); ctx.ellipse(2, -26, 22, 18, 0, 0, 6.29); ctx.fill();
    // Wing, flapping while running.
    const flap = t.onGround ? Math.sin(t.runPhase * 8) * 0.25 : -0.5;
    ctx.save();
    ctx.translate(-4, -34); ctx.rotate(flap);
    ctx.fillStyle = '#6e4520';
    ctx.beginPath(); ctx.ellipse(0, 0, 20, 12, -0.4, 0, 6.29); ctx.fill();
    ctx.restore();
    // Legs.
    ctx.strokeStyle = '#e8a13c'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -8); ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(8, -8); ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();
    // Neck and head.
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(22, -48); ctx.quadraticCurveTo(30, -66, 30, -72); ctx.stroke();
    ctx.fillStyle = '#f3e2c7';
    ctx.beginPath(); ctx.arc(32, -76, 13, 0, 6.29); ctx.fill();
    // Beak, wattle and panicked eye.
    ctx.fillStyle = '#e07b39';
    ctx.beginPath(); ctx.moveTo(42, -80); ctx.lineTo(56, -75); ctx.lineTo(42, -71); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.ellipse(38, -66, 4, 7, 0.2, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#1d1206';
    ctx.beginPath(); ctx.arc(36, -79, 3.2, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(37.5, -80.5, 1.2, 0, 6.29); ctx.fill();
    // Little red comb on top.
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.arc(30, -89, 5, 0, 6.29); ctx.fill();
    ctx.restore();
  },

  drawFarmer(ctx, state) {
    const fx = state.farmerX;
    if (fx < -150) return;
    const bob = Math.sin(state.farmerPhase * 6) * 4;
    const x = fx;
    const y = CONFIG.groundY;
    ctx.save();
    ctx.translate(x, y + bob);
    // Pitchfork, held high and waving.
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(52, -10); ctx.lineTo(66, -150); ctx.stroke();
    ctx.strokeStyle = '#c0c0c0'; ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(66 + i * 8, -150); ctx.lineTo(66 + i * 8, -172); ctx.stroke();
    }
    // Body: blue overalls, red shirt.
    ctx.fillStyle = '#2e5fa3';
    ctx.fillRect(8, -78, 44, 78);
    ctx.fillStyle = '#b03a2e';
    ctx.fillRect(4, -104, 52, 30);
    ctx.fillStyle = '#2e5fa3';
    ctx.fillRect(14, -104, 8, 26);
    ctx.fillRect(38, -104, 8, 26);
    // Arms reaching for the turkey.
    ctx.strokeStyle = '#b03a2e'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    const reach = Math.sin(state.farmerPhase * 6) * 6;
    ctx.beginPath(); ctx.moveTo(48, -96); ctx.lineTo(72, -70 + reach); ctx.stroke();
    // Head, beard and straw hat.
    ctx.fillStyle = '#f0c08a';
    ctx.beginPath(); ctx.arc(30, -122, 17, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#e8e0c8';
    ctx.beginPath(); ctx.ellipse(30, -136, 30, 8, 0, 0, 6.29); ctx.fill();
    ctx.fillRect(14, -158, 32, 24);
    ctx.fillStyle = '#5a3a22';
    ctx.beginPath(); ctx.arc(30, -108, 12, 0, 3.15); ctx.fill();
    ctx.fillStyle = '#1d1206';
    ctx.beginPath(); ctx.arc(36, -124, 2.6, 0, 6.29); ctx.fill();
    // Legs mid-chase.
    ctx.strokeStyle = '#2e3d55'; ctx.lineWidth = 8;
    const leg = Math.sin(state.farmerPhase * 6) * 12;
    ctx.beginPath(); ctx.moveTo(18, -4); ctx.lineTo(18 + leg, 0); ctx.moveTo(42, -4); ctx.lineTo(42 - leg, 0); ctx.stroke();
    ctx.restore();
    // Warning label when he is close (only mid-run, never over an end screen).
    if (fx > -40 && state.screen === SCREEN_PLAY) {
      ctx.fillStyle = '#c0392b';
      ctx.font = 'bold 22px Georgia, serif';
      ctx.fillText("HE'S RIGHT BEHIND YOU!", 120, 120);
    }
  },

  drawObstacles(ctx, state) {
    for (let i = 0; i < state.obstacles.length; i++) {
      const o = state.obstacles[i];
      if (o.kind === 'hay') this.drawHay(ctx, o);
      else if (o.kind === 'fence') this.drawFence(ctx, o);
      else if (o.kind === 'puddle') this.drawPuddle(ctx, o);
      else if (o.kind === 'scarecrow') this.drawScarecrow(ctx, o);
      else if (o.kind === 'stalk') this.drawStalk(ctx, o);
      else if (o.kind === 'knife') this.drawKnife(ctx, o);
      else if (o.kind === 'oven') this.drawOven(ctx, o);
      else if (o.kind === 'pot') this.drawPot(ctx, o);
      else if (o.kind === 'rollingpin') this.drawRollingPin(ctx, o);
    }
  },

  drawHay(ctx, o) {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, o.y + o.h - 8, o.w / 2, o.h / 2, 0, 3.14, 0); ctx.fill();
    ctx.fillRect(o.x, o.y + o.h / 2 - 4, o.w, o.h / 2 - 4);
    ctx.strokeStyle = '#b8862f'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(o.x + 10 + i * 20, o.y + 12); ctx.lineTo(o.x + 16 + i * 20, o.y + o.h - 10); ctx.stroke();
    }
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(o.x + o.w / 2 - 3, o.y - 6, 6, 12);
  },

  drawFence(ctx, o) {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(o.x + 6, o.y, 10, o.h);
    ctx.fillRect(o.x + o.w - 16, o.y, 10, o.h);
    ctx.fillStyle = '#a06a35';
    ctx.fillRect(o.x, o.y + 10, o.w, 12);
    ctx.fillRect(o.x, o.y + 42, o.w, 12);
  },

  drawPuddle(ctx, o) {
    ctx.fillStyle = '#7fb3d5';
    ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.ellipse(o.x + o.w / 2 - 18, o.y + o.h / 2 - 2, 22, 3, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#5a3a22';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('MUD!', o.x + o.w / 2 - 16, o.y - 6);
  },

  drawScarecrow(ctx, o) {
    ctx.strokeStyle = '#6e4520'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(o.x + o.w / 2, o.y + 10); ctx.lineTo(o.x + o.w / 2, o.y + o.h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(o.x + 4, o.y + 40); ctx.lineTo(o.x + o.w - 4, o.y + 40); ctx.stroke();
    ctx.fillStyle = '#e8c15a';
    ctx.beginPath(); ctx.arc(o.x + o.w / 2, o.y + 16, 14, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#7e2c20';
    ctx.beginPath(); ctx.moveTo(o.x + o.w / 2 - 16, o.y + 4); ctx.lineTo(o.x + o.w / 2 + 16, o.y + 4); ctx.lineTo(o.x + o.w / 2, o.y + 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a6ea5';
    ctx.fillRect(o.x + 8, o.y + 34, o.w - 16, 40);
    ctx.fillStyle = '#1d1206';
    ctx.beginPath(); ctx.arc(o.x + o.w / 2 - 5, o.y + 14, 2, 0, 6.29); ctx.arc(o.x + o.w / 2 + 5, o.y + 14, 2, 0, 6.29); ctx.fill();
  },

  drawStalk(ctx, o) {
    ctx.strokeStyle = '#4a7a2e'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(o.x + o.w / 2, o.y + o.h); ctx.quadraticCurveTo(o.x + o.w / 2 + 14, o.y + o.h / 2, o.x + o.w / 2 + 6, o.y); ctx.stroke();
    ctx.fillStyle = '#e8c15a';
    ctx.beginPath(); ctx.ellipse(o.x + o.w / 2 + 6, o.y + 18, 12, 30, 0.1, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#d9a441';
    ctx.beginPath(); ctx.ellipse(o.x + o.w / 2 - 12, o.y + 60, 16, 8, -0.5, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(o.x + o.w / 2 + 22, o.y + 90, 16, 8, 0.5, 0, 6.29); ctx.fill();
  },

  drawKnife(ctx, o) {
    // A carving knife on a string, swinging from the kitchen ceiling: slide under it.
    const swing = Math.sin(o.swingT * 3.2) * 0.5;
    const px = o.x + o.w / 2;
    ctx.save();
    ctx.translate(px, o.y - 40);
    ctx.rotate(swing);
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 60); ctx.stroke();
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(-7, 58, 14, 34);
    ctx.fillStyle = '#dfe6ea';
    ctx.beginPath(); ctx.moveTo(-6, 92); ctx.lineTo(6, 92); ctx.lineTo(0, 152); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(-2, 96, 3, 40);
    ctx.restore();
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText('SLIDE!', o.x + o.w / 2 - 22, o.y + o.h + 18);
  },

  drawOven(ctx, o) {
    const flicker = Math.sin(o.swingT * 9) * 4;
    ctx.fillStyle = '#3a3a3a';
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.fillStyle = '#555555';
    ctx.fillRect(o.x + 6, o.y + 6, o.w - 12, 22);
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath();
    ctx.moveTo(o.x + 22, o.y + o.h - 12);
    ctx.quadraticCurveTo(o.x + 30, o.y + 46 + flicker, o.x + 44, o.y + o.h - 12);
    ctx.quadraticCurveTo(o.x + 55, o.y + 52 + flicker, o.x + 66, o.y + o.h - 12);
    ctx.quadraticCurveTo(o.x + 78, o.y + 46 + flicker, o.x + 88, o.y + o.h - 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.moveTo(o.x + 36, o.y + o.h - 12);
    ctx.quadraticCurveTo(o.x + 44, o.y + 66 + flicker, o.x + 55, o.y + o.h - 12);
    ctx.quadraticCurveTo(o.x + 66, o.y + 66 + flicker, o.x + 74, o.y + o.h - 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#222222'; ctx.lineWidth = 3;
    ctx.strokeRect(o.x + 14, o.y + 34, o.w - 28, o.h - 48);
    ctx.fillStyle = '#e07b39';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText('HOT!', o.x + o.w / 2 - 16, o.y - 8);
    ctx.fillStyle = 'rgba(255,157,46,0.25)';
    ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, o.y + o.h - 10, 70, 26, 0, 0, 6.29); ctx.fill();
  },

  drawPot(ctx, o) {
    ctx.fillStyle = '#2c2c2c';
    ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, o.y + o.h - 8, o.w / 2, o.h / 2 - 6, 0, 3.14, 0); ctx.fill();
    ctx.fillRect(o.x, o.y + o.h / 2 - 8, o.w, o.h / 2);
    ctx.fillStyle = '#e8e0c8';
    ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, o.y + 10, o.w / 2 - 6, 8, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#7fb3d5';
    ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, o.y + 10, o.w / 2 - 12, 5, 0, 0, 6.29); ctx.fill();
    // Steam.
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(o.x + o.w / 2 - 14, o.y - 4);
    ctx.quadraticCurveTo(o.x + o.w / 2 - 20, o.y - 20, o.x + o.w / 2 - 12, o.y - 32);
    ctx.moveTo(o.x + o.w / 2 + 14, o.y - 4);
    ctx.quadraticCurveTo(o.x + o.w / 2 + 20, o.y - 20, o.x + o.w / 2 + 12, o.y - 32);
    ctx.stroke();
  },

  drawRollingPin(ctx, o) {
    const roll = o.swingT * 6;
    ctx.save();
    ctx.translate(o.x + o.w / 2, o.y + o.h / 2);
    ctx.rotate(roll * 0.05);
    ctx.fillStyle = '#d9b98a';
    ctx.beginPath(); ctx.ellipse(0, 0, 52, 14, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-66, -4, 16, 8);
    ctx.fillRect(50, -4, 16, 8);
    ctx.restore();
  },

  drawPickups(ctx, state) {
    for (let i = 0; i < state.pickups.length; i++) {
      const p = state.pickups[i];
      if (p.taken) continue;
      const bobY = Math.sin(p.bob * 4) * 5;
      const glow = 0.5 + Math.sin(p.bob * 5) * 0.2;
      ctx.fillStyle = 'rgba(255,217,74,' + glow.toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(p.x + p.w / 2, p.y + bobY + p.h / 2, 30, 0, 6.29); ctx.fill();
      if (p.kind === 'corn') {
        ctx.fillStyle = '#ffd94a';
        ctx.beginPath(); ctx.ellipse(p.x + 17, p.y + bobY + 20, 11, 18, 0, 0, 6.29); ctx.fill();
        ctx.fillStyle = '#e8b62a';
        for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { ctx.beginPath(); ctx.arc(p.x + 12 + c * 10, p.y + bobY + 10 + r * 10, 2.5, 0, 6.29); ctx.fill(); }
        ctx.fillStyle = '#4a7a2e';
        ctx.beginPath(); ctx.moveTo(p.x + 17, p.y + bobY + 2); ctx.lineTo(p.x + 8, p.y + bobY - 8); ctx.lineTo(p.x + 26, p.y + bobY - 8); ctx.closePath(); ctx.fill();
      } else if (p.kind === 'feather') {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(p.x + 20, p.y + bobY + 20, 8, 18, 0.4, 0, 6.29); ctx.fill();
        ctx.fillStyle = '#ffd94a';
        ctx.beginPath(); ctx.ellipse(p.x + 20, p.y + bobY + 20, 3, 10, 0.4, 0, 6.29); ctx.fill();
      } else {
        // Pumpkin pie slice.
        ctx.fillStyle = '#e07b39';
        ctx.beginPath(); ctx.moveTo(p.x + 4, p.y + bobY + 26); ctx.lineTo(p.x + 40, p.y + bobY + 26); ctx.lineTo(p.x + 22, p.y + bobY + 4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#d9b98a';
        ctx.fillRect(p.x + 4, p.y + bobY + 26, 36, 6);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(p.x + 22, p.y + bobY + 10, 5, 0, 6.29); ctx.fill();
      }
    }
  },

  drawParticles(ctx, state) {
    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      if (p.kind === 'feather') {
        ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size, p.size * 0.5, p.life * 4, 0, 6.29); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.29); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  },

  // --- HUD and screens ---

  panel(ctx, x, y, w, h, alpha) {
    ctx.fillStyle = 'rgba(29,18,6,' + (alpha === undefined ? 0.72 : alpha) + ')';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,74,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.stroke();
  },

  drawHUD(ctx, state, best) {
    // Top bar: score, distance, stage, hearts, farmer meter.
    this.panel(ctx, 16, 14, 560, 64, 0.66);
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('SCORE ' + state.score, 34, 42);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText(Math.floor(state.distance) + ' m', 34, 68);
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(CONFIG.stageNames[state.stage], 300, 42);
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px Georgia, serif';
    const left = Math.max(0, CONFIG.escapeDistance - Math.floor(state.distance));
    ctx.fillText(left + ' m to the forest', 300, 68);
    // Hearts.
    for (let i = 0; i < CONFIG.lives; i++) {
      const hx = 600 + i * 44;
      ctx.fillStyle = i < state.lives ? '#e63946' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(hx, 36, 11, 0, 6.29); ctx.arc(hx + 20, 36, 11, 0, 6.29);
      ctx.fill();
      ctx.beginPath(); ctx.moveTo(hx - 9, 40); ctx.lineTo(hx + 30, 40); ctx.lineTo(hx + 10, 60); ctx.closePath(); ctx.fill();
    }
    // Farmer proximity meter.
    this.panel(ctx, 16, 90, 300, 46, 0.66);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText('FARMER', 30, 110);
    const closeness = Math.max(0, Math.min(1, (state.farmerX + 170) / 230));
    ctx.fillStyle = '#3a2412';
    ctx.fillRect(110, 100, 180, 14);
    ctx.fillStyle = closeness > 0.6 ? '#e63946' : '#e07b39';
    ctx.fillRect(110, 100, 180 * closeness, 14);
    if (state.combo > 1) {
      ctx.fillStyle = '#ffd94a';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.fillText('COMBO x' + state.combo, 760, 44);
    }
    if (best > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.font = '16px Georgia, serif';
      ctx.fillText('BEST ' + best, 760, 70);
    }
  },

  drawBanner(ctx, state) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.messageT);
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#1d1206'; ctx.shadowBlur = 12;
    ctx.fillText(state.message, CONFIG.width / 2, 200);
    ctx.restore();
    ctx.textAlign = 'left';
  },

  drawTitle(ctx, state, best) {
    ctx.fillStyle = 'rgba(29,18,6,0.45)';
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    this.panel(ctx, 240, 90, 800, 420, 0.85);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('TURKEY RUN', 640, 180);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 28px Georgia, serif';
    ctx.fillText('The Great Thanksgiving Escape', 640, 222);
    ctx.font = '18px Georgia, serif';
    ctx.fillStyle = '#f3e2c7';
    ctx.fillText('Thanksgiving is coming. The farmer has the oven hot and the carving', 640, 272);
    ctx.fillText('knife sharpened. Run 2,000 metres to the forest — or become dinner.', 640, 298);
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('SPACE / CLICK — jump (twice for a double jump)', 640, 348);
    ctx.fillText('DOWN / S — slide under the swinging knife', 640, 376);
    ctx.fillText('Grab corn for points, pie for a life, a golden feather for a shield', 640, 404);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('— PRESS SPACE OR CLICK TO START —', 640, 462);
    if (best > 0) {
      ctx.fillStyle = '#ffd94a';
      ctx.font = 'bold 18px Georgia, serif';
      ctx.fillText('Best escape score: ' + best, 640, 492);
    }
    ctx.textAlign = 'left';
  },

  drawPause(ctx, state) {
    ctx.fillStyle = 'rgba(29,18,6,0.55)';
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 56px Georgia, serif';
    ctx.fillText('PAUSED', 640, 330);
    ctx.fillStyle = '#ffffff';
    ctx.font = '22px Georgia, serif';
    ctx.fillText('Press P or click to keep running', 640, 380);
    ctx.textAlign = 'left';
  },

  endPanel(ctx, title, titleColor, lines, best, state) {
    this.panel(ctx, 240, 110, 800, 440, 0.88);
    ctx.textAlign = 'center';
    ctx.fillStyle = titleColor;
    ctx.font = 'bold 58px Georgia, serif';
    ctx.fillText(title, 640, 190);
    ctx.fillStyle = '#ffffff';
    ctx.font = '22px Georgia, serif';
    let y = 240;
    for (let i = 0; i < lines.length; i++) { ctx.fillText(lines[i], 640, y); y += 34; }
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('SCORE ' + state.score + '   •   ' + Math.floor(state.distance) + ' m   •   BEST ' + Math.max(best, state.score), 640, y + 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText('— PRESS SPACE OR CLICK TO RUN AGAIN —', 640, y + 62);
    ctx.textAlign = 'left';
  },

  drawCaught(ctx, state, best) {
    this.endPanel(ctx, 'CAUGHT!', '#e63946', [
      'The farmer got you. The oven was already warm.',
      'You ran ' + Math.floor(state.distance) + ' m and took ' + state.caught + ' hit' + (state.caught === 1 ? '' : 's') + ' too many.',
      'Best combo this run: x' + state.bestCombo + '.',
    ], best, state);
  },

  drawEscaped(ctx, state, best) {
    this.endPanel(ctx, 'ESCAPED!', '#7fb069', [
      'You made it to the forest! No oven, no carving knife,',
      'just cornfields, friends and a very confused farmer.',
      'Best combo this run: x' + state.bestCombo + '. Happy Thanksgiving!',
    ], best, state);
  },
};
