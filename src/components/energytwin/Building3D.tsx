"use client";

import { useEffect, useImperativeHandle, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  BUILDING_DIMS,
  COLORS,
  CSS_COLORS,
  HOME_CAMERA,
} from "@/lib/energytwin/constants";
import { canvasFont } from "@/lib/energytwin/font";
import { rng, roundRectPath } from "@/lib/energytwin/format";
import type { RoomState, RoomStatusKey, SimState } from "@/lib/energytwin/types";

export interface Building3DHandle {
  goHome: (instant?: boolean) => void;
  focusRoom: (roomId: string) => void;
  focusFloor: (floor: number) => void;
}

interface Building3DProps {
  getSim: () => SimState;
  onSelectRoom: (roomId: string, focus: boolean) => void;
  ref?: React.Ref<Building3DHandle>;
}

interface RoomVisual {
  grp: THREE.Group;
  box: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  edges: THREE.LineSegments;
  edgeMat: THREE.LineBasicMaterial;
  floorPlate: THREE.Mesh;
  plateMat: THREE.MeshStandardMaterial;
  acs: THREE.MeshBasicMaterial[];
  people: THREE.Group[];
  labelSprite: THREE.Sprite;
  labelCanvas: HTMLCanvasElement;
  labelTex: THREE.CanvasTexture;
  lastOcc: number;
  lastStatus: RoomStatusKey | "";
  lastAc: boolean | null;
  lastKwText: string;
  lastSel: boolean | null;
}

interface CameraTween {
  t0: number;
  ms: number;
  p0: THREE.Vector3;
  q0: THREE.Vector3;
  p1: THREE.Vector3;
  q1: THREE.Vector3;
}

const { RW, RD, COR, FH } = BUILDING_DIMS;

function roomPos(room: RoomState): THREE.Vector3 {
  const col = room.idx % 3;
  const row = Math.floor(room.idx / 3);
  const x = (col - 1) * (RW + 0.35);
  const z = row === 0 ? -(COR / 2 + RD / 2) : COR / 2 + RD / 2;
  return new THREE.Vector3(x, (room.floor - 1) * FH, z);
}

function drawRoomLabel(
  vis: RoomVisual,
  room: RoomState,
  isSelected: boolean
): void {
  const ctx = vis.labelCanvas.getContext("2d");
  if (!ctx) return;

  const W = vis.labelCanvas.width;
  const H = vis.labelCanvas.height;
  ctx.clearRect(0, 0, W, H);

  // Soft white callout badge matching the reference design
  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.10)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = isSelected
    ? "rgba(239, 246, 255, 0.97)"
    : "rgba(255, 255, 255, 0.94)";
  roundRectPath(ctx, 8, 8, W - 16, H - 16, 16);
  ctx.fill();
  ctx.restore();

  ctx.lineWidth = isSelected ? 3 : 1.5;
  ctx.strokeStyle = isSelected ? "#1D63DC" : "#DCE6F4";
  roundRectPath(ctx, 8, 8, W - 16, H - 16, 16);
  ctx.stroke();

  // Status dot on left (exact match with reference design: green/blue/amber/red/slate dot)
  ctx.fillStyle = CSS_COLORS[room.statusKey];
  ctx.beginPath();
  ctx.arc(36, 40, 11, 0, Math.PI * 2);
  ctx.fill();

  // Room label: Lt.2.01
  ctx.fillStyle = isSelected ? "#1D63DC" : "#0F172A";
  ctx.font = canvasFont(700, 30);
  ctx.fillText(`Lt.${room.id}`, 58, 46);

  // Power readout: 1.85 kW (or AC mati)
  const kwText = room.ac ? `${room.kw.toFixed(2)} kW` : "0.00 kW · Off";
  ctx.fillStyle = "#475569";
  ctx.font = canvasFont(600, 24);
  ctx.fillText(kwText, 58, 78);

  vis.labelTex.needsUpdate = true;
}

