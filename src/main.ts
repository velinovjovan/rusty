import "./style.css";
import Phaser from "phaser";

// ── Era definitions ──────────────────────────────────────────────────────────
interface EraData {
    tag:      string;
    year:     string;
    lang:     string;
    ide:      string;
    color:    number;
    colorStr: string;
}

const ERAS: EraData[] = [
    { tag: "70s", year: "1970s", lang: "FORTRAN",  ide: "Mainframe Terminal", color: 0xffb000, colorStr: "#ffb000" },
    { tag: "80s", year: "1980s", lang: "Pascal",   ide: "Turbo Pascal",       color: 0x00aaff, colorStr: "#00aaff" },
    { tag: "90s", year: "1990s", lang: "C / Pascal", ide: "Borland Delphi",   color: 0x00e5cc, colorStr: "#00e5cc" },
    { tag: "00s", year: "2000s", lang: "Java",      ide: "IntelliJ Classic",  color: 0xf5a623, colorStr: "#f5a623" },
    { tag: "10s", year: "2010s", lang: "Java / KT", ide: "Darcula IDE",       color: 0xcc7832, colorStr: "#cc7832" },
    { tag: "20s", year: "2020s", lang: "Kotlin",    ide: "JetBrains New UI",  color: 0x3574f0, colorStr: "#3574f0" },
    { tag: "30s", year: "2030s", lang: "AI.py",     ide: "AI Studio",         color: 0x00d4ff, colorStr: "#00d4ff" },
];

const W = 1280, H = 720;
const DOOR_W = 118, DOOR_H = 205;
const DOOR_GAP = 20;
const FONT = "'JetBrains Mono', monospace";

// ── Main scene ───────────────────────────────────────────────────────────────
class MainScene extends Phaser.Scene {
    constructor() { super({ key: "MainScene" }); }

    create(): void {
        this.drawBackground();
        this.drawPerspectiveFloor();
        this.spawnCodeChars();
        this.createAllDoors();
        this.createHeader();
    }

    // ── Background ──────────────────────────────────────────────────────────
    private drawBackground(): void {
        // Base fill
        this.add.rectangle(W / 2, H / 2, W, H, 0x0a0a14);

        // Starfield
        const stars = this.add.graphics();
        for (let i = 0; i < 140; i++) {
            const sx = Phaser.Math.Between(0, W);
            const sy = Phaser.Math.Between(0, H);
            const sa = 0.25 + Math.random() * 0.55;
            const sr = Math.random() < 0.25 ? 1.5 : 1;
            stars.fillStyle(0xffffff, sa);
            stars.fillRect(sx, sy, sr, sr);
        }

        // Diagonal stripe texture (very subtle)
        const stripes = this.add.graphics();
        stripes.lineStyle(1, 0xffffff, 0.018);
        for (let d = -H; d < W + H; d += 44) {
            stripes.beginPath();
            stripes.moveTo(d, 0);
            stripes.lineTo(d + H, H);
            stripes.strokePath();
        }
    }

    // ── Perspective floor ───────────────────────────────────────────────────
    private drawPerspectiveFloor(): void {
        const g = this.add.graphics();
        const vpX = W / 2, vpY = 568;

        // Radiating lines from vanishing point to bottom edge
        const steps = 20;
        for (let i = 0; i <= steps; i++) {
            const bx = (W / steps) * i;
            g.lineStyle(1, 0x2255cc, 0.07);
            g.beginPath(); g.moveTo(vpX, vpY); g.lineTo(bx, H); g.strokePath();
        }

        // Horizontal "depth" lines
        const hLines: Array<[number, number]> = [
            [600, 0.04], [618, 0.06], [638, 0.08],
            [660, 0.09], [682, 0.07], [704, 0.05],
        ];
        for (const [hy, ha] of hLines) {
            g.lineStyle(1, 0x3366ff, ha);
            g.beginPath(); g.moveTo(0, hy); g.lineTo(W, hy); g.strokePath();
        }
    }

    // ── Floating code characters ─────────────────────────────────────────────
    private spawnCodeChars(): void {
        const syms  = ["{}","//","=>","0x","fn","if","()","::","λ","∀","==","&&","||",".ts","01","KT"];
        const cols  = ["#3574f0","#cc7832","#00d4ff","#00e5cc","#ffb000","#f5a623"];

        for (let i = 0; i < 30; i++) {
            const sym = syms[i % syms.length];
            const col = cols[Math.floor(Math.random() * cols.length)];
            const tx  = Phaser.Math.Between(30, W - 30);
            const ty  = Phaser.Math.Between(0, H);

            const t = this.add.text(tx, ty, sym, {
                fontFamily: FONT, fontSize: "12px", color: col,
            }).setAlpha(0.08 + Math.random() * 0.14);

            this.tweens.add({
                targets: t,
                y: -30,
                duration: 7000 + Math.random() * 9000,
                delay: Math.random() * 8000,
                repeat: -1,
                onRepeat: () => {
                    t.x = Phaser.Math.Between(30, W - 30);
                    t.y = H + 20;
                    t.setText(syms[Phaser.Math.Between(0, syms.length - 1)]);
                },
            });
        }
    }

