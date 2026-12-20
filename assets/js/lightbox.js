// Click-to-zoom for figure images, plus automatic inline curtain and
// scrollable 1:1 lightbox mode for tall portrait screenshots.

import { lock, unlock } from "./scroll-lock.js";
import { t } from "./i18n.js";

const TALL_RATIO = 1.35;
const TALL_MIN_NATURAL_H = 900;
const TALL_MIN_RENDERED_H = 580;

function attachTallCurtain(fig, img) {
  if (!fig || fig.dataset.tall === "false" || img.style.maxHeight) return;
  if (fig.querySelector(".figure__curtain")) return;

  const evaluate = () => {
    if (!img.naturalWidth || !img.naturalHeight) return;
    const force = fig.dataset.tall === "true";
    const ratio = img.naturalHeight / img.naturalWidth;
    const rectH = img.getBoundingClientRect().height;
    const tallEnough = rectH > 0 ? rectH > TALL_MIN_RENDERED_H : img.naturalHeight > TALL_MIN_NATURAL_H;
    if (!force && !(ratio > TALL_RATIO && img.naturalHeight > TALL_MIN_NATURAL_H && tallEnough)) {
      return;
    }

    const inner = fig.querySelector(".figure__inner");
    if (!inner || inner.querySelector(".figure__curtain")) return;

    fig.classList.add("figure--tall");
    const curtain = document.createElement("div");
    curtain.className = "figure__curtain";
    curtain.innerHTML = `
      <button type="button" class="figure__toggle" aria-expanded="false">
        <span class="figure__toggle-label"></span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
      </button>`;
    const btn = curtain.querySelector(".figure__toggle");
    const label = curtain.querySelector(".figure__toggle-label");
    const showLabel = t("showFullScreenshot", "Show full screenshot");
    const hideLabel = t("collapseScreenshot", "Collapse screenshot");
    label.textContent = showLabel;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const expanded = fig.classList.toggle("is-expanded");
      btn.setAttribute("aria-expanded", String(expanded));
      label.textContent = expanded ? hideLabel : showLabel;
    });
    inner.appendChild(curtain);
  };

  if (img.complete && img.naturalWidth > 0) {
    evaluate();
  } else {
    img.addEventListener("load", evaluate, { once: true });
  }
}

export function initLightbox() {
  let box = document.querySelector(".lightbox");
  if (!box) {
    box = document.createElement("div");
    box.className = "lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", t("imagePreview", "Image preview"));
    box.setAttribute("tabindex", "-1");
    box.innerHTML = `
      <div class="lightbox__bar">
        <button type="button" class="lightbox__mode"></button>
        <button type="button" class="lightbox__close">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"/><line x1="6" y1="18" x2="18" y2="6"/></svg>
        </button>
      </div>
      <img alt="">`;
    box.querySelector(".lightbox__mode").textContent = t("fitToScreen", "Fit to screen");
    box.querySelector(".lightbox__close").setAttribute("aria-label", t("closeImagePreview", "Close image preview"));
    document.body.appendChild(box);
  }
  const img = box.querySelector("img");
  const modeBtn = box.querySelector(".lightbox__mode");
  const closeBtn = box.querySelector(".lightbox__close");
  let isOpen = false;
  let returnFocusTo = null;

  const onKey = (e) => {
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key === "Tab") {
      e.preventDefault();
      if (box.classList.contains("is-tall")) {
        (document.activeElement === closeBtn ? modeBtn : closeBtn).focus();
      } else {
        closeBtn.focus();
      }
    }
  };

  const open = (src) => {
    img.src = src.currentSrc || src.src;
    img.alt = src.alt || "";
    returnFocusTo = src;
    const isTall =
      src.naturalHeight > window.innerHeight * 0.9 &&
      (src.naturalHeight > src.naturalWidth * 1.25 || src.naturalHeight > window.innerHeight * 1.4);
    box.classList.toggle("is-tall", isTall);
    box.classList.remove("is-fit");
    modeBtn.textContent = t("fitToScreen", "Fit to screen");
    box.classList.add("is-open");
    box.scrollTop = 0;
    lock();
    isOpen = true;
    document.addEventListener("keydown", onKey);
    closeBtn.focus();
  };

  const close = () => {
    if (!isOpen) return;
    box.classList.remove("is-open", "is-tall", "is-fit");
    unlock();
    isOpen = false;
    document.removeEventListener("keydown", onKey);
    if (returnFocusTo && document.contains(returnFocusTo)) {
      returnFocusTo.focus({ preventScroll: false });
    }
    returnFocusTo = null;
  };

  document.querySelectorAll(".figure__inner img, .figure img").forEach((src) => {
    attachTallCurtain(src.closest(".figure"), src);
    if (src.dataset.nozoom !== undefined) return;
    src.style.cursor = "zoom-in";
    src.setAttribute("tabindex", "0");
    src.setAttribute("role", "button");
    src.setAttribute("aria-label", `${t("openImagePreview", "Open image preview")}${src.alt ? ": " + src.alt : ""}`);
    src.addEventListener("click", () => open(src));
    src.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(src); }
    });
  });

  modeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const fit = box.classList.toggle("is-fit");
    modeBtn.textContent = fit ? t("actualWidth", "Actual width") : t("fitToScreen", "Fit to screen");
    box.scrollTop = 0;
  });

  closeBtn.addEventListener("click", close);
  box.addEventListener("click", (e) => { if (e.target === box) close(); });
}
