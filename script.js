const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// 1. Opening Slate Curtain with Seamless Flowing Overlap into Hero
const introCurtain = document.getElementById("introCurtain");
const heroSection = document.getElementById("page-0");

const finishIntro = () => {
  introCurtain?.classList.add("is-done");
  document.body.classList.remove("is-loading");
  setTimeout(() => {
    heroSection?.classList.add("is-inview");
    heroSection?.querySelectorAll(".reveal-up, .reveal-curtain").forEach((el) => {
      el.classList.add("is-inview");
    });
  }, 220);
};

if (reducedMotion) {
  finishIntro();
} else {
  const launch = () => setTimeout(finishIntro, 2250);
  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", launch);
  } else {
    launch();
  }
}

// 2. Intersection Observer for Editorial Line Reveals, Curtains, & Animated Stat Counters
const animateCount = (el) => {
  const target = Number(el.dataset.countTo || 0);
  const suffix = el.dataset.countSuffix || "";
  if (!target || el.dataset.counted) return;
  el.dataset.counted = "1";
  const start = performance.now();
  const duration = 900;
  const tick = (now) => {
    const p = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = `${Math.round(target * eased)}${suffix}`;
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-inview");
      entry.target.querySelectorAll("[data-count-to]").forEach(animateCount);
    });
  },
  { threshold: 0.14, rootMargin: "0px 0px -36px 0px" }
);

document
  .querySelectorAll("[data-scene-section], .reveal-up, .reveal-curtain")
  .forEach((el) => revealObserver.observe(el));

// 3. Liquid Inertia Scroll Engine + 60/120fps Damped Parallax, HUD Timecode & Progress
const hud = document.getElementById("cinemaHud");
const hudTimecode = document.getElementById("hudTimecode");
const hudProgress = document.getElementById("hudProgress");
const hudPills = [...document.querySelectorAll(".hud-pill")];
const sections = [...document.querySelectorAll("[data-scene-section]")];
const darkSection = document.querySelector("[data-dark-surface]");
const parallaxNodes = [...document.querySelectorAll("[data-parallax]")];
const theaterModal = document.getElementById("theaterModal");

const formatTimecode = (ratio) => {
  const totalFrames = Math.round(Math.max(0, Math.min(1, ratio)) * 60 * 24);
  const ff = totalFrames % 24;
  const totalSec = Math.floor(totalFrames / 24);
  const ss = totalSec % 60;
  const mm = Math.floor(totalSec / 60);
  const pad = (n) => String(n).padStart(2, "0");
  return `00:${pad(mm)}:${pad(ss)}:${pad(ff)}`;
};

const finePointer = window.matchMedia("(pointer: fine)").matches;
let wheelTarget = window.scrollY;
let wheelCurrent = window.scrollY;
let wheelDriving = false;

const getMaxScroll = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

if (!reducedMotion && finePointer) {
  window.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || theaterModal?.classList.contains("is-open")) return;
      e.preventDefault();
      if (!wheelDriving) {
        wheelTarget = window.scrollY;
        wheelCurrent = window.scrollY;
      }
      wheelDriving = true;
      wheelTarget = Math.max(0, Math.min(getMaxScroll(), wheelTarget + e.deltaY * 0.92));
    },
    { passive: false }
  );

  // Smoothly glide anchor links through the same inertia engine
  document.querySelectorAll('a[href^="#page-"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      const id = link.getAttribute("href")?.slice(1);
      const targetEl = id ? document.getElementById(id) : null;
      if (!targetEl) return;
      e.preventDefault();
      wheelTarget = Math.max(0, Math.min(getMaxScroll(), targetEl.offsetTop));
      wheelDriving = true;
    });
  });

  window.addEventListener(
    "scroll",
    () => {
      if (!wheelDriving) {
        wheelTarget = window.scrollY;
        wheelCurrent = window.scrollY;
      }
    },
    { passive: true }
  );
}

let smoothScroll = window.scrollY;

