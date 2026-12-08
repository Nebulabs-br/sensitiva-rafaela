const menuButton = document.querySelector(".menu-trigger");
const navigation = document.querySelector("#navigation");
const navLinks = [...navigation.querySelectorAll('a[href^="#"]')];

function setMenu(open) {
  navigation.classList.toggle("open", open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
}
menuButton.addEventListener("click", () => setMenu(!navigation.classList.contains("open")));
navigation.addEventListener("click", event => {
  const link = event.target.closest("a");
  if (!link) return;
  if (navigation.classList.contains("open") && link.hash) {
    const section = document.querySelector(link.hash);
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  }
  setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && navigation.classList.contains("open")) {
    setMenu(false);
    menuButton.focus();
  }
});
document.addEventListener("click", event => {
  if (!event.target.closest("header")) setMenu(false);
});
matchMedia("(min-width: 801px)").addEventListener("change", () => setMenu(false));

const header = document.querySelector("header");
const hero = document.querySelector("#inicio");
function updateHeader() {
  const visible = hero.getBoundingClientRect().bottom <= 0;
  header.classList.toggle("visible", visible);
  header.inert = !visible;
  if (!visible) setMenu(false);
}
new IntersectionObserver(updateHeader).observe(hero);
updateHeader();

const navSections = navLinks.map(link => document.querySelector(link.hash));
function markSection() {
  const active = navSections.filter(section => section.getBoundingClientRect().top <= innerHeight * .36).pop();
  for (const link of navLinks) {
    if (link.hash === "#" + (active?.id ?? "inicio")) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
let scheduled = false;
window.addEventListener("scroll", () => {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => { markSection(); scheduled = false; });
}, { passive: true });
markSection();

const mobileDock = document.querySelector(".contact-dock-mobile");
const dockSlot = mobileDock.parentElement;
const mobileLayout = matchMedia("(max-width: 800px)");
let dockFrame = 0;
function positionMobileDock() {
  dockFrame = 0;
  if (!mobileLayout.matches) return;
  const slot = dockSlot.getBoundingClientRect();
  const safeBottom = parseFloat(getComputedStyle(mobileDock).getPropertyValue("--safe-bottom")) || 0;
  const bottomTop = innerHeight - 61 - safeBottom;
  const progress = Math.max(0, Math.min(1, (bottomTop + 180 - slot.top) / 180));
  const docked = slot.top <= bottomTop;
  mobileDock.classList.toggle("is-docked", docked);
  mobileDock.style.setProperty("--dock-top", bottomTop + "px");
  mobileDock.style.setProperty("--dock-left", (14 + (slot.left - 14) * progress) + "px");
  mobileDock.style.setProperty("--dock-width", (innerWidth - 28 + (slot.width - innerWidth + 28) * progress) + "px");
  mobileDock.style.setProperty("--dock-progress", progress * 100 + "%");
  const background = [229, 199, 145].map((channel, index) => {
    const value = (channel + ([37, 37, 29][index] - channel) * progress) / 255;
    return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
  });
  const luminance = background[0] * .2126 + background[1] * .7152 + background[2] * .0722;
  mobileDock.style.setProperty("--dock-ink", luminance > .179 ? "#000" : "#fff");
}
function scheduleDock() {
  if (!dockFrame) dockFrame = requestAnimationFrame(positionMobileDock);
}
window.addEventListener("scroll", scheduleDock, { passive: true });
window.addEventListener("resize", scheduleDock);
mobileLayout.addEventListener("change", scheduleDock);
new ResizeObserver(scheduleDock).observe(document.body);
positionMobileDock();

const svgNamespace = "http://www.w3.org/2000/svg";
const buttonTrails = new ResizeObserver(entries => {
  for (const { target } of entries) {
    const width = target.clientWidth;
    const height = target.clientHeight;
    if (!width || !height) continue;
    const radius = parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0;
    const svg = target.querySelector(":scope > .button-trail");
    svg.setAttribute("viewBox", "0 0 " + width + " " + height);
    for (const rect of svg.children) {
      rect.setAttribute("x", ".5");
      rect.setAttribute("y", ".5");
      rect.setAttribute("width", width - 1);
      rect.setAttribute("height", height - 1);
      rect.setAttribute("rx", Math.min(radius, width / 2, height / 2));
    }
  }
});
for (const button of document.querySelectorAll(".button, .contact-dock, button, .play, .stat-icon, .ritual-emblem, .commitment-icon, .official-contact")) {
  const svg = document.createElementNS(svgNamespace, "svg");
  svg.classList.add("button-trail");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  for (const name of ["trail-tail", "trail-head"]) {
    const rect = document.createElementNS(svgNamespace, "rect");
    rect.classList.add(name);
    rect.setAttribute("pathLength", "100");
    svg.append(rect);
  }
  button.append(svg);
  buttonTrails.observe(button);
}

const gallery = document.querySelector(".gallery-track");
const galleryToggle = document.querySelector(".gallery-toggle");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

// Keep final values in the accessible HTML; animate only the visual digits.
const trajectoryFormat = new Intl.NumberFormat("pt-BR");
const trajectoryCounters = [...document.querySelectorAll(".stat dd[data-count]")].map(element => ({
  element,
  digits: element.querySelector('[aria-hidden="true"]'),
  target: Number(element.dataset.count),
  prefix: element.dataset.prefix || "",
  suffix: element.dataset.suffix || ""
}));
let trajectoryStarted = false;
let trajectoryFrame = 0;
function displayTrajectory(counter, value) {
  counter.digits.textContent = counter.prefix + trajectoryFormat.format(value) + counter.suffix;
}
function finishTrajectory() {
  cancelAnimationFrame(trajectoryFrame);
  trajectoryStarted = true;
  for (const counter of trajectoryCounters) {
    counter.element.dataset.counted = "true";
    displayTrajectory(counter, counter.target);
  }
}
function countTrajectory() {
  if (trajectoryStarted) return;
  trajectoryStarted = true;
  const startTime = performance.now();
  // One clock gives every metric its own rate and the same finishing frame.
  function tick(time) {
    const progress = Math.max(0, Math.min(1, (time - startTime) / 2300));
    const eased = Math.sin(progress * Math.PI / 2);
    for (const counter of trajectoryCounters) {
      displayTrajectory(counter, Math.floor(counter.target * eased));
    }
    if (progress < 1) trajectoryFrame = requestAnimationFrame(tick);
    else finishTrajectory();
  }
  trajectoryFrame = requestAnimationFrame(tick);
}
const trajectoryObserver = new IntersectionObserver(entries => {
  if (!entries.some(entry => entry.isIntersecting)) return;
  trajectoryObserver.disconnect();
  if (reduceMotion.matches) finishTrajectory();
  else countTrajectory();
}, { threshold: .35, rootMargin: "0px 0px -12% 0px" });
if (reduceMotion.matches) finishTrajectory();
else {
  trajectoryCounters.forEach(counter => displayTrajectory(counter, 0));
  trajectoryObserver.observe(document.querySelector(".stat-grid"));
}
reduceMotion.addEventListener("change", () => {
  if (!reduceMotion.matches) return;
  trajectoryObserver.disconnect();
  finishTrajectory();
});

const photos = [...gallery.children];
const galleryStrip = document.createElement("div");
galleryStrip.className = "gallery-strip";
galleryStrip.append(...photos);
gallery.append(galleryStrip);
gallery.classList.add("gallery-enhanced");
for (const photo of photos) {
  const duplicate = photo.cloneNode();
  duplicate.tabIndex = -1;
  const duplicateImage = photo.querySelector("img").cloneNode();
  duplicateImage.alt = "";
  duplicate.append(duplicateImage);
  duplicate.setAttribute("aria-hidden", "true");
  galleryStrip.append(duplicate);
}
const gallerySpeed = .035;
let cycleWidth = 0;
let galleryWidth = 0;
let inView = false;
let manuallyPaused = reduceMotion.matches;
let interacting = false;
let galleryMotion;
let galleryPointerHeld = false;
let galleryTouching = false;
let galleryResumeTimer;

function stopGalleryMotion() {
  if (!galleryMotion) return;
  const duration = cycleWidth / gallerySpeed;
  const offset = ((Number(galleryMotion.currentTime) || 0) % duration) * gallerySpeed;
  const position = gallery.scrollLeft + offset;
  galleryMotion.cancel();
  galleryMotion = null;
  galleryStrip.classList.remove("is-moving");
  gallery.scrollLeft = position % cycleWidth;
}
function refreshGallery() {
  const label = manuallyPaused ? "Reproduzir movimento da galeria" : "Pausar movimento da galeria";
  galleryToggle.setAttribute("aria-label", label);
  galleryToggle.title = label;
  galleryToggle.firstElementChild.textContent = manuallyPaused ? "▶" : "Ⅱ";
  if (!cycleWidth || !inView || manuallyPaused || interacting || document.hidden || gallery.matches(":focus-within") || document.querySelector("#photo-dialog[open]")) {
    stopGalleryMotion();
    return;
  }
  if (galleryMotion) return;
  // Fractional, compositor-driven movement replaces integer scrollLeft writes.
  // Native scrolling takes over whenever the visitor touches or focuses the gallery.
  const position = gallery.scrollLeft % cycleWidth;
  galleryStrip.classList.add("is-moving");
  galleryMotion = galleryStrip.animate([
    { transform: "translate3d(0,0,0)" },
    { transform: "translate3d(-" + cycleWidth + "px,0,0)" }
  ], { duration: cycleWidth / gallerySpeed, iterations: Infinity, easing: "linear" });
  galleryMotion.pause();
  galleryMotion.currentTime = position / gallerySpeed;
  gallery.scrollLeft = 0;
  galleryMotion.play();
}
function measureGallery() {
  const width = gallery.clientWidth;
  if (width === galleryWidth && cycleWidth) return;
  stopGalleryMotion();
  galleryWidth = width;
  const style = getComputedStyle(gallery);
  const available = width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const gap = parseFloat(style.columnGap);
  const cardWidth = innerWidth <= 650 ? available * .82 : (available - gap * 2) / 3.25;
  gallery.style.setProperty("--gallery-card-width", cardWidth + "px");
  cycleWidth = galleryStrip.children[photos.length].getBoundingClientRect().left - photos[0].getBoundingClientRect().left;
  refreshGallery();
}
function resumeAfterGalleryTouch() {
  clearTimeout(galleryResumeTimer);
  galleryResumeTimer = setTimeout(() => {
    if (galleryPointerHeld) return;
    galleryTouching = false;
    interacting = false;
    refreshGallery();
  }, 450);
}
galleryToggle.hidden = false;
galleryToggle.addEventListener("click", () => {
  manuallyPaused = !manuallyPaused;
  refreshGallery();
});
gallery.addEventListener("pointerenter", event => {
  if (event.pointerType !== "mouse") return;
  interacting = true;
  refreshGallery();
});
gallery.addEventListener("pointerdown", event => {
  clearTimeout(galleryResumeTimer);
  galleryPointerHeld = true;
  galleryTouching = event.pointerType !== "mouse";
  interacting = true;
  refreshGallery();
});
gallery.addEventListener("pointerleave", event => {
  if (event.pointerType !== "mouse" || galleryPointerHeld) return;
  interacting = false;
  refreshGallery();
});
function releaseGalleryPointer(event) {
  if (!galleryPointerHeld) return;
  galleryPointerHeld = false;
  if (event.pointerType !== "mouse") resumeAfterGalleryTouch();
  else if (!gallery.matches(":hover")) {
    interacting = false;
    refreshGallery();
  }
}
window.addEventListener("pointerup", releaseGalleryPointer);
window.addEventListener("pointercancel", releaseGalleryPointer);
gallery.addEventListener("scroll", () => {
  if (galleryTouching && !galleryPointerHeld) resumeAfterGalleryTouch();
}, { passive: true });
gallery.addEventListener("focusin", refreshGallery);
gallery.addEventListener("focusout", () => requestAnimationFrame(refreshGallery));
document.addEventListener("visibilitychange", refreshGallery);
reduceMotion.addEventListener("change", () => {
  manuallyPaused = reduceMotion.matches;
  refreshGallery();
});
let galleryResizeFrame = 0;
new ResizeObserver(() => {
  cancelAnimationFrame(galleryResizeFrame);
  galleryResizeFrame = requestAnimationFrame(measureGallery);
}).observe(gallery);
measureGallery();
new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting;
  refreshGallery();
}).observe(gallery);
const galleryPreload = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  galleryPreload.disconnect();
  // Prepare only web thumbnails; original full-size photos still load on click.
  for (const image of galleryStrip.querySelectorAll("img")) {
    image.decoding = "async";
    image.fetchPriority = "low";
    image.loading = "eager";
  }
}, { rootMargin: "400px 0px" });
galleryPreload.observe(gallery);

