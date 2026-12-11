const navToggle = document.querySelector(".nav-toggle");
const navMenu = document.querySelector(".nav-menu");

// Cinematic page entrance: a short, subtle page-turn reveal on each load.
document.body.classList.add("page-entering");
window.setTimeout(() => document.body.classList.remove("page-entering"), 760);

if (navToggle && navMenu) {
  navToggle.addEventListener("click", () => {
    const isOpen = navToggle.getAttribute("aria-expanded") === "true";
    navToggle.setAttribute("aria-expanded", String(!isOpen));
    navMenu.classList.toggle("open", !isOpen);
  });

  navMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navToggle.setAttribute("aria-expanded", "false");
      navMenu.classList.remove("open");
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      navToggle.setAttribute("aria-expanded", "false");
      navMenu.classList.remove("open");
      navToggle.focus();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 680) {
      navToggle.setAttribute("aria-expanded", "false");
      navMenu.classList.remove("open");
    }
  });
}

const currentPage = document.body.dataset.page;
const currentLink = document.querySelector(`[data-nav="${currentPage}"]`);

if (currentLink) {
  currentLink.classList.add("active");
  currentLink.setAttribute("aria-current", "page");
}

const mapToggle = document.querySelector(".map-toggle");
const mapRoutes = document.querySelector(".map-routes");

if (mapToggle && mapRoutes) {
  mapToggle.addEventListener("click", () => {
    const isOpen = mapToggle.getAttribute("aria-expanded") === "true";
    mapToggle.setAttribute("aria-expanded", String(!isOpen));
    mapRoutes.classList.toggle("open", !isOpen);
  });

  const currentMapLink = mapRoutes.querySelector(`[data-map="${currentPage}"]`);
  if (currentMapLink) {
    currentMapLink.setAttribute("aria-current", "page");
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      mapToggle.setAttribute("aria-expanded", "false");
      mapRoutes.classList.remove("open");
    }
  });
}

const letterOverlay = document.querySelector("#letter-overlay");
const enterAcademy = document.querySelector("#enter-academy");

if (letterOverlay && enterAcademy) {
  const deliveredEnvelope = letterOverlay.querySelector("#delivered-envelope");
  if (deliveredEnvelope) {
    deliveredEnvelope.setAttribute("role", "button");
    deliveredEnvelope.setAttribute("tabindex", "0");
    deliveredEnvelope.setAttribute("aria-label", "Open the delivered acceptance letter");

    const unfoldLetter = () => {
      if (letterOverlay.classList.contains("letter-unfolded")) return;
      deliveredEnvelope.setAttribute("aria-hidden", "true");
      deliveredEnvelope.style.pointerEvents = "none";
      letterOverlay.classList.add("letter-unfolded");
      window.setTimeout(() => {
        const acceptanceLetter = letterOverlay.querySelector("#acceptance-letter");
        if (acceptanceLetter) acceptanceLetter.focus({ preventScroll: true });
      }, 900);
    };

    deliveredEnvelope.addEventListener("click", unfoldLetter);
    deliveredEnvelope.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        unfoldLetter();
      }
    });
  }

  enterAcademy.addEventListener("click", () => {
    letterOverlay.classList.add("opened");
    letterOverlay.setAttribute("aria-hidden", "true");
    window.setTimeout(() => {
      letterOverlay.style.display = "none";
    }, 920);
  });

}

const revealItems = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: "0px 0px -40px"
  });

  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

document.querySelectorAll(".archive-volume").forEach((volume) => {
  const button = volume.querySelector(".book-cover");
  if (!button) return;

  button.addEventListener("click", () => {
    document.querySelectorAll(".archive-volume.open").forEach((openVolume) => {
      if (openVolume !== volume) {
        openVolume.classList.remove("open");
        openVolume.querySelector(".book-cover").setAttribute("aria-expanded", "false");
      }
    });

    const isOpen = volume.classList.toggle("open");
    button.setAttribute("aria-expanded", String(isOpen));
    volume.setAttribute("aria-label", `${volume.querySelector(".book-cover strong").textContent} book ${isOpen ? "open" : "closed"}`);
  });
});

