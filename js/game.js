(() => {
  const canvas = document.querySelector("#broom-game");
  if (!canvas) return;

  const context = canvas.getContext("2d");
  const wrap = document.querySelector("#game-canvas-wrap");
  const intro = document.querySelector("#game-intro");
  const gameOver = document.querySelector("#game-over");
  const paused = document.querySelector("#game-paused");
  const readyPrompt = document.querySelector("#game-ready-prompt");
  const startButton = document.querySelector("#start-game");
  const restartButton = document.querySelector("#restart-game");
  const resumeButton = document.querySelector("#resume-game");
  const pauseButton = document.querySelector("#pause-game");
  const scoreElement = document.querySelector("#game-score");
  const bestElement = document.querySelector("#game-best");
  const snitchesElement = document.querySelector("#game-snitches");
  const finalScoreElement = document.querySelector("#final-score");
  const rewardFrames = [...document.querySelectorAll(".reward-frame")];
  const achievementReveal = document.querySelector("#achievement-reveal");
  const achievementClose = document.querySelector("#achievement-close");
  const achievementImage = document.querySelector("#achievement-image");
  const achievementKicker = document.querySelector("#achievement-kicker");
  const achievementTitle = document.querySelector("#achievement-title");
  const achievementDescription = document.querySelector("#achievement-description");

  const STORAGE_BEST = "broomstick-best";
  const STORAGE_REWARD_PREFIX = "broomstick-reward-";

  let state = "intro";
  let animationFrame = 0;
  let lastTime = 0;
  let elapsed = 0;
  let speed = 155;
  let score = 0;
  let snitches = 0;
  let best = Number(localStorage.getItem(STORAGE_BEST)) || 0;
  let nextObstacle = 1.2;
  let nextSnitch = 2.1;
  let groundOffset = 0;
  let clouds = [];
  let stars = [];
  let particles = [];
  let obstacles = [];
  let snitchItems = [];

  const player = {
    x: 150,
    y: 270,
    width: 86,
    height: 36,
    velocity: 0,
    radius: 22
  };

  bestElement.textContent = formatScore(best);

  function formatScore(value) {
    return String(Math.floor(value)).padStart(3, "0");
  }

  function resizeCanvas() {
    const rect = wrap.getBoundingClientRect();
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
  }

  function setupScene() {
    const random = seededRandom(2026);
    stars = Array.from({ length: 64 }, () => ({
      x: random() * 960,
      y: random() * 330,
      radius: 0.4 + random() * 1.3,
      pulse: random() * Math.PI * 2
    }));
    clouds = [
      { x: 80, y: 300, width: 180, speed: 0.16 },
      { x: 430, y: 238, width: 230, speed: 0.11 },
      { x: 780, y: 330, width: 150, speed: 0.14 }
    ];
  }

  function seededRandom(seed) {
    let value = seed % 2147483647;
    return () => {
      value = value * 16807 % 2147483647;
      return (value - 1) / 2147483646;
    };
  }

  function resetGame() {
    state = "ready";
    elapsed = 0;
    speed = 155;
    score = 0;
    snitches = 0;
    nextObstacle = 1.35;
    nextSnitch = 2.2;
    groundOffset = 0;
    obstacles = [
      { x: 560, y: 320, width: 58, height: 134, type: "tower" },
      { x: 760, y: 350, width: 76, height: 104, type: "chimney" }
    ];
    snitchItems = [
      { x: 430, y: 230, radius: 12, phase: 0.4 },
      { x: 680, y: 170, radius: 12, phase: 1.8 }
    ];
    particles = [];
    player.y = 270;
    player.velocity = 0;
    intro.hidden = true;
    gameOver.hidden = true;
    paused.hidden = true;
    if (readyPrompt) readyPrompt.hidden = false;
    scoreElement.textContent = "000";
    snitchesElement.textContent = "0";
    cancelAnimationFrame(animationFrame);
    draw();
  }

  function startReadyFlight() {
    if (state !== "ready") return;
    state = "playing";
    paused.hidden = true;
    if (readyPrompt) readyPrompt.hidden = true;
    pauseButton.textContent = "II";
    player.velocity = -330;
    elapsed = 0;
    nextObstacle = 1.35;
    nextSnitch = 2.2;
    lastTime = performance.now();
    animationFrame = requestAnimationFrame(loop);
  }

  function fly() {
    if (state !== "playing") return;
    player.velocity = -330;
  }

  function togglePause() {
    if (state === "ready") {
      startReadyFlight();
    } else if (state === "playing") {
      state = "paused";
      paused.hidden = false;
      pauseButton.textContent = "▶";
      cancelAnimationFrame(animationFrame);
    } else if (state === "paused") {
      state = "playing";
      paused.hidden = true;
      if (readyPrompt) readyPrompt.hidden = true;
      pauseButton.textContent = "II";
      lastTime = performance.now();
      animationFrame = requestAnimationFrame(loop);
    }
  }

  function endGame() {
    state = "gameover";
    cancelAnimationFrame(animationFrame);
    if (readyPrompt) readyPrompt.hidden = true;

    if (score > best) {
      best = Math.floor(score);
      localStorage.setItem(STORAGE_BEST, String(best));
      bestElement.textContent = formatScore(best);
    }

    finalScoreElement.textContent = String(Math.floor(score));
    gameOver.hidden = false;
  }

  function spawnObstacle() {
    const height = 70 + Math.random() * 90;
    const type = Math.random() > 0.5 ? "tower" : "chimney";
    obstacles.push({
      x: 1000,
      y: 540 - 86 - height,
      width: type === "tower" ? 58 : 76,
      height,
      type
    });

    nextObstacle = Math.max(0.82, 1.55 - elapsed * 0.012) + Math.random() * 0.65;
  }

  function spawnSnitch() {
    snitchItems.push({
      x: 1000,
      y: 110 + Math.random() * 250,
      radius: 12,
      phase: Math.random() * Math.PI * 2
    });
    nextSnitch = 2.2 + Math.random() * 2.4;
  }

  function update(delta) {
    elapsed += delta;
    speed = Math.min(310, 155 + elapsed * 4.2);
    groundOffset = (groundOffset + speed * delta) % 80;

    player.velocity += 820 * delta;
    player.y += player.velocity * delta;
    player.y = Math.max(12, player.y);

    if (player.y + player.height > 454) {
      player.y = 454 - player.height;
      player.velocity = 0;
      endGame();
      return;
    }

    nextObstacle -= delta;
    if (nextObstacle <= 0) spawnObstacle();

    nextSnitch -= delta;
    if (nextSnitch <= 0) spawnSnitch();

    obstacles.forEach((obstacle) => {
      obstacle.x -= speed * delta;
    });
    obstacles = obstacles.filter((obstacle) => obstacle.x + obstacle.width > -20);

    snitchItems.forEach((snitch) => {
      snitch.x -= speed * delta;
      snitch.phase += delta * 5;
    });
    snitchItems = snitchItems.filter((snitch) => snitch.x + snitch.radius > -20);

    particles.unshift({
      x: player.x - 4,
      y: player.y + 24,
      vx: -30 - Math.random() * 38,
      vy: -8 + Math.random() * 16,
      life: 1,
      size: 1 + Math.random() * 2
    });
    particles = particles.slice(0, 36);
    particles.forEach((particle) => {
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.life -= delta * 1.25;
    });
    particles = particles.filter((particle) => particle.life > 0);

    scoreElement.textContent = formatScore(score);

    obstacles.forEach((obstacle) => {
      if (circleRectCollision(player.x + 34, player.y + 17, 18, obstacle)) {
        endGame();
      }
    });

    snitchItems = snitchItems.filter((snitch) => {
      const collected = circleCollision(
        player.x + 34,
        player.y + 17,
        23,
        snitch.x,
        snitch.y,
        snitch.radius + 8
      );

      if (collected) {
        snitches += 1;
        score += 2;
        snitchesElement.textContent = String(snitches);
        scoreElement.textContent = formatScore(score);
        checkRewards();
        return false;
      }
      return true;
    });

    checkRewards();
  }

  function circleRectCollision(cx, cy, radius, rect) {
    const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.width));
    const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.height));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < radius * radius;
  }

  function circleCollision(ax, ay, ar, bx, by, br) {
    const dx = ax - bx;
    const dy = ay - by;
    return dx * dx + dy * dy < (ar + br) * (ar + br);
  }

  function checkRewards() {
    [2, 4, 6].forEach((threshold) => {
      if (score < threshold) return;
      const key = `${STORAGE_REWARD_PREFIX}${threshold}`;
      if (localStorage.getItem(key) === "true") return;

      localStorage.setItem(key, "true");
      showAchievement(threshold);
    });
  }

  function showAchievement(threshold) {
    if (!achievementReveal) return;

    const achievements = {
      2: {
        image: "images/meet-the-wizard.jpeg",
        alt: "Meet the Wizard",
        title: "Meet the Wizard",
        description: "Every story has a beginning."
      },
      4: {
        image: "images/wizard-food.jpeg",
        alt: "Fuel for a Young Wizard",
        title: "Fuel for a Young Wizard",
        description: "Even magic requires good food!"
      },
      6: {
        image: "images/roleplay-preparation.jpeg",
        alt: "Behind the Scenes",
        title: "Behind the Scenes",
        description: "A little glimpse of our roleplay preparations - teamwork, creativity and a bit of fun behind the scenes."
      }
    };

    const achievement = achievements[threshold];
    achievementImage.src = achievement.image;
    achievementImage.alt = achievement.alt;
    achievementTitle.textContent = achievement.title;
    achievementDescription.textContent = achievement.description;
    achievementKicker.textContent = threshold === 6 ? "Final achievement" : `Achievement · ${threshold} Snitches`;

    state = "achievement";
    cancelAnimationFrame(animationFrame);
    achievementReveal.hidden = false;

    if (threshold === 6) {
      window.setTimeout(() => {
        if (achievementReveal) {
          achievementReveal.classList.add("final-achievement");
        }
      }, 30);
    }
  }

  function restoreRewards() {
    [2, 4, 6].forEach((threshold) => {
      if (localStorage.getItem(`${STORAGE_REWARD_PREFIX}${threshold}`) === "true") {
        const frame = rewardFrames.find((item) => item.dataset.reward === String(threshold));
        if (frame) {
          frame.classList.remove("reward-locked");
          frame.classList.add("reward-unlocked");
        }
      }
    });
  }

  if (achievementClose) {
    achievementClose.addEventListener("click", () => {
      if (!achievementReveal) return;
      const isFinal = achievementReveal.classList.contains("final-achievement");
      achievementReveal.hidden = true;
      achievementReveal.classList.remove("final-achievement");

      if (isFinal) {
        endGame();
        gameOver.hidden = false;
        const gameOverTitle = gameOver.querySelector("h3");
        if (gameOverTitle) gameOverTitle.textContent = "ALL ACHIEVEMENTS COMPLETE";
      } else if (state === "achievement") {
        state = "playing";
        lastTime = performance.now();
        animationFrame = requestAnimationFrame(loop);
      }
    });
  }

  function draw() {
    context.clearRect(0, 0, canvas.width, canvas.height);

    const sky = context.createLinearGradient(0, 0, 0, canvas.height);
    sky.addColorStop(0, "#111827");
    sky.addColorStop(0.55, "#1a2740");
    sky.addColorStop(1, "#786b67");
    context.fillStyle = sky;
    context.fillRect(0, 0, canvas.width, canvas.height);

    stars.forEach((star) => {
      const alpha = 0.35 + Math.sin(performance.now() * 0.0012 + star.pulse) * 0.22;
      context.globalAlpha = Math.max(0.12, alpha);
      context.fillStyle = "#f4d78b";
      context.beginPath();
      context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      context.fill();
    });
    context.globalAlpha = 1;

    drawMoon();
    drawMountains();
    drawCastle();
    drawClouds();
    drawGround();

    obstacles.forEach(drawObstacle);
    snitchItems.forEach(drawSnitch);
    drawParticles();
    drawBroomstick();
  }

  function drawMoon() {
    context.save();
    context.translate(790, 118);
    context.globalAlpha = 0.92;
    const glow = context.createRadialGradient(0, 0, 28, 0, 0, 78);
    glow.addColorStop(0, "rgba(244,215,139,.75)");
    glow.addColorStop(0.45, "rgba(244,215,139,.22)");
    glow.addColorStop(1, "rgba(244,215,139,0)");
    context.fillStyle = glow;
    context.beginPath();
    context.arc(0, 0, 78, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#e9dfbd";
    context.beginPath();
    context.arc(0, 0, 43, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawMountains() {
    context.save();
    context.translate(-(elapsed * speed * 0.018) % 260, 0);
    context.fillStyle = "#242d3a";
    context.globalAlpha = 0.62;
    context.beginPath();
    context.moveTo(-260, 410);
    for (let x = -260; x <= 1220; x += 260) {
      context.lineTo(x, 410);
      context.lineTo(x + 130, 285);
      context.lineTo(x + 260, 410);
    }
    context.lineTo(1220, 454);
    context.lineTo(-260, 454);
    context.closePath();
    context.fill();
    context.restore();
  }

  function drawCastle() {
    context.save();
    context.translate(0, 4);
    context.fillStyle = "#111720";
    context.globalAlpha = 0.78;

    function tower(x, base, width, height, roofWidth) {
      context.fillRect(x, base - height, width, height);
      context.beginPath();
      context.moveTo(x - (roofWidth - width) / 2, base - height);
      context.lineTo(x + width / 2, base - height - 70);
      context.lineTo(x + width + (roofWidth - width) / 2, base - height);
      context.closePath();
      context.fill();
      context.fillStyle = "#c4a56a";
      context.globalAlpha = 0.28;
      for (let windowY = base - height + 18; windowY < base - 22; windowY += 28) {
        context.fillRect(x + width * 0.42, windowY, 5, 11);
      }
      context.globalAlpha = 0.78;
      context.fillStyle = "#111720";
    }

    tower(105, 410, 58, 118, 82);
    tower(235, 410, 82, 92, 112);
    tower(355, 410, 64, 150, 92);
    tower(515, 410, 96, 112, 128);
    tower(690, 410, 72, 138, 102);

    context.fillRect(170, 318, 470, 92);
    context.beginPath();
    context.moveTo(190, 318);
    context.quadraticCurveTo(405, 210, 620, 318);
    context.closePath();
    context.fill();

    context.fillStyle = "#111720";
    context.globalAlpha = 0.58;
    context.beginPath();
    context.moveTo(0, 410);
    context.lineTo(0, 370);
    context.lineTo(960, 370);
    context.lineTo(960, 410);
    context.closePath();
    context.fill();
    context.restore();
  }

  function drawClouds() {
    context.save();
    context.fillStyle = "#d8d1c1";
    context.globalAlpha = 0.12;
    clouds.forEach((cloud) => {
      const x = ((cloud.x - elapsed * speed * cloud.speed * 0.12) % (960 + cloud.width)) - cloud.width;
      context.beginPath();
      context.ellipse(x, cloud.y, cloud.width * 0.42, 18, 0, 0, Math.PI * 2);
      context.ellipse(x + cloud.width * 0.28, cloud.y - 8, cloud.width * 0.28, 15, 0, 0, Math.PI * 2);
      context.fill();
    });
    context.restore();
  }

  function drawGround() {
    context.fillStyle = "#25231f";
    context.fillRect(0, 454, 960, 86);
    context.fillStyle = "#3b342b";
    context.fillRect(0, 454, 960, 3);
    context.globalAlpha = 0.16;
    context.fillStyle = "#c4a56a";
    for (let x = -80 + groundOffset; x < 960; x += 80) {
      context.fillRect(x, 470, 38, 2);
    }
    context.globalAlpha = 1;
  }

  function drawObstacle(obstacle) {
    context.save();
    context.translate(obstacle.x, obstacle.y);
    if (obstacle.type === "tower") {
      context.fillStyle = "#25211c";
      context.fillRect(0, 0, obstacle.width, obstacle.height);
      context.fillStyle = "#171512";
      context.beginPath();
      context.moveTo(-10, 0);
      context.lineTo(obstacle.width / 2, -24);
      context.lineTo(obstacle.width + 10, 0);
      context.closePath();
      context.fill();
      context.strokeStyle = "#c4a56a";
      context.globalAlpha = 0.38;
      context.strokeRect(5, 18, obstacle.width - 10, obstacle.height - 18);
      context.fillStyle = "#c4a56a";
      context.globalAlpha = 0.42;
      for (let y = 28; y < obstacle.height - 12; y += 28) {
        context.fillRect(obstacle.width * 0.44, y, 7, 12);
      }
    } else {
      context.fillStyle = "#30251e";
      context.fillRect(10, 18, obstacle.width - 20, obstacle.height - 18);
      context.fillStyle = "#171512";
      context.beginPath();
      context.moveTo(2, 18);
      context.lineTo(obstacle.width * 0.5, -10);
      context.lineTo(obstacle.width - 2, 18);
      context.closePath();
      context.fill();
      context.strokeStyle = "#c4a56a";
      context.globalAlpha = 0.32;
      context.strokeRect(10, 18, obstacle.width - 20, obstacle.height - 18);
      context.beginPath();
      context.arc(obstacle.width / 2, 28, 8, 0, Math.PI * 2);
      context.stroke();
    }
    context.restore();
  }

  function drawSnitch(snitch) {
    const y = snitch.y + Math.sin(snitch.phase) * 5;
    context.save();
    context.translate(snitch.x, y);
    const glow = context.createRadialGradient(0, 0, 2, 0, 0, 28);
    glow.addColorStop(0, "rgba(244,215,139,.72)");
    glow.addColorStop(1, "rgba(244,215,139,0)");
    context.fillStyle = glow;
    context.beginPath();
    context.arc(0, 0, 28, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#d8b95f";
    context.strokeStyle = "#7b602f";
    context.lineWidth = 1.4;
    context.beginPath();
    context.arc(0, 0, snitch.radius, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.fillStyle = "rgba(244,215,139,.82)";
    const leftWing = 5 + Math.abs(Math.sin(snitch.phase * 2.2)) * 7;
    const rightWing = 5 + Math.abs(Math.cos(snitch.phase * 2.2)) * 7;
    context.beginPath();
    context.ellipse(-15, -3, leftWing * 1.8, 4.5, -0.28, 0, Math.PI * 2);
    context.ellipse(15, -3, rightWing * 1.8, 4.5, 0.28, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawParticles() {
    particles.forEach((particle) => {
      context.globalAlpha = particle.life * 0.75;
      context.fillStyle = "#f4d78b";
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      context.fill();
    });
    context.globalAlpha = 1;
  }

  function drawBroomstick() {
    context.save();
    context.translate(player.x, player.y);
    const tilt = Math.max(-0.12, Math.min(0.14, player.velocity / 1200));
    context.rotate(tilt);

    const robeWave = Math.sin(performance.now() * 0.006) * 3;

    context.fillStyle = "#2a211a";
    context.beginPath();
    context.moveTo(-2, -8);
    context.quadraticCurveTo(12, -20, 26, -4);
    context.quadraticCurveTo(20, 12, 8, 18);
    context.quadraticCurveTo(-5, 12, -10, 0);
    context.closePath();
    context.fill();

    context.fillStyle = "#d7c7a7";
    context.beginPath();
    context.arc(10, -12, 8, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = "#4a2c28";
    context.beginPath();
    context.moveTo(2, -19);
    context.quadraticCurveTo(12, -38, 22, -20);
    context.lineTo(27, -17);
    context.lineTo(1, -15);
    context.closePath();
    context.fill();

    context.fillStyle = "#5f342f";
    context.beginPath();
    context.moveTo(-2, 8);
    context.quadraticCurveTo(-24, 18 + robeWave, -38, 28);
    context.quadraticCurveTo(-18, 34 + robeWave, 5, 22);
    context.closePath();
    context.fill();
    context.strokeStyle = "#c4a56a";
    context.globalAlpha = 0.42;
    context.beginPath();
    context.moveTo(-4, 10);
    context.quadraticCurveTo(-20, 20 + robeWave, -34, 27);
    context.stroke();
    context.globalAlpha = 1;

    context.strokeStyle = "#8b5e3c";
    context.lineWidth = 7;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(-30, 22);
    context.lineTo(54, 22);
    context.stroke();
    context.strokeStyle = "#c4a56a";
    context.lineWidth = 1.2;
    context.beginPath();
    context.moveTo(-28, 19);
    context.lineTo(52, 19);
    context.stroke();

    context.fillStyle = "#6c4a30";
    context.beginPath();
    context.moveTo(-38, 13);
    context.quadraticCurveTo(-82, 10 + robeWave * .5, -96, 24);
    context.quadraticCurveTo(-78, 34, -40, 31);
    context.closePath();
    context.fill();

    context.strokeStyle = "#b7975d";
    context.lineWidth = 1;
    for (let x = -88; x < -38; x += 7) {
      context.beginPath();
      context.moveTo(x, 16);
      context.quadraticCurveTo(x - 5, 26 + robeWave * .25, x + 3, 31);
      context.stroke();
    }

    context.fillStyle = "#3b281e";
    context.fillRect(-96, 21, 9, 13);
    context.restore();
  }

  function loop(time) {
    if (state !== "playing") return;
    const delta = Math.min((time - lastTime) / 1000, 0.033);
    lastTime = time;
    update(delta);
    draw();
    if (state === "playing") {
      animationFrame = requestAnimationFrame(loop);
    }
  }

  function handleKey(event) {
    if (event.code === "Space" || event.code === "ArrowUp") {
      event.preventDefault();
      if (state === "intro") {
        resetGame();
      } else if (state === "ready") {
        startReadyFlight();
      } else if (state === "gameover") {
        resetGame();
      } else {
        fly();
      }
    }
    if (event.code === "KeyP" || event.code === "Escape") {
      if (state === "playing" || state === "paused") togglePause();
    }
  }

  startButton.addEventListener("click", resetGame);
  restartButton.addEventListener("click", resetGame);
  resumeButton.addEventListener("click", togglePause);
  pauseButton.addEventListener("click", togglePause);
  wrap.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button")) return;
    if (state === "ready") startReadyFlight();
    else if (state === "playing") fly();
  });
  window.addEventListener("keydown", handleKey);
  window.addEventListener("resize", resizeCanvas);

  setupScene();
  restoreRewards();
  rewardFrames.forEach((frame) => {
    const image = frame.querySelector("img");
    if (image) {
      image.addEventListener("error", () => {
        image.classList.add("missing-photo");
        frame.classList.add("photo-placeholder");
      });
    }
  });
  resizeCanvas();
  draw();
})();