const photoDialog = document.querySelector("#photo-dialog");
const fullPhoto = photoDialog.querySelector(".photo-full");
let photoTrigger;
gallery.addEventListener("click", event => {
  const link = event.target.closest(".gallery-photo");
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  photoTrigger = link;
  const original = photos.find(photo => photo.href === link.href);
  fullPhoto.alt = original.querySelector("img").alt;
  photoDialog.querySelector(".photo-caption").textContent = fullPhoto.alt;
  fullPhoto.src = link.href;
  photoDialog.showModal();
  refreshGallery();
});
photoDialog.querySelector(".photo-close").addEventListener("click", () => photoDialog.close());
photoDialog.addEventListener("click", event => {
  if (event.target !== photoDialog) return;
  const box = photoDialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) photoDialog.close();
});
photoDialog.addEventListener("close", () => {
  const original = photos.find(photo => photo.href === photoTrigger.href);
  const focusTarget = photoTrigger.getAttribute("aria-hidden") === "true" ? original : photoTrigger;
  focusTarget.focus({ preventScroll: true });
  interacting = false;
  refreshGallery();
});

const picker = document.querySelector(".ritual-picker");
const choices = [...picker.querySelectorAll(".ritual-choice")];
const compactRituals = matchMedia("(max-width: 800px)");
let lastChoice = choices[0];
function chooseRitual(selected) {
  for (const choice of choices) {
    const open = choice === selected;
    choice.setAttribute("aria-expanded", String(open));
    document.getElementById(choice.getAttribute("aria-controls")).hidden = !open;
  }
  if (selected) lastChoice = selected;
}
picker.classList.add("enhanced");
chooseRitual(lastChoice);
for (const choice of choices) {
  choice.addEventListener("pointerenter", event => {
    if (event.pointerType !== "mouse" || compactRituals.matches) return;
    const openPanel = picker.querySelector(".ritual-panel:not([hidden])");
    if (!openPanel?.contains(document.activeElement)) chooseRitual(choice);
  });
  choice.addEventListener("click", () => {
    const collapse = compactRituals.matches && choice.getAttribute("aria-expanded") === "true";
    chooseRitual(collapse ? null : choice);
    if (compactRituals.matches && choice.getBoundingClientRect().top < header.offsetHeight) {
      choice.scrollIntoView({ block: "start", behavior: "instant" });
    }
  });
}
compactRituals.addEventListener("change", () => {
  if (!compactRituals.matches) chooseRitual(lastChoice);
});

