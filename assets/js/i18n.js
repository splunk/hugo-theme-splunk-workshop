// Client-side i18n lookup backed by the `<script type="application/json" id="theme-i18n">`
// block emitted by `layouts/_partials/chrome/js-i18n.html`. Every call passes
// an English fallback so consumer sites with partial translations never break.

let CACHE = null;

function dict() {
  if (CACHE) return CACHE;
  const el = document.getElementById("theme-i18n");
  if (el) {
    try {
      CACHE = JSON.parse(el.textContent || "{}");
      return CACHE;
    } catch {}
  }
  CACHE = {};
  return CACHE;
}

export function t(key, fallback, vars) {
  let out = dict()[key] || fallback;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      out = out.replaceAll(`{${k}}`, String(v));
    }
  }
  return out;
}
