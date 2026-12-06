import "./style.css";
import Phaser from "phaser";
import { getLeaderboard } from "./lib/quizApi.ts";
import type { LeaderboardEntry } from "./lib/quizApi.ts";

interface EraData {
    tag: string;
    year: string;
    fillColor: number;
    accentColor: number;
    borderColor: number;
    textColor: string;
    strokeColor: string;
    weight: number;
    motif: "crt70" | "dos80" | "unix90" | "classic00" | "darcula10" | "fleet20" | "ai30";
}

interface SliceGeometry {
    era: EraData;
    startAngle: number;
    endAngle: number;
    midAngle: number;
}

interface IdeBadgeSpec {
    code: string;
    c1: string;
    c2: string;
    c3: string;
}

const ERAS: EraData[] = [
    {
        tag: "70s",
        year: "1970",
        fillColor: 0x1a1204,
        accentColor: 0xffb000,
        borderColor: 0xffc838,
        textColor: "#ffd060",
        strokeColor: "#140d02",
        weight: 0.78,
        motif: "crt70",
    },
    {
        tag: "80s",
        year: "1980",
        fillColor: 0x0000aa,
        accentColor: 0x5555ff,
        borderColor: 0xffffff,
        textColor: "#ffff55",
        strokeColor: "#000055",
        weight: 1.18,
        motif: "dos80",
    },
    {
        tag: "90s",
        year: "1990",
        fillColor: 0x041a04,
        accentColor: 0x33ff33,
        borderColor: 0x55ff55,
        textColor: "#66ff66",
        strokeColor: "#001400",
        weight: 0.94,
        motif: "unix90",
    },
    {
        tag: "00s",
        year: "2000",
        fillColor: 0xf2e4c4,
        accentColor: 0xd7953c,
        borderColor: 0x3d2b12,
        textColor: "#241707",
        strokeColor: "#fff8e7",
        weight: 1.32,
        motif: "classic00",
    },
    {
        tag: "10s",
        year: "2010",
        fillColor: 0x2b2d30,
        accentColor: 0xcc7832,
        borderColor: 0xe68a3e,
        textColor: "#ffbe7b",
        strokeColor: "#18191b",
        weight: 1.06,
        motif: "darcula10",
    },
    {
        tag: "20s",
        year: "2020",
        fillColor: 0x1e1836,
        accentColor: 0xb69cff,
        borderColor: 0xd2c0ff,
        textColor: "#f3ecff",
        strokeColor: "#120d24",
        weight: 0.88,
        motif: "fleet20",
    },
    {
        tag: "30s",
        year: "2030",
        fillColor: 0x091b24,
        accentColor: 0x00d4ff,
        borderColor: 0x5ae6a8,
        textColor: "#9ef2ff",
        strokeColor: "#041017",
        weight: 1.22,
        motif: "ai30",
    },
];

const CODE_TOKENS: string[] = [
    "!=",
    ">",
    "lower_bound()",
    "array[]",
    "new",
    "malloc()",
    "mov",
    "===",
    "nullptr",
    "async/await",
    "0x7F",
    "::iterator",
    "sizeof()",
    "jmp",
    "=>",
    "git rebase",
    "&&",
    "||",
    "~T()",
    "std::move()",
    "SELECT *",
    "docker ps",
    "try/catch",
    "0b1010",
    "push eax",
    "yield*",
    "fork()",
    "chmod +x",
];

const IDE_BADGES: IdeBadgeSpec[] = [
    { code: "IJ", c1: "#fc315d", c2: "#f79a1c", c3: "#2979ff" },
    { code: "PC", c1: "#21d789", c2: "#fcf84a", c3: "#07c3f2" },
    { code: "CL", c1: "#21d789", c2: "#fc315d", c3: "#087cfa" },
    { code: "WS", c1: "#00cd8b", c2: "#087cfa", c3: "#8942e5" },
    { code: "GO", c1: "#087cfa", c2: "#b74b9b", c3: "#fc315d" },
    { code: "RS", c1: "#f79a1c", c2: "#21d789", c3: "#07c3f2" },
    { code: "RM", c1: "#fc315d", c2: "#8942e5", c3: "#f79a1c" },
    { code: "DG", c1: "#21d789", c2: "#07c3f2", c3: "#8942e5" },
];

const FONT = "'JetBrains Mono', monospace";
const STREAK_KEY = "rusty-streak";
const TWO_PI = Math.PI * 2;
const POINTER_ANGLE = 1.5 * Math.PI;

function buildNonlinearSlices(eras: EraData[]): SliceGeometry[] {
    const totalWeight = eras.reduce((sum, era) => sum + era.weight, 0);
    let cursor = 0;

    return eras.map((era, idx) => {
        const span = (era.weight / totalWeight) * TWO_PI;
        const startAngle = cursor;
        const endAngle = idx === eras.length - 1 ? TWO_PI : cursor + span;
        const midAngle = (startAngle + endAngle) / 2;
        cursor = endAngle;

        return { era, startAngle, endAngle, midAngle };
    });
}

function normalizeAngle(rad: number): number {
    return ((rad % TWO_PI) + TWO_PI) % TWO_PI;
}

interface FloatingToken {
    obj: Phaser.GameObjects.Text;
    vx: number;
    vy: number;
    rotSpeed: number;
    baseScale: number;
    phase: number;
}

