// Three.js photorealistic studio scene with hotspots, plan view, dynamic area
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FLOOR_MATERIALS, WALL_MATERIALS, CEILING_MATERIALS, STUDIO } from './materials.js';
import { getTexture, makeSkyTexture } from './textures.js';

let renderer, scene, perspCamera, orthoCamera, activeCamera, controls;
let roomGroup, planGroup, furnitureGroup;
let floorMesh, ceilingMesh, wallBack, wallSide;
let hotspotEls = {};
let hotspotWorldPos = {};
let onSurfaceClick = null;
let currentSelection = { floor: 'laminate', walls: 'paint', ceiling: 'stretch' };
let viewMode = 'iso';
let pmremGenerator = null;
let envTexture = null;

const CONTAINER_ID = 'scene-container';
const HOTSPOT_LAYER_ID = 'hotspots';

export function initScene({ onClick }) {
    onSurfaceClick = onClick;

    const container = document.getElementById(CONTAINER_ID);
    const w = container.clientWidth;
    const h = container.clientHeight;

    // === Renderer ===
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // === Scene + environment ===
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0e1419);
    scene.fog = new THREE.Fog(0x0e1419, 18, 36);

    pmremGenerator = new THREE.PMREMGenerator(renderer);
    envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.06).texture;
    scene.environment = envTexture;

    // === Cameras ===
    perspCamera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
    perspCamera.position.set(7.5, 6, 7.5);
    perspCamera.lookAt(0, 1.2, 0);

    orthoCamera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 100);
    orthoCamera.position.set(0, 12, 0.001);
    orthoCamera.lookAt(0, 0, 0);
    orthoCamera.up.set(0, 0, -1);

    activeCamera = perspCamera;

    // === Lights ===
    const sun = new THREE.DirectionalLight(0xfff2dd, 1.6);
    sun.position.set(8, 12, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -10;
    sun.shadow.camera.right = 10;
    sun.shadow.camera.top = 10;
    sun.shadow.camera.bottom = -10;
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 30;
    sun.shadow.bias = -0.0003;
    sun.shadow.normalBias = 0.04;
    scene.add(sun);

    const fillLight = new THREE.DirectionalLight(0xa8c5e8, 0.35);
    fillLight.position.set(-6, 8, -4);
    scene.add(fillLight);

    // Window glow (rect area light alternative — directional light from window)
    const windowLight = new THREE.PointLight(0xfff5dd, 0.6, 12, 1.5);
    windowLight.position.set(1.0, 1.7, -2.3);
    scene.add(windowLight);

    // Ceiling lamp (warm)
    const lamp = new THREE.PointLight(0xffe6b8, 0.45, 8, 2);
    lamp.position.set(0, 2.6, 0);
    scene.add(lamp);

    // === Build geometry ===
    roomGroup = new THREE.Group();
    planGroup = new THREE.Group();
    furnitureGroup = new THREE.Group();
    scene.add(roomGroup);
    scene.add(planGroup);
    scene.add(furnitureGroup);

    buildRoom();
    buildFurniture();
    buildPlan();

    planGroup.visible = false;

    // === Controls ===
    controls = new OrbitControls(perspCamera, renderer.domElement);
    controls.enablePan = false;
    controls.minPolarAngle = Math.PI / 6;
    controls.maxPolarAngle = Math.PI / 2.05;
    controls.minDistance = 6;
    controls.maxDistance = 16;
    controls.target.set(0, 1.0, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.update();

    // === Hotspots ===
    createHotspots();
    updateHotspotPositions();

    window.addEventListener('resize', onResize);
    animate();
}

function disposeMesh(m) {
    if (!m) return;
    if (m.geometry) m.geometry.dispose();
    if (m.material) {
        if (Array.isArray(m.material)) m.material.forEach(x => x.dispose());
        else m.material.dispose();
    }
}

function clearGroup(g) {
    while (g.children.length) {
        const c = g.children.pop();
        if (c.isMesh) disposeMesh(c);
        else if (c.isGroup) clearGroup(c);
    }
}

function buildRoom() {
    clearGroup(roomGroup);
    floorMesh = ceilingMesh = wallBack = wallSide = null;

    const W = STUDIO.width;
    const D = STUDIO.depth;
    const H = STUDIO.height;

    // === Floor ===
    const floorSpec = FLOOR_MATERIALS[currentSelection.floor] || FLOOR_MATERIALS.laminate;
    const floorGeo = new THREE.PlaneGeometry(W, D);
    floorGeo.rotateX(-Math.PI / 2);
    floorMesh = new THREE.Mesh(floorGeo, makeMat(floorSpec, 'floor', W, D));
    floorMesh.receiveShadow = true;
    floorMesh.userData.surface = 'floor';
    roomGroup.add(floorMesh);

    // === Walls (only 2 visible — back & left, others hidden for camera) ===
    const wallSpec = WALL_MATERIALS[currentSelection.walls] || WALL_MATERIALS.paint;
    const wallBackGeo = new THREE.PlaneGeometry(W, H);
    wallBack = new THREE.Mesh(wallBackGeo, makeMat(wallSpec, 'walls', W, H));
    wallBack.position.set(0, H / 2, -D / 2);
    wallBack.receiveShadow = true;
    wallBack.castShadow = false;
    wallBack.userData.surface = 'walls';
    roomGroup.add(wallBack);

    const wallSideGeo = new THREE.PlaneGeometry(D, H);
    wallSide = new THREE.Mesh(wallSideGeo, makeMat(wallSpec, 'walls', D, H));
    wallSide.position.set(-W / 2, H / 2, 0);
    wallSide.rotation.y = Math.PI / 2;
    wallSide.receiveShadow = true;
    wallSide.userData.surface = 'walls';
    roomGroup.add(wallSide);

    // === Ceiling ===
    const ceilingSpec = CEILING_MATERIALS[currentSelection.ceiling] || CEILING_MATERIALS.stretch;
    const ceilingGeo = new THREE.PlaneGeometry(W, D);
    ceilingGeo.rotateX(Math.PI / 2);
    ceilingMesh = new THREE.Mesh(ceilingGeo, makeMat(ceilingSpec, 'ceiling', W, D));
    ceilingMesh.position.y = H;
    ceilingMesh.userData.surface = 'ceiling';
    roomGroup.add(ceilingMesh);

    // === Window (back wall) with sky beyond ===
    const windowFrame = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 1.6, 0.05),
        new THREE.MeshStandardMaterial({ color: 0xf3f0e8, roughness: 0.4, metalness: 0.1 })
    );
    windowFrame.position.set(1.0, 1.55, -D / 2 + 0.025);
    roomGroup.add(windowFrame);

    const skyTex = makeSkyTexture();
    const windowGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(2.0, 1.4),
        new THREE.MeshStandardMaterial({
            map: skyTex,
            emissiveMap: skyTex,
            emissive: 0xffffff,
            emissiveIntensity: 1.1,
            roughness: 0.05,
            metalness: 0.3,
        })
    );
    windowGlass.position.set(1.0, 1.55, -D / 2 + 0.06);
    roomGroup.add(windowGlass);

    // Window mullions (cross)
    const mullionMat = new THREE.MeshStandardMaterial({ color: 0xefebe2, roughness: 0.5 });
    const mh = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.04, 0.05), mullionMat);
    mh.position.set(1.0, 1.55, -D / 2 + 0.07);
    roomGroup.add(mh);
    const mv = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.4, 0.05), mullionMat);
    mv.position.set(1.0, 1.55, -D / 2 + 0.07);
    roomGroup.add(mv);

    // === Door (side wall) ===
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x5a3f2a, roughness: 0.55, metalness: 0.05 });
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.2, 1.0), doorMat);
    doorFrame.position.set(-W / 2 + 0.03, 1.1, 1.5);
    roomGroup.add(doorFrame);

    const handleMat = new THREE.MeshStandardMaterial({ color: 0xc9a86b, roughness: 0.2, metalness: 0.85 });
    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 12), handleMat);
    handle.position.set(-W / 2 + 0.06, 1.0, 1.85);
    roomGroup.add(handle);

    // === Baseboards ===
    const plinthMat = new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.5 });
    const plinthH = 0.10;
    const pBack = new THREE.Mesh(new THREE.BoxGeometry(W, plinthH, 0.025), plinthMat);
    pBack.position.set(0, plinthH / 2, -D / 2 + 0.012);
    roomGroup.add(pBack);
    const pSide = new THREE.Mesh(new THREE.BoxGeometry(0.025, plinthH, D), plinthMat);
    pSide.position.set(-W / 2 + 0.012, plinthH / 2, 0);
    roomGroup.add(pSide);

    // === Hotspot positions update ===
    hotspotWorldPos = {
        floor:   new THREE.Vector3( W * 0.15, 0.05, D * 0.05),
        walls:   new THREE.Vector3(-W * 0.42, H * 0.55, -D * 0.30),
        ceiling: new THREE.Vector3( 0,  H - 0.05, 0),
    };

    // Re-build furniture if exists (proportional)
    if (furnitureGroup) {
        clearGroup(furnitureGroup);
        buildFurniture();
    }

    // Re-build plan view
    if (planGroup) {
        clearGroup(planGroup);
        buildPlan();
        planGroup.visible = (viewMode === 'plan');
    }
}

