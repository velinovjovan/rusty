import {
    Color3,
    DynamicTexture,
    MeshBuilder,
    Scene,
    StandardMaterial,
    TransformNode,
    Vector3,
} from "@babylonjs/core";

interface BuildingSpec {
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
}

// Generic caricature city silhouette — same for all eras (placeholder)
// z < 0 = deeper into city (back row), z > 0 = closer to player (front row)
const BUILDINGS: BuildingSpec[] = [
    { x:  0,    z: -1,   w: 2.5, h: 9,   d: 2.5 },
    { x: -3.5,  z: -1.5, w: 2,   h: 6,   d: 2   },
    { x:  3.5,  z: -1.5, w: 2,   h: 7.5, d: 2   },
    { x: -2,    z:  1,   w: 2.5, h: 4,   d: 2   },
    { x:  2,    z:  1,   w: 2,   h: 5,   d: 2   },
    { x: -5,    z:  0,   w: 1.5, h: 3.5, d: 1.5 },
    { x:  5,    z:  0,   w: 1.5, h: 4.5, d: 1.5 },
    { x:  0,    z:  2.5, w: 7,   h: 2,   d: 2.5 },
];

const CITY_DIFFUSE  = new Color3(0.72, 0.75, 0.82);
const CITY_SPECULAR = new Color3(0.2,  0.2,  0.25);

function makeLabel(tag: string, scene: Scene): StandardMaterial {
    const W = 512, H = 128;
    const tex = new DynamicTexture(`labelTex_${tag}`, { width: W, height: H }, scene, true);
    const ctx = tex.getContext();

    // Background
    ctx.fillStyle = "#0d1b2a";
    ctx.fillRect(0, 0, W, H);

    // Accent bars
    ctx.fillStyle = "#4a9eff";
    ctx.fillRect(0, 0, W, 7);
    ctx.fillRect(0, H - 7, W, 7);

    // Text
    ctx.font = "bold 88px Arial, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(tag, W / 2, H / 2);

    tex.update();

    const mat = new StandardMaterial(`labelMat_${tag}`, scene);
    mat.emissiveTexture = tex;
    mat.diffuseColor = Color3.Black();
    mat.backFaceCulling = false;
    return mat;
}

export function spawnCity(tag: string, cx: number, cz: number, scene: Scene): void {
    const root = new TransformNode(`city_${tag}`, scene);
    root.position = new Vector3(cx, 0, cz);
    root.rotation.y = Math.atan2(-cx, -cz); // front faces origin (player path)

    const buildingMat = new StandardMaterial(`cityMat_${tag}`, scene);
    buildingMat.diffuseColor  = CITY_DIFFUSE;
    buildingMat.specularColor = CITY_SPECULAR;

    for (let i = 0; i < BUILDINGS.length; i++) {
        const b = BUILDINGS[i];
        const mesh = MeshBuilder.CreateBox(`${tag}_b${i}`, { width: b.w, height: b.h, depth: b.d }, scene);
        mesh.position = new Vector3(b.x, b.h / 2, b.z);
        mesh.parent = root;
        mesh.material = buildingMat;
    }

    // Entrance sign — billboardMode=2 (BILLBOARDMODE_Y) overrides the inherited Y rotation
    // so the front face always faces the camera, keeping the texture text unmirrored.
    const signBoard = MeshBuilder.CreatePlane(`${tag}_sign`, { width: 6, height: 1.5 }, scene);
    signBoard.position = new Vector3(0, 3, 5);
    signBoard.parent = root;
    signBoard.material = makeLabel(tag, scene);
    signBoard.billboardMode = 2;
}