interface FloatingIde {
    obj: Phaser.GameObjects.Container;
    vx: number;
    vy: number;
    rotSpeed: number;
    baseScale: number;
    phase: number;
}

interface FloatingGlyph {
    obj: Phaser.GameObjects.Graphics;
    vx: number;
    vy: number;
    rotSpeed: number;
    baseScale: number;
    phase: number;
}

const QR_CODE_SIZE = 112 * 1.3;

class MainScene extends Phaser.Scene {
    private slices: SliceGeometry[] = buildNonlinearSlices(ERAS);
    private wheelContainer!: Phaser.GameObjects.Container;
    private wheelGlowRing!: Phaser.GameObjects.Graphics;
    private pegDots: Phaser.GameObjects.Arc[] = [];

    private titleText!: Phaser.GameObjects.Text;
    private streakText!: Phaser.GameObjects.Text;
    private footerText!: Phaser.GameObjects.Text;

    private lbContainer!: Phaser.GameObjects.Container;
    private lbBg!: Phaser.GameObjects.Graphics;
    private lbHeader!: Phaser.GameObjects.Text;
    private lbDivider!: Phaser.GameObjects.Graphics;
    private lbRankTexts: Phaser.GameObjects.Text[] = [];
    private lbNameTexts: Phaser.GameObjects.Text[] = [];
    private lbScoreTexts: Phaser.GameObjects.Text[] = [];
    private lbEmptyText!: Phaser.GameObjects.Text;

    private wheelPointer!: Phaser.GameObjects.Graphics;

    private qrLeft!: Phaser.GameObjects.Container;
    private qrRight!: Phaser.GameObjects.Container;

    private duelBtn!: Phaser.GameObjects.Container;
    private duelBtnBg!: Phaser.GameObjects.Graphics;
    private duelBtnW = 280;
    private overDuelBtn = false;

    private statsLink!: Phaser.GameObjects.Text;
    private overStatsLink = false;

    private codeTokens: FloatingToken[] = [];
    private floatingIdes: FloatingIde[] = [];
    private floatingGlyphs: FloatingGlyph[] = [];
    private klik!: Phaser.Sound.BaseSound;
    private lastWheelRotation = 0;

    private spinning = false;
    private pendingEra: string | null = null;
    private wheelRadius = 240;

    constructor() {
        super({ key: "MainScene" });
    }

    preload(): void {
        this.load.image("qrcode", "qrcode.png");
        this.load.audio("klik", "sounds/klik.mp3");
    }

    create(): void {
        this.createDarkBlueBackdrop();
        this.createFloatingBackgroundItems();
        this.createWheel();
        this.createWheelPointer();
        this.createDuelButton();
        this.createUI();
        this.createQRPanels();
        this.layoutScene(this.scale.width, this.scale.height);

        this.scale.on("resize", (gameSize: Phaser.Structs.Size) => {
            this.layoutScene(gameSize.width, gameSize.height);
        });

        this.input.on("pointerdown", () => {
            if (!this.spinning && !this.overStatsLink && !this.overDuelBtn) this.startSpin();
        });

        this.klik = this.sound.add("klik");
        this.lastWheelRotation = this.wheelContainer.rotation;

        // bfcache restore: browser thaws this page with spinning=true still set
        window.addEventListener("pageshow", (evt: PageTransitionEvent) => {
            if (!evt.persisted) return;
            this.spinning = false;
            this.pendingEra = null;
            this.tweens.killTweensOf(this.wheelContainer);
            this.tweens.add({
                targets: this.wheelContainer,
                rotation: `+=${TWO_PI}`,
                duration: 22000,
                repeat: -1,
                ease: "Linear",
            });
            this.layoutScene(this.scale.width, this.scale.height);
        });
    }

