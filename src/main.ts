import "./style.css";
import {
    ArcRotateCamera,
    Color3,
    Color4,
    Engine,
    HemisphericLight,
    MeshBuilder,
    Scene,
    StandardMaterial,
    Vector3,
} from "@babylonjs/core";
import { spawnCity } from "./city.ts";

const canvas = document.getElementById("renderCanvas") as HTMLCanvasElement;
const engine = new Engine(canvas, true);
const scene = new Scene(engine);

scene.clearColor = new Color4(0.53, 0.81, 0.98, 1);
scene.fogMode = Scene.FOGMODE_EXP2;
scene.fogColor = new Color3(0.53, 0.81, 0.98);
scene.fogDensity = 0.015;

const light = new HemisphericLight("light", new Vector3(0, 1, 0), scene);
light.intensity = 1;
light.groundColor = new Color3(0.2, 0.35, 0.2);

// Player box
const player = MeshBuilder.CreateBox("player", { size: 1 }, scene);
const playerMat = new StandardMaterial("playerMat", scene);
playerMat.diffuseColor = new Color3(0.95, 0.4, 0.1);
player.material = playerMat;

// Ground
const ground = MeshBuilder.CreateGround("ground", { width: 200, height: 200 }, scene);
const groundMat = new StandardMaterial("groundMat", scene);
groundMat.diffuseColor = new Color3(0.1, 0.18, 0.1);
groundMat.specularColor = Color3.Black();
ground.material = groundMat;

// Grid lines (geometric lines, 1-unit spacing)
const GRID_HALF = 60;
const lines: Vector3[][] = [];
for (let i = -GRID_HALF; i <= GRID_HALF; i++) {
    lines.push([new Vector3(-GRID_HALF, 0.01, i), new Vector3(GRID_HALF, 0.01, i)]);
    lines.push([new Vector3(i, 0.01, -GRID_HALF), new Vector3(i, 0.01, GRID_HALF)]);
}
const grid = MeshBuilder.CreateLineSystem("grid", { lines }, scene);
grid.color = new Color3(0.25, 0.65, 0.25);

// Ellipse dimensions
const ELLIPSE_A = 20;
const ELLIPSE_B = 12;
const CITY_A    = 38;
const CITY_B    = 26;

const ERAS = ["30s", "20s", "10s", "00s", "90s", "80s", "70s"] as const;

// Build city position list and spawn each city
const cityPositions: Array<{ era: string; x: number; z: number }> = [];
for (let i = 0; i < ERAS.length; i++) {
    const t = Math.PI * (0.1 + (i / (ERAS.length - 1)) * 0.8);
    const cx = CITY_A * Math.cos(t);
    const cz = CITY_B * Math.sin(t);
    cityPositions.push({ era: ERAS[i], x: cx, z: cz });
    spawnCity(ERAS[i], cx, cz, scene);
}

// Player spawns at the bottom of the ellipse interior, facing the cities
player.position.set(0, 0.5, -ELLIPSE_B + 1);

// Camera: lowered angle, fixed (no attachControl), wider FOV to frame the cityscape
const camera = new ArcRotateCamera("cam", -Math.PI / 2, Math.PI * 5 / 12, 15, player.position.clone(), scene);
camera.fov = 1.1;

// --- Input ---
const input = { up: false, down: false, left: false, right: false };
const ARROW_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

window.addEventListener("keydown", (e) => {
    if (ARROW_KEYS.has(e.key)) e.preventDefault();
    if (e.key === "ArrowLeft"  || e.key === "a") input.left  = true;
    if (e.key === "ArrowRight" || e.key === "d") input.right = true;
    if (e.key === "ArrowUp"    || e.key === "w") input.up    = true;
    if (e.key === "ArrowDown"  || e.key === "s") input.down  = true;
});

window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft"  || e.key === "a") input.left  = false;
    if (e.key === "ArrowRight" || e.key === "d") input.right = false;
    if (e.key === "ArrowUp"    || e.key === "w") input.up    = false;
    if (e.key === "ArrowDown"  || e.key === "s") input.down  = false;
});

function bindDpad(id: string, dir: keyof typeof input): void {
    const btn = document.getElementById(id)!;
    btn.addEventListener("pointerdown",  () => { input[dir] = true;  btn.classList.add("pressed"); });
    btn.addEventListener("pointerup",    () => { input[dir] = false; btn.classList.remove("pressed"); });
    btn.addEventListener("pointerleave", () => { input[dir] = false; btn.classList.remove("pressed"); });
}

bindDpad("btn-up",    "up");
bindDpad("btn-down",  "down");
bindDpad("btn-left",  "left");
bindDpad("btn-right", "right");

// Enter button: shown when player is near a city, navigates to ../ERA/
const enterBtn = document.getElementById("enter-btn") as HTMLButtonElement;
enterBtn.addEventListener("click", () => {
    const era = enterBtn.dataset["era"];
    if (era) window.location.href = `../${era}/`;
});

const SPEED = 0.12;
const ENTER_THRESHOLD = 18;

engine.runRenderLoop(() => {
    // Movement
    let dx = 0;
    let dz = 0;
    if (input.left)  dx -= 1;
    if (input.right) dx += 1;
    if (input.up)    dz += 1;
    if (input.down)  dz -= 1;

    const len = Math.sqrt(dx * dx + dz * dz);
    if (len > 0) {
        dx = (dx / len) * SPEED;
        dz = (dz / len) * SPEED;
    }

    // Axis-independent ellipse clamping
    const nx = player.position.x + dx;
    if ((nx / ELLIPSE_A) ** 2 + (player.position.z / ELLIPSE_B) ** 2 <= 1) {
        player.position.x = nx;
    }
    const nz = player.position.z + dz;
    if ((player.position.x / ELLIPSE_A) ** 2 + (nz / ELLIPSE_B) ** 2 <= 1) {
        player.position.z = nz;
    }

    // Proximity: find nearest city and show enter button when close enough
    let nearestEra = "";
    let nearestDist = Infinity;
    for (const city of cityPositions) {
        const d = Math.sqrt((player.position.x - city.x) ** 2 + (player.position.z - city.z) ** 2);
        if (d < nearestDist) { nearestDist = d; nearestEra = city.era; }
    }
    if (nearestDist < ENTER_THRESHOLD) {
        enterBtn.dataset["era"] = nearestEra;
        enterBtn.textContent = `Enter ${nearestEra}`;
        enterBtn.style.display = "flex";
    } else {
        enterBtn.style.display = "none";
    }

    camera.target.copyFrom(player.position);
    scene.render();
});

window.addEventListener("resize", () => engine.resize());