function buildFurniture() {
    const W = STUDIO.width;
    const D = STUDIO.depth;

    // === Bed (back-right corner) ===
    const bedFrame = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.45, 2.0),
        new THREE.MeshStandardMaterial({ color: 0x4a4036, roughness: 0.7, metalness: 0.05 })
    );
    bedFrame.position.set(W / 2 - 0.9, 0.225, -D / 2 + 1.1);
    bedFrame.castShadow = true;
    bedFrame.receiveShadow = true;
    furnitureGroup.add(bedFrame);

    const mattress = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.20, 1.9),
        new THREE.MeshStandardMaterial({ color: 0xe8dccb, roughness: 0.85 })
    );
    mattress.position.set(W / 2 - 0.9, 0.55, -D / 2 + 1.1);
    mattress.castShadow = true;
    furnitureGroup.add(mattress);

    const pillow = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.10, 0.40),
        new THREE.MeshStandardMaterial({ color: 0xf5ede0, roughness: 0.95 })
    );
    pillow.position.set(W / 2 - 0.9, 0.71, -D / 2 + 0.42);
    pillow.castShadow = true;
    furnitureGroup.add(pillow);

    const blanket = new THREE.Mesh(
        new THREE.BoxGeometry(1.45, 0.05, 1.2),
        new THREE.MeshStandardMaterial({ color: 0xa67462, roughness: 0.9 })
    );
    blanket.position.set(W / 2 - 0.9, 0.68, -D / 2 + 1.5);
    blanket.castShadow = true;
    furnitureGroup.add(blanket);

    // === Sofa (front-left area) ===
    const sofa = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 0.45, 0.85),
        new THREE.MeshStandardMaterial({ color: 0x6b7585, roughness: 0.85, metalness: 0.05 })
    );
    sofa.position.set(-W / 2 + 1.5, 0.225, D / 2 - 0.6);
    sofa.castShadow = true;
    sofa.receiveShadow = true;
    furnitureGroup.add(sofa);

    const sofaBack = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 0.65, 0.20),
        new THREE.MeshStandardMaterial({ color: 0x6b7585, roughness: 0.85 })
    );
    sofaBack.position.set(-W / 2 + 1.5, 0.78, D / 2 - 0.95);
    sofaBack.castShadow = true;
    furnitureGroup.add(sofaBack);

    // sofa cushion
    for (let i = 0; i < 2; i++) {
        const c = new THREE.Mesh(
            new THREE.BoxGeometry(0.9, 0.18, 0.6),
            new THREE.MeshStandardMaterial({ color: 0xc9a787, roughness: 0.92 })
        );
        c.position.set(-W / 2 + 1.05 + i * 0.95, 0.55, D / 2 - 0.55);
        furnitureGroup.add(c);
    }

    // === Coffee table ===
    const tableTop = new THREE.Mesh(
        new THREE.BoxGeometry(1.0, 0.05, 0.55),
        new THREE.MeshStandardMaterial({ color: 0x2a241e, roughness: 0.3, metalness: 0.4 })
    );
    tableTop.position.set(-W / 2 + 1.6, 0.45, D / 2 - 1.7);
    tableTop.castShadow = true;
    furnitureGroup.add(tableTop);

    const legMat = new THREE.MeshStandardMaterial({ color: 0xc9a86b, roughness: 0.15, metalness: 0.85 });
    [[-0.45, -0.2], [0.45, -0.2], [-0.45, 0.2], [0.45, 0.2]].forEach(([dx, dz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 8), legMat);
        leg.position.set(-W / 2 + 1.6 + dx, 0.21, D / 2 - 1.7 + dz);
        furnitureGroup.add(leg);
    });

    // === TV stand on left wall ===
    const tvStand = new THREE.Mesh(
        new THREE.BoxGeometry(0.35, 0.50, 1.6),
        new THREE.MeshStandardMaterial({ color: 0xe8e3d8, roughness: 0.45 })
    );
    tvStand.position.set(-W / 2 + 0.2, 0.25, -D / 2 + 1.5);
    tvStand.castShadow = true;
    furnitureGroup.add(tvStand);

    const tv = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.65, 1.20),
        new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.05, metalness: 0.6 })
    );
    tv.position.set(-W / 2 + 0.07, 0.85, -D / 2 + 1.5);
    furnitureGroup.add(tv);

    // === Floor lamp near sofa ===
    const lampStand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.04, 1.6, 8),
        new THREE.MeshStandardMaterial({ color: 0x2a241e, roughness: 0.3, metalness: 0.6 })
    );
    lampStand.position.set(-W / 2 + 0.5, 0.8, D / 2 - 0.3);
    furnitureGroup.add(lampStand);
    const lampShade = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.22, 0.32, 16, 1, true),
        new THREE.MeshStandardMaterial({ color: 0xfff5e0, roughness: 0.9, side: THREE.DoubleSide,
            emissive: 0xffe9b8, emissiveIntensity: 0.4 })
    );
    lampShade.position.set(-W / 2 + 0.5, 1.55, D / 2 - 0.3);
    furnitureGroup.add(lampShade);

    // === Plant (greenery accent) ===
    const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.14, 0.35, 12),
        new THREE.MeshStandardMaterial({ color: 0xc4a886, roughness: 0.7 })
    );
    pot.position.set(W / 2 - 0.4, 0.175, D / 2 - 0.5);
    pot.castShadow = true;
    furnitureGroup.add(pot);
    const plantMat = new THREE.MeshStandardMaterial({ color: 0x4a6a3a, roughness: 0.85 });
    for (let i = 0; i < 12; i++) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), plantMat);
        leaf.position.set(
            W / 2 - 0.4 + (Math.random() - 0.5) * 0.3,
            0.45 + Math.random() * 0.4,
            D / 2 - 0.5 + (Math.random() - 0.5) * 0.3
        );
        leaf.scale.set(1, 0.7, 1);
        furnitureGroup.add(leaf);
    }
}