    update(time: number, delta: number): void {
        const dt = delta / 1000;
        const w = this.scale.width;
        const h = this.scale.height;

        for (const t of this.codeTokens) {
            t.obj.x += t.vx * dt;
            t.obj.y += t.vy * dt;
            t.obj.rotation += t.rotSpeed * dt;
            const wave = Math.sin(time * 0.0022 + t.phase);
            t.obj.setScale(t.baseScale * (1 + wave * 0.06));
            t.obj.setAlpha(0.11 + (wave + 1) * 0.05);

            if (t.obj.x < -130) t.obj.x = w + 130;
            if (t.obj.x > w + 130) t.obj.x = -130;
            if (t.obj.y < -90) t.obj.y = h + 90;
            if (t.obj.y > h + 90) t.obj.y = -90;
        }

        for (const ide of this.floatingIdes) {
            ide.obj.x += ide.vx * dt;
            ide.obj.y += ide.vy * dt;
            const sway = Math.sin(time * 0.0018 + ide.phase);
            ide.obj.rotation = sway * 0.2 + ide.rotSpeed * 0.12;
            ide.obj.setScale(ide.baseScale * (1 + sway * 0.05));
            ide.obj.setAlpha(0.14 + (sway + 1) * 0.06);

            if (ide.obj.x < -90) ide.obj.x = w + 90;
            if (ide.obj.x > w + 90) ide.obj.x = -90;
            if (ide.obj.y < -90) ide.obj.y = h + 90;
            if (ide.obj.y > h + 90) ide.obj.y = -90;
        }

        for (const g of this.floatingGlyphs) {
            g.obj.x += g.vx * dt;
            g.obj.y += g.vy * dt;
            g.obj.rotation += g.rotSpeed * dt;
            const wave = Math.sin(time * 0.0025 + g.phase);
            g.obj.setScale(g.baseScale * (1 + wave * 0.05));
            g.obj.setAlpha(0.1 + (wave + 1) * 0.045);

            if (g.obj.x < -80) g.obj.x = w + 80;
            if (g.obj.x > w + 80) g.obj.x = -80;
            if (g.obj.y < -80) g.obj.y = h + 80;
            if (g.obj.y > h + 80) g.obj.y = -80;
        }

        for (let i = 0; i < this.pegDots.length; i++) {
            const peg = this.pegDots[i]!;
            const wave = Math.sin(time * 0.006 - i * 0.7);
            peg.setScale(0.85 + wave * 0.35);
            peg.setAlpha(0.7 + wave * 0.3);
        }

        if (this.wheelGlowRing) {
            this.wheelGlowRing.rotation -= 0.24 * dt;
        }

        // play a click whenever a slice edge sweeps past the pointer
        const curRot = this.wheelContainer.rotation;
        const prevRot = this.lastWheelRotation;
        if (curRot !== prevRot) {
            for (const slice of this.slices) {
                const prevPos = slice.startAngle + prevRot - POINTER_ANGLE;
                const curPos  = slice.startAngle + curRot  - POINTER_ANGLE;
                if (Math.floor(curPos / TWO_PI) !== Math.floor(prevPos / TWO_PI)) {
                    this.klik.play();
                    break; // one click per frame maximum
                }
            }
        }
        this.lastWheelRotation = curRot;
    }

    private createDarkBlueBackdrop(): void {
        const w = this.scale.width;
        const h = this.scale.height;
        const grid = this.add.graphics();

        grid.lineStyle(1, 0x1d3557, 0.22);
        const step = 48;
        for (let x = 0; x <= Math.max(w, 1600); x += step) {
            grid.beginPath();
            grid.moveTo(x, 0);
            grid.lineTo(x, Math.max(h, 1200));
            grid.strokePath();
        }
        for (let y = 0; y <= Math.max(h, 1200); y += step) {
            grid.beginPath();
            grid.moveTo(0, y);
            grid.lineTo(Math.max(w, 1600), y);
            grid.strokePath();
        }
    }

    private buildIdeBadge(spec: IdeBadgeSpec): Phaser.GameObjects.Container {
        const c = this.add.container(0, 0);
        const g = this.add.graphics();

        g.fillStyle(Phaser.Display.Color.HexStringToColor(spec.c1).color, 0.9);
        g.fillTriangle(-24, -24, 18, -28, -12, 16);

        g.fillStyle(Phaser.Display.Color.HexStringToColor(spec.c2).color, 0.9);
        g.fillTriangle(24, -18, 26, 22, -16, 18);

        g.fillStyle(Phaser.Display.Color.HexStringToColor(spec.c3).color, 0.9);
        g.fillTriangle(-22, 8, 20, 24, -6, 26);

        g.fillStyle(0x0b1021, 0.96);
        g.fillRect(-16, -16, 32, 32);
        g.lineStyle(1.5, 0x7aa2f7, 0.55);
        g.strokeRect(-16, -16, 32, 32);

        const label = this.add.text(-12, -13, spec.code, {
            fontFamily: FONT,
            fontSize: "13px",
            fontStyle: "bold",
            color: "#ffffff",
        });

        const cursor = this.add.rectangle(-6, 10, 12, 2.5, 0xffffff);

        c.add([g, label, cursor]);
        return c;
    }

    private buildExtraGlyph(kind: number, color: number): Phaser.GameObjects.Graphics {
        const g = this.add.graphics();
        g.lineStyle(2, color, 0.9);

        if (kind === 0) {
            g.strokeRoundedRect(-14, -12, 28, 24, 6);
            g.lineBetween(-4, -5, 4, 5);
        } else if (kind === 1) {
            g.strokeTriangle(-12, 0, -2, -10, -2, 10);
            g.strokeTriangle(12, 0, 2, -10, 2, 10);
        } else if (kind === 2) {
            g.strokeCircle(0, 0, 10);
            g.lineBetween(-18, 0, -10, 0);
            g.lineBetween(10, 0, 18, 0);
        } else {
            g.lineBetween(-10, -10, 10, 10);
            g.lineBetween(10, -10, -10, 10);
        }

        return g;
    }