function renderScrollLoop() {
  if (!reducedMotion && finePointer && wheelDriving) {
    const diff = wheelTarget - wheelCurrent;
    wheelCurrent += diff * 0.085;
    window.scrollTo({ top: wheelCurrent, behavior: "instant" });
    if (Math.abs(diff) < 0.35) {
      wheelCurrent = wheelTarget;
      window.scrollTo({ top: wheelTarget, behavior: "instant" });
      wheelDriving = false;
    }
  }

  const currentY = window.scrollY;
  smoothScroll += (currentY - smoothScroll) * (reducedMotion ? 1 : 0.1);
  const maxScroll = Math.max(1, getMaxScroll());
  const ratio = Math.max(0, Math.min(1, smoothScroll / maxScroll));

  if (hudProgress) hudProgress.style.transform = `scaleX(${ratio.toFixed(4)})`;
  if (hudTimecode) hudTimecode.textContent = formatTimecode(ratio);

  const probeY = currentY + window.innerHeight * 0.42;
  let activeId = "0";
  for (const sec of sections) {
    if (probeY >= sec.offsetTop) activeId = sec.dataset.sceneSection || "0";
  }
  hudPills.forEach((pill) => {
    pill.classList.toggle("is-active", pill.dataset.scene === activeId);
  });

  if (hud && darkSection) {
    const rect = darkSection.getBoundingClientRect();
    const hudRect = hud.getBoundingClientRect();
    const hudCenter = hudRect.top + hudRect.height / 2;
    hud.classList.toggle("is-dark", hudCenter >= rect.top && hudCenter <= rect.bottom);
  }

  if (!reducedMotion && window.innerWidth > 900) {
    const vh = window.innerHeight;
    for (const node of parallaxNodes) {
      const range = Number(node.dataset.parallax || 0);
      const rect = node.getBoundingClientRect();
      const centerRatio = (rect.top + rect.height / 2 - vh / 2) / vh;
      const yOffset = centerRatio * range;
      node.style.transform = `translate3d(0, ${yOffset.toFixed(2)}px, 0)`;
    }
  }

  requestAnimationFrame(renderScrollLoop);
}
requestAnimationFrame(renderScrollLoop);

// 4. GPU-Only Custom Viewfinder Cursor (translate3d) & Dark Surface Spotlight
const cursor = document.getElementById("customCursor");
const cursorLabel = cursor?.querySelector(".cursor-label");
const darkSpotlight = document.getElementById("darkSpotlight");

if (!reducedMotion && window.matchMedia("(pointer: fine)").matches) {
  let mx = window.innerWidth / 2;
  let my = window.innerHeight / 2;
  let cx = mx;
  let cy = my;

  window.addEventListener(
    "mousemove",
    (e) => {
      mx = e.clientX;
      my = e.clientY;
      cursor?.classList.add("is-visible");

      const target = e.target;
      const isDark = !!target?.closest?.("[data-dark-surface], .theater-modal.is-open");
      cursor?.classList.toggle("is-dark", isDark);

      const labeled = target?.closest?.("[data-cursor]");
      if (labeled) {
        cursor?.classList.add("is-labeled");
        if (cursorLabel) cursorLabel.textContent = labeled.dataset.cursor || "view";
      } else {
        cursor?.classList.remove("is-labeled");
      }

      const isInteractive = !!target?.closest?.("a, button");
      cursor?.classList.toggle("is-link", isInteractive && !labeled);

      if (darkSpotlight && darkSection) {
        const rect = darkSection.getBoundingClientRect();
        if (e.clientY >= rect.top && e.clientY <= rect.bottom) {
          darkSpotlight.style.setProperty("--sx", `${e.clientX - rect.left}px`);
          darkSpotlight.style.setProperty("--sy", `${e.clientY - rect.top}px`);
        }
      }
    },
    { passive: true }
  );

  document.addEventListener("mouseleave", () => cursor?.classList.remove("is-visible"));

  const animateCursor = () => {
    cx += (mx - cx) * 0.22;
    cy += (my - cy) * 0.22;
    if (cursor) {
      cursor.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
    requestAnimationFrame(animateCursor);
  };
  requestAnimationFrame(animateCursor);
}

// 5. Magnetic CTAs & Subtle 3D Perspective Tilt on Film Cards
document.querySelectorAll(".magnetic").forEach((el) => {
  el.addEventListener("mousemove", (e) => {
    if (reducedMotion) return;
    const r = el.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) * 0.18;
    const dy = (e.clientY - (r.top + r.height / 2)) * 0.24;
    el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  });
  el.addEventListener("mouseleave", () => {
    el.style.transform = "";
  });
});

