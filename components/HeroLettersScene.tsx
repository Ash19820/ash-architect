"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

interface LetterData {
  mesh: THREE.Mesh;
  basePosition: THREE.Vector3;
  baseRotation: THREE.Euler;
  targetPosition: THREE.Vector3;
  velocity: THREE.Vector3;
  rotVelocity: THREE.Vector3;
  phaseOffset: number;
  floatSpeed: number;
  floatAmp: number;
}

export function HeroLettersScene() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // --- Scene, Camera, Renderer ---
    const scene = new THREE.Scene();

    const initialAspect = container.clientWidth / Math.max(container.clientHeight, 1);
    const camera = new THREE.PerspectiveCamera(
      45,
      initialAspect,
      0.1,
      100
    );
    camera.position.set(0, 0, initialAspect < 1 ? Math.min(15, 8.5 / Math.max(initialAspect, 0.55)) : 8.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    // Studio environment map so metallic tubular letters catch subtle reflections without washing out
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRenderTarget.texture;
    scene.environmentIntensity = 0.42;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // --- Material: Anodized Obsidian Chrome with Subtle Cyan Iridescence ---
    const baseMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x22262c,
      metalness: 0.92,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      reflectivity: 0.95,
      specularIntensity: 1.35,
      envMapIntensity: 0.5,
      iridescence: 0.35,
      iridescenceIOR: 1.3,
      sheen: 0.35,
      sheenColor: new THREE.Color(0x9bd4d7),
      emissive: new THREE.Color(0x9bd4d7),
      emissiveIntensity: 0,
    });

    // --- Geometry Generation for Letters: A, R, U, N ---
    const RADIUS = 0.22;
    const RADIAL_SEG = 16;
    const TUBE_SEG = 24;

    function createCap(x: number, y: number, z: number) {
      const s = new THREE.SphereGeometry(RADIUS, RADIAL_SEG, RADIAL_SEG);
      s.translate(x, y, z);
      return s;
    }

    // Letter A
    function createLetterA() {
      const geoms: THREE.BufferGeometry[] = [];
      const legL = new THREE.TubeGeometry(
        new THREE.LineCurve3(new THREE.Vector3(-0.95, -1.25, 0), new THREE.Vector3(0, 1.25, 0)),
        TUBE_SEG, RADIUS, RADIAL_SEG, false
      );
      const legR = new THREE.TubeGeometry(
        new THREE.LineCurve3(new THREE.Vector3(0, 1.25, 0), new THREE.Vector3(0.95, -1.25, 0)),
        TUBE_SEG, RADIUS, RADIAL_SEG, false
      );
      const bar = new THREE.TubeGeometry(
        new THREE.LineCurve3(new THREE.Vector3(-0.52, -0.2, 0), new THREE.Vector3(0.52, -0.2, 0)),
        12, RADIUS * 0.9, RADIAL_SEG, false
      );
      geoms.push(legL, legR, bar);
      geoms.push(createCap(0, 1.25, 0));
      geoms.push(createCap(-0.95, -1.25, 0));
      geoms.push(createCap(0.95, -1.25, 0));
      const merged = mergeGeometries(geoms);
      merged.center();
      return merged;
    }

    // Letter R
    function createLetterR() {
      const geoms: THREE.BufferGeometry[] = [];
      const spine = new THREE.TubeGeometry(
        new THREE.LineCurve3(new THREE.Vector3(-0.75, -1.25, 0), new THREE.Vector3(-0.75, 1.25, 0)),
        TUBE_SEG, RADIUS, RADIAL_SEG, false
      );
      const loop = new THREE.TubeGeometry(
        new THREE.CubicBezierCurve3(
          new THREE.Vector3(-0.75, 1.25, 0),
          new THREE.Vector3(0.95, 1.25, 0),
          new THREE.Vector3(0.95, 0.05, 0),
          new THREE.Vector3(-0.75, 0.05, 0)
        ),
        32, RADIUS, RADIAL_SEG, false
      );
      const leg = new THREE.TubeGeometry(
        new THREE.LineCurve3(new THREE.Vector3(-0.05, 0.05, 0), new THREE.Vector3(0.85, -1.25, 0)),
        16, RADIUS, RADIAL_SEG, false
      );
      geoms.push(spine, loop, leg);
      geoms.push(createCap(-0.75, 1.25, 0));
      geoms.push(createCap(-0.75, -1.25, 0));
      geoms.push(createCap(0.85, -1.25, 0));
      const merged = mergeGeometries(geoms);
      merged.center();
      return merged;
    }

    // Letter U
    function createLetterU() {
      const geoms: THREE.BufferGeometry[] = [];
      const path = new THREE.CurvePath<THREE.Vector3>();
      path.add(new THREE.LineCurve3(new THREE.Vector3(-0.8, 1.25, 0), new THREE.Vector3(-0.8, -0.35, 0)));
      path.add(
        new THREE.CubicBezierCurve3(
          new THREE.Vector3(-0.8, -0.35, 0),
          new THREE.Vector3(-0.8, -1.4, 0),
          new THREE.Vector3(0.8, -1.4, 0),
          new THREE.Vector3(0.8, -0.35, 0)
        )
      );
      path.add(new THREE.LineCurve3(new THREE.Vector3(0.8, -0.35, 0), new THREE.Vector3(0.8, 1.25, 0)));
      const tube = new THREE.TubeGeometry(path, 48, RADIUS, RADIAL_SEG, false);
      geoms.push(tube);
      geoms.push(createCap(-0.8, 1.25, 0));
      geoms.push(createCap(0.8, 1.25, 0));
      const merged = mergeGeometries(geoms);
      merged.center();
      return merged;
    }

    // Letter N
    function createLetterN() {
      const geoms: THREE.BufferGeometry[] = [];
      const spineL = new THREE.TubeGeometry(
        new THREE.LineCurve3(new THREE.Vector3(-0.85, -1.25, 0), new THREE.Vector3(-0.85, 1.25, 0)),
        TUBE_SEG, RADIUS, RADIAL_SEG, false
      );
      const diag = new THREE.TubeGeometry(
        new THREE.LineCurve3(new THREE.Vector3(-0.85, 1.25, 0), new THREE.Vector3(0.85, -1.25, 0)),
        28, RADIUS, RADIAL_SEG, false
      );
      const spineR = new THREE.TubeGeometry(
        new THREE.LineCurve3(new THREE.Vector3(0.85, -1.25, 0), new THREE.Vector3(0.85, 1.25, 0)),
        TUBE_SEG, RADIUS, RADIAL_SEG, false
      );
      geoms.push(spineL, diag, spineR);
      geoms.push(createCap(-0.85, 1.25, 0));
      geoms.push(createCap(-0.85, -1.25, 0));
      geoms.push(createCap(0.85, 1.25, 0));
      geoms.push(createCap(0.85, -1.25, 0));
      const merged = mergeGeometries(geoms);
      merged.center();
      return merged;
    }

    // --- Spatial Layout of Letters (inspired by Altun Hero) ---
    const isMobile = window.innerWidth < 768;
    const isTablet = window.innerWidth >= 768 && window.innerWidth < 1024;
    const baseScale = isMobile ? 0.65 : isTablet ? 0.95 : 1.25;

    const letterConfigs = [
      {
        geom: createLetterA(),
        pos: isMobile
          ? new THREE.Vector3(-1.4, 1.4, 0.1)
          : new THREE.Vector3(-2.8, 0.7, 0.4),
        rot: new THREE.Euler(0.12, 0.25, -0.15),
        floatSpeed: 0.8,
        floatAmp: 0.14,
        phase: 0,
      },
      {
        geom: createLetterR(),
        pos: isMobile
          ? new THREE.Vector3(1.2, 1.5, -0.2)
          : new THREE.Vector3(0.7, 1.5, -0.2),
        rot: new THREE.Euler(-0.15, -0.22, 0.18),
        floatSpeed: 0.95,
        floatAmp: 0.16,
        phase: 1.6,
      },
      {
        geom: createLetterU(),
        pos: isMobile
          ? new THREE.Vector3(-1.1, -1.6, 0.3)
          : new THREE.Vector3(1.8, -1.0, 0.6),
        rot: new THREE.Euler(0.25, -0.32, 0.15),
        floatSpeed: 0.75,
        floatAmp: 0.15,
        phase: 3.1,
      },
      {
        geom: createLetterN(),
        pos: isMobile
          ? new THREE.Vector3(1.4, -1.5, -0.4)
          : new THREE.Vector3(3.5, 0.4, -0.5),
        rot: new THREE.Euler(-0.2, 0.38, -0.22),
        floatSpeed: 0.85,
        floatAmp: 0.18,
        phase: 4.7,
      },
    ];

    const letters: LetterData[] = [];
    const letterMeshes: THREE.Mesh[] = [];

    const lettersGroup = new THREE.Group();
    scene.add(lettersGroup);

    const letterMaterials: THREE.MeshPhysicalMaterial[] = [];

    letterConfigs.forEach((cfg) => {
      const mat = baseMaterial.clone();
      letterMaterials.push(mat);

      const mesh = new THREE.Mesh(cfg.geom, mat);
      mesh.scale.setScalar(baseScale);
      mesh.position.copy(cfg.pos);
      mesh.rotation.copy(cfg.rot);
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      lettersGroup.add(mesh);
      letterMeshes.push(mesh);

      letters.push({
        mesh,
        basePosition: cfg.pos.clone(),
        baseRotation: cfg.rot.clone(),
        targetPosition: cfg.pos.clone(),
        velocity: new THREE.Vector3(),
        rotVelocity: new THREE.Vector3(),
        phaseOffset: cfg.phase,
        floatSpeed: cfg.floatSpeed,
        floatAmp: cfg.floatAmp,
      });
    });

    // --- Architectural Studio Lighting (Warm Tungsten Key + Signature Cyan Rim) ---
    // Key Light: Warm architectural highlight from top left
    const keyLight = new THREE.DirectionalLight(0xf3eadc, 2.6);
    keyLight.position.set(-10, 14, 10);
    scene.add(keyLight);

    // Rim/Cyan Accent Light: Signature #9BD4D7 studio hue from bottom right
    const fillLight = new THREE.DirectionalLight(0x9bd4d7, 3.2);
    fillLight.position.set(12, -8, 8);
    scene.add(fillLight);

    // Backlight: Cool silhouette carve
    const backLight = new THREE.DirectionalLight(0xc8e4e6, 2.4);
    backLight.position.set(0, 4, -12);
    scene.add(backLight);

    // Subtle front ambient fill
    const ambientLight = new THREE.AmbientLight(0x16191f, 1.2);
    scene.add(ambientLight);

    // Point Light for immediate specular glint on letters
    const pointLight = new THREE.PointLight(0xffffff, 1.2, 20);
    pointLight.position.set(0, 0, 7);
    scene.add(pointLight);

    // --- Interactive Drag & Mouse Parallax System ---
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const mouseTarget = new THREE.Vector2();
    const dragPlane = new THREE.Plane();
    const planeIntersect = new THREE.Vector3();
    const dragOffset = new THREE.Vector3();

    let draggedLetter: LetterData | null = null;
    let hoveredLetter: LetterData | null = null;
    let isDragging = false;
    let lastDragPoint = new THREE.Vector3();

    const getNDCMouse = (e: MouseEvent | Touch) => {
      const rect = container.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
        y: -((e.clientY - rect.top) / rect.height) * 2 + 1,
      };
    };

    const handlePointerDown = (e: MouseEvent) => {
      const ndc = getNDCMouse(e);
      mouse.set(ndc.x, ndc.y);
      raycaster.setFromCamera(mouse, camera);

      const intersects = raycaster.intersectObjects(letterMeshes, false);
      if (intersects.length > 0) {
        const hitMesh = intersects[0].object as THREE.Mesh;
        const found = letters.find((l) => l.mesh === hitMesh);
        if (found) {
          isDragging = true;
          draggedLetter = found;

          // Camera-facing plane passing through the hit object
          dragPlane.setFromNormalAndCoplanarPoint(
            camera.getWorldDirection(new THREE.Vector3()).negate(),
            hitMesh.position
          );

          if (raycaster.ray.intersectPlane(dragPlane, planeIntersect)) {
            dragOffset.copy(planeIntersect).sub(hitMesh.position);
            lastDragPoint.copy(planeIntersect);
          }

          container.style.cursor = "grabbing";
        }
      }
    };

    const handlePointerMove = (e: MouseEvent) => {
      const ndc = getNDCMouse(e);
      mouse.set(ndc.x, ndc.y);
      mouseTarget.set(ndc.x, ndc.y);

      if (isDragging && draggedLetter) {
        raycaster.setFromCamera(mouse, camera);
        if (raycaster.ray.intersectPlane(dragPlane, planeIntersect)) {
          const newPos = planeIntersect.clone().sub(dragOffset);
          const deltaX = planeIntersect.x - lastDragPoint.x;
          const deltaY = planeIntersect.y - lastDragPoint.y;

          draggedLetter.targetPosition.copy(newPos);
          draggedLetter.mesh.position.copy(newPos);

          // Apply rotation tilt proportional to drag
          draggedLetter.mesh.rotation.y += deltaX * 1.2;
          draggedLetter.mesh.rotation.x -= deltaY * 1.2;
          draggedLetter.mesh.rotation.z += deltaX * 0.4;

          draggedLetter.rotVelocity.set(-deltaY * 0.15, deltaX * 0.15, deltaX * 0.05);

          lastDragPoint.copy(planeIntersect);
        }
      } else {
        // Hover detection
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(letterMeshes, false);
        if (intersects.length > 0) {
          const hitMesh = intersects[0].object as THREE.Mesh;
          hoveredLetter = letters.find((l) => l.mesh === hitMesh) ?? null;
          container.style.cursor = "grab";
        } else {
          hoveredLetter = null;
          container.style.cursor = "default";
        }
      }
    };

    const handlePointerUp = () => {
      if (isDragging && draggedLetter) {
        isDragging = false;
        container.style.cursor = "grab";
        draggedLetter = null;
      }
    };

    // Attach pointer listeners to container and window
    container.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("mousemove", handlePointerMove);
    window.addEventListener("mouseup", handlePointerUp);

    // Touch support for mobile devices
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        const ndc = getNDCMouse(e.touches[0]);
        mouse.set(ndc.x, ndc.y);
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(letterMeshes, false);
        if (intersects.length > 0) {
          const hitMesh = intersects[0].object as THREE.Mesh;
          const found = letters.find((l) => l.mesh === hitMesh);
          if (found) {
            isDragging = true;
            draggedLetter = found;
            dragPlane.setFromNormalAndCoplanarPoint(
              camera.getWorldDirection(new THREE.Vector3()).negate(),
              hitMesh.position
            );
            if (raycaster.ray.intersectPlane(dragPlane, planeIntersect)) {
              dragOffset.copy(planeIntersect).sub(hitMesh.position);
              lastDragPoint.copy(planeIntersect);
            }
          }
        }
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (isDragging && draggedLetter && e.touches.length === 1) {
        e.preventDefault();
        const ndc = getNDCMouse(e.touches[0]);
        mouse.set(ndc.x, ndc.y);
        raycaster.setFromCamera(mouse, camera);
        if (raycaster.ray.intersectPlane(dragPlane, planeIntersect)) {
          const newPos = planeIntersect.clone().sub(dragOffset);
          const deltaX = planeIntersect.x - lastDragPoint.x;
          const deltaY = planeIntersect.y - lastDragPoint.y;
          draggedLetter.targetPosition.copy(newPos);
          draggedLetter.mesh.position.copy(newPos);
          draggedLetter.mesh.rotation.y += deltaX * 1.2;
          draggedLetter.mesh.rotation.x -= deltaY * 1.2;
          lastDragPoint.copy(planeIntersect);
        }
      }
    };

    const handleTouchEnd = () => {
      isDragging = false;
      draggedLetter = null;
    };

    container.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("touchend", handleTouchEnd);

    // --- Resize Handler ---
    const handleResize = () => {
      if (!container) return;
      const width = container.clientWidth;
      const height = Math.max(container.clientHeight, 1);
      const aspect = width / height;
      camera.aspect = aspect;
      camera.position.z = aspect < 1 ? Math.min(15, 8.5 / Math.max(aspect, 0.55)) : 8.5;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    };
    window.addEventListener("resize", handleResize);

    // --- Animation Loop (Pauses when Hero is scrolled offscreen) ---
    let animationFrameId = 0;
    let isInView = true;
    const startTime = performance.now();
    const currentMouse = new THREE.Vector2();

    const animate = () => {
      if (!isInView) return;
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = (performance.now() - startTime) * 0.001;

      // Smooth camera mouse parallax
      currentMouse.x += (mouseTarget.x - currentMouse.x) * 0.05;
      currentMouse.y += (mouseTarget.y - currentMouse.y) * 0.05;

      lettersGroup.rotation.y = currentMouse.x * 0.12;
      lettersGroup.rotation.x = -currentMouse.y * 0.08;

      letters.forEach((item) => {
        const isActive = item === draggedLetter;
        const isHovered = item === hoveredLetter;
        const mat = item.mesh.material as THREE.MeshPhysicalMaterial;

        // Tactile hover / drag feedback: gentle swell + subtle cyan rim glow
        const targetScale = isActive ? baseScale * 1.08 : isHovered ? baseScale * 1.05 : baseScale;
        const nextScale = item.mesh.scale.x + (targetScale - item.mesh.scale.x) * 0.12;
        item.mesh.scale.setScalar(nextScale);

        const targetEmissive = isActive ? 0.22 : isHovered ? 0.1 : 0;
        mat.emissiveIntensity += (targetEmissive - mat.emissiveIntensity) * 0.12;

        // If this letter is not actively being dragged, apply floating physics
        if (!isActive) {
          // Floating wave offset
          const floatY =
            Math.sin(elapsedTime * item.floatSpeed + item.phaseOffset) *
            item.floatAmp;
          const floatRotZ =
            Math.cos(elapsedTime * (item.floatSpeed * 0.8) + item.phaseOffset) *
            0.06;
          const floatRotY =
            Math.sin(elapsedTime * (item.floatSpeed * 0.6) + item.phaseOffset) *
            0.05;

          const anchorPos = item.basePosition.clone();
          anchorPos.y += floatY;

          // Spring return to anchor
          const displacement = anchorPos.sub(item.mesh.position);
          item.velocity.add(displacement.multiplyScalar(0.04));
          item.velocity.multiplyScalar(0.88); // damping
          item.mesh.position.add(item.velocity);

          // Spring return to base rotation
          item.rotVelocity.multiplyScalar(0.92);
          item.mesh.rotation.x +=
            (item.baseRotation.x - item.mesh.rotation.x) * 0.03 +
            item.rotVelocity.x;
          item.mesh.rotation.y +=
            (item.baseRotation.y + floatRotY - item.mesh.rotation.y) * 0.03 +
            item.rotVelocity.y;
          item.mesh.rotation.z +=
            (item.baseRotation.z + floatRotZ - item.mesh.rotation.z) * 0.03 +
            item.rotVelocity.z;
        }
      });

      renderer.render(scene, camera);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        if (visible && !isInView) {
          isInView = true;
          animate();
        } else if (!visible) {
          isInView = false;
          cancelAnimationFrame(animationFrameId);
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(container);

    animate();

    // --- Cleanup ---
    return () => {
      observer.disconnect();
      cancelAnimationFrame(animationFrameId);
      container.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("mousemove", handlePointerMove);
      window.removeEventListener("mouseup", handlePointerUp);
      container.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("resize", handleResize);

      letterMeshes.forEach((mesh) => {
        mesh.geometry.dispose();
      });
      letterMaterials.forEach((mat) => mat.dispose());
      baseMaterial.dispose();
      envRenderTarget.dispose();
      renderer.dispose();

      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 w-full h-full z-0 overflow-hidden pointer-events-auto"
      style={{ touchAction: "none" }}
    />
  );
}