    private createFloatingBackgroundItems(): void {
        const w = this.scale.width;
        const h = this.scale.height;
        const tokenColors = ["#7aa2f7", "#7dcfff", "#bb9af7", "#73daca", "#e0af68", "#f7768e"];
        const glyphColors = [0x7aa2f7, 0x7dcfff, 0xbb9af7, 0x73daca, 0xe0af68];

        for (let i = 0; i < 42; i++) {
            const sign = CODE_TOKENS[i % CODE_TOKENS.length]!;
            const color = tokenColors[i % tokenColors.length]!;
            const txt = this.add.text(
                Phaser.Math.Between(0, w),
                Phaser.Math.Between(0, h),
                sign,
                {
                    fontFamily: FONT,
                    fontSize: i % 3 === 0 ? "16px" : "13px",
                    fontStyle: "bold",
                    color,
                    backgroundColor: "rgba(15, 23, 42, 0.25)",
                    padding: { x: 7, y: 3 },
                },
            ).setOrigin(0.5).setAlpha(0.14);

            this.codeTokens.push({
                obj: txt,
                vx: Phaser.Math.FloatBetween(-22, 22),
                vy: Phaser.Math.FloatBetween(-26, -8),
                rotSpeed: Phaser.Math.FloatBetween(-0.32, 0.32),
                baseScale: Phaser.Math.FloatBetween(0.75, 1.2),
                phase: Math.random() * TWO_PI,
            });
        }

        for (let i = 0; i < 18; i++) {
            const spec = IDE_BADGES[i % IDE_BADGES.length]!;
            const badge = this.buildIdeBadge(spec);
            badge.setPosition(Phaser.Math.Between(0, w), Phaser.Math.Between(0, h)).setAlpha(0.16);

            this.floatingIdes.push({
                obj: badge,
                vx: Phaser.Math.FloatBetween(-18, 18),
                vy: Phaser.Math.FloatBetween(-20, -7),
                rotSpeed: Phaser.Math.FloatBetween(-0.7, 0.7),
                baseScale: Phaser.Math.FloatBetween(0.65, 1.15),
                phase: Math.random() * TWO_PI,
            });
        }

        for (let i = 0; i < 24; i++) {
            const glyph = this.buildExtraGlyph(i % 4, glyphColors[i % glyphColors.length]!);
            glyph.setPosition(Phaser.Math.Between(0, w), Phaser.Math.Between(0, h)).setAlpha(0.12);

            this.floatingGlyphs.push({
                obj: glyph,
                vx: Phaser.Math.FloatBetween(-20, 20),
                vy: Phaser.Math.FloatBetween(-24, -8),
                rotSpeed: Phaser.Math.FloatBetween(-0.9, 0.9),
                baseScale: Phaser.Math.FloatBetween(0.7, 1.25),
                phase: Math.random() * TWO_PI,
            });
        }
    }

    private drawSliceMotif(
        gfx: Phaser.GameObjects.Graphics,
        era: EraData,
        startAngle: number,
        endAngle: number,
        midAngle: number,
    ): void {
        const outerR = this.wheelRadius - 8;
        const innerR = 42;
        const labelR = this.wheelRadius * 0.67;
        const lx = Math.cos(midAngle) * labelR;
        const ly = Math.sin(midAngle) * labelR;

        gfx.lineStyle(3, era.borderColor, 0.95);
        gfx.beginPath();
        gfx.arc(0, 0, outerR, startAngle + 0.02, endAngle - 0.02, false);
        gfx.strokePath();

        gfx.lineStyle(1.5, era.accentColor, 0.65);
        gfx.beginPath();
        gfx.arc(0, 0, outerR - 12, startAngle + 0.04, endAngle - 0.04, false);
        gfx.strokePath();

        if (era.motif === "crt70") {
            for (let r = 80; r < outerR - 18; r += 26) {
                gfx.lineStyle(1, era.accentColor, 0.25);
                gfx.beginPath();
                gfx.arc(0, 0, r, startAngle + 0.05, endAngle - 0.05, false);
                gfx.strokePath();
            }
        } else if (era.motif === "dos80") {
            gfx.fillStyle(era.accentColor, 0.28);
            gfx.fillRect(lx - 44, ly - 24, 88, 48);
            gfx.lineStyle(2, 0xffffff, 0.9);
            gfx.strokeRect(lx - 44, ly - 24, 88, 48);
        } else if (era.motif === "unix90") {
            gfx.lineStyle(2, era.accentColor, 0.85);
            gfx.strokeRect(lx - 42, ly - 22, 84, 44);
            gfx.fillStyle(era.accentColor, 0.9);
            gfx.fillRect(lx - 46, ly - 6, 5, 12);
        } else if (era.motif === "classic00") {
            gfx.fillStyle(era.accentColor, 0.45);
            gfx.fillRect(lx - 44, ly - 25, 88, 9);
            gfx.lineStyle(2, era.borderColor, 0.9);
            gfx.strokeRect(lx - 44, ly - 25, 88, 50);
        } else if (era.motif === "darcula10") {
            gfx.fillStyle(0x1e1f22, 0.85);
            gfx.fillRect(lx - 44, ly - 23, 88, 46);
            gfx.fillStyle(era.accentColor, 0.95);
            gfx.fillRect(lx - 44, ly - 23, 6, 46);
            gfx.lineStyle(1.5, era.borderColor, 0.75);
            gfx.strokeRect(lx - 44, ly - 23, 88, 46);
        } else if (era.motif === "fleet20") {
            gfx.lineStyle(2, era.accentColor, 0.9);
            gfx.strokeRoundedRect(lx - 45, ly - 23, 90, 46, 10);
            gfx.fillStyle(era.borderColor, 0.85);
            gfx.fillCircle(lx + 34, ly - 14, 4);
        } else if (era.motif === "ai30") {
            gfx.lineStyle(2, era.accentColor, 0.9);
            gfx.strokeRect(lx - 44, ly - 23, 88, 46);
            gfx.lineStyle(2.5, era.borderColor, 0.95);
            gfx.lineBetween(lx - 48, ly - 12, lx - 48, ly - 27);
            gfx.lineBetween(lx - 48, ly - 27, lx - 33, ly - 27);
            gfx.lineBetween(lx + 48, ly + 12, lx + 48, ly + 27);
            gfx.lineBetween(lx + 48, ly + 27, lx + 33, ly + 27);
        }

        gfx.lineStyle(1, era.accentColor, 0.35);
        gfx.beginPath();
        gfx.moveTo(Math.cos(midAngle) * innerR, Math.sin(midAngle) * innerR);
        gfx.lineTo(Math.cos(midAngle) * (outerR - 14), Math.sin(midAngle) * (outerR - 14));
        gfx.strokePath();
    }