function buildPlan() {
    const W = STUDIO.width;
    const D = STUDIO.depth;

    // Plan-view "floor" using same texture as room floor (slightly toned)
    const floorSpec = FLOOR_MATERIALS[currentSelection.floor] || FLOOR_MATERIALS.laminate;
    const planFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(W, D),
        makeMat(floorSpec, 'floor', W, D)
    );
    planFloor.rotation.x = -Math.PI / 2;
    planFloor.position.y = 0.001;
    planGroup.add(planFloor);

    // Wall outlines as thin extruded boxes (10cm thick, 30cm tall)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x2a3142, roughness: 0.7, metalness: 0.0 });
    const wallH = 0.30;
    const t = 0.12; // wall thickness

    // 4 walls forming closed rectangle
    const w1 = new THREE.Mesh(new THREE.BoxGeometry(W + t, wallH, t), wallMat);
    w1.position.set(0, wallH / 2, -D / 2 - t / 2);
    planGroup.add(w1);

    // Front wall — split for nothing here, but we'll add door gap on the right side
    const w2 = new THREE.Mesh(new THREE.BoxGeometry(W + t, wallH, t), wallMat);
    w2.position.set(0, wallH / 2, D / 2 + t / 2);
    planGroup.add(w2);

    // Left wall — split into two segments around the door (door at z = 1.5, width 1.0)
    const doorZ = 1.5, doorW = 1.0;
    const leftFrontH = (D / 2) - (doorZ + doorW / 2);
    const leftBackH  = (doorZ - doorW / 2) - (-D / 2);
    if (leftFrontH > 0.05) {
        const wL1 = new THREE.Mesh(new THREE.BoxGeometry(t, wallH, leftFrontH), wallMat);
        wL1.position.set(-W / 2 - t / 2, wallH / 2, doorZ + doorW / 2 + leftFrontH / 2);
        planGroup.add(wL1);
    }
    if (leftBackH > 0.05) {
        const wL2 = new THREE.Mesh(new THREE.BoxGeometry(t, wallH, leftBackH), wallMat);
        wL2.position.set(-W / 2 - t / 2, wallH / 2, -D / 2 + leftBackH / 2);
        planGroup.add(wL2);
    }
    // Right wall
    const wR = new THREE.Mesh(new THREE.BoxGeometry(t, wallH, D + t), wallMat);
    wR.position.set(W / 2 + t / 2, wallH / 2, 0);
    planGroup.add(wR);

    // Door symbol — quarter arc (open door indicator)
    const arcShape = new THREE.Shape();
    arcShape.absarc(0, 0, doorW * 0.95, 0, Math.PI / 2, false);
    arcShape.lineTo(0, 0);
    const arcGeo = new THREE.ShapeGeometry(arcShape);
    const arcMat = new THREE.MeshBasicMaterial({ color: 0xc97b48, transparent: true, opacity: 0.6, side: THREE.DoubleSide });
    const arc = new THREE.Mesh(arcGeo, arcMat);
    arc.rotation.x = -Math.PI / 2;
    arc.position.set(-W / 2 + 0.05, 0.05, doorZ - doorW / 2);
    arc.rotation.z = -Math.PI / 2; // open inward
    planGroup.add(arc);

    // Window indicator on back wall — gap with double line
    const winMat = new THREE.MeshBasicMaterial({ color: 0xa8c8e8 });
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.18), winMat);
    win.rotation.x = -Math.PI / 2;
    win.position.set(1.0, 0.06, -D / 2);
    planGroup.add(win);

    // Furniture markers (top-down silhouettes)
    const matFurn = new THREE.MeshStandardMaterial({ color: 0xc7b899, roughness: 0.8, transparent: true, opacity: 0.85 });

    // Bed
    const bedPlan = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 2.0), matFurn);
    bedPlan.position.set(W / 2 - 0.9, 0.04, -D / 2 + 1.1);
    planGroup.add(bedPlan);

    // Sofa
    const sofaPlan = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.06, 1.0), matFurn);
    sofaPlan.position.set(-W / 2 + 1.5, 0.04, D / 2 - 0.7);
    planGroup.add(sofaPlan);

    // Coffee table
    const tablePlan = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 0.55), matFurn);
    tablePlan.position.set(-W / 2 + 1.6, 0.04, D / 2 - 1.7);
    planGroup.add(tablePlan);

    // TV stand
    const tvPlan = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.06, 1.6), matFurn);
    tvPlan.position.set(-W / 2 + 0.2, 0.04, -D / 2 + 1.5);
    planGroup.add(tvPlan);

    // Plant
    const plantPlan = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 12), matFurn);
    plantPlan.position.set(W / 2 - 0.4, 0.04, D / 2 - 0.5);
    planGroup.add(plantPlan);

    // Dimensions labels — tiny tape lines along edges
    const tapeMat = new THREE.MeshBasicMaterial({ color: 0xc97b48 });
    const tape1 = new THREE.Mesh(new THREE.PlaneGeometry(W, 0.02), tapeMat);
    tape1.rotation.x = -Math.PI / 2;
    tape1.position.set(0, 0.08, -D / 2 - 0.5);
    planGroup.add(tape1);
    const tape2 = new THREE.Mesh(new THREE.PlaneGeometry(0.02, D), tapeMat);
    tape2.rotation.x = -Math.PI / 2;
    tape2.position.set(W / 2 + 0.5, 0.08, 0);
    planGroup.add(tape2);
}

