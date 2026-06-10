// Week 5 Side Quest — Super Mario Bros. Maze

const SPRITE = {
  frameWidth: 48,
  frameHeight: 64,
  numFrames: 4,
  animSpeed: 8,
  scale: 0.72,
  rows: { down: 2, up: 0, right: 1, left: 3 },
  offsets: {
    down: { x: 0, y: 0 },
    up: { x: 0, y: 0 },
    right: { x: 0, y: 0 },
    left: { x: 0, y: 0 },
  },
};

const FRUIT = {
  frameWidth: 45,
  frameHeight: 45,
  bobSpeed: 0.05,
  bobHeight: 6,
};

const TILE_SIZE = 50;

const MAZE = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 2, 0, 0, 1, 0, 3, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1],
  [1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1],
  [1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1],
  [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 3, 1, 1],
  [1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 0, 1, 1, 0, 0, 1],
  [1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
  [1, 0, 1, 3, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1, 4, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
];

let player = {
  x: 0,
  y: 0,
  speed: 2,
  currentFrame: 0,
  frameTimer: 0,
  direction: "down",
  isMoving: false,
  hw: 14,
  hh: 14,
};

let coins = [];
let coinsCollected = 0;

let gameWon = false;
let winTimer = 0;
let starParticles = [];

let characterSheet;
let fruitSheet;
let brickBuffer;
let floorBuffer;

function preload() {
  characterSheet = loadImage("assets/images/sprites.png");
  fruitSheet = loadImage("assets/images/fruits.png");
}

function setup() {
  createCanvas(TILE_SIZE * MAZE[0].length, TILE_SIZE * MAZE.length);
  imageMode(CENTER);

  brickBuffer = createGraphics(TILE_SIZE, TILE_SIZE);
  drawBushTile(brickBuffer);

  floorBuffer = createGraphics(TILE_SIZE, TILE_SIZE);
  drawFloorTile(floorBuffer);

  for (let row = 0; row < MAZE.length; row++) {
    for (let col = 0; col < MAZE[row].length; col++) {
      let tile = MAZE[row][col];

      if (tile === 2) {
        player.x = col * TILE_SIZE + TILE_SIZE / 2;
        player.y = row * TILE_SIZE + TILE_SIZE / 2;
      }

      if (tile === 3) {
        coins.push({
          x: col * TILE_SIZE + TILE_SIZE / 2,
          y: row * TILE_SIZE + TILE_SIZE / 2,
          bobOffset: random(TWO_PI),
          collected: false,
        });
      }
    }
  }
}

function draw() {
  background(10, 30, 10);

  drawMaze();
  updateCoins();
  drawCoins();
  handleInput();
  resolveWallCollisions();
  checkCoinCollection();
  checkExit();
  animateSprite();
  drawCharacter();
  drawHUD();

  if (gameWon) {
    winTimer++;
    updateStarParticles();
    drawWinScreen();
  }
}

function drawBushTile(g) {
  g.background(30, 80, 30);

  g.noFill();
  g.stroke(10, 40, 10);
  g.strokeWeight(3);
  g.rect(1.5, 1.5, TILE_SIZE - 3, TILE_SIZE - 3);

  g.noStroke();
  g.fill(15, 50, 15, 180);
  for (let i = 0; i < 8; i++) {
    let px = ((i * 37 + 11) % (TILE_SIZE - 6)) + 3;
    let py = ((i * 23 + 17) % (TILE_SIZE - 6)) + 3;
    g.ellipse(px, py, 4, 4);
  }
}

function drawFloorTile(g) {
  g.background(92, 56, 20);
  g.noStroke();

  g.fill(70, 40, 12, 160);
  for (let i = 0; i < 6; i++) {
    let px = ((i * 37 + 7) % (TILE_SIZE - 8)) + 4;
    let py = ((i * 23 + 11) % (TILE_SIZE - 8)) + 4;
    g.ellipse(px, py, 4, 3);
  }

  g.fill(110, 72, 28, 100);
  for (let i = 0; i < 4; i++) {
    let px = ((i * 53 + 15) % (TILE_SIZE - 8)) + 4;
    let py = ((i * 41 + 19) % (TILE_SIZE - 8)) + 4;
    g.ellipse(px, py, 3, 2);
  }
}

// Deterministic positions mean the buffer looks the same every time
function drawMaze() {
  rectMode(CORNER);
  imageMode(CORNER);
  noStroke();

  for (let row = 0; row < MAZE.length; row++) {
    for (let col = 0; col < MAZE[row].length; col++) {
      let tile = MAZE[row][col];
      let px = col * TILE_SIZE;
      let py = row * TILE_SIZE;

      if (tile === 1) {
        image(brickBuffer, px, py);
      } else if (tile === 4) {
        drawPipeTile(px, py, coinsCollected === coins.length);
      } else {
        image(floorBuffer, px, py);
      }
    }
  }

  imageMode(CENTER);
}

function drawPipeTile(px, py, isOpen) {
  image(floorBuffer, px, py);

  fill(120, 70, 30);
  noStroke();
  rect(px, py, TILE_SIZE, TILE_SIZE);

  fill(170, 110, 60);
  for (let i = 0; i < 5; i++) {
    let sx = px + 8 + i * 8;
    rect(sx, py + 4, 3, TILE_SIZE - 8, 1);
  }

  if (isOpen) {
    let pulse = (sin(frameCount * 0.15) + 1) * 0.5;
    noFill();
    stroke(255, 240, 180, 120 + pulse * 80);
    strokeWeight(2);
    rect(px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE - 6, 4);
  }
}

function updateCoins() {
  for (let fruit of coins) {
    if (fruit.collected) continue;
    fruit.bobOffset += FRUIT.bobSpeed;
  }
}

function drawCoins() {
  for (let fruit of coins) {
    if (fruit.collected) continue;

    let bob = sin(fruit.bobOffset) * FRUIT.bobHeight;

    image(
      fruitSheet,
      fruit.x,
      fruit.y + bob,
      FRUIT.frameWidth,
      FRUIT.frameHeight,
    );
  }
}

function handleInput() {
  if (gameWon) return;

  player.isMoving = false;

  if (keyIsDown(87)) {
    player.y -= player.speed;
    player.direction = "up";
    player.isMoving = true;
  }
  if (keyIsDown(83)) {
    player.y += player.speed;
    player.direction = "down";
    player.isMoving = true;
  }
  if (keyIsDown(65)) {
    player.x -= player.speed;
    player.direction = "left";
    player.isMoving = true;
  }
  if (keyIsDown(68)) {
    player.x += player.speed;
    player.direction = "right";
    player.isMoving = true;
  }
}

function resolveWallCollisions() {
  let corners = [
    { x: player.x - player.hw, y: player.y - player.hh },
    { x: player.x + player.hw, y: player.y - player.hh },
    { x: player.x - player.hw, y: player.y + player.hh },
    { x: player.x + player.hw, y: player.y + player.hh },
  ];

  for (let i = 0; i < corners.length; i++) {
    let c = corners[i];
    let col = floor(c.x / TILE_SIZE);
    let row = floor(c.y / TILE_SIZE);

    if (row < 0 || row >= MAZE.length || col < 0 || col >= MAZE[0].length)
      continue;

    if (MAZE[row][col] === 1) {
      let tileLeft = col * TILE_SIZE;
      let tileRight = tileLeft + TILE_SIZE;
      let tileTop = row * TILE_SIZE;
      let tileBottom = tileTop + TILE_SIZE;

      let overlapLeft = player.x + player.hw - tileLeft;
      let overlapRight = tileRight - (player.x - player.hw);
      let overlapTop = player.y + player.hh - tileTop;
      let overlapBottom = tileBottom - (player.y - player.hh);

      let minOverlap = min(
        overlapLeft,
        overlapRight,
        overlapTop,
        overlapBottom,
      );

      if (minOverlap === overlapLeft) player.x -= overlapLeft;
      else if (minOverlap === overlapRight) player.x += overlapRight;
      else if (minOverlap === overlapTop) player.y -= overlapTop;
      else if (minOverlap === overlapBottom) player.y += overlapBottom;
    }
  }
}

function checkCoinCollection() {
  for (let i = 0; i < coins.length; i++) {
    if (coins[i].collected) continue;
    if (dist(player.x, player.y, coins[i].x, coins[i].y) < TILE_SIZE * 0.6) {
      coins[i].collected = true;
      coinsCollected++;
    }
  }
}

function checkExit() {
  if (coinsCollected < coins.length) return;

  for (let row = 0; row < MAZE.length; row++) {
    for (let col = 0; col < MAZE[row].length; col++) {
      if (MAZE[row][col] === 4) {
        let exitX = col * TILE_SIZE + TILE_SIZE / 2;
        let exitY = row * TILE_SIZE + TILE_SIZE / 2;
        if (dist(player.x, player.y, exitX, exitY) < TILE_SIZE * 0.6) {
          if (!gameWon) {
            gameWon = true;
            spawnStarParticles();
          }
        }
      }
    }
  }
}

function animateSprite() {
  if (player.isMoving) {
    player.frameTimer++;
    if (player.frameTimer >= SPRITE.animSpeed) {
      player.frameTimer = 0;
      player.currentFrame = (player.currentFrame + 1) % SPRITE.numFrames;
    }
  } else {
    player.currentFrame = 0;
    player.frameTimer = 0;
  }
}

function drawCharacter() {
  let row = SPRITE.rows[player.direction];
  let offset = SPRITE.offsets[player.direction];

  let sx = player.currentFrame * SPRITE.frameWidth + offset.x;
  let sy = row * SPRITE.frameHeight + offset.y;

  let dw = SPRITE.frameWidth * SPRITE.scale;
  let dh = SPRITE.frameHeight * SPRITE.scale;

  image(
    characterSheet,
    player.x,
    player.y,
    dw,
    dh,
    sx,
    sy,
    SPRITE.frameWidth,
    SPRITE.frameHeight,
  );
}

function drawHUD() {
  rectMode(CORNER);
  noStroke();
  fill(0, 0, 0, 200);
  rect(0, 0, width, 28);

  fill(255, 255, 255);
  textSize(11);
  textAlign(LEFT);
  textFont("monospace");
  text("MARIO", 10, 17);

  image(fruitSheet, 72, 12, 12, 12, 0, 0, FRUIT.frameWidth, FRUIT.frameHeight);

  fill(255, 255, 255);
  text("×" + nf(coinsCollected, 2) + " / " + nf(coins.length, 2), 80, 17);

  if (coinsCollected === coins.length) {
    let pulse = (sin(frameCount * 0.15) + 1) * 0.5;
    fill(80 + pulse * 175, 255, 80 + pulse * 80);
    textAlign(CENTER);
    text("FIND THE PIPE ↓", width / 2, 17);
  }

  textAlign(LEFT);
}

function spawnStarParticles() {
  for (let i = 0; i < 40; i++) {
    let angle = random(TWO_PI);
    let speed = random(1.5, 5);
    starParticles.push({
      x: width / 2,
      y: height / 2,
      vx: cos(angle) * speed,
      vy: sin(angle) * speed,
      size: random(4, 12),
      col: random([
        color(255, 220, 0),
        color(255, 80, 0),
        color(255, 255, 100),
        color(200, 255, 0),
        color(255, 140, 255),
      ]),
      life: 255,
      decay: random(2, 5),
    });
  }
}

function drawWinScreen() {
  fill(0, 0, 0, 180);
  rectMode(CORNER);
  rect(0, 0, width, height);

  let centerX = width / 2;
  let centerY = height / 2 - 24;

  textAlign(CENTER);
  textFont("monospace");
  textSize(40);
  fill(30, 15, 0);
  text("COURSE CLEAR!", centerX + 3, centerY + 3);
  fill(255, 220, 0);
  text("COURSE CLEAR!", centerX, centerY);

  textSize(18);
  fill(30, 15, 0);
  text("COINS ×0" + coins.length + " → ×00", centerX + 2, centerY + 42);
  fill(255, 255, 255);
  text("COINS ×0" + coins.length + " → ×00", centerX, centerY + 40);

  textSize(13);
  fill(200, 200, 255);
  text("Thank you, Mario!", centerX, centerY + 70);

  textAlign(LEFT);
}
