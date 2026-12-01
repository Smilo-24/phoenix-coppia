/**
 * scene3d.js — Motore 3D WebGL (Three.js) "Phoenix Rising" + Effetto 3D Tilt sulle Card
 *
 * Scena 3D leggera e fluidissima (60 FPS anche su mobile):
 * - Nucleo geometrico cristallino 3D che pulsa
 * - Due anelli orbitali intrecciati (Ambra/Corallo = Simone, Smeraldo/Oro = Angela)
 * - Sciame di particelle "braci che risorgono dalle ceneri" verso l'alto
 * - Reattivo al mouse, al tocco e allo scroll della pagina
 */

export async function initPhoenix3D(canvasEl) {
  if (!canvasEl) return { setMode: () => {}, pulse: () => {} };

  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  let THREE = null;

  try {
    THREE = await import("https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js");
  } catch (err) {
    console.warn("[PHOENIX 3D] Fallback 2D attivo (offline o CDN non raggiungibile):", err);
    return initCanvas2DFallback(canvasEl);
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvasEl,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance"
    });
  } catch (err) {
    console.warn("[PHOENIX 3D] WebGL non disponibile, attivo fallback 2D:", err);
    return initCanvas2DFallback(canvasEl);
  }

  const isMobile = window.innerWidth < 768;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0.2, isMobile ? 9.2 : 7.4);

  // Luci dinamiche
  const ambient = new THREE.AmbientLight(0xffffff, 0.7);
  scene.add(ambient);

  const lightEmber = new THREE.PointLight(0xff6b35, 22, 25);
  lightEmber.position.set(3.5, 3, 4);
  scene.add(lightEmber);

  const lightTeal = new THREE.PointLight(0x10b981, 14, 25);
  lightTeal.position.set(-4, -2.5, 3);
  scene.add(lightTeal);

  // Gruppo centrale scultoreo
  const coreGroup = new THREE.Group();
  coreGroup.position.set(isMobile ? 0 : 2.35, isMobile ? 0.65 : 0.1, 0);
  scene.add(coreGroup);

  // 1. Nucleo Icosaedro Cristallino
  const icoGeo = new THREE.IcosahedronGeometry(1.15, 1);
  const icoMat = new THREE.MeshStandardMaterial({
    color: 0xff7a2f,
    emissive: 0xd9480f,
    emissiveIntensity: 0.45,
    metalness: 0.65,
    roughness: 0.22,
    flatShading: true
  });
  const coreMesh = new THREE.Mesh(icoGeo, icoMat);
  coreGroup.add(coreMesh);

  // Wireframe dorato esterno del nucleo
  const wireGeo = new THREE.IcosahedronGeometry(1.42, 1);
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    wireframe: true,
    transparent: true,
    opacity: 0.28
  });
  const wireMesh = new THREE.Mesh(wireGeo, wireMat);
  coreGroup.add(wireMesh);

  // 2. Anello Orbitale 1 (Ambra/Corallo — Simone)
  const ring1Geo = new THREE.TorusGeometry(2.15, 0.032, 16, 100);
  const ring1Mat = new THREE.MeshStandardMaterial({
    color: 0xff6b35,
    emissive: 0xff6b35,
    emissiveIntensity: 0.9,
    metalness: 0.8,
    roughness: 0.2
  });
  const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
  ring1.rotation.x = Math.PI * 0.36;
  ring1.rotation.y = Math.PI * 0.18;
  coreGroup.add(ring1);

  // 3. Anello Orbitale 2 (Smeraldo/Acqua — Angela)
  const ring2Geo = new THREE.TorusGeometry(2.48, 0.026, 16, 100);
  const ring2Mat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.85,
    metalness: 0.8,
    roughness: 0.2
  });
  const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
  ring2.rotation.x = -Math.PI * 0.32;
  ring2.rotation.y = -Math.PI * 0.26;
  coreGroup.add(ring2);

  // Satellite 1 & Satellite 2 lungo le orbite
  const satGeo = new THREE.SphereGeometry(0.11, 16, 16);
  const sat1 = new THREE.Mesh(satGeo, new THREE.MeshBasicMaterial({ color: 0xfde047 }));
  const sat2 = new THREE.Mesh(satGeo, new THREE.MeshBasicMaterial({ color: 0x6ee7b7 }));
  ring1.add(sat1);
  ring2.add(sat2);
  sat1.position.set(2.15, 0, 0);
  sat2.position.set(-2.48, 0, 0);

  // 4. Sciame Particelle "Braci che Risorgono dalle Ceneri"
  const particleCount = isMobile ? 160 : 320;
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const speeds = new Float32Array(particleCount);

  const palette = [
    new THREE.Color(0xff6b35),
    new THREE.Color(0xf59e0b),
    new THREE.Color(0xfef08a),
    new THREE.Color(0x34d399)
  ];

  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 16;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 12;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1.5;
    speeds[i] = 0.004 + Math.random() * 0.012;

    const c = palette[i % palette.length];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  const pMat = new THREE.PointsMaterial({
    size: isMobile ? 0.085 : 0.068,
    vertexColors: true,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const embers = new THREE.Points(pGeo, pMat);
  scene.add(embers);

  // Interazione mouse + scroll
  let targetMouseX = 0;
  let targetMouseY = 0;
  let currentMouseX = 0;
  let currentMouseY = 0;
  let scrollNorm = 0;
  let pulseBoost = 0;
  let currentMode = "phoenix";

  window.addEventListener("pointermove", (e) => {
    targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  window.addEventListener("scroll", () => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollNorm = Math.min(1, window.scrollY / maxScroll);
  }, { passive: true });

  window.addEventListener("resize", () => {
    const mobileNow = window.innerWidth < 768;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.position.z = mobileNow ? 9.2 : 7.4;
    coreGroup.position.x = mobileNow ? 0 : 2.35;
    coreGroup.position.y = mobileNow ? 0.65 : 0.1;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    const speedFactor = currentMode === "survival" ? 0.45 : 1.0;

    currentMouseX += (targetMouseX - currentMouseX) * 0.05;
    currentMouseY += (targetMouseY - currentMouseY) * 0.05;
    pulseBoost *= 0.93;

    if (!reducedMotion) {
      const scalePulse = 1 + Math.sin(t * 2.1) * 0.04 + pulseBoost * 0.22;
      coreMesh.scale.setScalar(scalePulse);
      coreMesh.rotation.y = t * 0.35 * speedFactor + scrollNorm * 2.4;
      coreMesh.rotation.x = t * 0.2 * speedFactor;

      wireMesh.rotation.y = -t * 0.22 * speedFactor;
      wireMesh.rotation.z = t * 0.15 * speedFactor;

      ring1.rotation.z = t * 0.48 * speedFactor + scrollNorm * 1.8;
      ring2.rotation.z = -t * 0.38 * speedFactor - scrollNorm * 1.4;

      coreGroup.rotation.y = currentMouseX * 0.45;
      coreGroup.rotation.x = currentMouseY * 0.3;

      // Posizione fluida con lo scroll: scivola dolcemente sullo sfondo
      const basePosY = window.innerWidth < 768 ? 0.65 : 0.1;
      coreGroup.position.y = basePosY + Math.sin(t * 1.2) * 0.14 - scrollNorm * 1.6;
      camera.position.x = currentMouseX * 0.35;

      // Risalita delle braci
      const posAttr = pGeo.attributes.position;
      for (let i = 0; i < particleCount; i++) {
        let y = posAttr.getY(i) + speeds[i] * (1.2 + pulseBoost * 3) * speedFactor;
        let x = posAttr.getX(i) + Math.sin(t * 0.8 + i) * 0.002;
        if (y > 6.5) {
          y = -6.5;
          x = (Math.random() - 0.5) * 16;
        }
        posAttr.setY(i, y);
        posAttr.setX(i, x);
      }
      posAttr.needsUpdate = true;
    }

    renderer.render(scene, camera);
  }

  animate();

  return {
    setMode(mode) {
      currentMode = mode;
      if (mode === "survival") {
        icoMat.color.setHex(0x38bdf8);
        icoMat.emissive.setHex(0x0284c7);
        lightEmber.color.setHex(0x38bdf8);
      } else {
        icoMat.color.setHex(0xff7a2f);
        icoMat.emissive.setHex(0xd9480f);
        lightEmber.color.setHex(0xff6b35);
      }
    },
    pulse() {
      pulseBoost = 1.0;
    }
  };
}

/**
 * Fallback 2D Canvas con braci luminose fluide (zero dipendenze)
 */
function initCanvas2DFallback(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { setMode: () => {}, pulse: () => {} };

  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener("resize", resize);

  const dots = Array.from({ length: 75 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: 1.2 + Math.random() * 2.5,
    vy: 0.4 + Math.random() * 1.1,
    color: Math.random() > 0.25 ? "rgba(255,107,53,0.65)" : "rgba(52,211,153,0.55)"
  }));

  function loop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const d of dots) {
      d.y -= d.vy;
      if (d.y < -10) {
        d.y = canvas.height + 10;
        d.x = Math.random() * canvas.width;
      }
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = d.color;
      ctx.fill();
    }
    requestAnimationFrame(loop);
  }
  loop();
  return { setMode: () => {}, pulse: () => {} };
}

/**
 * Attiva effetto 3D Tilt + riflesso luce sulle card con classe `.tilt-card`
 */
export function bindTiltCards() {
  if (window.matchMedia?.("(pointer: coarse)")?.matches) return; // su touch lasciamo lo scroll super fluido

  document.querySelectorAll(".tilt-card").forEach((card) => {
    if (card.dataset.tiltBound === "1") return;
    card.dataset.tiltBound = "1";

    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      const rotateY = (x - 0.5) * 11;
      const rotateX = (0.5 - y) * 11;
      card.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-4px)`;
      card.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
      card.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
    });

    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
  });
}
