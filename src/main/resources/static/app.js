const canvas = document.getElementById("grid");
const ctx = canvas.getContext("2d");

const bfsOut = document.getElementById("bfsOut");
const dfsOut = document.getElementById("dfsOut");
const astarOut = document.getElementById("astarOut");
const stats = document.getElementById("stats");

const fireCostEl = document.getElementById("fireCost");
const proxDistEl = document.getElementById("proxDist");
const proxBaseEl = document.getElementById("proxBase");

const togglePlayUiBtn = document.getElementById("togglePlayUi");
const playStartPauseBtn = document.getElementById("playStartPause");
const playStepBtn = document.getElementById("playStep");
const playResetBtn = document.getElementById("playReset");

const tickMsEl = document.getElementById("tickMs");
const spreadPctEl = document.getElementById("spreadPct");
const autopilotEl = document.getElementById("autopilot");

const missionToggleBtn = document.getElementById("missionToggle");
const missionPrevBtn = document.getElementById("missionPrev");
const missionNextBtn = document.getElementById("missionNext");
const missionStartBtn = document.getElementById("missionStart");
const missionBriefEl = document.getElementById("missionBrief");
const hpBarEl = document.getElementById("hpBar");
const timerEl = document.getElementById("timer");
const scoreEl = document.getElementById("score");

const tools = Array.from(document.querySelectorAll("button[data-tool]"));

// Sandbox grid size (editor).
const SANDBOX_ROWS = 14;
const SANDBOX_COLS = 24;

// Mission grid size (smaller => more "game-like").
const MISSION_ROWS = 10;
const MISSION_COLS = 16;

// 0 free, 1 wall, 2 fire
let rows = SANDBOX_ROWS;
let cols = SANDBOX_COLS;
let grid = makeEmptyGrid(rows, cols);

let start = { r: 1, c: 1 };
let exit = { r: rows - 2, c: cols - 2 };

// Play mode state
let playModeEnabled = false;
let playRunning = false;
let tickTimer = null;
let tickCount = 0;
let damageCount = 0; // stepping on fire
let player = { r: start.r, c: start.c };
let lastTickAt = 0;

// Mission mode state (locks editing + adds objective constraints)
let missionModeEnabled = false;
let missionIdx = 0;
let missionActive = false;
let hp = 100;
let missionTimeLeft = 0; // seconds
let missionScore = 0;

let tool = "wall";
let isPainting = false;

let overlay = {
  bfs: null,
  dfs: null,
  astar: null
};

function makeEmptyGrid(r, c) {
  return Array.from({ length: r }, () => Array.from({ length: c }, () => 0));
}

function resizeCanvasForGrid() {
  canvas.width = cols * 36;
  canvas.height = rows * 36;
}

function setTool(t) {
  tool = t;
  tools.forEach(b => b.classList.toggle("active", b.dataset.tool === t));
}

tools.forEach(b => b.addEventListener("click", () => setTool(b.dataset.tool)));
setTool("wall");

function demoMap() {
  setSandboxMode();
  grid = makeEmptyGrid(rows, cols);
  // Outer walls
  for (let r = 0; r < rows; r++) {
    grid[r][0] = 1;
    grid[r][cols - 1] = 1;
  }
  for (let c = 0; c < cols; c++) {
    grid[0][c] = 1;
    grid[rows - 1][c] = 1;
  }

  // A blocky middle wall with openings
  for (let c = 2; c < cols - 2; c++) grid[5][c] = 1;
  grid[5][3] = 0;
  grid[5][cols - 4] = 0;

  // Fire corridor
  for (let c = 6; c <= 12; c++) grid[8][c] = 2;

  start = { r: 2, c: 2 };
  exit = { r: rows - 3, c: cols - 3 };
  player = { r: start.r, c: start.c };
  tickCount = 0;
  damageCount = 0;
  clearOverlays();
  resizeCanvasForGrid();
  draw();
}

