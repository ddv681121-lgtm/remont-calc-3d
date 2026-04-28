// Three.js studio scene with clickable hotspots
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FLOOR_MATERIALS, WALL_MATERIALS, CEILING_MATERIALS, STUDIO } from './materials.js';

let renderer, scene, camera, controls;
let floorMesh, ceilingMesh;
let wallBack, wallSide;
let hotspotEls = {}; // surface id → DOM element
let hotspotWorldPos = {}; // surface id → THREE.Vector3
let onSurfaceClick = null;

const CONTAINER_ID = 'scene-container';
const HOTSPOT_LAYER_ID = 'hotspots';

export function initScene({ onClick }) {
    onSurfaceClick = onClick;

    const container = document.getElementById(CONTAINER_ID);
    const w = container.clientWidth;
    const h = container.clientHeight;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeef0f5);

    // Isometric-ish camera
    camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
    camera.position.set(7, 5.5, 7);
    camera.lookAt(0, 1.2, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Soft ambient + directional sunlight
    const amb = new THREE.AmbientLight(0xffffff, 0.55);
    scene.add(amb);

    const sun = new THREE.DirectionalLight(0xffffff, 0.95);
    sun.position.set(6, 10, 4);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.left = -8;
    sun.shadow.camera.right = 8;
    sun.shadow.camera.top = 8;
    sun.shadow.camera.bottom = -8;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0xa8c5e8, 0.25);
    fill.position.set(-4, 6, -4);
    scene.add(fill);

    // Studio geometry — open from front-right corner (camera-facing walls hidden)
    const W = STUDIO.width;
    const D = STUDIO.depth;
    const H = STUDIO.height;

    // Floor — anchored at origin, extends from -W/2..W/2, -D/2..D/2
    const floorGeo = new THREE.PlaneGeometry(W, D);
    floorGeo.rotateX(-Math.PI / 2);
    floorMesh = new THREE.Mesh(floorGeo, makeMat(FLOOR_MATERIALS.laminate));
    floorMesh.receiveShadow = true;
    floorMesh.userData.surface = 'floor';
    scene.add(floorMesh);

    // Back wall (along X axis, at z=-D/2)
    const wallBackGeo = new THREE.PlaneGeometry(W, H);
    wallBack = new THREE.Mesh(wallBackGeo, makeMat(WALL_MATERIALS.paint));
    wallBack.position.set(0, H / 2, -D / 2);
    wallBack.receiveShadow = true;
    wallBack.userData.surface = 'walls';
    scene.add(wallBack);

    // Side (left) wall (along Z axis, at x=-W/2)
    const wallSideGeo = new THREE.PlaneGeometry(D, H);
    wallSide = new THREE.Mesh(wallSideGeo, makeMat(WALL_MATERIALS.paint));
    wallSide.position.set(-W / 2, H / 2, 0);
    wallSide.rotation.y = Math.PI / 2;
    wallSide.receiveShadow = true;
    wallSide.userData.surface = 'walls';
    scene.add(wallSide);

    // Ceiling
    const ceilingGeo = new THREE.PlaneGeometry(W, D);
    ceilingGeo.rotateX(Math.PI / 2);
    ceilingMesh = new THREE.Mesh(ceilingGeo, makeMat(CEILING_MATERIALS.stretch));
    ceilingMesh.position.y = H;
    ceilingMesh.userData.surface = 'ceiling';
    scene.add(ceilingMesh);

    // Decoration: window on back wall
    const windowGeo = new THREE.PlaneGeometry(2.0, 1.4);
    const windowMat = new THREE.MeshStandardMaterial({
        color: 0xa8c8e8,
        emissive: 0x88aacc,
        emissiveIntensity: 0.4,
        roughness: 0.05,
        metalness: 0.6,
    });
    const win = new THREE.Mesh(windowGeo, windowMat);
    win.position.set(0.8, 1.55, -D / 2 + 0.02);
    scene.add(win);

    // Door on side wall
    const doorGeo = new THREE.PlaneGeometry(0.9, 2.1);
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.6 });
    const door = new THREE.Mesh(doorGeo, doorMat);
    door.position.set(-W / 2 + 0.02, 1.05, 1.2);
    door.rotation.y = Math.PI / 2;
    scene.add(door);

    // Floor edge baseboards (subtle plinth)
    const plinthMat = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.6 });
    const plinthH = 0.10;
    const plinth1 = new THREE.Mesh(new THREE.BoxGeometry(W, plinthH, 0.02), plinthMat);
    plinth1.position.set(0, plinthH / 2, -D / 2 + 0.01);
    scene.add(plinth1);
    const plinth2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, plinthH, D), plinthMat);
    plinth2.position.set(-W / 2 + 0.01, plinthH / 2, 0);
    scene.add(plinth2);

    // Controls (orbit)
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.minPolarAngle = Math.PI / 6;     // не позволяем уйти под пол
    controls.maxPolarAngle = Math.PI / 2.2;
    controls.minDistance = 6;
    controls.maxDistance = 14;
    controls.target.set(0, 1.0, 0);
    controls.update();

    // Hotspots — DOM markers projected from world coords each frame
    hotspotWorldPos = {
        floor:   new THREE.Vector3( 1.2, 0.05,  0.5),
        walls:   new THREE.Vector3(-W / 2 + 0.05, 1.4, -1.2),
        ceiling: new THREE.Vector3( 0.0,  H - 0.05, 0.0),
    };
    createHotspots();

    // Resize handling
    window.addEventListener('resize', onResize);

    animate();
}