document.querySelectorAll(".tilt-card").forEach((card) => {
  let targetScale = 1, currentScale = 1;
  let targetY = 0, currentY = 0;
  let targetRx = 0, currentRx = 0;
  let targetRy = 0, currentRy = 0;
  let hovering = false;
  let rafId = null;

  const tickTilt = () => {
    currentScale += (targetScale - currentScale) * 0.11;
    currentY += (targetY - currentY) * 0.11;
    currentRx += (targetRx - currentRx) * 0.12;
    currentRy += (targetRy - currentRy) * 0.12;

    card.style.transform = `perspective(1100px) translate3d(0, ${currentY.toFixed(2)}px, 0) rotateX(${currentRx.toFixed(2)}deg) rotateY(${currentRy.toFixed(2)}deg) scale3d(${currentScale.toFixed(4)}, ${currentScale.toFixed(4)}, 1)`;

    const settled =
      !hovering &&
      Math.abs(targetScale - currentScale) < 0.0005 &&
      Math.abs(targetY - currentY) < 0.05 &&
      Math.abs(targetRx - currentRx) < 0.02 &&
      Math.abs(targetRy - currentRy) < 0.02;

    if (settled) {
      card.style.transform = "";
      rafId = null;
      return;
    }
    rafId = requestAnimationFrame(tickTilt);
  };

  const ensureLoop = () => {
    if (!rafId) rafId = requestAnimationFrame(tickTilt);
  };

  card.addEventListener("mouseenter", () => {
    if (reducedMotion || window.innerWidth <= 900) return;
    hovering = true;
    targetScale = 1.09;
    targetY = -12;
    ensureLoop();
  });

  card.addEventListener("mousemove", (e) => {
    if (reducedMotion || window.innerWidth <= 900) return;
    const r = card.getBoundingClientRect();
    targetRx = ((e.clientY - r.top) / r.height - 0.5) * -6.5;
    targetRy = ((e.clientX - r.left) / r.width - 0.5) * 6.5;
    ensureLoop();
  });

  card.addEventListener("mouseleave", () => {
    hovering = false;
    targetScale = 1;
    targetY = 0;
    targetRx = 0;
    targetRy = 0;
    ensureLoop();
  });
});

// 6. Interactive Circular Video Players (Hover Popup + Play, Click for Theater View)
const players = [...document.querySelectorAll("[data-video-player]")];

function pauseOthers(activeVideo) {
  players.forEach((shell) => {
    const vid = shell.querySelector("video");
    if (vid && vid !== activeVideo && !vid.paused) {
      vid.pause();
    }
  });
}

players.forEach((shell, index) => {
  const video = shell.querySelector("video");
  if (!video) return;

  shell.addEventListener("mouseenter", () => {
    shell.classList.add("is-hover-active");
    pauseOthers(video);
    video.muted = true;
    video.loop = true;
    video.play().catch(() => {});
  });

  shell.addEventListener("mouseleave", () => {
    shell.classList.remove("is-hover-active");
    video.loop = false;
    video.pause();
    video.currentTime = 0;
    video.load();
  });

  shell.addEventListener("click", () => {
    openTheater(index);
  });

  shell.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openTheater(index);
    }
  });
});

// 7. Cinema Theater Modal (with Spacebar Play/Pause + Arrow Navigation)
const theaterVideo = document.getElementById("theaterVideo");
const theaterTitle = document.getElementById("theaterTitle");
const theaterClose = document.getElementById("theaterClose");
const theaterPrev = document.getElementById("theaterPrev");
const theaterNext = document.getElementById("theaterNext");
const theaterBackdrop = document.getElementById("theaterBackdrop");

let currentReelIndex = 0;

function openTheater(idx) {
  if (!theaterModal || !theaterVideo) return;
  currentReelIndex = (idx + players.length) % players.length;
  const shell = players[currentReelIndex];
  pauseOthers(null);

  theaterTitle.textContent = shell.dataset.filmTitle || "SHORT FILM";
  theaterVideo.src = shell.dataset.filmSrc || "";
  theaterVideo.poster = shell.dataset.filmPoster || "";
  theaterModal.classList.add("is-open");
  theaterModal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  theaterVideo.play().catch(() => {});
}

function closeTheater() {
  if (!theaterModal || !theaterVideo) return;
  theaterVideo.pause();
  theaterVideo.removeAttribute("src");
  theaterModal.classList.remove("is-open");
  theaterModal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

theaterClose?.addEventListener("click", closeTheater);
theaterBackdrop?.addEventListener("click", closeTheater);
theaterPrev?.addEventListener("click", () => openTheater(currentReelIndex - 1));
theaterNext?.addEventListener("click", () => openTheater(currentReelIndex + 1));

window.addEventListener("keydown", (e) => {
  if (!theaterModal?.classList.contains("is-open")) return;
  if (e.key === "Escape") closeTheater();
  if (e.key === "ArrowLeft") openTheater(currentReelIndex - 1);
  if (e.key === "ArrowRight") openTheater(currentReelIndex + 1);
  if (e.key === " ") {
    e.preventDefault();
    if (theaterVideo.paused) theaterVideo.play();
    else theaterVideo.pause();
  }
});

// 8. Copy Email Feedback
const copyBtn = document.getElementById("copyEmailBtn");
copyBtn?.addEventListener("click", async () => {
  const email = copyBtn.dataset.copy || "";
  try {
    await navigator.clipboard.writeText(email);
    copyBtn.textContent = "Copied ✓";
    copyBtn.classList.add("is-copied");
    setTimeout(() => {
      copyBtn.textContent = "Copy";
      copyBtn.classList.remove("is-copied");
    }, 2000);
  } catch {
    copyBtn.textContent = email;
  }
});
