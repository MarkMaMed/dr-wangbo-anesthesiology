/* =========================================================================
   Dr. Bo Wang (王博) Personal Academic Homepage — Interactive Engine
   1. Live subtle physiological PQRST sinus-rhythm ECG canvas
   2. Day Clinic (Light) / Night Duty (Dark) Theme Switcher
   3. Bilingual 中文 / EN Switcher
   4. Subtle 3D tilt-on-hover portrait interaction
   5. Scroll-triggered reveals & mobile drawer
   ========================================================================= */

(function () {
  "use strict";

  // 1. Header scroll state
  const header = document.getElementById("siteHeader");
  window.addEventListener("scroll", () => {
    header.classList.toggle("scrolled", window.scrollY > 24);
  }, { passive: true });

  // 2. Mobile drawer
  const mobileBtn = document.getElementById("mobileMenuBtn");
  const drawer = document.getElementById("mobileDrawer");
  if (mobileBtn && drawer) {
    mobileBtn.addEventListener("click", () => {
      const open = drawer.classList.toggle("open");
      drawer.setAttribute("aria-hidden", String(!open));
    });
    drawer.querySelectorAll("a").forEach(a => {
      a.addEventListener("click", () => {
        drawer.classList.remove("open");
        drawer.setAttribute("aria-hidden", "true");
      });
    });
  }

  // 3. Theme Toggle (Light / Dark)
  const htmlEl = document.documentElement;
  const themeBtn = document.getElementById("themeToggle");
  const savedTheme = localStorage.getItem("wangbo_theme");
  if (savedTheme === "dark" || savedTheme === "light") {
    htmlEl.setAttribute("data-theme", savedTheme);
  }
  themeBtn?.addEventListener("click", () => {
    const next = htmlEl.getAttribute("data-theme") === "dark" ? "light" : "dark";
    htmlEl.setAttribute("data-theme", next);
    localStorage.setItem("wangbo_theme", next);
  });

  // 4. Bilingual Toggle (ZH / EN)
  const langBtn = document.getElementById("langToggle");
  function applyLang(lang) {
    htmlEl.setAttribute("data-lang", lang);
    htmlEl.setAttribute("lang", lang === "zh" ? "zh-CN" : "en");
    document.querySelectorAll("[data-zh][data-en]").forEach(el => {
      el.textContent = lang === "zh" ? el.getAttribute("data-zh") : el.getAttribute("data-en");
    });
    if (langBtn) {
      const spans = langBtn.querySelectorAll("span");
      if (spans.length >= 3) {
        spans[0].classList.toggle("pill-active", lang === "zh");
        spans[2].classList.toggle("pill-active", lang === "en");
      }
    }
    document.title = lang === "zh"
      ? "王博 | 北京大学医学部博士在读 · 北京大学国际医院麻醉科主治医师"
      : "Bo Wang, M.D. | Ph.D. Candidate, PKUHSC · Attending Anesthesiologist";
    localStorage.setItem("wangbo_lang", lang);
  }
  const savedLang = localStorage.getItem("wangbo_lang");
  if (savedLang === "en") applyLang("en");
  langBtn?.addEventListener("click", () => {
    applyLang(htmlEl.getAttribute("data-lang") === "zh" ? "en" : "zh");
  });

  // 5. Scroll-triggered reveals
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach(el => io.observe(el));

  // 6. Subtle 3D tilt-on-hover portrait
  const portraitCard = document.getElementById("portraitCard");
  if (portraitCard && window.matchMedia("(pointer: fine)").matches) {
    portraitCard.addEventListener("mousemove", (e) => {
      const rect = portraitCard.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      portraitCard.style.transform = `rotateY(${x * 6}deg) rotateX(${-y * 5}deg)`;
    });
    portraitCard.addEventListener("mouseleave", () => {
      portraitCard.style.transform = "rotateY(0deg) rotateX(0deg)";
    });
  }

  // 7. Interactive Physiological PQRST Sinus-Rhythm ECG Canvas
  const canvas = document.getElementById("ecgCanvas");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    let offset = 0;

    function resize() {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener("resize", resize);
    resize();

    // Realistic Gaussian sum PQRST morphology over t in [0, 1)
    function pqrst(t) {
      const g = (mu, sigma, amp) => amp * Math.exp(-Math.pow((t - mu) / sigma, 2) * 0.5);
      return (
        g(0.18, 0.025, 0.16)   // P wave
        + g(0.285, 0.011, -0.14) // Q dip
        + g(0.31, 0.012, 1.05)   // R spike
        + g(0.335, 0.013, -0.28) // S dip
        + g(0.51, 0.048, 0.28)   // T wave
      );
    }

    function render() {
      ctx.clearRect(0, 0, w, h);
      const dark = htmlEl.getAttribute("data-theme") === "dark";
      const baseColor = dark ? "rgba(212, 180, 122, 0.26)" : "rgba(140, 21, 21, 0.15)";
      const baseline2 = dark ? "rgba(91, 164, 207, 0.16)" : "rgba(181, 148, 91, 0.15)";

      const cycle = 280; // px per heartbeat
      const y1 = h * 0.64;
      const amp = Math.min(68, h * 0.095);

      // Lead II subtle waveform
      ctx.beginPath();
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 1.65;
      for (let x = 0; x <= w; x += 2) {
        const t = ((x + offset) % cycle) / cycle;
        const y = y1 - pqrst(t) * amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Secondary smooth arterial/pleth wave
      const y2 = h * 0.72;
      ctx.beginPath();
      ctx.strokeStyle = baseline2;
      ctx.lineWidth = 1.25;
      for (let x = 0; x <= w; x += 3) {
        const t = ((x + offset * 0.92 + 45) % cycle) / cycle;
        const pleth = 0.55 * Math.exp(-Math.pow((t - 0.36) / 0.075, 2) * 0.5)
                    + 0.24 * Math.exp(-Math.pow((t - 0.54) / 0.09, 2) * 0.5);
        const y = y2 - pleth * (amp * 0.52);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      offset += 1.15;
      requestAnimationFrame(render);
    }
    requestAnimationFrame(render);
  }
})();