function makeMat(spec) {
    return new THREE.MeshStandardMaterial({
        color: spec.color,
        roughness: spec.roughness,
        metalness: spec.metalness,
    });
}

function createHotspots() {
    const layer = document.getElementById(HOTSPOT_LAYER_ID);
    layer.innerHTML = '';
    const labels = {
        floor:   { label: 'Пол',     icon: '⬜' },
        walls:   { label: 'Стены',   icon: '🟦' },
        ceiling: { label: 'Потолок', icon: '⬜' },
    };
    for (const surface of Object.keys(hotspotWorldPos)) {
        const el = document.createElement('button');
        el.className = 'hotspot';
        el.dataset.surface = surface;
        el.innerHTML = `
            <span class="hotspot-pulse"></span>
            <span class="hotspot-dot"></span>
            <span class="hotspot-label">${labels[surface].label}</span>
        `;
        el.addEventListener('click', (ev) => {
            ev.stopPropagation();
            if (onSurfaceClick) {
                const rect = el.getBoundingClientRect();
                onSurfaceClick(surface, { x: rect.left + rect.width / 2, y: rect.top });
            }
        });
        layer.appendChild(el);
        hotspotEls[surface] = el;
    }
}

function projectHotspots() {
    const container = document.getElementById(CONTAINER_ID);
    const rect = container.getBoundingClientRect();
    const w = rect.width, h = rect.height;
    for (const [surface, world] of Object.entries(hotspotWorldPos)) {
        const v = world.clone().project(camera);
        const x = (v.x * 0.5 + 0.5) * w;
        const y = (-v.y * 0.5 + 0.5) * h;
        const visible = v.z < 1; // в кадре
        const el = hotspotEls[surface];
        el.style.left = x + 'px';
        el.style.top = y + 'px';
        el.style.opacity = visible ? '1' : '0';
        el.style.pointerEvents = visible ? 'auto' : 'none';
    }
}

function animate() {
    requestAnimationFrame(animate);
    controls.update();
    projectHotspots();
    renderer.render(scene, camera);
}

function onResize() {
    const container = document.getElementById(CONTAINER_ID);
    const w = container.clientWidth;
    const h = container.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
}

// Update visual material on the corresponding mesh
export function applyMaterial(surface, materialId) {
    let spec, mesh;
    if (surface === 'floor') {
        spec = FLOOR_MATERIALS[materialId];
        mesh = floorMesh;
    } else if (surface === 'walls') {
        spec = WALL_MATERIALS[materialId];
        // apply to both visible walls
        if (spec) {
            wallBack.material = makeMat(spec);
            wallSide.material = makeMat(spec);
        }
        return;
    } else if (surface === 'ceiling') {
        spec = CEILING_MATERIALS[materialId];
        mesh = ceilingMesh;
    }
    if (!spec || !mesh) return;
    mesh.material = makeMat(spec);
}

// Toggle add-on visualization (e.g. small icon overlay) — for now just no-op stub
export function setAddOns(addOns) {
    // Future: visualize warm floor as glowing tint, smart home as ceiling lights, etc.
}

export function resetCamera() {
    camera.position.set(7, 5.5, 7);
    controls.target.set(0, 1.0, 0);
    controls.update();
}

export function setView(mode) {
    if (mode === 'top') {
        camera.position.set(0, 12, 0.01);
        controls.target.set(0, 0, 0);
    } else {
        // isometric default
        camera.position.set(7, 5.5, 7);
        controls.target.set(0, 1.0, 0);
    }
    controls.update();
}