    // ── Doors ───────────────────────────────────────────────────────────────
    private createAllDoors(): void {
        const totalW = ERAS.length * DOOR_W + (ERAS.length - 1) * DOOR_GAP;
        const startX = (W - totalW) / 2;
        const cy = 405;

        ERAS.forEach((era, idx) => {
            const cx = startX + idx * (DOOR_W + DOOR_GAP) + DOOR_W / 2;
            this.createDoor(cx, cy, era, idx);
        });
    }

    private createDoor(cx: number, cy: number, era: EraData, idx: number): void {
        const hW = DOOR_W / 2, hH = DOOR_H / 2;
        const container = this.add.container(cx, cy);

        // Glow layers (fake bloom rings)
        const glowGfx = this.add.graphics();
        for (let g = 5; g >= 1; g--) {
            glowGfx.lineStyle(g * 3, era.color, 0.03 + g * 0.015);
            glowGfx.strokeRoundedRect(-hW - g * 4, -hH - g * 4, DOOR_W + g * 8, DOOR_H + g * 8, 14);
        }

        // Door body
        const body = this.add.graphics();
        body.fillStyle(0x0c0c1c, 1);
        body.fillRoundedRect(-hW, -hH, DOOR_W, DOOR_H, 10);

        // Era interior pattern
        const pat = this.add.graphics();
        this.drawEraPattern(pat, era, hW, hH);

        // Colour top cap
        const cap = this.add.graphics();
        cap.fillStyle(era.color, 1);
        cap.fillRoundedRect(-hW, -hH, DOOR_W, 6, { tl: 10, tr: 10, bl: 0, br: 0 });

        // Border
        const border = this.add.graphics();
        border.lineStyle(1.5, era.color, 0.8);
        border.strokeRoundedRect(-hW, -hH, DOOR_W, DOOR_H, 10);

        // Texts
        const yearTxt = this.add.text(0, -18, era.year, {
            fontFamily: FONT, fontSize: "21px", fontStyle: "bold", color: era.colorStr,
        }).setOrigin(0.5);

        const langTxt = this.add.text(0, 18, era.lang, {
            fontFamily: FONT, fontSize: "12px", color: "#6a7a8a",
        }).setOrigin(0.5);

        const ideTxt = this.add.text(0, 44, era.ide, {
            fontFamily: FONT, fontSize: "10px", color: "#3c4850",
            wordWrap: { width: DOOR_W - 14 }, align: "center",
        }).setOrigin(0.5);

        const tagTxt = this.add.text(0, hH - 20, era.tag, {
            fontFamily: FONT, fontSize: "12px", color: era.colorStr,
        }).setOrigin(0.5);

        container.add([glowGfx, body, pat, cap, border, yearTxt, langTxt, ideTxt, tagTxt]);

        // Entrance animation — staggered slide-up fade
        container.setAlpha(0);
        container.y += 28;
        this.tweens.add({
            targets: container,
            alpha: 1,
            y: cy,
            duration: 520,
            delay: 150 + idx * 75,
            ease: "Back.easeOut",
        });

        // Idle glow pulse
        this.tweens.add({
            targets: glowGfx,
            alpha: { from: 0.45, to: 1 },
            duration: 1600 + Math.random() * 1400,
            yoyo: true,
            repeat: -1,
            ease: "Sine.easeInOut",
            delay: Math.random() * 2000,
        });

        // Input
        container.setSize(DOOR_W, DOOR_H);
        container.setInteractive({ useHandCursor: true });

        container.on("pointerover", (): void => {
            this.tweens.killTweensOf(container);
            this.tweens.add({
                targets: container,
                scaleX: 1.09, scaleY: 1.09,
                duration: 160, ease: "Back.easeOut",
            });
        });

        container.on("pointerout", (): void => {
            this.tweens.killTweensOf(container);
            this.tweens.add({
                targets: container,
                scaleX: 1, scaleY: 1,
                duration: 200, ease: "Quad.easeOut",
            });
        });

        container.on("pointerdown", (): void => {
            this.tweens.add({
                targets: container,
                alpha: 0.3, scaleX: 0.94, scaleY: 0.94,
                duration: 90, yoyo: true,
                onComplete: (): void => { window.location.href = `${era.tag}/`; },
            });
        });
    }

