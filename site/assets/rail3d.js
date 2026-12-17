/* ONE OF A KIND: a round 3D clothes rack (three.js). Drag to spin. Loads only when it is on screen. */
(() => {
  const spots = [...document.querySelectorAll("[data-rail3d]")];
  if (!spots.length) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let lib;

  /* flat outlines of garments, about 1 wide and 1.4 tall, hanging from y = 0 */
  const CUTS = {
    tee: [[-.16, 0], [-.55, -.16], [-.45, -.45], [-.3, -.38], [-.3, -1.05], [.3, -1.05], [.3, -.38], [.45, -.45], [.55, -.16], [.16, 0], [0, -.1]],
    dress: [[-.18, 0], [-.3, -.12], [-.18, -.55], [-.52, -1.45], [.52, -1.45], [.18, -.55], [.3, -.12], [.18, 0], [0, -.14]],
    coat: [[-.18, 0], [-.45, -.12], [-.58, -.95], [-.42, -.98], [-.33, -.42], [-.36, -1.4], [.36, -1.4], [.33, -.42], [.42, -.98], [.58, -.95], [.45, -.12], [.18, 0], [0, -.3]],
    jeans: [[-.3, -.08], [-.36, -1.45], [-.1, -1.45], [0, -.55], [.1, -1.45], [.36, -1.45], [.3, -.08]],
    skirt: [[-.22, -.1], [-.46, -1.05], [.46, -1.05], [.22, -.1]]
  };
  const RACK = [["coat", 0x8e2814], ["tee", 0xf4d35e], ["dress", 0xc73a1f], ["jeans", 0x3d5a80], ["coat", 0x2f5d46], ["skirt", 0xe8c27a], ["tee", 0xede6d6], ["dress", 0x6b2d5c], ["jeans", 0x222831], ["tee", 0xd96c4f]];

  async function start(box) {
    const T = await (lib = lib || import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js"));
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    box.appendChild(renderer.domElement);
    const canvas = renderer.domElement;
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "display:block;width:100%;height:100%;cursor:grab;touch-action:pan-y";
    const scene = new T.Scene();
    const cam = new T.PerspectiveCamera(32, 1, .1, 50);
    cam.position.set(0, 1.15, 7.6);
    cam.lookAt(0, -.45, 0);
    scene.add(new T.HemisphereLight(0xfff6e6, 0x3a241c, 1.9));
    const sun = new T.DirectionalLight(0xffffff, 1.6);
    sun.position.set(3, 4, 5);
    scene.add(sun);

    const metal = new T.MeshStandardMaterial({ color: 0xe8c27a, metalness: .75, roughness: .3 });
    const rack = new T.Group();
    scene.add(rack);
    const ring = new T.Mesh(new T.TorusGeometry(1.75, .035, 12, 90), metal);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = .32;
    const pole = new T.Mesh(new T.CylinderGeometry(.045, .045, 2.55, 16), metal);
    pole.position.y = -.95;
    const foot = new T.Mesh(new T.CylinderGeometry(.62, .72, .08, 40), metal);
    foot.position.y = -2.25;
    rack.add(ring, pole, foot);
    for (let i = 0; i < 4; i++) {
      const arm = new T.Mesh(new T.CylinderGeometry(.018, .018, 1.75, 8), metal);
      arm.rotation.set(0, i * Math.PI / 2, Math.PI / 2, "YXZ");
      arm.position.set(Math.cos(i * Math.PI / 2) * .875, .32, -Math.sin(i * Math.PI / 2) * .875);
      rack.add(arm);
    }

    /* the little price tag that says there is only one */
    const paper = document.createElement("canvas");
    paper.width = 128; paper.height = 180;
    const g = paper.getContext("2d");
    g.fillStyle = "#FFFBF2"; g.fillRect(0, 0, 128, 180);
    g.fillStyle = "#C73A1F"; g.textAlign = "center";
    g.font = "800 62px system-ui"; g.fillText("1/1", 64, 112);
    g.fillStyle = "#16130F"; g.font = "700 20px system-ui"; g.fillText("ONLY ONE", 64, 150);
    g.beginPath(); g.arc(64, 26, 9, 0, 7); g.fill();
    const tagMat = new T.MeshBasicMaterial({ map: new T.CanvasTexture(paper), side: T.DoubleSide });
    tagMat.map.colorSpace = T.SRGBColorSpace;

    const hung = RACK.map(([cut, color], i) => {
      const a = i / RACK.length * Math.PI * 2;
      const hanger = new T.Group();
      hanger.position.set(Math.sin(a) * 1.75, .3, Math.cos(a) * 1.75);
      hanger.rotation.y = a;
      const shape = new T.Shape(CUTS[cut].map(p => new T.Vector2(p[0], p[1])));
      const cloth = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: .08, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 3 }),
        new T.MeshStandardMaterial({ color, roughness: .85 }));
      cloth.scale.setScalar(.92);
      cloth.position.set(0, -.26, -.04);
      const hook = new T.Mesh(new T.TorusGeometry(.075, .012, 8, 24, Math.PI * 1.5), metal);
      hook.position.y = .02;
      const shoulder = new T.Mesh(new T.CylinderGeometry(.014, .014, .5, 8), metal);
      shoulder.rotation.z = Math.PI / 2;
      shoulder.position.y = -.27;
      const neck = new T.Mesh(new T.CylinderGeometry(.012, .012, .24, 8), metal);
      neck.position.y = -.16;
      hanger.add(cloth, hook, neck, shoulder);
      if (i % 2 === 0) {
        const tag = new T.Mesh(new T.PlaneGeometry(.2, .28), tagMat);
        tag.position.set(.27, -.72, .13);
        tag.rotation.z = -.14;
        hanger.add(tag);
      }
      rack.add(hanger);
      return hanger;
    });

    const fit = () => {
      const w = box.clientWidth, h = box.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      cam.aspect = w / h;
      cam.position.z = 7.6 * Math.max(1, 1.05 / cam.aspect);
      cam.updateProjectionMatrix();
      renderer.render(scene, cam);
    };
    new ResizeObserver(fit).observe(box);

    let spin = still ? 0 : .0035, drag = null, seen = true, running = false, t = 0;
    canvas.addEventListener("pointerdown", e => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = "grabbing"; });
    canvas.addEventListener("pointermove", e => { if (drag === null) return; spin = (e.clientX - drag) * .006; rack.rotation.y += spin; drag = e.clientX; if (still) renderer.render(scene, cam); });
    const drop = () => { drag = null; canvas.style.cursor = "grab"; if (still) spin = 0; };
    canvas.addEventListener("pointerup", drop);
    canvas.addEventListener("pointercancel", drop);

    const frame = () => {
      if (!seen || document.hidden || still) { running = false; return; }
      t += .016;
      if (drag === null) { spin += (.0035 - spin) * .03; rack.rotation.y += spin; }
      hung.forEach((h, i) => { h.rotation.z = Math.sin(t * 1.4 + i) * .025 - spin * .8; });
      renderer.render(scene, cam);
      requestAnimationFrame(frame);
    };
    const wake = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
    new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) wake(); }).observe(box);
    document.addEventListener("visibilitychange", wake);
    fit();
    wake();
  }

  const wait = new IntersectionObserver(found => found.forEach(f => {
    if (!f.isIntersecting) return;
    wait.unobserve(f.target);
    /* no 3D on this device: take the empty box away and leave the page as it was */
    start(f.target).catch(() => (f.target.closest("[data-rail3d-section]") || f.target).remove());
  }), { rootMargin: "200px" });
  spots.forEach(s => wait.observe(s));
})();