function mazeMap() {
  setSandboxMode();
  grid = makeEmptyGrid(rows, cols);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (r === 0 || c === 0 || r === rows - 1 || c === cols - 1) grid[r][c] = 1;
    }
  }
  for (let r = 2; r < rows - 2; r += 2) {
    for (let c = 2; c < cols - 2; c++) {
      grid[r][c] = 1;
      if (Math.random() < 0.6) grid[r][c + 1] = 1;
    }
  }
  // Some fire points
  grid[rows - 4][3] = 2;
  grid[3][cols - 5] = 2;

  start = { r: 1, c: 1 };
  exit = { r: rows - 2, c: cols - 2 };
  player = { r: start.r, c: start.c };
  tickCount = 0;
  damageCount = 0;
  clearOverlays();
  resizeCanvasForGrid();
  draw();
}

document.getElementById("presetDemo").addEventListener("click", demoMap);
document.getElementById("presetMaze").addEventListener("click", mazeMap);

document.getElementById("reset").addEventListener("click", () => {
  setSandboxMode();
  grid = makeEmptyGrid(rows, cols);
  start = { r: 1, c: 1 };
  exit = { r: rows - 2, c: cols - 2 };
  player = { r: start.r, c: start.c };
  tickCount = 0;
  damageCount = 0;
  stopPlay();
  clearOverlays();
  resizeCanvasForGrid();
  draw();
  bfsOut.textContent = "—";
  dfsOut.textContent = "—";
  astarOut.textContent = "—";
});

canvas.addEventListener("mousedown", (e) => {
  isPainting = true;
  paintAtEvent(e);
});
canvas.addEventListener("mousemove", (e) => {
  if (!isPainting) return;
  paintAtEvent(e);
});
window.addEventListener("mouseup", () => { isPainting = false; });

function paintAtEvent(e) {
  if (playRunning) return; // avoid changing the world mid-tick
  if (missionModeEnabled) return; // mission locks editing
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (canvas.width / rect.width);
  const y = (e.clientY - rect.top) * (canvas.height / rect.height);

  const cellW = canvas.width / cols;
  const cellH = canvas.height / rows;

  const c = Math.floor(x / cellW);
  const r = Math.floor(y / cellH);
  if (r < 0 || c < 0 || r >= rows || c >= cols) return;

  if (tool === "start") {
    if (grid[r][c] !== 1) start = { r, c };
    if (!playModeEnabled) player = { r: start.r, c: start.c };
  } else if (tool === "exit") {
    if (grid[r][c] !== 1) exit = { r, c };
  } else if (tool === "wall") {
    if (!(r === start.r && c === start.c) && !(r === exit.r && c === exit.c)) grid[r][c] = 1;
  } else if (tool === "fire") {
    if (!(r === start.r && c === start.c) && !(r === exit.r && c === exit.c)) grid[r][c] = 2;
  } else if (tool === "erase") {
    grid[r][c] = 0;
  }

  clearOverlays();
  draw();
}

function clearOverlays() {
  overlay.bfs = null;
  overlay.dfs = null;
  overlay.astar = null;
}