    // ── Era-specific door interior patterns ──────────────────────────────────
    private drawEraPattern(
        g: Phaser.GameObjects.Graphics,
        era: EraData,
        hW: number,
        hH: number,
    ): void {
        const top = -hH + 14;
        const bot = hH - 72;

        switch (era.tag) {
            case "70s": {
                // Amber scan lines
                g.lineStyle(1, era.color, 0.2);
                for (let y = top + 6; y < bot; y += 8) {
                    g.beginPath(); g.moveTo(-hW + 8, y); g.lineTo(hW - 8, y); g.strokePath();
                }
                break;
            }
            case "80s": {
                // Blue vertical column bars
                g.lineStyle(1, era.color, 0.2);
                for (let x = -hW + 14; x < hW - 10; x += 13) {
                    g.beginPath(); g.moveTo(x, top + 6); g.lineTo(x, bot); g.strokePath();
                }
                break;
            }
            case "90s": {
                // Teal pixel checkerboard
                g.fillStyle(era.color, 0.1);
                for (let y = top + 6; y < bot; y += 10) {
                    for (let x = -hW + 10; x < hW - 10; x += 10) {
                        if ((Math.floor((y - top) / 10) + Math.floor((x + hW) / 10)) % 2 === 0) {
                            g.fillRect(x, y, 9, 9);
                        }
                    }
                }
                break;
            }
            case "00s": {
                // Warm diagonal stripes
                g.lineStyle(6, era.color, 0.07);
                for (let d = -DOOR_H; d < DOOR_W; d += 20) {
                    g.beginPath();
                    g.moveTo(-hW + d, top);
                    g.lineTo(-hW + d + (bot - top), bot);
                    g.strokePath();
                }
                break;
            }
            case "10s": {
                // Darcula-style code line stubs
                const lineLens = [52, 38, 60, 28, 46, 34, 55, 24, 42];
                g.lineStyle(2, era.color, 0.22);
                for (let li = 0; li < lineLens.length; li++) {
                    const ly = top + 10 + li * 12;
                    if (ly >= bot) break;
                    g.beginPath(); g.moveTo(-hW + 10, ly); g.lineTo(-hW + 10 + lineLens[li], ly); g.strokePath();
                }
                break;
            }
            case "20s": {
                // Circuit board nodes & traces
                const nodes: Array<[number, number]> = [
                    [-28, -38], [0, -38], [28, -38],
                    [-28, -14], [0, -14], [28, -14],
                    [-14, 10],  [14, 10],
                ];
                for (let ni = 0; ni < nodes.length - 1; ni++) {
                    const [ax, ay] = nodes[ni];
                    const [bx, by] = nodes[ni + 1];
                    g.fillStyle(era.color, 0.4);
                    g.fillCircle(ax, ay, 2.5);
                    g.lineStyle(1, era.color, 0.18);
                    g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.strokePath();
                }
                break;
            }
            case "30s": {
                // AI glitch pixel bursts
                for (let p = 0; p < 20; p++) {
                    const px = Phaser.Math.Between(-hW + 10, hW - 12);
                    const py = Phaser.Math.Between(top + 4, bot - 4);
                    const pw = Phaser.Math.Between(5, 22);
                    g.fillStyle(era.color, 0.08 + Math.random() * 0.22);
                    g.fillRect(px, py, pw, 3);
                }
                break;
            }
            default: break;
        }
    }

    // ── Header ───────────────────────────────────────────────────────────────
    private createHeader(): void {
        // Title
        const title = this.add.text(W / 2, 60, "RUSTY", {
            fontFamily: FONT,
            fontSize: "76px",
            fontStyle: "bold",
            color: "#ffffff",
            shadow: { offsetX: 0, offsetY: 0, color: "#3574f0", blur: 28, fill: true },
        }).setOrigin(0.5).setAlpha(0).setY(28);

        this.tweens.add({ targets: title, alpha: 1, y: 60, duration: 650, ease: "Quad.easeOut" });

        // Rainbow era-colour bar under title
        const bar = this.add.graphics().setAlpha(0);
        const barW = 500, barX = W / 2 - barW / 2;
        const segW = barW / ERAS.length;
        ERAS.forEach((e, i) => {
            bar.fillStyle(e.color, 0.9);
            bar.fillRect(barX + i * segW, 110, segW - 2, 3);
        });
        this.tweens.add({ targets: bar, alpha: 1, duration: 500, delay: 350 });

        // Subtitle
        const sub = this.add.text(W / 2, 128, "// select your era", {
            fontFamily: FONT, fontSize: "15px", color: "#3a4a5a",
        }).setOrigin(0.5).setAlpha(0);
        this.tweens.add({ targets: sub, alpha: 1, duration: 500, delay: 450 });

        // Blinking cursor
        const cur = this.add.text(W / 2 + 112, 128, "_", {
            fontFamily: FONT, fontSize: "15px", color: "#3574f0",
        }).setOrigin(0.5);
        this.tweens.add({ targets: cur, alpha: 0, duration: 480, yoyo: true, repeat: -1 });

        // Footer
        this.add.text(W / 2, H - 22, "JetBrains Hackathon  ·  rusty", {
            fontFamily: FONT, fontSize: "11px", color: "#1e2530",
        }).setOrigin(0.5);
    }
}

// ── Game bootstrap ───────────────────────────────────────────────────────────
const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    width: W,
    height: H,
    backgroundColor: "#0a0a14",
    parent: "game",
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: MainScene,
};

new Phaser.Game(config);