document.querySelectorAll('a[href$=".html"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = link.getAttribute("href");
    if (!target) return;

    event.preventDefault();
    document.body.classList.add("page-leaving");
    window.setTimeout(() => {
      window.location.href = target;
    }, 420);
  });
});

// Project details modal
const projectModal = document.querySelector("#logic-gates-modal");
const openProjectModal = document.querySelector("[data-open-project-modal]");
const closeProjectModalElements = document.querySelectorAll("[data-close-project-modal]");

function setProjectModal(open) {
  if (!projectModal) return;
  projectModal.classList.toggle("open", open);
  projectModal.setAttribute("aria-hidden", String(!open));
  document.body.style.overflow = open ? "hidden" : "";

  if (open) {
    const closeButton = projectModal.querySelector(".project-modal-close");
    if (closeButton) window.setTimeout(() => closeButton.focus(), 80);
  } else if (openProjectModal) {
    openProjectModal.focus();
  }
}

if (projectModal && openProjectModal) {
  openProjectModal.addEventListener("click", () => setProjectModal(true));
  closeProjectModalElements.forEach((element) => {
    element.addEventListener("click", () => setProjectModal(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && projectModal.classList.contains("open")) {
      setProjectModal(false);
    }
  });
}

// A small expanding ink map leaves a trail while navigation is open.
if (mapToggle && mapRoutes) {
  for (let index = 0; index < 5; index += 1) {
    const footstep = document.createElement("span");
    footstep.className = "map-footstep";
    footstep.setAttribute("aria-hidden", "true");
    mapRoutes.appendChild(footstep);
  }
}

// Moving staircase interaction.
const staircaseButton = document.querySelector(".moving-staircase");
const stairways = document.querySelector(".moving-stairways");

if (staircaseButton && stairways) {
  staircaseButton.addEventListener("click", () => {
    staircaseButton.classList.add("turning");
    stairways.classList.toggle("is-turned");
    window.setTimeout(() => staircaseButton.classList.remove("turning"), 900);
  });
}

// Interactive library secret and opening scroll.
const secretBook = document.querySelector(".secret-shelf-book");
const hiddenMessage = document.querySelector(".hidden-library-message");

if (secretBook && hiddenMessage) {
  secretBook.addEventListener("click", () => {
    const isPulled = secretBook.classList.toggle("pulled");
    hiddenMessage.classList.toggle("visible", isPulled);
  });
}

// Potion bottles reveal their matching project.
document.querySelectorAll(".potion-bottle").forEach((bottle) => {
  bottle.addEventListener("click", () => {
    const target = document.querySelector(bottle.dataset.target);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      target.animate([
        { filter: "brightness(1)" },
        { filter: "brightness(1.18)" },
        { filter: "brightness(1)" }
      ], { duration: 900 });
    }
  });
});

const cauldron = document.querySelector(".bubbling-cauldron");
if (cauldron) {
  cauldron.addEventListener("click", () => {
    cauldron.animate([
      { transform: "translateY(0)" },
      { transform: "translateY(-8px)" },
      { transform: "translateY(0)" }
    ], { duration: 700, easing: "ease-out" });
  });
}

// Interactive constellation in the Astronomy Tower.
const constellationTrigger = document.querySelector(".constellation-trigger");
const constellationMessage = document.querySelector(".constellation-message");

if (constellationTrigger && constellationMessage) {
  constellationTrigger.addEventListener("click", () => {
    constellationMessage.classList.toggle("visible");
  });
}