function draw(nowMs) {
  if (typeof nowMs !== "number") nowMs = performance.now();
  lastTickAt = nowMs;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const cellW = canvas.width / cols;
  const cellH = canvas.height / rows;

  // background
  ctx.fillStyle = "#0b1220";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const pathSet = {
    bfs: toSet(overlay.bfs),
    dfs: toSet(overlay.dfs),
    astar: toSet(overlay.astar)
  };

  const flicker = 0.55 + 0.15 * Math.sin(nowMs / 120) + 0.10 * Math.sin(nowMs / 47);
  const smokeAlpha = 0.10 + 0.06 * Math.sin(nowMs / 180);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cellW;
      const y = r * cellH;
      const v = grid[r][c];

      // cell base
      if (v === 1) ctx.fillStyle = "#111827";
      else if (v === 2) ctx.fillStyle = "#7f1d1d";
      else ctx.fillStyle = "#0b1220";
      ctx.fillRect(x, y, cellW, cellH);

      // smoke/heat visualization near fire
      if ((playModeEnabled || missionModeEnabled) && v !== 1 && v !== 2) {
        const d = nearestFireDist(r, c, 3);
        if (d > 0) {
          const a = smokeAlpha * (d === 1 ? 2.2 : d === 2 ? 1.4 : 0.9);
          ctx.fillStyle = `rgba(148,163,184,${a})`;
          ctx.fillRect(x, y, cellW, cellH);
        }
      }

      // overlays (paths)
      const key = r + "," + c;
      if (pathSet.astar.has(key)) {
        ctx.fillStyle = "rgba(34, 197, 94, 0.55)";
        ctx.fillRect(x, y, cellW, cellH);
      } else if (pathSet.bfs.has(key)) {
        ctx.fillStyle = "rgba(14, 165, 233, 0.55)";
        ctx.fillRect(x, y, cellW, cellH);
      } else if (pathSet.dfs.has(key)) {
        ctx.fillStyle = "rgba(245, 158, 11, 0.55)";
        ctx.fillRect(x, y, cellW, cellH);
      }

      // fire "glow"
      if (v === 2) {
        ctx.fillStyle = `rgba(251,146,60,${Math.max(0, Math.min(0.55, flicker * 0.55))})`;
        ctx.fillRect(x, y, cellW, cellH);
      }

      // grid lines
      ctx.strokeStyle = "rgba(148,163,184,0.12)";
      ctx.strokeRect(x, y, cellW, cellH);
    }
  }

  // Start/Exit markers
  drawMarker(start.r, start.c, "S", "#38bdf8");
  drawMarker(exit.r, exit.c, "E", "#34d399");

  if (playModeEnabled || missionModeEnabled) {
    drawPlayer(player.r, player.c);
  }

  updateStats();

  function drawMarker(r, c, label, color) {
    const x = c * cellW;
    const y = r * cellH;
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    ctx.fillRect(x, y, cellW, cellH);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, cellW - 2, cellH - 2);
    ctx.fillStyle = color;
    ctx.font = "bold 14px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + cellW / 2, y + cellH / 2);
    ctx.lineWidth = 1;
  }

  function drawPlayer(r, c) {
    const x = c * cellW + cellW / 2;
    const y = r * cellH + cellH / 2;
    const radius = Math.min(cellW, cellH) * 0.28;

    // shadow
    ctx.beginPath();
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.ellipse(x, y + radius * 0.85, radius * 1.0, radius * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();

    // body
    const danger = grid[r]?.[c] === 2 ? 1 : nearestFireDist(r, c, 1) ? 0.7 : 0;
    const bodyColor = danger ? "#fb7185" : "#60a5fa";
    ctx.beginPath();
    ctx.fillStyle = bodyColor;
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    // outline
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.stroke();
    ctx.lineWidth = 1;

    // letter
    ctx.fillStyle = "rgba(15,23,42,0.95)";
    ctx.font = "900 12px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("P", x, y + 0.5);
  }
}

function toSet(path) {
  const s = new Set();
  if (!path) return s;
  for (const p of path) s.add(p[0] + "," + p[1]);
  return s;
}