const journey = document.querySelector(".journey-track");
const journeySteps = [...journey.querySelectorAll(".journey-step")];
const journeyProgressLayer = document.createElement("li");
journeyProgressLayer.className = "journey-progress";
journeyProgressLayer.setAttribute("aria-hidden", "true");
journeyProgressLayer.setAttribute("role", "presentation");
const journeyFill = document.createElement("span");
journeyFill.className = "journey-fill";
const journeySpark = document.createElement("span");
journeySpark.className = "journey-spark";
journeyProgressLayer.append(journeyFill, journeySpark);
journey.append(journeyProgressLayer);
journey.classList.add("enhanced");
let journeyFrame = 0;
let journeyMeasureFrame = 0;
let journeyProgress = 0;
let journeyTarget = 0;
let journeyTime = 0;
let journeyHeight = 1;
let journeyComplete = false;
let markerProgress = [];
const journeyRevealed = new Set();

function renderJourney() {
  journeyFill.style.transform = "scaleY(" + journeyProgress + ")";
  journeySpark.style.transform = "translate3d(0," + journeyProgress * journeyHeight + "px,0) rotate(45deg)";
  journeySteps.forEach((step, index) => {
    if (!journeyRevealed.has(index) && journeyProgress + .0001 >= markerProgress[index]) {
      journeyRevealed.add(index);
      step.classList.add("revealed");
    }
  });
  journeyComplete = journeyRevealed.size === journeySteps.length;
}
function advanceJourney(time) {
  const elapsed = Math.min(time - journeyTime, 50);
  journeyTime = time;
  journeyProgress = Math.min(journeyTarget, journeyProgress + elapsed * .00065);
  renderJourney();
  journeyFrame = journeyProgress < journeyTarget ? requestAnimationFrame(advanceJourney) : 0;
  journeyProgressLayer.classList.toggle("is-moving", Boolean(journeyFrame));
}
function measureJourney() {
  journeyMeasureFrame = 0;
  const top = journey.getBoundingClientRect().top;
  const finalMarker = markerProgress[markerProgress.length - 1];
  const readingProgress = Math.max(0, Math.min(finalMarker, (innerHeight * .64 - top) / journeyHeight));
  journeyTarget = Math.max(journeyTarget, readingProgress);
  if (reduceMotion.matches || journeyComplete) journeyProgress = journeyTarget = finalMarker;
  renderJourney();
  if (!journeyFrame && journeyProgress < journeyTarget) {
    journeyTime = performance.now();
    journeyProgressLayer.classList.add("is-moving");
    journeyFrame = requestAnimationFrame(advanceJourney);
  }
}
function scheduleJourneyMeasure() {
  if (!journeyComplete && !journeyMeasureFrame) journeyMeasureFrame = requestAnimationFrame(measureJourney);
}
function measureJourneyGeometry() {
  const bounds = journey.getBoundingClientRect();
  journeyHeight = bounds.height || 1;
  markerProgress = journeySteps.map(step => {
    const marker = step.querySelector(".journey-marker").getBoundingClientRect();
    return (marker.top + marker.height / 2 - bounds.top) / journeyHeight;
  });
  const finalMarker = markerProgress[markerProgress.length - 1];
  journeyProgress = Math.min(journeyProgress, finalMarker);
  journeyTarget = Math.min(journeyTarget, finalMarker);
  for (const index of journeyRevealed) journeyProgress = Math.max(journeyProgress, markerProgress[index]);
  measureJourney();
}
window.addEventListener("scroll", scheduleJourneyMeasure, { passive: true });
let journeyResizeFrame = 0;
function scheduleJourneyGeometry() {
  cancelAnimationFrame(journeyResizeFrame);
  journeyResizeFrame = requestAnimationFrame(measureJourneyGeometry);
}
window.addEventListener("resize", scheduleJourneyGeometry);
reduceMotion.addEventListener("change", measureJourneyGeometry);
new ResizeObserver(scheduleJourneyGeometry).observe(journey);
measureJourneyGeometry();