    private createWheel(): void {
        this.wheelContainer = this.add.container(0, 0);
        this.wheelRadius = 240;

        this.wheelGlowRing = this.add.graphics();
        for (const sliceGeo of this.slices) {
            this.wheelGlowRing.lineStyle(12, sliceGeo.era.accentColor, 0.45);
            this.wheelGlowRing.beginPath();
            this.wheelGlowRing.arc(0, 0, this.wheelRadius + 14, sliceGeo.startAngle, sliceGeo.endAngle, false);
            this.wheelGlowRing.strokePath();
        }
        this.wheelContainer.add(this.wheelGlowRing);

        for (const sliceGeo of this.slices) {
            const { era, startAngle, endAngle, midAngle } = sliceGeo;
            const span = endAngle - startAngle;

            const slice = this.add.graphics();
            slice.fillStyle(era.fillColor, 1);
            slice.beginPath();
            slice.moveTo(0, 0);
            slice.arc(0, 0, this.wheelRadius, startAngle, endAngle, false);
            slice.closePath();
            slice.fillPath();

            this.drawSliceMotif(slice, era, startAngle, endAngle, midAngle);

            const div = this.add.graphics();
            div.lineStyle(4, 0x091326, 0.95);
            div.beginPath();
            div.moveTo(0, 0);
            div.lineTo(Math.cos(startAngle) * this.wheelRadius, Math.sin(startAngle) * this.wheelRadius);
            div.strokePath();

            const spanRatio = span / (TWO_PI / this.slices.length);
            const fontSize = Math.round(Phaser.Math.Clamp(40 * Math.sqrt(spanRatio), 28, 48));
            const labelR = this.wheelRadius * Phaser.Math.Clamp(0.67 - (spanRatio - 1) * 0.04, 0.58, 0.72);
            const tx = Math.cos(midAngle) * labelR;
            const ty = Math.sin(midAngle) * labelR;

            const lbl = this.add.text(tx, ty, era.year, {
                fontFamily: FONT,
                fontSize: `${fontSize}px`,
                fontStyle: "bold",
                color: era.textColor,
                align: "center",
                stroke: era.strokeColor,
                strokeThickness: 5,
            }).setOrigin(0.5).setRotation(midAngle + Math.PI / 2);

            this.wheelContainer.add([slice, div, lbl]);

            const px = Math.cos(startAngle) * (this.wheelRadius - 4);
            const py = Math.sin(startAngle) * (this.wheelRadius - 4);
            const peg = this.add.circle(px, py, 6, era.borderColor).setStrokeStyle(2, 0x091326);
            this.pegDots.push(peg);
            this.wheelContainer.add(peg);
        }

        const hub = this.add.circle(0, 0, 30, 0x0b162c).setStrokeStyle(4, 0x7aa2f7);
        const hubInner = this.add.circle(0, 0, 12, 0x7dcfff);
        this.wheelContainer.add([hub, hubInner]);

        this.tweens.add({
            targets: this.wheelContainer,
            rotation: `+=${TWO_PI}`,
            duration: 22000,
            repeat: -1,
            ease: "Linear",
        });
    }

    private createDuelButton(): void {
        this.duelBtnBg = this.add.graphics();
        const label = this.add.text(0, 1, "◈  DUEL MODE", {
            fontFamily: FONT,
            fontSize: "12px",
            fontStyle: "bold",
            color: "#fc315d",
            letterSpacing: 2,
        }).setOrigin(0.5);

        this.duelBtn = this.add.container(0, 0, [this.duelBtnBg, label]);
        this.duelBtn.setSize(340, 48);
        this.duelBtn.setInteractive({ useHandCursor: true });

        this.duelBtn.on("pointerover", () => {
            this.overDuelBtn = true;
            this.redrawDuelBtn(true);
            (this.duelBtn.list[1] as Phaser.GameObjects.Text).setColor("#ff9aaa");
        });
        this.duelBtn.on("pointerout", () => {
            this.overDuelBtn = false;
            this.redrawDuelBtn(false);
            (this.duelBtn.list[1] as Phaser.GameObjects.Text).setColor("#fc315d");
        });
        this.duelBtn.on("pointerdown", () => {
            window.location.href = "/duel/";
        });

        this.redrawDuelBtn(false);
    }

