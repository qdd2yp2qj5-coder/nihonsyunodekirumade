/* =========================
   Rice Shower Demo (Refactor v2)
   - 追加しやすいように、設定/初期化/モジュールを分離
========================= */
(() => {
  // ---- Guard
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  // ---- DOM
  const $phone   = document.querySelector(".phone");
  const $shower  = document.querySelector("#shower");
  const $machine = document.querySelector("#machine");
  const $text    = document.querySelector("#seimaitx");
  const $photo   = document.querySelector("#machinePhoto"); // 存在しない場合もある

  if (!$phone || !$shower || !$machine || !$text) return;

  // -------------------------
  // Config（まずここだけ触ればOK）
  // -------------------------
  const CONFIG = {
    shower: {
      grainCount: 1000,
      lanes: 10,
      sourceWidthRatio: 1.0,  // 1 = 全幅 / 0.4 = 落ち口を狭める
      grainWidthPx: 12,
      speed: 2,               // timeScale

      endYMultiplier: 4, //新しく入れたやつ

      xJitterLane: 0.55,      // レーン内の散り
      xScatter: 180,          // 落下中の横ブレ
      yStartPadMin: 30,
      yStartPadMax: 140,
      yEndPadMin: 80,
      yEndPadMax: 260,
      durMin: 1.6,
      durMax: 4.2,
      delayMin: 0,
      delayMax: 1.8,
      rotStartMin: -180,
      rotStartMax: 180,
      rotDeltaMin: -720,
      rotDeltaMax: 720,
      scaleMin: 0.6,
      scaleMax: 1.2,
      opacityMin: 0.6,
      opacityMax: 1.0,
    },

    machine: {
      trigger: "#machineTrigger",
      start: "top 15%",
      fadeDuration: 0.2,
      textIn: {
        fromX: -220,
        duration: 1.0,
        ease: "power3.out",
        delayAfterMachine: 0.1,
      },
      photoIn: {              // 使うならCSSと合わせて調整
        enabled: false,
        fromX: 140,
        duration: 1.0,
        ease: "power3.out",
        delay: 0.15,
      },
    },
  };

  // -------------------------
  // Helpers
  // -------------------------
  const rand = gsap.utils.random;

  const yFromViewportTop = () => {
    const rect = $shower.getBoundingClientRect();
    // 画面上端を #shower 座標にすると -rect.top
    return -rect.top - rand(CONFIG.shower.yStartPadMin, CONFIG.shower.yStartPadMax);
  };

  // -------------------------
  // Rice shower module
  // -------------------------
  const showerTweens = [];

  const clearShower = () => {
    showerTweens.forEach(t => t && t.kill());
    showerTweens.length = 0;
    $shower.innerHTML = "";
  };

  const setShowerSpeed = (mult = 1) => {
    showerTweens.forEach(t => t && t.timeScale(mult));
  };

  const buildRiceShower = () => {
    clearShower();

    const w = window.innerWidth;
    const h = window.innerHeight;

    const sourceW = w * CONFIG.shower.sourceWidthRatio;
    const sourceL = (w - sourceW) / 2;
    const laneW = sourceW / CONFIG.shower.lanes;

    const frag = document.createDocumentFragment();

    for (let i = 0; i < CONFIG.shower.grainCount; i++) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.classList.add("riceGrain");
      svg.setAttribute("viewBox", "0 0 33.38 49.5");
      svg.innerHTML = '<use href="#riceSymbol"></use>';
      svg.style.width = CONFIG.shower.grainWidthPx + "px";
      frag.appendChild(svg);

      const lane = i % CONFIG.shower.lanes;

      const xFrom = () => {
        const base = sourceL + (lane + 0.5) * laneW;
        const jitter = rand(-laneW * CONFIG.shower.xJitterLane, laneW * CONFIG.shower.xJitterLane);
        return base + jitter;
      };

      const tween = gsap.fromTo(
        svg,
        {
          x: xFrom,
          y: yFromViewportTop,
          rotation: () => rand(CONFIG.shower.rotStartMin, CONFIG.shower.rotStartMax),
          scale: () => rand(CONFIG.shower.scaleMin, CONFIG.shower.scaleMax),
          opacity: () => rand(CONFIG.shower.opacityMin, CONFIG.shower.opacityMax),
        },
        {
          y: () => h * CONFIG.shower.endYMultiplier + rand(CONFIG.shower.yEndPadMin, CONFIG.shower.yEndPadMax),
          x: () => xFrom() + rand(-CONFIG.shower.xScatter, CONFIG.shower.xScatter),
          rotation: () => `+=${rand(CONFIG.shower.rotDeltaMin, CONFIG.shower.rotDeltaMax)}`,
          duration: () => rand(CONFIG.shower.durMin, CONFIG.shower.durMax),
          ease: "none",
          delay: () => rand(CONFIG.shower.delayMin, CONFIG.shower.delayMax),
          repeat: -1,
          repeatRefresh: true,
        }
      );

      showerTweens.push(tween);
    }

    $shower.appendChild(frag);
    setShowerSpeed(CONFIG.shower.speed);
  };

  // 初期化
  buildRiceShower();

  // resizeは負荷が高いので軽いdebounce
  let resizeTimer = null;
  window.addEventListener(
    "resize",
    () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(buildRiceShower, 120);
    },
    { passive: true }
  );

  // -------------------------
  // Machine animation module
  // -------------------------
  gsap.set([$machine, $text], { autoAlpha: 0 });
  if ($photo) gsap.set($photo, { autoAlpha: 0 });

  const machineTL = gsap.timeline({ paused: true });

  // 1) machine 表示
  machineTL.to($machine, { autoAlpha: 1, duration: CONFIG.machine.fadeDuration, overwrite: true });

  // 2) テキストをスライドイン
  machineTL.fromTo(
    $text,
    { x: CONFIG.machine.textIn.fromX, autoAlpha: 0 },
    { x: 0, autoAlpha: 1, duration: CONFIG.machine.textIn.duration, ease: CONFIG.machine.textIn.ease, overwrite: true },
    `+=${CONFIG.machine.textIn.delayAfterMachine}`
  );

  // 3) （任意）写真も出す
  if ($photo && CONFIG.machine.photoIn.enabled) {
    machineTL.fromTo(
      $photo,
      { x: CONFIG.machine.photoIn.fromX, autoAlpha: 0 },
      { x: 0, autoAlpha: 1, duration: CONFIG.machine.photoIn.duration, ease: CONFIG.machine.photoIn.ease, overwrite: true },
      `+=${CONFIG.machine.photoIn.delay}`
    );
  }

  ScrollTrigger.create({
    trigger: CONFIG.machine.trigger,
    start: CONFIG.machine.start,
    onEnter: () => machineTL.play(),
    onEnterBack: () => machineTL.play(),
    onLeaveBack: () => machineTL.reverse(),
    // markers: true,
  });
})();

gsap.set("#shower", { autoAlpha: 0 }); // 最初は米を見せない

// 1枚目：固定しながらフェードアウト → 2枚目へ
gsap.timeline({
  scrollTrigger: {
    trigger: "#hero1",
    start: "top top",
    end: "+=900",   // ← 1枚目を固定しながら変化させるスクロール量
    pin: true,
    scrub: true,
    anticipatePin: 1,
  }
})
.to("#hero1", { autoAlpha: 0 }, 0);

// 2枚目：固定しながらフェードアウト → 米シャワー登場
gsap.timeline({
  scrollTrigger: {
    trigger: "#hero2",
    start: "top top",
    end: "+=900",   // ← 2枚目のスクロール量
    pin: true,
    scrub: true,
    anticipatePin: 1,
  }
})
.to("#hero2", { autoAlpha: 0 }, 0)
.to("#shower", { autoAlpha: 1 }, 0);