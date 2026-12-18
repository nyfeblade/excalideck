(() => {
  // 1. Light / Dark theme toggle
  const toggleBtn = document.getElementById("theme-toggle");
  const syncThemeBtn = () => {
    const isDark = document.documentElement.classList.contains("dark");
    if (toggleBtn) {
      toggleBtn.textContent = isDark ? "☀" : "☾";
    }
  };
  syncThemeBtn();
  toggleBtn?.addEventListener("click", () => {
    const nextDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      localStorage.setItem("excalideck-site-theme", nextDark ? "dark" : "light");
    } catch {}
    syncThemeBtn();
  });

  // 2. Interactive Automatica Animation Weight Playground
  const statusEl = document.getElementById("demo-status");
  const replayBtn = document.getElementById("demo-replay");
  const weightBtns = Array.from(document.querySelectorAll("[data-weight]"));

  const ids = ["d-title", "d-rule", "d-n1", "d-a1", "d-n2", "d-a2", "d-n3", "d-note"];
  const els = Object.fromEntries(ids.map((id) => [id, document.getElementById(id)]));

  let currentWeight = "balanced";
  let timers = [];

  const clearTimers = () => {
    for (const t of timers) {
      window.clearTimeout(t);
    }
    timers = [];
  };

  const resetSvg = () => {
    for (const id of ids) {
      const el = els[id];
      if (!el) continue;
      el.classList.remove("demo-pop-in", "demo-slide-up", "demo-draw-in");
      el.style.animationDelay = "";
      el.style.strokeDashoffset = "";
      el.style.opacity = "";
      // Force reflow so re-adding animation class always replays cleanly
      void el.getBoundingClientRect();
    }
  };

  const playWeight = (weight) => {
    currentWeight = weight;
    clearTimers();
    resetSvg();

    const trigger = (id, cls, delayMs) => {
      const t = window.setTimeout(() => {
        const el = els[id];
        if (!el) return;
        if (cls === "demo-pop-in" && el.classList.contains("demo-arrow")) {
          // For Whole Pop & Grouped Light, arrows pop in cleanly WITHOUT drawing stroke-by-stroke!
          el.style.strokeDashoffset = "0";
        }
        el.classList.add(cls);
      }, delayMs);
      timers.push(t);
    };

    if (weight === "minimal") {
      if (statusEl) {
        statusEl.textContent =
          "⚡ Whole Pop — Entire diagram pops in together on slide entry (0 redraws, 0 extra clicks)";
      }
      trigger("d-title", "demo-slide-up", 20);
      trigger("d-rule", "demo-pop-in", 20);
      // Whole diagram pops in all at once!
      ["d-n1", "d-a1", "d-n2", "d-a2", "d-n3", "d-note"].forEach((id) =>
        trigger(id, "demo-pop-in", 120),
      );
    } else if (weight === "light") {
      if (statusEl) {
        statusEl.textContent =
          "◐ Grouped Light — Title enters first, then the entire connected diagram pops in as ONE unit!";
      }
      trigger("d-title", "demo-slide-up", 20);
      trigger("d-rule", "demo-pop-in", 40);
      // Beat 1: whole connected architecture diagram pops in together!
      ["d-n1", "d-a1", "d-n2", "d-a2", "d-n3"].forEach((id) =>
        trigger(id, "demo-pop-in", 460),
      );
      // Beat 2: footer callout pill
      trigger("d-note", "demo-pop-in", 980);
    } else if (weight === "balanced") {
      if (statusEl) {
        statusEl.textContent =
          "✦ Balanced — Arrows sketch tail-to-tip while nodes land in tight logical beats";
      }
      trigger("d-title", "demo-slide-up", 20);
      trigger("d-rule", "demo-draw-in", 120);
      trigger("d-n1", "demo-pop-in", 240);
      trigger("d-a1", "demo-draw-in", 520);
      trigger("d-n2", "demo-pop-in", 720);
      trigger("d-a2", "demo-draw-in", 1020);
      trigger("d-n3", "demo-pop-in", 1220);
      trigger("d-note", "demo-slide-up", 1500);
    } else {
      if (statusEl) {
        statusEl.textContent =
          "🎬 Full Sketch — Dramatic graph-wave choreography with progressive ink draw-on";
      }
      trigger("d-title", "demo-slide-up", 20);
      trigger("d-rule", "demo-draw-in", 220);
      trigger("d-n1", "demo-pop-in", 560);
      trigger("d-a1", "demo-draw-in", 940);
      trigger("d-n2", "demo-pop-in", 1360);
      trigger("d-a2", "demo-draw-in", 1740);
      trigger("d-n3", "demo-pop-in", 2160);
      trigger("d-note", "demo-pop-in", 2580);
    }
  };

  weightBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      weightBtns.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      playWeight(btn.getAttribute("data-weight") || "balanced");
    });
  });

  replayBtn?.addEventListener("click", () => playWeight(currentWeight));

  // Auto-play initial balanced preview once page loads
  playWeight("balanced");

  // 3. Copy-to-clipboard code blocks
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const code = btn.parentElement?.querySelector("code")?.textContent ?? "";
      try {
        await navigator.clipboard.writeText(code.trim());
        btn.textContent = "Copied!";
        setTimeout(() => {
          btn.textContent = "Copy";
        }, 1600);
      } catch {
        btn.textContent = "Failed";
      }
    });
  });

  // 4. Screenshot Lightbox
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");

  document.querySelectorAll("[data-lightbox]").forEach((img) => {
    img.addEventListener("click", () => {
      if (!lightbox || !lightboxImg) return;
      lightboxImg.src = img.getAttribute("src") || "";
      lightboxImg.alt = img.getAttribute("alt") || "";
      lightbox.classList.add("is-open");
    });
  });

  lightbox?.addEventListener("click", () => {
    lightbox.classList.remove("is-open");
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      lightbox?.classList.remove("is-open");
    }
  });
})();