function makeMat(spec, surface, dimA, dimB) {
    // Determine texture repeat based on real-world dimensions (1m grid)
    const repeatA = Math.max(1, dimA / 2);
    const repeatB = Math.max(1, dimB / 2);
    const map = getTexture(spec.pattern || 'plaster', spec.color, [repeatA, repeatB]);

    return new THREE.MeshStandardMaterial({
        color: 0xffffff, // white so texture color shows through
        map,
        roughness: spec.roughness ?? 0.6,
        metalness: spec.metalness ?? 0.0,
        envMapIntensity: 1.0,
    });
}

function createHotspots() {
    const layer = document.getElementById(HOTSPOT_LAYER_ID);
    layer.innerHTML = '';
    const labels = { floor: 'Пол', walls: 'Стены', ceiling: 'Потолок' };
    for (const surface of ['floor', 'walls', 'ceiling']) {
        const el = document.createElement('button');
        el.className = 'hotspot';
        el.dataset.surface = surface;
        el.innerHTML = `
            <span class="hotspot-pulse"></span>
            <span class="hotspot-dot"></span>
            <span class="hotspot-label">${labels[surface]}</span>
        `;
        el.addEventListener('click', (ev) => {
            ev.stopPropagation();
            if (onSurfaceClick) {
                const r = el.getBoundingClientRect();
                onSurfaceClick(surface, { x: r.left + r.width / 2, y: r.top });
            }
        });
        layer.appendChild(el);
        hotspotEls[surface] = el;
    }
}