const dateBadge = document.querySelector(".schedule-date");
const today = new Date();
const dateOptions = { timeZone: "America/Sao_Paulo" };
dateBadge.dateTime = new Intl.DateTimeFormat("sv-SE", dateOptions).format(today);
dateBadge.querySelector("[data-month]").textContent = new Intl.DateTimeFormat("pt-BR", { ...dateOptions, month: "short" }).format(today);
dateBadge.querySelector("[data-day]").textContent = new Intl.DateTimeFormat("pt-BR", { ...dateOptions, day: "numeric" }).format(today);
dateBadge.querySelector("[data-year]").textContent = new Intl.DateTimeFormat("pt-BR", { ...dateOptions, year: "numeric" }).format(today);
dateBadge.hidden = false;

const reservation = document.querySelector(".reservation");
const timer = reservation.querySelector('[role="timer"]');
const timerDuration = 15 * 60 * 1000;
let timerRefresh;
const timerObserver = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  timerObserver.disconnect();

  const deadline = Date.now() + timerDuration;
  function updateTimer() {
    const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    const minutes = String(Math.floor(remaining / 60)).padStart(2, "0");
    const seconds = String(remaining % 60).padStart(2, "0");
    timer.textContent = minutes + ":" + seconds;
    if (remaining === 0) clearInterval(timerRefresh);
    return remaining;
  }
  if (updateTimer() > 0) timerRefresh = setInterval(updateTimer, 250);
  reservation.hidden = false;
}, { threshold: .25 });
timerObserver.observe(document.querySelector(".schedule-card"));
window.addEventListener("pageshow", event => {
  if (!event.persisted) return;
  clearInterval(timerRefresh);
  timer.textContent = "15:00";
  reservation.hidden = true;
  timerObserver.observe(document.querySelector(".schedule-card"));
});

