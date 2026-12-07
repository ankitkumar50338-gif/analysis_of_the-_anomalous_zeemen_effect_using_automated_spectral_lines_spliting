/**
 * 3D Virtual Physics Lab Room & Zeeman Spectroscopy Apparatus (Three.js)
 */
(function (global) {
  'use strict';

  class ZeemanLab3D {
    constructor(container, callbacks = {}) {
      this.container = container;
      this.callbacks = callbacks;
      this.interactables = [];
      this.hoveredObj = null;
      this.darkroom = true;
      this.showFieldLines = true;

      this.state = {
        sourceId: 'Na_D1',
        lampOn: true,
        currentA: 2.5,
        B: 0.6,
        polarizerEnabled: false,
        polarizerDeg: 0,
        observationMode: 'transverse',
        spectrum: null
      };

      this.cameraAnim = null;
      this.clock = new THREE.Clock();

      this._initScene();
      this._buildRoom();
      this._buildOpticalBench();
      this._buildApparatus();
      this._buildFieldLines();
      this._buildBeam();
      this._bindEvents();

      this.setCameraPreset('overview', true);
      this._animate();
    }

    _initScene() {
      const w = this.container.clientWidth || 800;
      const h = this.container.clientHeight || 600;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x0b101b);
      this.scene.fog = new THREE.FogExp2(0x0b101b, 0.032);

      this.camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 60);
      this.camera.position.set(2.9, 2.45, 3.85);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.container.appendChild(this.renderer.domElement);

      this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.07;
      this.controls.target.set(0.0, 1.05, 0.0);
      this.controls.minDistance = 1.1;
      this.controls.maxDistance = 8.5;
      this.controls.maxPolarAngle = Math.PI * 0.49;

      // Lighting
      this.ambientLight = new THREE.AmbientLight(0xb8c8e8, 0.42);
      this.scene.add(this.ambientLight);

      this.ceilingLight1 = new THREE.PointLight(0xe4eeff, 0.85, 16);
      this.ceilingLight1.position.set(-1.5, 4.1, 1.2);
      this.ceilingLight1.castShadow = true;
      this.ceilingLight1.shadow.mapSize.set(1024, 1024);
      this.scene.add(this.ceilingLight1);

      this.ceilingLight2 = new THREE.PointLight(0xd9e8ff, 0.75, 16);
      this.ceilingLight2.position.set(1.8, 4.1, -0.6);
      this.scene.add(this.ceilingLight2);

      this.benchSpot = new THREE.SpotLight(0xffffff, 0.8, 8, Math.PI / 4, 0.45, 1);
      this.benchSpot.position.set(0.2, 3.3, 1.6);
      this.benchSpot.target.position.set(0, 1.0, 0);
      this.scene.add(this.benchSpot);
      this.scene.add(this.benchSpot.target);

      this.raycaster = new THREE.Raycaster();
      this.pointer = new THREE.Vector2(-99, -99);
    }

    _makeFloorTexture() {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#151c28';
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = '#232e42';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 512; i += 64) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(6, 5);
      return tex;
    }

    _makeBreadboardTexture() {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#1b2029';
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = '#0d1016';
      for (let x = 16; x < 512; x += 24) {
        for (let y = 16; y < 256; y += 24) {
          ctx.beginPath();
          ctx.arc(x, y, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 1);
      return tex;
    }

    _makeWallChartTexture() {
      const c = document.createElement('canvas');
      c.width = 768;
      c.height = 440;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 768, 440);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, 748, 420);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 26px Segoe UI, sans-serif';
      ctx.fillText('ANOMALOUS ZEEMAN EFFECT — SPECTROSCOPY LAB', 42, 60);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '18px Segoe UI, sans-serif';
      ctx.fillText('Landé g-factor:  g_J = 1 + [J(J+1) + S(S+1) - L(L+1)] / [2J(J+1)]', 42, 110);
      ctx.fillText('Splitting Shift:  Δν̃ = (M₂·g₂ − M₁·g₁) · (μ_B · B / hc)', 42, 145);
      ctx.fillText('Selection Rules:  ΔM_J = 0 (π, ∥ B)   |   ΔM_J = ±1 (σ±, ⊥ B)', 42, 180);

      // Schematic lines
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(60, 240);
      ctx.lineTo(700, 240);
      ctx.stroke();

      const demoColors = ['#38bdf8', '#fbbf24', '#fbbf24', '#f87171', '#f87171', '#38bdf8'];
      const demoX = [160, 270, 350, 420, 500, 610];
      demoX.forEach((x, idx) => {
        ctx.strokeStyle = demoColors[idx];
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(x, 265);
        ctx.lineTo(x, 385);
        ctx.stroke();
      });
      ctx.fillStyle = '#94a3b8';
      ctx.font = '15px Segoe UI, sans-serif';
      ctx.fillText('Automated CCD Line Detection:  σ⁻     π     π     σ⁺', 220, 412);

      return new THREE.CanvasTexture(c);
    }

    _buildRoom() {
      const room = new THREE.Group();

      // Floor
      const floorMat = new THREE.MeshStandardMaterial({
        map: this._makeFloorTexture(),
        roughness: 0.72,
        metalness: 0.12
      });
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 11), floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      room.add(floor);

      // Walls
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x182234, roughness: 0.88 });
      const backWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 5), wallMat);
      backWall.position.set(0, 2.5, -4.2);
      backWall.receiveShadow = true;
      room.add(backWall);

      const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(11, 5), wallMat);
      leftWall.position.set(-6.5, 2.5, 0.5);
      leftWall.rotation.y = Math.PI / 2;
      room.add(leftWall);

      const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(11, 5), wallMat);
      rightWall.position.set(6.5, 2.5, 0.5);
      rightWall.rotation.y = -Math.PI / 2;
      room.add(rightWall);

      // Baseboard trim
      const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
      const backTrim = new THREE.Mesh(new THREE.BoxGeometry(14, 0.14, 0.08), trimMat);
      backTrim.position.set(0, 0.07, -4.16);
      room.add(backTrim);

      // Wall Chart
      const chart = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 1.85),
        new THREE.MeshBasicMaterial({ map: this._makeWallChartTexture() })
      );
      chart.position.set(-0.2, 2.55, -4.16);
      room.add(chart);

      // Ceiling Light Strips
      const stripMat = new THREE.MeshBasicMaterial({ color: 0xdbeafe });
      [-1.8, 1.8].forEach((xPos) => {
        const fixture = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.35), stripMat);
        fixture.position.set(xPos, 4.75, 0);
        room.add(fixture);
      });

      // Side Lab Cabinet / Desk
      const cabMat = new THREE.MeshStandardMaterial({ color: 0x263244, roughness: 0.5, metalness: 0.2 });
      const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.8), cabMat);
      cabinet.position.set(-3.4, 0.45, -2.9);
      cabinet.castShadow = true;
      cabinet.receiveShadow = true;
      room.add(cabinet);

      this.scene.add(room);
    }

    _buildOpticalBench() {
      const bench = new THREE.Group();

      // Tabletop breadboard
      const topMat = new THREE.MeshStandardMaterial({
        map: this._makeBreadboardTexture(),
        roughness: 0.42,
        metalness: 0.55
      });
      const tableTop = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.12, 1.75), topMat);
      tableTop.position.set(0, 0.86, 0);
      tableTop.castShadow = true;
      tableTop.receiveShadow = true;
      bench.add(tableTop);

      // Steel frame edge
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.7 });
      const apron = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.08, 1.65), frameMat);
      apron.position.set(0, 0.77, 0);
      bench.add(apron);

      // 4 sturdy vibration-isolated legs
      const legMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.75 });
      const legPositions = [
        [-2.35, 0.38, -0.7],
        [2.35, 0.38, -0.7],
        [-2.35, 0.38, 0.7],
        [2.35, 0.38, 0.7]
      ];
      legPositions.forEach(([lx, ly, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.76, 20), legMat);
        leg.position.set(lx, ly, lz);
        leg.castShadow = true;
        bench.add(leg);
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.04, 20), frameMat);
        foot.position.set(lx, 0.02, lz);
        bench.add(foot);
      });

      // Precision optical rail along X axis (y = 0.945)
      const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.88 });
      const rail = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.05, 0.12), railMat);
      rail.position.set(0.05, 0.945, 0);
      rail.receiveShadow = true;
      bench.add(rail);

      this.scene.add(bench);
    }

    _registerInteractable(group, info) {
      group.userData.labInfo = info;
      this.interactables.push(group);
    }

    _buildApparatus() {
      const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.75 });
      const brushedSteel = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 });
      const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a038, roughness: 0.3, metalness: 0.85 });
      const copperMat = new THREE.MeshStandardMaterial({ color: 0xb85d28, roughness: 0.32, metalness: 0.82 });
      const lensMat = new THREE.MeshPhysicalMaterial({
        color: 0x93c5fd,
        transparent: true,
        opacity: 0.45,
        roughness: 0.05,
        metalness: 0.05,
        reflectivity: 0.9
      });

      const OPTIC_Y = 1.24;

      // 1. ELECTROMAGNET & DISCHARGE LAMP (centered at x = -1.45)
      const magnetGroup = new THREE.Group();
      magnetGroup.position.set(-1.45, 0.92, 0);

      // Heavy iron U-yoke base & side pillars along Z
      const yokeBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 1.02), darkMetal);
      yokeBase.position.set(0, 0.06, 0);
      yokeBase.castShadow = true;
      magnetGroup.add(yokeBase);

      [-0.42, 0.42].forEach((zSide) => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.18), darkMetal);
        pillar.position.set(0, 0.26, zSide);
        pillar.castShadow = true;
        magnetGroup.add(pillar);

        // Copper solenoid coil
        const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 32), copperMat);
        coil.rotation.x = Math.PI / 2;
        coil.position.set(0, 0.32, zSide > 0 ? 0.24 : -0.24);
        coil.castShadow = true;
        magnetGroup.add(coil);

        // Conical iron pole piece pointing inward to lamp gap
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.11, 0.13, 28), brushedSteel);
        pole.rotation.x = zSide > 0 ? -Math.PI / 2 : Math.PI / 2;
        pole.position.set(0, 0.32, zSide > 0 ? 0.095 : -0.095);
        magnetGroup.add(pole);
      });

      this.scene.add(magnetGroup);
      this._registerInteractable(magnetGroup, {
        name: 'Electromagnet (0 – 1.20 T)',
        desc: 'Twin copper-wound coils & tapered pole pieces generating a uniform magnetic field B across the discharge lamp.',
        preset: 'magnet'
      });

      // 2. SPECTRAL DISCHARGE LAMP (between poles at x = -1.45)
      const lampGroup = new THREE.Group();
      lampGroup.position.set(-1.45, 0.92, 0);

      const lampPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.20, 20), darkMetal);
      lampPedestal.position.set(0, 0.14, 0);
      lampGroup.add(lampPedestal);

      const glassMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.32,
        roughness: 0.1
      });
      const bulbOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 24), glassMat);
      bulbOuter.position.set(0, 0.34, 0);
      lampGroup.add(bulbOuter);

      this.plasmaMat = new THREE.MeshBasicMaterial({ color: 0xffb300 });
      this.plasmaCore = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.20, 20), this.plasmaMat);
      this.plasmaCore.position.set(0, 0.34, 0);
      lampGroup.add(this.plasmaCore);

      const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 20), brassMat);
      capTop.position.set(0, 0.47, 0);
      lampGroup.add(capTop);

      this.lampLight = new THREE.PointLight(0xffb300, 1.6, 2.2);
      this.lampLight.position.set(0, 0.34, 0);
      lampGroup.add(this.lampLight);

      this.scene.add(lampGroup);
      this._registerInteractable(lampGroup, {
        name: 'Spectral Discharge Lamp',
        desc: 'Low-pressure vapor lamp (Na, Hg, or Cd) placed inside the magnet pole gap.',
        preset: 'magnet'
      });

      // 3. DC POWER SUPPLY & TESLAMETER (front left at x = -1.75, z = 0.58)
      const psuGroup = new THREE.Group();
      psuGroup.position.set(-1.72, 0.92, 0.58);
      psuGroup.rotation.y = 0.28;

      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.34, 0.42), darkMetal);
      chassis.position.set(0, 0.17, 0);
      chassis.castShadow = true;
      psuGroup.add(chassis);

      // Front OLED panel canvas
      this.psuCanvas = document.createElement('canvas');
      this.psuCanvas.width = 256;
      this.psuCanvas.height = 128;
      this.psuTex = new THREE.CanvasTexture(this.psuCanvas);
      const psuScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.32, 0.15),
        new THREE.MeshBasicMaterial({ map: this.psuTex })
      );
      psuScreen.position.set(-0.08, 0.21, 0.212);
      psuGroup.add(psuScreen);

      // Current knob
      this.psuKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 24), brushedSteel);
      this.psuKnob.rotation.x = Math.PI / 2;
      this.psuKnob.position.set(0.17, 0.16, 0.215);
      const knobMarker = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.032, 0.015), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      knobMarker.position.set(0, 0.02, 0.02);
      this.psuKnob.add(knobMarker);
      psuGroup.add(this.psuKnob);

      this.scene.add(psuGroup);
      this._registerInteractable(psuGroup, {
        name: 'DC Power Supply & Teslameter',
        desc: 'Regulates magnet coil current (0–5 A) and monitors calibrated magnetic flux density B.',
        preset: 'magnet'
      });

      // Helper to create optical rail post + base
      const createPost = (xPos, height = 0.32) => {
        const g = new THREE.Group();
        g.position.set(xPos, 0.92, 0);
        const rider = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.16), darkMetal);
        rider.position.set(0, 0.045, 0);
        g.add(rider);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, height - 0.05, 16), brushedSteel);
        post.position.set(0, 0.05 + (height - 0.05) / 2, 0);
        g.add(post);
        return g;
      };

      // 4. COLLIMATING LENS (x = -0.68)
      const collGroup = createPost(-0.68, OPTIC_Y - 0.92);
      const collRing = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.016, 16, 32), darkMetal);
      collRing.rotation.y = Math.PI / 2;
      collRing.position.set(0, OPTIC_Y - 0.92, 0);
      collGroup.add(collRing);
      const collLens = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.024, 32), lensMat);
      collLens.rotation.z = Math.PI / 2;
      collLens.position.set(0, OPTIC_Y - 0.92, 0);
      collGroup.add(collLens);
      this.scene.add(collGroup);
      this._registerInteractable(collGroup, {
        name: 'Collimating Lens',
        desc: 'Collects diverging light from the discharge lamp into a parallel beam.',
        preset: 'optics'
      });

      // 5. ROTATABLE POLARIZER / ANALYZER (x = -0.10)
      const polGroup = createPost(-0.10, OPTIC_Y - 0.92);
      const polFrame = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.018, 16, 36), brassMat);
      polFrame.rotation.y = Math.PI / 2;
      polFrame.position.set(0, OPTIC_Y - 0.92, 0);
      polGroup.add(polFrame);

      this.polarizerDiscGroup = new THREE.Group();
      this.polarizerDiscGroup.position.set(0, OPTIC_Y - 0.92, 0);
      const polGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 0.014, 32),
        new THREE.MeshStandardMaterial({ color: 0x334155, transparent: true, opacity: 0.62, roughness: 0.15 })
      );
      polGlass.rotation.z = Math.PI / 2;
      this.polarizerDiscGroup.add(polGlass);

      // Visible transmission axis bar on polarizer
      const axisBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, 0.22, 0.012),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      this.polarizerDiscGroup.add(axisBar);
      polGroup.add(this.polarizerDiscGroup);

      this.scene.add(polGroup);
      this._registerInteractable(polGroup, {
        name: 'Rotatable Linear Polarizer',
        desc: 'Separates π (parallel, 0°) and σ (perpendicular, 90°) Zeeman components.',
        preset: 'optics'
      });

      // 6. FABRY-PÉROT ETALON (x = +0.52)
      const etalonGroup = createPost(0.52, OPTIC_Y - 0.92 - 0.04);
      const etalonBody = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.28, 32), darkMetal);
      etalonBody.rotation.z = Math.PI / 2;
      etalonBody.position.set(0, OPTIC_Y - 0.92, 0);
      etalonBody.castShadow = true;
      etalonGroup.add(etalonBody);

      [-0.142, 0.142].forEach((xOff) => {
        const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.012, 12, 32), brassMat);
        trimRing.rotation.y = Math.PI / 2;
        trimRing.position.set(xOff, OPTIC_Y - 0.92, 0);
        etalonGroup.add(trimRing);

        const qPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.01, 28), lensMat);
        qPlate.rotation.z = Math.PI / 2;
        qPlate.position.set(xOff * 0.7, OPTIC_Y - 0.92, 0);
        etalonGroup.add(qPlate);
      });

      this.scene.add(etalonGroup);
      this._registerInteractable(etalonGroup, {
        name: 'Fabry-Pérot Etalon',
        desc: 'High-resolving-power optical interferometer resolving sub-picometer Zeeman shifts.',
        preset: 'optics'
      });

      // 7. FOCUSING LENS (x = +1.10)
      const focusGroup = createPost(1.10, OPTIC_Y - 0.92);
      const focusRing = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.015, 16, 32), darkMetal);
      focusRing.rotation.y = Math.PI / 2;
      focusRing.position.set(0, OPTIC_Y - 0.92, 0);
      focusGroup.add(focusRing);
      const focusLens = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.022, 32), lensMat);
      focusLens.rotation.z = Math.PI / 2;
      focusLens.position.set(0, OPTIC_Y - 0.92, 0);
      focusGroup.add(focusLens);
      this.scene.add(focusGroup);
      this._registerInteractable(focusGroup, {
        name: 'Focusing Objective Lens',
        desc: 'Focuses split spectral lines onto the automated CCD detector array.',
        preset: 'optics'
      });

      // 8. AUTOMATED CCD LINE-SCAN CAMERA (x = +1.68)
      const ccdGroup = createPost(1.68, OPTIC_Y - 0.92 - 0.05);
      const ccdBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.22), darkMetal);
      ccdBody.position.set(0, OPTIC_Y - 0.92, 0);
      ccdBody.castShadow = true;
      ccdGroup.add(ccdBody);

      const ccdAperture = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.065, 0.06, 24),
        brushedSteel
      );
      ccdAperture.rotation.z = Math.PI / 2;
      ccdAperture.position.set(-0.16, OPTIC_Y - 0.92, 0);
      ccdGroup.add(ccdAperture);

      this.ccdLed = new THREE.Mesh(
        new THREE.SphereGeometry(0.015, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0x22c55e })
      );
      this.ccdLed.position.set(0.08, OPTIC_Y - 0.92 + 0.06, 0.112);
      ccdGroup.add(this.ccdLed);

      this.scene.add(ccdGroup);
      this._registerInteractable(ccdGroup, {
        name: 'Automated CCD Spectrometer Sensor',
        desc: 'Captures intensity profiles across wavelength shifts and feeds automated line detection.',
        preset: 'screen'
      });

      // 9. 3D DIGITAL RESULT MONITOR ON BENCH (x = +1.70, z = -0.46)
      const monitorGroup = new THREE.Group();
      monitorGroup.position.set(1.65, 0.92, -0.46);
      monitorGroup.rotation.y = -0.42;

      const monStand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.20), darkMetal);
      monStand.position.set(0, 0.015, 0);
      monitorGroup.add(monStand);

      const monNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.24, 16), brushedSteel);
      monNeck.position.set(0, 0.14, -0.04);
      monitorGroup.add(monNeck);

      const monBezel = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.56, 0.04), darkMetal);
      monBezel.position.set(0, 0.44, 0);
      monBezel.castShadow = true;
      monitorGroup.add(monBezel);

      this.monCanvas = document.createElement('canvas');
      this.monCanvas.width = 512;
      this.monCanvas.height = 300;
      this.monTex = new THREE.CanvasTexture(this.monCanvas);
      const monScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.86, 0.50),
        new THREE.MeshBasicMaterial({ map: this.monTex })
      );
      monScreen.position.set(0, 0.44, 0.022);
      monitorGroup.add(monScreen);

      this.scene.add(monitorGroup);
      this._registerInteractable(monitorGroup, {
        name: 'Digital Spectroscopy Monitor (Click to View)',
        desc: 'Live automated spectral line display. Click to open full multi-result screen.',
        preset: 'screen',
        openDigitalScreen: true
      });
    }

    _buildFieldLines() {
      this.fieldGroup = new THREE.Group();
      this.fieldGroup.position.set(-1.45, 1.24, 0);
      this.fieldMats = [];

      const offsets = [
        [0, 0],
        [0.05, 0.04],
        [-0.05, 0.04],
        [0.05, -0.04],
        [-0.05, -0.04]
      ];

      offsets.forEach(([ox, oy]) => {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(ox * 0.4, oy * 0.4, -0.10),
          new THREE.Vector3(ox, oy, 0),
          new THREE.Vector3(ox * 0.4, oy * 0.4, 0.10)
        ]);
        const geo = new THREE.TubeGeometry(curve, 16, 0.0035, 8, false);
        const mat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.45
        });
        this.fieldMats.push(mat);
        this.fieldGroup.add(new THREE.Mesh(geo, mat));
      });

      this.scene.add(this.fieldGroup);
    }

    _buildBeam() {
      // Continuous collimated beam from x = -1.42 to x = +1.52 at y = 1.24
      this.beamMat = new THREE.MeshBasicMaterial({
        color: 0xffb300,
        transparent: true,
        opacity: 0.24,
        depthWrite: false
      });

      const beamPre = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.015, 0.74, 16, 1, true), this.beamMat);
      beamPre.rotation.z = -Math.PI / 2;
      beamPre.position.set(-1.05, 1.24, 0);

      const beamMid = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.78, 16, 1, true), this.beamMat);
      beamMid.rotation.z = -Math.PI / 2;
      beamMid.position.set(0.21, 1.24, 0);

      const beamPost = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.032, 0.46, 16, 1, true), this.beamMat);
      beamPost.rotation.z = -Math.PI / 2;
      beamPost.position.set(1.33, 1.24, 0);

      this.beamGroup = new THREE.Group();
      this.beamGroup.add(beamPre, beamMid, beamPost);
      this.scene.add(this.beamGroup);
    }

    _bindEvents() {
      const dom = this.renderer.domElement;

      this._onResize = () => {
        const w = this.container.clientWidth;
        const h = this.container.clientHeight;
        if (w <= 0 || h <= 0) return;
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
      };
      window.addEventListener('resize', this._onResize);

      dom.addEventListener('pointermove', (e) => {
        const rect = dom.getBoundingClientRect();
        this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        this._checkHover(e.clientX - rect.left, e.clientY - rect.top);
      });

      dom.addEventListener('pointerleave', () => {
        this.hoveredObj = null;
        if (this.callbacks.onHover) this.callbacks.onHover(null, 0, 0);
      });

      let downPos = { x: 0, y: 0 };
      dom.addEventListener('pointerdown', (e) => {
        downPos = { x: e.clientX, y: e.clientY };
      });
      dom.addEventListener('pointerup', (e) => {
        const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
        if (dist < 5 && this.hoveredObj) {
          const info = this.hoveredObj.userData.labInfo;
          if (info.openDigitalScreen && this.callbacks.onOpenDigitalScreen) {
            this.callbacks.onOpenDigitalScreen();
          } else if (info.preset) {
            this.setCameraPreset(info.preset);
          }
        }
      });
    }

    _checkHover(px, py) {
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.interactables, true);
      if (hits.length > 0) {
        let obj = hits[0].object;
        while (obj && !obj.userData.labInfo) {
          obj = obj.parent;
        }
        if (obj) {
          this.hoveredObj = obj;
          this.renderer.domElement.style.cursor = 'pointer';
          if (this.callbacks.onHover) {
            this.callbacks.onHover(obj.userData.labInfo, px, py);
          }
          return;
        }
      }
      this.hoveredObj = null;
      this.renderer.domElement.style.cursor = 'grab';
      if (this.callbacks.onHover) this.callbacks.onHover(null, 0, 0);
    }

    setDarkroom(enabled) {
      this.darkroom = enabled;
      if (enabled) {
        this.scene.background.setHex(0x0b101b);
        this.scene.fog.color.setHex(0x0b101b);
        this.ambientLight.intensity = 0.40;
        this.ceilingLight1.intensity = 0.75;
        this.ceilingLight2.intensity = 0.65;
      } else {
        this.scene.background.setHex(0x1e293b);
        this.scene.fog.color.setHex(0x1e293b);
        this.ambientLight.intensity = 0.92;
        this.ceilingLight1.intensity = 1.25;
        this.ceilingLight2.intensity = 1.15;
      }
    }

    setShowFieldLines(show) {
      this.showFieldLines = show;
      this.fieldGroup.visible = show && this.state.B > 0.01;
    }

    setCameraPreset(preset, instant = false) {
      const presets = {
        overview: { pos: new THREE.Vector3(2.85, 2.35, 3.65), target: new THREE.Vector3(0.05, 1.12, 0.0) },
        magnet: { pos: new THREE.Vector3(-0.65, 1.65, 1.55), target: new THREE.Vector3(-1.45, 1.22, 0.0) },
        optics: { pos: new THREE.Vector3(0.35, 1.62, 1.65), target: new THREE.Vector3(0.25, 1.22, 0.0) },
        screen: { pos: new THREE.Vector3(1.15, 1.55, 0.65), target: new THREE.Vector3(1.65, 1.34, -0.46) },
        longitudinal: { pos: new THREE.Vector3(-1.45, 1.48, 1.45), target: new THREE.Vector3(-1.45, 1.24, 0.0) }
      };
      const cfg = presets[preset] || presets.overview;
      if (instant) {
        this.camera.position.copy(cfg.pos);
        this.controls.target.copy(cfg.target);
        this.controls.update();
        return;
      }
      this.cameraAnim = {
        startPos: this.camera.position.clone(),
        endPos: cfg.pos,
        startTarget: this.controls.target.clone(),
        endTarget: cfg.target,
        progress: 0
      };
    }

    updateState(newState, spectrum) {
      this.state = { ...this.state, ...newState, spectrum };
      const src = spectrum.source;

      // Lamp plasma & optical beam
      if (this.state.lampOn) {
        this.plasmaMat.color.set(src.colorHex);
        this.lampLight.color.set(src.colorHex);
        this.lampLight.intensity = 1.65;
        this.beamMat.color.set(src.colorHex);
        this.beamMat.opacity = this.state.polarizerEnabled ? 0.17 : 0.25;
        this.beamGroup.visible = true;
      } else {
        this.plasmaMat.color.setHex(0x334155);
        this.lampLight.intensity = 0;
        this.beamGroup.visible = false;
      }

      // Polarizer rotation
      const rad = (this.state.polarizerDeg * Math.PI) / 180;
      this.polarizerDiscGroup.rotation.x = this.state.polarizerEnabled ? rad : 0;

      // Power supply knob rotation
      this.psuKnob.rotation.z = -(this.state.currentA / 5.0) * Math.PI * 1.4;

      // Magnetic field lines
      this.fieldGroup.visible = this.showFieldLines && this.state.B > 0.01;
      const alpha = Math.min(0.85, 0.15 + (this.state.B / 1.2) * 0.7);
      this.fieldMats.forEach((m) => {
        m.opacity = alpha;
      });

      this._redrawPsuTexture();
      this._redraw3dMonitorTexture(spectrum);
    }

    _redrawPsuTexture() {
      const ctx = this.psuCanvas.getContext('2d');
      ctx.fillStyle = '#09111e';
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = '#1e3a5f';
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, 248, 120);

      ctx.fillStyle = '#64748b';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('MAGNET PSU / TESLAMETER', 16, 26);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 30px monospace';
      ctx.fillText(`I = ${this.state.currentA.toFixed(2)} A`, 18, 68);

      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 28px monospace';
      ctx.fillText(`B = ${this.state.B.toFixed(3)} T`, 18, 108);

      this.psuTex.needsUpdate = true;
    }

    _redraw3dMonitorTexture(spectrum) {
      const ctx = this.monCanvas.getContext('2d');
      const W = 512;
      const H = 300;
      ctx.fillStyle = '#060c17';
      ctx.fillRect(0, 0, W, H);

      // Header
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, 38);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 15px Segoe UI, sans-serif';
      ctx.fillText(`AUTO SPECTRA: ${spectrum.source.shortName}`, 14, 24);
      ctx.fillStyle = '#22c55e';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(`B=${spectrum.B.toFixed(3)}T  Peaks:${spectrum.detectedPeaks.length}`, 335, 24);

      // Spectral Strip
      ctx.fillStyle = '#020617';
      ctx.fillRect(16, 48, W - 32, 52);
      if (spectrum.lampOn) {
        const [r, g, b] = spectrum.source.rgb;
        for (let i = 0; i < spectrum.xCm.length; i++) {
          const val = spectrum.yIntensity[i];
          if (val < 0.02) continue;
          const x = 16 + (i / (spectrum.xCm.length - 1)) * (W - 32);
          ctx.fillStyle = `rgba(${r},${g},${b},${Math.min(1, val * 1.15)})`;
          ctx.fillRect(x, 50, 2, 48);
        }
      }

      // Curve
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.strokeRect(16, 112, W - 32, 145);

      if (spectrum.lampOn) {
        ctx.strokeStyle = spectrum.source.colorHex;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let i = 0; i < spectrum.xCm.length; i++) {
          const x = 16 + (i / (spectrum.xCm.length - 1)) * (W - 32);
          const y = 252 - spectrum.yIntensity[i] * 130;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      ctx.fillStyle = '#94a3b8';
      ctx.font = '13px monospace';
      ctx.fillText(`Max Δν̃: ${spectrum.maxAbsShiftCm.toFixed(3)} cm⁻¹  |  Max Δλ: ${spectrum.maxAbsShiftPm.toFixed(2)} pm`, 16, 282);

      this.monTex.needsUpdate = true;
    }

    _animate() {
      this._rafId = requestAnimationFrame(() => this._animate());
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const t = this.clock.elapsedTime;

      // Smooth camera transition
      if (this.cameraAnim) {
        this.cameraAnim.progress = Math.min(1, this.cameraAnim.progress + dt * 2.2);
        const ease = 1 - Math.pow(1 - this.cameraAnim.progress, 3);
        this.camera.position.lerpVectors(this.cameraAnim.startPos, this.cameraAnim.endPos, ease);
        this.controls.target.lerpVectors(this.cameraAnim.startTarget, this.cameraAnim.endTarget, ease);
        if (this.cameraAnim.progress >= 1) this.cameraAnim = null;
      }

      // Subtle pulse on magnetic field lines
      if (this.fieldGroup.visible) {
        const pulse = 0.85 + 0.15 * Math.sin(t * 4.5);
        const baseAlpha = Math.min(0.85, 0.15 + (this.state.B / 1.2) * 0.7);
        this.fieldMats.forEach((m) => {
          m.opacity = baseAlpha * pulse;
        });
      }

      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    }

    dispose() {
      cancelAnimationFrame(this._rafId);
      window.removeEventListener('resize', this._onResize);
      this.renderer.dispose();
    }
  }

  global.ZeemanLab3D = ZeemanLab3D;
})(window);