    private redrawDuelBtn(hovered: boolean): void {
        const bw = this.duelBtnW, bh = 48, r = 10;
        this.duelBtnBg.clear();
        this.duelBtnBg.fillStyle(hovered ? 0x200510 : 0x14030a, 0.98);
        this.duelBtnBg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, r);
        this.duelBtnBg.lineStyle(1.5, 0xfc315d, hovered ? 0.9 : 0.55);
        this.duelBtnBg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, r);
        if (hovered) {
            this.duelBtnBg.lineStyle(8, 0xfc315d, 0.1);
            this.duelBtnBg.strokeRoundedRect(-bw / 2 - 5, -bh / 2 - 5, bw + 10, bh + 10, r + 3);
        }
    }

    private createWheelPointer(): void {
        this.wheelPointer = this.add.graphics();

        // soft cyan glow behind the arrow
        this.wheelPointer.fillStyle(0x7dcfff, 0.2);
        this.wheelPointer.fillTriangle(-18, -20, 18, -20, 0, 14);

        // white arrow body
        this.wheelPointer.fillStyle(0xeef4ff, 1);
        this.wheelPointer.fillTriangle(-13, -16, 13, -16, 0, 10);
        this.wheelPointer.lineStyle(2, 0x091326, 0.85);
        this.wheelPointer.strokeTriangle(-13, -16, 13, -16, 0, 10);

        // pin circle at the top
        this.wheelPointer.fillStyle(0xeef4ff, 1);
        this.wheelPointer.fillCircle(0, -23, 5);
        this.wheelPointer.lineStyle(2, 0x091326, 0.85);
        this.wheelPointer.strokeCircle(0, -23, 5);

        // stem
        this.wheelPointer.lineStyle(2.5, 0xeef4ff, 1);
        this.wheelPointer.lineBetween(0, -18, 0, -16);
    }

    private createUI(): void {
        const streak = Number(localStorage.getItem(STREAK_KEY) ?? "0");

        this.titleText = this.add.text(0, 0, "Rusty?", {
            fontFamily: FONT,
            fontSize: "40px",
            fontStyle: "bold",
            color: "#eef4ff",
            stroke: "#1d3557",
            strokeThickness: 8,
            shadow: { offsetX: 0, offsetY: 4, color: "#040a17", blur: 12, fill: true },
        }).setOrigin(0.5);

        const sc = streak > 0 ? "#73daca" : "#93c5fd";
        const sm = streak > 0 ? `Streak: ${streak}` : "Experience code in different eras!";
        this.streakText = this.add.text(0, 0, sm, {
            fontFamily: FONT,
            fontSize: "15px",
            fontStyle: "bold",
            color: sc,
        }).setOrigin(0.5);

        this.footerText = this.add.text(0, 0, "", {
            fontFamily: FONT,
            fontSize: "11px",
            color: "#64748b",
        }).setOrigin(0.5);

        this.lbContainer = this.add.container(0, 0);
        this.lbBg = this.add.graphics();
        this.lbDivider = this.add.graphics();

        this.lbHeader = this.add.text(0, 0, "TOP SCORES", {
            fontFamily: FONT,
            fontSize: "11px",
            fontStyle: "bold",
            color: "#7aa2f7",
            letterSpacing: 3,
        }).setOrigin(0.5);

        this.lbEmptyText = this.add.text(0, 0, "Loading...", {
            fontFamily: FONT,
            fontSize: "12px",
            color: "#4a6fa5",
        }).setOrigin(0.5);

        this.lbContainer.add([this.lbBg, this.lbDivider, this.lbHeader, this.lbEmptyText]);

        for (let i = 0; i < 3; i++) {
            const rank = this.add.text(0, 0, "", {
                fontFamily: FONT,
                fontSize: "13px",
                fontStyle: "bold",
            }).setOrigin(0, 0.5);

            const name = this.add.text(0, 0, "", {
                fontFamily: FONT,
                fontSize: "13px",
                color: "#eef4ff",
            }).setOrigin(0, 0.5);

            const score = this.add.text(0, 0, "", {
                fontFamily: FONT,
                fontSize: "13px",
                fontStyle: "bold",
            }).setOrigin(1, 0.5);

            this.lbRankTexts.push(rank);
            this.lbNameTexts.push(name);
            this.lbScoreTexts.push(score);
            this.lbContainer.add([rank, name, score]);
        }

        this.fetchLeaderboard();

        this.statsLink = this.add.text(0, 0, "problem statistics →", {
            fontFamily: FONT,
            fontSize: "10px",
            color: "#1e3250",
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        this.statsLink.on("pointerover", () => {
            this.overStatsLink = true;
            this.statsLink.setColor("#4a6fa5");
        });
        this.statsLink.on("pointerout", () => {
            this.overStatsLink = false;
            this.statsLink.setColor("#1e3250");
        });
        this.statsLink.on("pointerdown", () => {
            window.location.href = "/stats/";
        });
    }

    private createQRPanels(): void {
        const qrSize = QR_CODE_SIZE;
        const padH = 14;
        const padTop = 14;
        const textGap = 9;
        const textH = 18;
        const padBot = 14;
        const cardW = qrSize + padH * 2;
        const cardH = padTop + qrSize + textGap + textH + padBot;
        const r = 13;

        for (let side = 0; side < 2; side++) {
            const c = this.add.container(0, 0);

            const bg = this.add.graphics();

            // soft outer glow
            bg.lineStyle(10, 0x00d4ff, 0.1);
            bg.strokeRoundedRect(-cardW / 2 - 6, -cardH / 2 - 6, cardW + 12, cardH + 12, r + 4);

            // card fill
            bg.fillStyle(0x08131f, 0.96);
            bg.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, r);

            // main border
            bg.lineStyle(1.5, 0x7dcfff, 0.72);
            bg.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, r);

            // bright inner inset line
            bg.lineStyle(1, 0x00d4ff, 0.22);
            bg.strokeRoundedRect(-cardW / 2 + 4, -cardH / 2 + 4, cardW - 8, cardH - 8, r - 2);

            // corner accent ticks — top-left
            bg.lineStyle(2.5, 0x00d4ff, 1);
            bg.lineBetween(-cardW / 2 - 7, -cardH / 2 + 14, -cardW / 2 - 7, -cardH / 2 - 7);
            bg.lineBetween(-cardW / 2 - 7, -cardH / 2 - 7, -cardW / 2 + 14, -cardH / 2 - 7);
            // top-right
            bg.lineBetween(cardW / 2 + 7, -cardH / 2 + 14, cardW / 2 + 7, -cardH / 2 - 7);
            bg.lineBetween(cardW / 2 + 7, -cardH / 2 - 7, cardW / 2 - 14, -cardH / 2 - 7);
            // bottom-left
            bg.lineBetween(-cardW / 2 - 7, cardH / 2 - 14, -cardW / 2 - 7, cardH / 2 + 7);
            bg.lineBetween(-cardW / 2 - 7, cardH / 2 + 7, -cardW / 2 + 14, cardH / 2 + 7);
            // bottom-right
            bg.lineBetween(cardW / 2 + 7, cardH / 2 - 14, cardW / 2 + 7, cardH / 2 + 7);
            bg.lineBetween(cardW / 2 + 7, cardH / 2 + 7, cardW / 2 - 14, cardH / 2 + 7);

            // white backing so QR is always readable
            const qrTopY = -cardH / 2 + padTop;
            const qrCenterY = qrTopY + qrSize / 2;

            const qrBg = this.add.graphics();
            qrBg.fillStyle(0xffffff, 1);
            qrBg.fillRoundedRect(-qrSize / 2 - 3, qrTopY - 3, qrSize + 6, qrSize + 6, 5);

            const qr = this.add.image(0, qrCenterY, "qrcode");
            qr.setDisplaySize(qrSize, qrSize);

            const label = this.add.text(0, qrTopY + qrSize + textGap, "Join with your phone!", {
                fontFamily: FONT,
                fontSize: "10px",
                fontStyle: "bold",
                color: "#7dcfff",
                align: "center",
            }).setOrigin(0.5, 0);

            c.add([bg, qrBg, qr, label]);

            if (side === 0) this.qrLeft = c;
            else this.qrRight = c;
        }
    }

    private fetchLeaderboard(): void {
        getLeaderboard(3).then((scores: LeaderboardEntry[]) => {
            const medals = ["◈", "◇", "△"];
            const rankColors = ["#e0af68", "#7dcfff", "#bb9af7"];

            if (scores.length === 0) {
                this.lbEmptyText.setText("No scores yet — be first!").setVisible(true);
                for (let i = 0; i < 3; i++) {
                    this.lbRankTexts[i]?.setText("");
                    this.lbNameTexts[i]?.setText("");
                    this.lbScoreTexts[i]?.setText("");
                }
                return;
            }

            this.lbEmptyText.setVisible(false);
            scores.forEach((entry, i) => {
                const name = entry.player_name.length > 14
                    ? entry.player_name.slice(0, 13) + "…"
                    : entry.player_name;
                const color = rankColors[i] ?? "#7aa2f7";

                this.lbRankTexts[i]?.setText(medals[i] ?? "•").setColor(color);
                this.lbNameTexts[i]?.setText(name).setColor(i === 0 ? "#eef4ff" : "#cbd5e1");
                this.lbScoreTexts[i]?.setText(`${entry.score}`).setColor(color);
            });

            for (let i = scores.length; i < 3; i++) {
                this.lbRankTexts[i]?.setText("");
                this.lbNameTexts[i]?.setText("");
                this.lbScoreTexts[i]?.setText("");
            }
        }).catch(() => {
            this.lbEmptyText.setText("Leaderboard unavailable").setVisible(true);
        });
    }

    private layoutScene(w: number, h: number): void {
        const isMobile = w < 640;

        this.titleText.setFontSize(isMobile ? "32px" : "48px");
        this.titleText.setPosition(w / 2, isMobile ? 64 : 76);

        this.streakText.setPosition(w / 2, isMobile ? 102 : 124);

        const maxWheelDiameter = Math.min(w * 0.84, h * 0.46);
        const targetScale = Phaser.Math.Clamp(maxWheelDiameter / (this.wheelRadius * 2), 0.52, 1.3)
            * (isMobile ? 0.9 : 1);

        const wheelY = h * 0.44;
        this.wheelContainer.setPosition(w / 2, wheelY);
        this.wheelContainer.setScale(targetScale);
        this.wheelPointer.setPosition(w / 2, wheelY - (this.wheelRadius + 14) * targetScale);

        this.footerText.setPosition(w / 2, h - 20);

        // QR panels — centered in the gap between wheel edge and screen edge
        const qrCardW = QR_CODE_SIZE + 14 * 2;
        const wheelEdgeX = (this.wheelRadius + 14) * targetScale;
        const qrCenterOffsetX = w / 4 + wheelEdgeX / 2;
        const qrLeftEdge = w / 2 - qrCenterOffsetX - qrCardW / 2;
        const qrFits = qrLeftEdge > 10;
        this.qrLeft.setPosition(w / 2 - qrCenterOffsetX, wheelY).setScale(1.38).setVisible(qrFits);
        this.qrRight.setPosition(w / 2 + qrCenterOffsetX, wheelY).setScale(1.38).setVisible(qrFits);

        const cardW = isMobile ? Math.min(w - 32, 300) : 340;
        const cardH = isMobile ? 116 : 128;
        const cardX = w / 2;

        // Leaderboard: at least 20px below wheel, ideally at h*0.72
        const wheelBottom = wheelY + (this.wheelRadius + 14) * targetScale;
        const minCardY = wheelBottom + 20 + cardH / 2;
        const cardY = Math.max(minCardY, Math.min(h * 0.80, h - cardH / 2 - 20));

        // Duel button — below leaderboard, same width as LB card
        const duelBtnH = 48;
        const duelBtnGap = 12;
        const duelBtnY = cardY + cardH / 2 + duelBtnGap + duelBtnH / 2;
        this.duelBtnW = cardW;
        this.duelBtn.setSize(this.duelBtnW, duelBtnH);
        this.duelBtn.setPosition(w / 2, duelBtnY);
        this.redrawDuelBtn(false);

        this.lbContainer.setPosition(cardX, cardY);
        this.statsLink.setPosition(w / 2, h - 22);

        this.lbBg.clear();
        this.lbBg.fillStyle(0x0b162c, 0.88);
        this.lbBg.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 10);
        this.lbBg.lineStyle(1.5, 0x7aa2f7, 0.45);
        this.lbBg.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 10);

        const headerY = -cardH / 2 + 18;
        this.lbHeader.setPosition(0, headerY);

        this.lbDivider.clear();
        this.lbDivider.lineStyle(1, 0x1d3557, 0.9);
        this.lbDivider.lineBetween(-cardW / 2 + 14, headerY + 14, cardW / 2 - 14, headerY + 14);

        this.lbEmptyText.setPosition(0, 14);

        const rowStartY = headerY + 32;
        const rowGap = isMobile ? 24 : 26;
        const padX = cardW / 2 - 18;
        const fontSize = isMobile ? "12px" : "13px";

        for (let i = 0; i < 3; i++) {
            const y = rowStartY + i * rowGap;
            this.lbRankTexts[i]?.setPosition(-padX, y).setFontSize(fontSize);
            this.lbNameTexts[i]?.setPosition(-padX + 22, y).setFontSize(fontSize);
            this.lbScoreTexts[i]?.setPosition(padX, y).setFontSize(fontSize);
        }
    }

    private getEraAtWheelRotation(wheelRotation: number): string {
        const localAngleUnderPointer = normalizeAngle(POINTER_ANGLE - wheelRotation);
        const matched = this.slices.find(
            (s) => localAngleUnderPointer >= s.startAngle && localAngleUnderPointer < s.endAngle,
        );
        return (matched ?? this.slices[this.slices.length - 1]!).era.tag;
    }

    private startSpin(): void {
        this.spinning = true;
        this.tweens.killTweensOf(this.wheelContainer);

        const chosenSlice = this.slices[Phaser.Math.Between(0, this.slices.length - 1)]!;
        const span = chosenSlice.endAngle - chosenSlice.startAngle;
        const margin = span * 0.16;
        const targetSliceAngle = Phaser.Math.FloatBetween(
            chosenSlice.startAngle + margin,
            chosenSlice.endAngle - margin,
        );

        const targetWheelMod = normalizeAngle(POINTER_ANGLE - targetSliceAngle);
        const curRot = this.wheelContainer.rotation;
        const curMod = normalizeAngle(curRot);
        let delta = targetWheelMod - curMod;
        if (delta < 0) delta += TWO_PI;

        const extraSpins = Phaser.Math.Between(4, 7);
        const totalDelta = delta + extraSpins * TWO_PI;
        const finalRot = curRot + totalDelta;

        this.pendingEra = this.getEraAtWheelRotation(finalRot);

        const launchDelta = totalDelta * 0.24;
        const glideDelta = totalDelta * 0.76;
        const totalDuration = 4200 + Math.random() * 1300;

        this.tweens.chain({
            targets: this.wheelContainer,
            tweens: [
                {
                    rotation: curRot + launchDelta,
                    duration: Math.round(totalDuration * 0.22),
                    ease: "Cubic.easeIn",
                },
                {
                    rotation: curRot + launchDelta + glideDelta,
                    duration: Math.round(totalDuration * 0.78),
                    ease: "Quint.easeOut",
                    onComplete: () => this.afterSpin(),
                },
            ],
        });
    }

    private afterSpin(): void {
        const era = this.pendingEra ?? this.getEraAtWheelRotation(this.wheelContainer.rotation);
        this.tweens.add({
            targets: this.wheelContainer,
            scale: this.wheelContainer.scale * 1.07,
            duration: 130,
            yoyo: true,
            repeat: 2,
            onComplete: () => {
                window.location.href = `decade/${era}/`;
            },
        });
    }
}

new Phaser.Game({
    type: Phaser.AUTO,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: "#091326",
    parent: "game",
    scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: MainScene,
});