async function runAlgo(algo) {
  const payload = {
    grid,
    startRow: start.r,
    startCol: start.c,
    exitRow: exit.r,
    exitCol: exit.c,
    algo,
    fireCost: parseInt(fireCostEl.value || "10", 10),
    proximityMaxDist: parseInt(proxDistEl.value || "2", 10),
    proximityBaseCost: parseInt(proxBaseEl.value || "3", 10)
  };

  const resp = await fetch("/api/solve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const data = await resp.json();
  return data;
}

function formatResult(name, data) {
  if (!data.found) return name + ": " + (data.message || "No path");
  return (
    name + ":\n" +
    "steps = " + data.steps + "\n" +
    "fire cells on path = " + data.fireCellsOnPath + "\n" +
    "path nodes = " + (data.path ? data.path.length : 0)
  );
}

document.getElementById("runBfs").addEventListener("click", async () => {
  const data = await runAlgo("BFS");
  overlay.bfs = data.path || null;
  bfsOut.textContent = formatResult("BFS", data);
  draw();
});
document.getElementById("runDfs").addEventListener("click", async () => {
  const data = await runAlgo("DFS");
  overlay.dfs = data.path || null;
  dfsOut.textContent = formatResult("DFS", data);
  draw();
});
document.getElementById("runAstar").addEventListener("click", async () => {
  const data = await runAlgo("ASTAR");
  overlay.astar = data.path || null;
  astarOut.textContent = formatResult("A*", data);
  draw();
});

document.getElementById("runAll").addEventListener("click", async () => {
  const [b, d, a] = await Promise.all([runAlgo("BFS"), runAlgo("DFS"), runAlgo("ASTAR")]);
  overlay.bfs = b.path || null;
  overlay.dfs = d.path || null;
  overlay.astar = a.path || null;
  bfsOut.textContent = formatResult("BFS", b);
  dfsOut.textContent = formatResult("DFS", d);
  astarOut.textContent = formatResult("A*", a);
  draw();
});

// ---- Play Mode ----
togglePlayUiBtn.addEventListener("click", () => {
  playModeEnabled = !playModeEnabled;
  if (!playModeEnabled) {
    stopPlay();
    autopilotEl.value = "MANUAL";
  }
  togglePlayUiBtn.textContent = playModeEnabled ? "Disable Play Mode" : "Enable Play Mode";
  playStartPauseBtn.disabled = !playModeEnabled;
  playStepBtn.disabled = !playModeEnabled;
  playResetBtn.disabled = !playModeEnabled;
  player = { r: start.r, c: start.c };
  tickCount = 0;
  damageCount = 0;
  clearOverlays();
  draw();
});

playStartPauseBtn.addEventListener("click", () => {
  if (!playModeEnabled) return;
  if (playRunning) stopPlay();
  else startPlay();
});

playStepBtn.addEventListener("click", async () => {
  if (!playModeEnabled) return;
  await tickOnce();
});

playResetBtn.addEventListener("click", () => {
  if (!playModeEnabled) return;
  stopPlay();
  player = { r: start.r, c: start.c };
  tickCount = 0;
  damageCount = 0;
  clearOverlays();
  draw();
});

function startPlay() {
  playRunning = true;
  playStartPauseBtn.textContent = "Pause";
  scheduleNextTick();
}

function stopPlay() {
  playRunning = false;
  playStartPauseBtn.textContent = "Start";
  if (tickTimer) {
    clearTimeout(tickTimer);
    tickTimer = null;
  }
}

function scheduleNextTick() {
  if (!playRunning) return;
  const ms = clampInt(parseInt(tickMsEl.value || "220", 10), 60, 2000);
  tickTimer = setTimeout(async () => {
    await tickOnce();
    scheduleNextTick();
  }, ms);
}

async function tickOnce() {
  if (!playModeEnabled) return;
  if (missionModeEnabled && !missionActive) return;

  // 1) Move player (manual uses last key press; autopilot asks backend every tick)
  const mode = autopilotEl.value || "MANUAL";
  if (mode !== "MANUAL") {
    const data = await runAlgo(mode);
    if (data && data.found && data.path && data.path.length >= 2) {
      const next = data.path[1];
      player = { r: next[0], c: next[1] };

      overlay.bfs = null;
      overlay.dfs = null;
      overlay.astar = null;
      if (mode === "BFS") overlay.bfs = data.path;
      if (mode === "DFS") overlay.dfs = data.path;
      if (mode === "ASTAR") overlay.astar = data.path;
    } else {
      // if AI stuck, stay in place
      clearOverlays();
    }
  }

  // 2) Damage if on fire
  if (grid[player.r][player.c] === 2) {
    damageCount++;
  }

  // 3) Spread fire
  spreadFire();

  // 4) Win/Lose messaging in results area
  tickCount++;
  if (!missionModeEnabled && player.r === exit.r && player.c === exit.c) {
    stopPlay();
    astarOut.textContent = "YOU ESCAPED!\nTicks: " + tickCount + "\nFire damage: " + damageCount;
  } else if (!missionModeEnabled && grid[player.r][player.c] === 2 && damageCount >= 3) {
    stopPlay();
    astarOut.textContent = "You got overwhelmed by fire.\nTry again.\nTicks: " + tickCount;
  }

  draw();
}

function spreadFire() {
  const p = clampInt(parseInt(spreadPctEl.value || "14", 10), 0, 100) / 100;
  if (p <= 0) return;

  const toIgnite = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== 2) continue;
      const nbs = neighbors4(r, c);
      for (const nb of nbs) {
        const nr = nb[0], nc = nb[1];
        if (grid[nr][nc] !== 0) continue;
        if ((nr === start.r && nc === start.c) || (nr === exit.r && nc === exit.c)) continue;
        if (Math.random() < p) toIgnite.push([nr, nc]);
      }
    }
  }
  for (const pt of toIgnite) {
    grid[pt[0]][pt[1]] = 2;
  }
}