export default function Building3D({
  getSim,
  onSelectRoom,
  ref,
}: Building3DProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const fallbackRef = useRef<HTMLDivElement | null>(null);
  const getSimRef = useRef(getSim);
  const onSelectRoomRef = useRef(onSelectRoom);

  useEffect(() => {
    getSimRef.current = getSim;
    onSelectRoomRef.current = onSelectRoom;
  });

  const camControlRef = useRef<{
    tween: (
      pos: readonly [number, number, number],
      tgt: readonly [number, number, number],
      ms: number
    ) => void;
  } | null>(null);

  useImperativeHandle(
    ref,
    () => ({
      goHome(instant = false) {
        camControlRef.current?.tween(
          HOME_CAMERA.pos,
          HOME_CAMERA.tgt,
          instant ? 0 : 1200
        );
      },
      focusRoom(roomId: string) {
        const room = getSimRef.current().rooms.find((r) => r.id === roomId);
        if (!room) return;
        const p = roomPos(room);
        const side = p.z < 0 ? -1 : 1;
        camControlRef.current?.tween(
          [p.x + 9, p.y + 10.5, p.z + side * 13],
          [p.x, p.y + 1.4, p.z],
          1200
        );
      },
      focusFloor(floor: number) {
        if (floor === 0) {
          camControlRef.current?.tween(HOME_CAMERA.pos, HOME_CAMERA.tgt, 1100);
        } else {
          camControlRef.current?.tween(
            [25, (floor - 1) * FH + 24, 29],
            [0, (floor - 1) * FH, 0],
            1000
          );
        }
      },
    }),
    []
  );

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const sim = getSimRef.current();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      if (fallbackRef.current) {
        fallbackRef.current.style.display = "flex";
      }
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 400);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minDistance = 10;
    controls.maxDistance = 85;

    let camTween: CameraTween | null = null;
    const tweenCam = (
      pos: readonly [number, number, number],
      tgt: readonly [number, number, number],
      ms: number
    ) => {
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!ms || reduced) {
        camera.position.set(pos[0], pos[1], pos[2]);
        controls.target.set(tgt[0], tgt[1], tgt[2]);
        controls.update();
        camTween = null;
        return;
      }
      camTween = {
        t0: performance.now(),
        ms,
        p0: camera.position.clone(),
        q0: controls.target.clone(),
        p1: new THREE.Vector3(pos[0], pos[1], pos[2]),
        q1: new THREE.Vector3(tgt[0], tgt[1], tgt[2]),
      };
    };

    camControlRef.current = { tween: tweenCam };

    const disposables: Array<{ dispose: () => void }> = [];

    // Bright clean studio lighting for white architectural Digital Twin
    scene.add(new THREE.HemisphereLight(0xffffff, 0xdbeafe, 1.15));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.75);
    dirLight.position.set(24, 42, 28);
    scene.add(dirLight);
    const fillLight = new THREE.DirectionalLight(0xe0ecff, 0.35);
    fillLight.position.set(-20, 20, -18);
    scene.add(fillLight);

    // Subtle architectural base plinth & grid
    const siteGeom = new THREE.BoxGeometry(
      3 * RW + 4.2,
      0.24,
      2 * RD + COR + 4.2
    );
    const siteMat = new THREE.MeshStandardMaterial({
      color: 0xeef3fa,
      roughness: 0.9,
    });
    const site = new THREE.Mesh(siteGeom, siteMat);
    site.position.y = -0.18;
    scene.add(site);
    disposables.push(siteGeom, siteMat);

    const gridHelper = new THREE.GridHelper(46, 23, 0xd8e3f2, 0xebf1f8);
    gridHelper.position.y = -0.31;
    scene.add(gridHelper);
    disposables.push(gridHelper.geometry);
    if (Array.isArray(gridHelper.material)) {
      gridHelper.material.forEach((m) => disposables.push(m));
    } else {
      disposables.push(gridHelper.material);
    }

    const floorSlabs: Record<
      number,
      Array<{ mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial }>
    > = {};
    const slabGeom = new THREE.BoxGeometry(
      3 * RW + 1.5,
      0.16,
      2 * RD + COR + 0.8
    );
    const corGeom = new THREE.BoxGeometry(3 * RW + 0.8, 0.03, COR - 0.2);
    disposables.push(slabGeom, corGeom);

    for (let f = 1; f <= 3; f++) {
      const slabMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0.92,
        roughness: 0.85,
      });
      const slab = new THREE.Mesh(slabGeom, slabMat);
      slab.position.set(0, (f - 1) * FH - 0.05, 0);
      scene.add(slab);

      const corMat = new THREE.MeshStandardMaterial({
        color: 0xd5dfec,
        transparent: true,
        opacity: 0.9,
        roughness: 0.85,
      });
      const cor = new THREE.Mesh(corGeom, corMat);
      cor.position.set(0, (f - 1) * FH + 0.05, 0);
      scene.add(cor);

      disposables.push(slabMat, corMat);
      floorSlabs[f] = [
        { mesh: slab, mat: slabMat },
        { mesh: cor, mat: corMat },
      ];
    }

    const bodyGeom = new THREE.CylinderGeometry(0.16, 0.2, 0.8, 8);
    const headGeom = new THREE.SphereGeometry(0.15, 10, 8);
    const personMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      roughness: 0.5,
    });
    const boxGeom = new THREE.BoxGeometry(RW - 0.18, FH - 0.36, RD - 0.18);
    const edgesGeom = new THREE.EdgesGeometry(boxGeom);
    const plateGeom = new THREE.PlaneGeometry(RW - 0.34, RD - 0.34);
    const acBodyGeom = new THREE.BoxGeometry(1.25, 0.36, 0.26);
    const acBodyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.4,
    });
    const acLedGeom = new THREE.BoxGeometry(0.18, 0.06, 0.02);
    disposables.push(
      bodyGeom,
      headGeom,
      personMat,
      boxGeom,
      edgesGeom,
      plateGeom,
      acBodyGeom,
      acBodyMat,
      acLedGeom
    );

    const visuals: Record<string, RoomVisual> = {};
    // Room labels are drawn on canvases; redraw them once Inter has loaded so
    // they never stay in the fallback font.
    let fontsReady = false;
    let labelsUseLoadedFont = false;
    document.fonts?.ready.then(() => {
      fontsReady = true;
    });

    sim.rooms.forEach((r) => {
      const p = roomPos(r);
      const grp = new THREE.Group();
      grp.position.copy(p);

      const mat = new THREE.MeshStandardMaterial({
        color: COLORS.off,
        transparent: true,
        opacity: 0.14,
        emissive: COLORS.off,
        emissiveIntensity: 0.06,
        depthWrite: false,
      });
      const box = new THREE.Mesh(boxGeom, mat);
      box.position.y = (FH - 0.36) / 2 + 0.08;
      box.userData.room = r.id;
      grp.add(box);

      const edgeMat = new THREE.LineBasicMaterial({
        color: COLORS.off,
        transparent: true,
        opacity: 0.72,
      });
      const edges = new THREE.LineSegments(edgesGeom, edgeMat);
      edges.position.copy(box.position);
      grp.add(edges);

      const plateMat = new THREE.MeshStandardMaterial({
        color: COLORS.off,
        transparent: true,
        opacity: 0.24,
      });
      const floorPlate = new THREE.Mesh(plateGeom, plateMat);
      floorPlate.rotation.x = -Math.PI / 2;
      floorPlate.position.y = 0.09;
      grp.add(floorPlate);
      disposables.push(mat, edgeMat, plateMat);

      const back = p.z < 0 ? -1 : 1;
      const acs: THREE.MeshBasicMaterial[] = [];
      const displayAcUnits = Math.min(2, r.nAC);
      for (let k = 0; k < displayAcUnits; k++) {
        const ac = new THREE.Mesh(acBodyGeom, acBodyMat);
        ac.position.set(
          displayAcUnits === 2 ? (k ? 1.8 : -1.8) : 0,
          FH - 0.75,
          back * (RD / 2 - 0.3)
        );
        grp.add(ac);

        const ledMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
        const led = new THREE.Mesh(acLedGeom, ledMat);
        led.position.set(
          ac.position.x + 0.44,
          ac.position.y - 0.08,
          ac.position.z - back * 0.14
        );
        grp.add(led);
        acs.push(ledMat);
        disposables.push(ledMat);
      }

      const people: THREE.Group[] = [];
      const pr = rng(r.floor * 100 + r.idx);
      for (let k = 0; k < 9; k++) {
        const person = new THREE.Group();
        const body = new THREE.Mesh(bodyGeom, personMat);
        body.position.y = 0.5;
        person.add(body);

        const head = new THREE.Mesh(headGeom, personMat);
        head.position.y = 1.05;
        person.add(head);

        person.position.set(
          (pr() - 0.5) * (RW - 1.6),
          0.1,
          (pr() - 0.5) * (RD - 1.6)
        );
        person.visible = false;
        grp.add(person);
        people.push(person);
      }

      const labelCanvas = document.createElement("canvas");
      labelCanvas.width = 280;
      labelCanvas.height = 104;
      const labelTex = new THREE.CanvasTexture(labelCanvas);
      labelTex.minFilter = THREE.LinearFilter;
      const spriteMat = new THREE.SpriteMaterial({
        map: labelTex,
        depthTest: false,
        transparent: true,
      });
      const labelSprite = new THREE.Sprite(spriteMat);
      labelSprite.scale.set(3.85, 1.43, 1);
      labelSprite.renderOrder = 10;
      labelSprite.position.set(0, FH * 0.58, 0);
      grp.add(labelSprite);
      disposables.push(labelTex, spriteMat);

      scene.add(grp);
      visuals[r.id] = {
        grp,
        box,
        mat,
        edges,
        edgeMat,
        floorPlate,
        plateMat,
        acs,
        people,
        labelSprite,
        labelCanvas,
        labelTex,
        lastOcc: -1,
        lastStatus: "",
        lastAc: null,
        lastKwText: "",
        lastSel: null,
      };
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downAt: [number, number] | null = null;

    const handlePointerDown = (e: PointerEvent) => {
      downAt = [e.clientX, e.clientY];
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (
        !downAt ||
        Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5
      ) {
        return;
      }
      const cur = getSimRef.current();
      const rc = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((e.clientX - rc.left) / rc.width) * 2 - 1,
        -((e.clientY - rc.top) / rc.height) * 2 + 1
      );
      raycaster.setFromCamera(pointer, camera);
      const targets = cur.rooms
        .filter((r) => cur.floor === 0 || r.floor === cur.floor)
        .map((r) => visuals[r.id].box);
      const hits = raycaster.intersectObjects(targets);
      if (hits.length) {
        const roomId = hits[0].object.userData.room as string | undefined;
        if (roomId) {
          onSelectRoomRef.current(roomId, true);
        }
      }
    };

    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    renderer.domElement.addEventListener("pointerup", handlePointerUp);

    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (w <= 0 || h <= 0) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.fov = w / h < 1.1 ? 52 : 40;
      camera.updateProjectionMatrix();
    };

    resize();
    tweenCam(HOME_CAMERA.pos, HOME_CAMERA.tgt, 0);

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    window.addEventListener("resize", resize);

    let rafId = 0;
    const renderFrame = (now: number) => {
      rafId = requestAnimationFrame(renderFrame);
      if (document.hidden) return;
      const cur = getSimRef.current();

      if (camTween) {
        const k = Math.min(1, (now - camTween.t0) / camTween.ms);
        const ease =
          k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        camera.position.lerpVectors(camTween.p0, camTween.p1, ease);
        controls.target.lerpVectors(camTween.q0, camTween.q1, ease);
        if (k >= 1) camTween = null;
      }

      controls.update();
      const pulse = 0.22 + 0.16 * Math.sin(now / 260);

      cur.rooms.forEach((r) => {
        const o = visuals[r.id];
        if (!o) return;
        const isSel = cur.selId === r.id;
        const kwText = r.ac ? r.kw.toFixed(2) : "off";

        const needsLabel =
          (fontsReady && !labelsUseLoadedFont) ||
          o.lastOcc !== r.occ ||
          o.lastKwText !== kwText ||
          o.lastAc !== r.ac ||
          o.lastStatus !== r.statusKey ||
          o.lastSel !== isSel;

        if (
          o.lastStatus !== r.statusKey ||
          o.lastAc !== r.ac ||
          o.lastSel !== isSel
        ) {
          const hex = COLORS[r.statusKey];
          o.mat.color.setHex(hex);
          o.mat.emissive.setHex(hex);
          o.edgeMat.color.setHex(isSel ? 0x1d63dc : hex);
          o.plateMat.color.setHex(hex);
          o.acs.forEach((led) =>
            led.color.setHex(r.ac ? 0x22c55e : 0x94a3b8)
          );
          o.lastStatus = r.statusKey;
          o.lastAc = r.ac;
          o.lastSel = isSel;
        }

        const vis = cur.floor === 0 || r.floor === cur.floor;
        const dim = cur.floor !== 0 && r.floor > cur.floor;
        o.grp.visible = !dim;
        const base = vis ? 1 : 0.22;
        o.mat.opacity =
          (r.statusKey === "off" ? 0.06 : isSel ? 0.22 : 0.13) * base;
        o.plateMat.opacity = (r.statusKey === "off" ? 0.12 : 0.28) * base;
        o.edgeMat.opacity = (isSel ? 1.0 : 0.65) * base;
        o.mat.emissiveIntensity =
          r.statusKey === "waste" ? pulse : isSel ? 0.16 : 0.05;
        o.labelSprite.visible = vis;

        if (needsLabel) {
          const count = Math.min(9, Math.ceil(r.occ / Math.max(1, r.cap / 9)));
          o.people.forEach((m, i) => {
            m.visible = i < (r.occ > 0 ? Math.max(1, count) : 0);
          });
          o.lastOcc = r.occ;
          o.lastKwText = kwText;
          drawRoomLabel(o, r, isSel);
        }
      });
      if (fontsReady) labelsUseLoadedFont = true;

      for (let f = 1; f <= 3; f++) {
        const hidden = cur.floor !== 0 && f > cur.floor;
        const opacity = cur.floor === 0 || f === cur.floor ? 0.9 : 0.25;
        floorSlabs[f].forEach(({ mesh, mat }) => {
          mesh.visible = !hidden;
          mat.opacity = opacity;
        });
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      camControlRef.current = null;
      resizeObserver.disconnect();
      window.removeEventListener("resize", resize);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.domElement.removeEventListener("pointerup", handlePointerUp);
      controls.dispose();
      disposables.forEach((item) => item.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <>
      <div id="three" ref={hostRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />
      <div
        id="fallback"
        ref={fallbackRef}
        className="absolute inset-0 hidden items-center justify-center p-8 text-center text-slate-500"
      >
        Tampilan 3D tidak bisa dimuat di browser ini (WebGL tidak tersedia).
        Semua data dan kontrol tetap bisa dipakai dari panel kanan.
      </div>
    </>
  );
}