function updateHotspotPositions() {
    if (!hotspotWorldPos) return;
    const container = document.getElementById(CONTAINER_ID);
    const rect = container.getBoundingClientRect();
    const w = rect.width, h = rect.height;
    const cam = activeCamera;
    const planVisible = viewMode === 'iso';

    for (const [surface, world] of Object.entries(hotspotWorldPos)) {
        const v = world.clone().project(cam);
        const x = (v.x * 0.5 + 0.5) * w;
        const y = (-v.y * 0.5 + 0.5) * h;
        const inFrame = v.z < 1 && v.z > -1;
        const el = hotspotEls[surface];
        if (!el) continue;
        el.style.left = x + 'px';
        el.style.top = y + 'px';
        const visible = planVisible && inFrame;
        el.style.opacity = visible ? '1' : '0';
        el.style.pointerEvents = visible ? 'auto' : 'none';
    }
}

function animate() {
    requestAnimationFrame(animate);
    if (controls) controls.update();
    updateHotspotPositions();
    renderer.render(scene, activeCamera);
}

function onResize() {
    const container = document.getElementById(CONTAINER_ID);
    const w = container.clientWidth;
    const h = container.clientHeight;
    perspCamera.aspect = w / h;
    perspCamera.updateProjectionMatrix();
    updateOrthoFrustum();
    renderer.setSize(w, h);
}