function neighbors4(r, c) {
  const res = [];
  const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
  for (const d of dirs) {
    const nr = r + d[0], nc = c + d[1];
    if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
    if (grid[nr][nc] === 1) continue;
    res.push([nr, nc]);
  }
  return res;
}

function nearestFireDist(r, c, maxDist) {
  let best = 999;
  for (let rr = Math.max(0, r - maxDist); rr <= Math.min(rows - 1, r + maxDist); rr++) {
    for (let cc = Math.max(0, c - maxDist); cc <= Math.min(cols - 1, c + maxDist); cc++) {
      if (grid[rr][cc] !== 2) continue;
      const d = Math.abs(rr - r) + Math.abs(cc - c);
      if (d < best) best = d;
    }
  }
  return best <= maxDist ? best : 0;
}

function clampInt(v, min, max) {
  if (Number.isNaN(v)) return min;
  return Math.max(min, Math.min(max, v));
}

// Keyboard controls for play mode
window.addEventListener("keydown", async (e) => {
  if (!playModeEnabled && !missionModeEnabled) return;

  const k = e.key.toLowerCase();

  if (k === " ") {
    e.preventDefault();
    if (missionModeEnabled && !missionActive) return;
    if (playRunning) stopPlay(); else startPlay();
    draw();
    return;
  }

  if (k === "0") autopilotEl.value = "MANUAL";
  if (k === "1") autopilotEl.value = "BFS";
  if (k === "2") autopilotEl.value = "DFS";
  if (k === "3") autopilotEl.value = "ASTAR";

  if (autopilotEl.value !== "MANUAL") return;

  const move = keyToMove(e.key);
  if (!move) return;
  e.preventDefault();

  const nr = player.r + move[0];
  const nc = player.c + move[1];
  if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) return;
  if (grid[nr][nc] === 1) return;
  player = { r: nr, c: nc };
  await tickOnce(); // moving consumes a tick
});

function keyToMove(key) {
  const k = key.toLowerCase();
  if (k === "w" || key === "ArrowUp") return [-1, 0];
  if (k === "s" || key === "ArrowDown") return [1, 0];
  if (k === "a" || key === "ArrowLeft") return [0, -1];
  if (k === "d" || key === "ArrowRight") return [0, 1];
  return null;
}

