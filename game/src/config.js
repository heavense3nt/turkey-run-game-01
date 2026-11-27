// Turkey Run — tuning constants. One place for every number the game balances on.
'use strict';

const CONFIG = {
  width: 1280,
  height: 720,
  groundY: 608,          // top of the dirt the turkey runs on
  gravity: 2600,         // px / s^2
  jumpSpeed: 1050,       // px / s, first jump (apex ~212 px, clears the tallest stalk)
  doubleJumpSpeed: 900,  // px / s, second jump in the air
  slideTime: 0.55,       // seconds a slide lasts
  baseSpeed: 340,        // world scroll px / s at the start
  maxSpeed: 640,         // world scroll px / s at full tilt
  speedPerMetre: 0.10,   // extra scroll speed per metre run
  playerX: 230,          // turkey's fixed screen x
  playerW: 74,
  playerH: 78,
  slideH: 46,
  lives: 3,
  escapeDistance: 2000, // metres to the forest = escaped
  stageLength: 500,      // metres per stage
  stageNames: ['THE FARMYARD', 'THE CORNFIELD', 'THE KITCHEN', 'THE GREAT ESCAPE'],
  spawnGapMin: 420,      // px between obstacle groups, shrinks as speed rises
  spawnGapMax: 720,
  cornScore: 10,
  featherScore: 50,
  pieScore: 25,
  meterPerPx: 0.02,      // metres per scrolled pixel
  invincibleTime: 1.6,   // seconds of mercy after a hit
  farmerCatchUp: 34,     // px the farmer lunges forward on each hit
  farmerFallBack: 1.1,   // px per second the farmer drifts back while you run clean
};

// Obstacle catalogue: kind -> size, look and danger. The world spawns these by stage.
const OBSTACLES = {
  hay:      { w: 92,  h: 64,  duck: false, score: 0 },
  fence:    { w: 66,  h: 78,  duck: false, score: 0 },
  puddle:   { w: 130, h: 14,  duck: false, score: 0 },
  scarecrow:{ w: 70,  h: 120, duck: false, score: 0 },
  stalk:    { w: 54,  h: 150, duck: false, score: 0 },
  knife:    { w: 96,  h: 150, duck: true,  score: 0 },  // swinging carving knife: slide under it
  oven:     { w: 110, h: 118, duck: false, score: 0 },
  pot:      { w: 88,  h: 62,  duck: false, score: 0 },
  rollingpin:{ w: 120, h: 34, duck: false, score: 0 },  // rolls along the ground: jump it
};

// Which obstacles each stage throws at the turkey.
const STAGE_OBSTACLES = [
  ['hay', 'fence', 'puddle'],
  ['hay', 'fence', 'scarecrow', 'stalk', 'puddle'],
  ['oven', 'knife', 'pot', 'rollingpin', 'fence'],
  ['oven', 'knife', 'pot', 'rollingpin', 'scarecrow', 'stalk', 'hay'],
];

// Pickups the turkey can grab mid-run.
const PICKUPS = {
  corn:    { w: 34, h: 40, score: CONFIG.cornScore },
  feather: { w: 40, h: 40, score: CONFIG.featherScore },
  pie:     { w: 44, h: 34, score: CONFIG.pieScore },
};