// A tiny cursor-following candle on the Great Hall.
const greatHall = document.querySelector(".great-hall");
if (greatHall) {
  const cursorCandle = document.createElement("span");
  cursorCandle.className = "cursor-candle";
  cursorCandle.setAttribute("aria-hidden", "true");
  greatHall.appendChild(cursorCandle);

  greatHall.addEventListener("pointermove", (event) => {
    const bounds = greatHall.getBoundingClientRect();
    cursorCandle.style.left = `${event.clientX - bounds.left}px`;
    cursorCandle.style.top = `${event.clientY - bounds.top}px`;
  });
}

// A portrait subtly follows the visitor's cursor.
const portrait = document.querySelector(".hall-frame");
if (portrait) {
  const eyes = document.createElement("span");
  eyes.className = "portrait-eyes";
  eyes.innerHTML = "<i></i><i></i>";
  portrait.appendChild(eyes);

  portrait.addEventListener("pointermove", (event) => {
    const bounds = portrait.getBoundingClientRect();
    const x = event.clientX - bounds.left - bounds.width / 2;
    const y = event.clientY - bounds.top - bounds.height / 2;
    eyes.style.left = `${bounds.width * 0.46 + x * 0.018}px`;
    eyes.style.top = `${bounds.height * 0.32 + y * 0.012}px`;
  });
}

// Occasional, lightweight magical discoveries.
const discoveries = [
  ["golden-snitch", "span"],
  ["magic-clock", "span"],
  ["under-door-letter", "span"],
  ["hidden-platform", "span"]
];

discoveries.forEach(([className, tagName]) => {
  const element = document.createElement(tagName);
  element.className = className;
  element.setAttribute("aria-hidden", "true");
  if (className === "hidden-platform") {
    element.textContent = "Platform 9¾";
  }
  document.body.appendChild(element);
});

// An occasional traveling owl is replaced with a letter between sections.
const libraryDust = document.querySelector(".archive-window");
if (libraryDust) {
  const dust = document.createElement("span");
  dust.className = "library-dust";
  dust.setAttribute("aria-hidden", "true");
  libraryDust.appendChild(dust);
}

// Fine-pointer magic wand: a CSS/SVG cursor with restrained trail sparks.
if (window.matchMedia("(pointer:fine)").matches) {
  const wand = document.createElement("div");
  wand.className = "wand-cursor";
  wand.setAttribute("aria-hidden", "true");
  wand.innerHTML = `
    <svg viewBox="0 0 54 54" aria-hidden="true">
      <path d="M9 45 C18 38 27 28 43 10"/>
      <path d="M13 41 C21 36 29 28 44 12"/>
      <circle class="wand-tip" cx="43" cy="10" r="2.2"/>
    </svg>
  `;
  document.body.appendChild(wand);

  let cursorX = window.innerWidth / 2;
  let cursorY = window.innerHeight / 2;
  let wandX = cursorX;
  let wandY = cursorY;

  const smoothWand = () => {
    wandX += (cursorX - wandX) * 0.16;
    wandY += (cursorY - wandY) * 0.16;
    wand.style.left = `${wandX}px`;
    wand.style.top = `${wandY}px`;
    window.requestAnimationFrame(smoothWand);
  };
  window.requestAnimationFrame(smoothWand);

  document.addEventListener("pointermove", (event) => {
    wand.classList.add("visible");
    cursorX = event.clientX;
    cursorY = event.clientY;
  });

  document.addEventListener("pointerleave", () => {
    wand.classList.remove("visible");
  });

  document.addEventListener("click", (event) => {
    for (let index = 0; index < 2; index += 1) {
      const spark = document.createElement("span");
      spark.className = "cursor-spark";
      spark.style.left = `${event.clientX + 34}px`;
      spark.style.top = `${event.clientY - 5}px`;
      const angle = (Math.PI * 2 * index) / 5;
      spark.style.setProperty("--spark-x", `${Math.cos(angle) * 18}px`);
      spark.style.setProperty("--spark-y", `${Math.sin(angle) * 18}px`);
      document.body.appendChild(spark);
      window.setTimeout(() => spark.remove(), 760);
    }
  });
}