function updateStats() {
  let walls = 0, fires = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 1) walls++;
      else if (grid[r][c] === 2) fires++;
    }
  }
  const playLine = playModeEnabled
    ? ("Play: ON | Ticks: " + tickCount + " | Damage: " + damageCount + " | Player: (" + player.r + "," + player.c + ")")
    : "Play: OFF";

  const missionLine = missionModeEnabled
    ? ("Mission: ON | Level " + (missionIdx + 1) + " | HP " + hp + " | Time " + missionTimeLeft + "s")
    : "Mission: OFF";

  stats.textContent =
    "Grid: " + rows + "x" + cols + "\n" +
    "Walls: " + walls + " | Fire: " + fires + "\n" +
    "Start: (" + start.r + "," + start.c + ")  Exit: (" + exit.r + "," + exit.c + ")\n" +
    playLine + "\n" +
    missionLine;

  if (hpBarEl) hpBarEl.value = clampInt(hp, 0, 100);
  if (timerEl) timerEl.textContent = missionModeEnabled ? (missionTimeLeft + "s") : "—";
  if (scoreEl) scoreEl.textContent = missionModeEnabled ? String(missionScore) : "—";
}

// ---- Mission Mode (levels) ----
const missions = [
  {
    name: "Office Fire Drill",
    time: 40,
    spreadPct: 10,
    start: [1, 1],
    exit: [8, 14],
    fire: [[4, 8]],
    walls: [
      ...perimeterWalls(MISSION_ROWS, MISSION_COLS),
      ...rectWalls(2, 3, 2, 12),
      ...rectWalls(6, 3, 6, 12),
      ...eraseCells([[2, 7], [6, 9], [4, 3], [4, 12]])
    ]
  },
  {
    name: "Warehouse Smoke",
    time: 35,
    spreadPct: 16,
    start: [1, 14],
    exit: [8, 1],
    fire: [[7, 10], [2, 6]],
    walls: [
      ...perimeterWalls(MISSION_ROWS, MISSION_COLS),
      ...rectWalls(3, 2, 3, 13),
      ...rectWalls(5, 2, 5, 13),
      ...eraseCells([[3, 5], [3, 11], [5, 7]])
    ]
  },
  {
    name: "Mall Corridor Rush",
    time: 30,
    spreadPct: 18,
    start: [8, 7],
    exit: [1, 14],
    fire: [[4, 4], [4, 11]],
    walls: [
      ...perimeterWalls(MISSION_ROWS, MISSION_COLS),
      ...rectWalls(2, 2, 7, 2),
      ...rectWalls(2, 13, 7, 13),
      ...rectWalls(4, 5, 4, 10),
      ...eraseCells([[4, 7]])
    ]
  }
];

function setSandboxMode() {
  missionModeEnabled = false;
  missionActive = false;
  rows = SANDBOX_ROWS;
  cols = SANDBOX_COLS;
  if (missionToggleBtn) missionToggleBtn.textContent = "Enable Mission Mode";
  stopPlay();
}

function setMissionMode() {
  missionModeEnabled = true;
  playModeEnabled = true;
  rows = MISSION_ROWS;
  cols = MISSION_COLS;
  togglePlayUiBtn.textContent = "Disable Play Mode";
  playStartPauseBtn.disabled = false;
  playStepBtn.disabled = false;
  playResetBtn.disabled = false;
  if (missionToggleBtn) missionToggleBtn.textContent = "Disable Mission Mode";
}

if (missionToggleBtn) {
  missionToggleBtn.addEventListener("click", () => {
    if (missionModeEnabled) {
      setSandboxMode();
      demoMap();
      renderMissionBrief();
      return;
    }
    setMissionMode();
    loadMission(missionIdx);
  });
}

if (missionPrevBtn) {
  missionPrevBtn.addEventListener("click", () => {
    if (!missionModeEnabled) return;
    missionIdx = (missionIdx - 1 + missions.length) % missions.length;
    loadMission(missionIdx);
  });
}

if (missionNextBtn) {
  missionNextBtn.addEventListener("click", () => {
    if (!missionModeEnabled) return;
    missionIdx = (missionIdx + 1) % missions.length;
    loadMission(missionIdx);
  });
}

if (missionStartBtn) {
  missionStartBtn.addEventListener("click", () => {
    if (!missionModeEnabled) return;
    if (missionActive) return;
    startMission();
  });
}