const reviewWindow = document.querySelector(".review-window");
const reviewList = reviewWindow.querySelector(".reviews");
const reviewToggle = document.querySelector(".review-toggle");
reviewWindow.classList.add("scrolling");
reviewToggle.hidden = false;
let reviewsVisible = false;
let reviewsPaused = reduceMotion.matches;
let reviewFrame = 0;
let reviewTime = 0;
let reviewRemainder = 0;
let reviewLoopHeight = 0;

function scrollReviews(time) {
  const delta = reviewRemainder + Math.min(time - reviewTime, 50) * .025;
  const pixels = Math.floor(delta);
  reviewTime = time;
  reviewRemainder = delta - pixels;
  if (pixels) reviewWindow.scrollTop = (reviewWindow.scrollTop + pixels) % reviewLoopHeight;
  reviewFrame = requestAnimationFrame(scrollReviews);
}

function updateReviews() {
  cancelAnimationFrame(reviewFrame);
  const label = reviewsPaused ? "Reproduzir rolagem dos depoimentos" : "Pausar rolagem dos depoimentos";
  reviewToggle.setAttribute("aria-label", label);
  reviewToggle.title = label;
  reviewToggle.firstElementChild.textContent = reviewsPaused ? "▶" : "Ⅱ";
  if (reviewsPaused || !reviewsVisible || document.hidden || reviewWindow.matches(":hover, :focus-within")) return;

  reviewLoopHeight = reviewList.offsetHeight;
  if (!reviewLoopHeight) return;
  const visibleCopies = Math.ceil((reviewWindow.clientHeight + 1) / reviewLoopHeight);
  while (reviewWindow.childElementCount <= visibleCopies) {
    const copy = reviewList.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    reviewWindow.append(copy);
  }
  reviewTime = performance.now();
  reviewFrame = requestAnimationFrame(scrollReviews);
}

