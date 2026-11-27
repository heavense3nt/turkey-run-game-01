// Turkey Run — keyboard and mouse input. Jump, double jump, slide, pause, mute.
'use strict';

// Edge-triggered inputs: main.js consumes them once per frame, so holding a key
// does not keep jumping.
const Input = {
  jumpQueued: false,
  slideQueued: false,
  anyQueued: false,
  keysDown: {},

  init(canvas, handlers) {
    const self = this;
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (!e.repeat) { self.jumpQueued = true; self.anyQueued = true; }
        self.keysDown.jump = true;
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        if (!e.repeat) { self.slideQueued = true; self.anyQueued = true; }
        self.keysDown.slide = true;
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (!e.repeat) handlers.onPause();
      } else if (e.code === 'KeyM') {
        if (!e.repeat) handlers.onMute();
      } else if (e.code === 'Enter') {
        if (!e.repeat) { self.anyQueued = true; handlers.onConfirm(); }
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') self.keysDown.jump = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') self.keysDown.slide = false;
    });
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      // Clicking the upper half jumps; the lower half slides — mouse-only players
      // get both moves without a keyboard.
      const rect = canvas.getBoundingClientRect();
      const y = (e.clientY - rect.top) * (CONFIG.height / rect.height);
      if (y < CONFIG.height * 0.55) { self.jumpQueued = true; }
      else { self.slideQueued = true; }
      self.anyQueued = true;
      handlers.onPointer();
    });
    // Never let the page scroll away from the game on touch devices.
    canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  },

  // Take the frame's inputs and clear the edge triggers.
  consume() {
    const out = {
      jump: this.jumpQueued,
      slide: this.slideQueued || !!this.keysDown.slide,
      any: this.anyQueued,
    };
    this.jumpQueued = false;
    this.slideQueued = false;
    this.anyQueued = false;
    return out;
  },
};