function renderMissionBrief() {
  if (!missionBriefEl) return;
  if (!missionModeEnabled) {
    missionBriefEl.textContent = "Enable Mission Mode to play a real simulation objective (editing locked).";
    return;
  }
  const m = missions[missionIdx];
  missionBriefEl.innerHTML =
    "<b>Mission " + (missionIdx + 1) + ":</b> " + m.name + "<br/>" +
    "Objective: Reach the exit before time runs out. Avoid fire and smoke.<br/>" +
    "Rules: Editing locked. Fire spreads each tick. Health drops near fire.";
}

function loadMission(idx) {
  setMissionMode();
  stopPlay();
  missionActive = false;
  const m = missions[idx];

  grid = makeEmptyGrid(rows, cols);
  for (const p of m.walls) {
    const r = p[0], c = p[1], v = p[2];
    if (r >= 0 && c >= 0 && r < rows && c < cols) grid[r][c] = v;
  }
  for (const f of m.fire) grid[f[0]][f[1]] = 2;

  start = { r: m.start[0], c: m.start[1] };
  exit = { r: m.exit[0], c: m.exit[1] };
  player = { r: start.r, c: start.c };

  tickCount = 0;
  damageCount = 0;
  hp = 100;
  missionTimeLeft = m.time;
  missionScore = 0;

  spreadPctEl.value = String(m.spreadPct);
  autopilotEl.value = "MANUAL";

  clearOverlays();
  resizeCanvasForGrid();
  renderMissionBrief();
  draw();
}

function startMission() {
  missionActive = true;
  startPlay();
}

function perimeterWalls(r, c) {
  const pts = [];
  for (let i = 0; i < r; i++) pts.push([i, 0, 1], [i, c - 1, 1]);
  for (let j = 0; j < c; j++) pts.push([0, j, 1], [r - 1, j, 1]);
  return pts;
}
function rectWalls(r1, c1, r2, c2) {
  const pts = [];
  for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) {
    for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) pts.push([r, c, 1]);
  }
  return pts;
}
function eraseCells(cells) {
  return cells.map(p => [p[0], p[1], 0]);
}

const originalTickOnce = tickOnce;
tickOnce = async function () {
  if (missionModeEnabled && !missionActive) {
    draw();
    return;
  }

  await originalTickOnce();

  if (missionModeEnabled && missionActive) {
    if (missionTimeLeft > 0) missionTimeLeft--;

    const d1 = nearestFireDist(player.r, player.c, 1);
    const d2 = nearestFireDist(player.r, player.c, 2);
    let smokeDmg = 0;
    if (grid[player.r][player.c] === 2) smokeDmg += 22;
    else if (d1) smokeDmg += 10;
    else if (d2) smokeDmg += 4;
    hp = clampInt(hp - smokeDmg, 0, 100);

    missionScore = Math.max(0, (missionTimeLeft * 5) + (hp * 2) - (tickCount * 2));

    if (player.r === exit.r && player.c === exit.c) {
      stopPlay();
      missionActive = false;
      astarOut.textContent =
        "MISSION PASSED!\n" +
        "Level: " + (missionIdx + 1) + " - " + missions[missionIdx].name + "\n" +
        "Score: " + missionScore + "\n" +
        "HP: " + hp + " | Time left: " + missionTimeLeft + "s";
    } else if (hp <= 0) {
      stopPlay();
      missionActive = false;
      astarOut.textContent =
        "MISSION FAILED (health depleted).\n" +
        "Tip: Avoid smoke zones near fire. Try A* autopilot (press 3).";
    } else if (missionTimeLeft <= 0) {
      stopPlay();
      missionActive = false;
      astarOut.textContent =
        "MISSION FAILED (time up).\n" +
        "Tip: BFS is fast but unsafe; A* balances safety and speed.";
    }
  }
};

demoMap();
renderMissionBrief();
resizeCanvasForGrid();

// Smooth fire flicker even when paused
function animationLoop(now) {
  draw(now);
  requestAnimationFrame(animationLoop);
}
requestAnimationFrame(animationLoop);