function updateOrthoFrustum() {
    const container = document.getElementById(CONTAINER_ID);
    const w = container.clientWidth;
    const h = container.clientHeight;
    const aspect = w / h;
    const padding = 1.6;
    const targetW = STUDIO.width + padding * 2;
    const targetD = STUDIO.depth + padding * 2;
    let halfW, halfD;
    if (aspect > targetW / targetD) {
        halfD = targetD / 2;
        halfW = halfD * aspect;
    } else {
        halfW = targetW / 2;
        halfD = halfW / aspect;
    }
    orthoCamera.left   = -halfW;
    orthoCamera.right  =  halfW;
    orthoCamera.top    =  halfD;
    orthoCamera.bottom = -halfD;
    orthoCamera.updateProjectionMatrix();
}

// === PUBLIC API ===

export function applyMaterial(surface, materialId) {
    let spec;
    if (surface === 'floor') {
        spec = FLOOR_MATERIALS[materialId];
        currentSelection.floor = materialId;
        if (floorMesh && spec) {
            const W = STUDIO.width, D = STUDIO.depth;
            floorMesh.material.dispose();
            floorMesh.material = makeMat(spec, 'floor', W, D);
        }
        // also update plan floor
        if (planGroup && planGroup.children[0]) {
            planGroup.children[0].material.dispose();
            planGroup.children[0].material = makeMat(spec, 'floor', STUDIO.width, STUDIO.depth);
        }
    } else if (surface === 'walls') {
        spec = WALL_MATERIALS[materialId];
        currentSelection.walls = materialId;
        if (spec && wallBack && wallSide) {
            wallBack.material.dispose();
            wallBack.material = makeMat(spec, 'walls', STUDIO.width, STUDIO.height);
            wallSide.material.dispose();
            wallSide.material = makeMat(spec, 'walls', STUDIO.depth, STUDIO.height);
        }
    } else if (surface === 'ceiling') {
        spec = CEILING_MATERIALS[materialId];
        currentSelection.ceiling = materialId;
        if (ceilingMesh && spec) {
            ceilingMesh.material.dispose();
            ceilingMesh.material = makeMat(spec, 'ceiling', STUDIO.width, STUDIO.depth);
        }
    }
}

export function setAddOns(addOns) {
    // Could visualize warm floor as glow tint, smart home as ceiling lights, etc. (future)
}

export function setView(mode) {
    viewMode = mode;
    if (mode === 'plan') {
        roomGroup.visible = false;
        furnitureGroup.visible = false;
        planGroup.visible = true;
        scene.fog = null;
        scene.background = new THREE.Color(0xeef0f5);
        activeCamera = orthoCamera;
        updateOrthoFrustum();
    } else {
        roomGroup.visible = true;
        furnitureGroup.visible = true;
        planGroup.visible = false;
        scene.fog = new THREE.Fog(0x0e1419, 18, 36);
        scene.background = new THREE.Color(0x0e1419);
        activeCamera = perspCamera;
    }
}

// Resize the studio dynamically — STUDIO must already be updated externally
export function rebuildStudio() {
    buildRoom();
    if (viewMode === 'plan') updateOrthoFrustum();
}