reviewToggle.addEventListener("click", () => {
  reviewsPaused = !reviewsPaused;
  updateReviews();
});
for (const event of ["pointerenter", "pointerleave", "focus", "blur"]) {
  reviewWindow.addEventListener(event, updateReviews);
}
document.addEventListener("visibilitychange", updateReviews);
reduceMotion.addEventListener("change", () => {
  reviewsPaused = reduceMotion.matches;
  updateReviews();
});
const reviewResize = new ResizeObserver(updateReviews);
reviewResize.observe(reviewList);
reviewResize.observe(reviewWindow);
new IntersectionObserver(([entry]) => {
  reviewsVisible = entry.isIntersecting;
  updateReviews();
}).observe(reviewWindow);
updateReviews();

const dialog = document.querySelector("#video-dialog");
const videoLink = document.querySelector("[data-video]");
const videoPlayer = dialog.querySelector(".player");
videoLink.addEventListener("click", event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const video = document.createElement("iframe");
  const videoId = new URL(videoLink.href).searchParams.get("v");
  const playerUrl = new URL("https://www.youtube-nocookie.com/embed/" + videoId);
  playerUrl.search = new URLSearchParams({
    autoplay: "1",
    rel: "0",
    playsinline: "1",
    origin: location.origin
  });
  video.title = "Apresentação da Sensitiva Rafaela";
  video.allow = "autoplay; encrypted-media; picture-in-picture";
  video.allowFullscreen = true;
  video.referrerPolicy = "strict-origin-when-cross-origin";
  video.src = playerUrl.href;
  videoPlayer.replaceChildren(video);
  dialog.showModal();
});
dialog.querySelector("button").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
});
dialog.addEventListener("close", () => {
  videoPlayer.replaceChildren();
  videoLink.focus({ preventScroll: true });
});

const kickerReveal = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      entry.target.classList.add("kicker-seen");
      kickerReveal.unobserve(entry.target);
    }
  }
});
document.querySelectorAll(".kicker").forEach(kicker => kickerReveal.observe(kicker));

const privacyDialog = document.querySelector("#privacy-dialog");
const privacyTrigger = document.querySelector(".privacy-trigger");
privacyTrigger.addEventListener("click", () => privacyDialog.showModal());
privacyDialog.querySelector("button").addEventListener("click", () => privacyDialog.close());
privacyDialog.addEventListener("click", event => {
  if (event.target !== privacyDialog) return;
  const bounds = privacyDialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) privacyDialog.close();
});
privacyDialog.addEventListener("close", () => privacyTrigger.focus({ preventScroll: true }));

// Direction expresses the composition: portrait / testimony, then the offer.
// Never transform contact-main: its fixed mobile CTA must stay viewport-bound.
const editorialMotion = [
  [".gallery-heading h2, .stats-head, .ritual-heading, .journey-heading h2, .journey-heading > p:last-child", "fade"],
  [".about-photo, .oracle-photo, .faq-heading", "left"],
  [".about-copy, .review-card, .accordions", "right"],
  [".oracle-copy > h2, .oracle-copy > .section-lead", "right"],
  [".contact-copy", "left"],
  [".stat, .commitment, .oracle-grid > article, .schedule-card, .experience-card, .trust-grid > article", "up"]
];
const motionElements = [];
const revealElement = element => {
  element.classList.add("motion-visible");
  editorialObserver.unobserve(element);
};
const editorialObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) revealElement(entry.target);
  }
}, { threshold: .12, rootMargin: "0px 0px -9% 0px" });

for (const [selector, direction] of editorialMotion) {
  document.querySelectorAll(selector).forEach(element => {
    element.dataset.reveal = direction;
    motionElements.push(element);
    if (direction === "up") {
      const siblings = [...element.parentElement.children];
      element.style.setProperty("--reveal-delay", Math.min(siblings.indexOf(element) * 110, 220) + "ms");
    }
    // Above-the-fold content and restored scroll positions never start hidden.
    const bounds = element.getBoundingClientRect();
    if (reduceMotion.matches || bounds.top < innerHeight && bounds.bottom > 0) {
      element.classList.add("motion-visible");
    } else {
      element.classList.add("motion-ready");
      editorialObserver.observe(element);
    }
  });
}

function revealDestination(hash) {
  if (!hash || hash === "#") return;
  const destination = document.getElementById(decodeURIComponent(hash.slice(1)));
  if (!destination) return;
  for (const element of motionElements) {
    if (element === destination || destination.contains(element) || element.contains(destination)) revealElement(element);
  }
}
document.addEventListener("click", event => {
  const anchor = event.target.closest('a[href^="#"]');
  if (anchor) revealDestination(anchor.hash);
});
window.addEventListener("hashchange", () => revealDestination(location.hash));
document.addEventListener("focusin", event => {
  const element = event.target.closest(".motion-ready");
  if (element) revealElement(element);
});
reduceMotion.addEventListener("change", () => {
  if (reduceMotion.matches) motionElements.forEach(revealElement);
});
revealDestination(location.hash);

// Ambient effects run only while their content is in view and the tab is active.
const ambientElements = [hero, ...document.querySelectorAll(".oracle-grid article")];
const ambientVisible = new Set();
function updateAmbientMotion() {
  for (const element of ambientElements) {
    element.classList.toggle("ambient-active", ambientVisible.has(element) && !document.hidden && !reduceMotion.matches);
  }
}
const ambientObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) ambientVisible.add(entry.target);
    else ambientVisible.delete(entry.target);
  }
  updateAmbientMotion();
});
ambientElements.forEach(element => ambientObserver.observe(element));
document.addEventListener("visibilitychange", updateAmbientMotion);
reduceMotion.addEventListener("change", updateAmbientMotion);
