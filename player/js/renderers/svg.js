// SVG helpers for the tree and graph renderers.

const NS = "http://www.w3.org/2000/svg";

/** Create an SVG element: s("circle", { cx: 10, cy: 10, r: 5 }, child, …). */
export function s(tag, attrs = {}, ...children) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === "className") node.setAttribute("class", value);
    else node.setAttribute(key, String(value));
  }
  node.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

/**
 * The root <svg> of a drawing `width` × `height` units. It is drawn at its natural size and shrinks
 * with the panel (max-width: 100% in renderers.css), so it never needs horizontal scrolling.
 */
export function canvas(width, height, label) {
  return s("svg", {
    className: "oa-svg",
    viewBox: `0 0 ${round(width)} ${round(height)}`,
    width: round(width),
    height: round(height),
    role: "img",
    "aria-label": label,
  });
}

/** A text label with a halo in the background color, readable on top of lines. */
export function label(x, y, text, className = "oa-svg-label") {
  return s("text", { className, x: round(x), y: round(y), "text-anchor": "middle" }, text);
}

/** Pointer names stacked above a point; the lowest one ends with an arrow. */
export function pointerLabels(x, top, names) {
  return names.map((name, i) =>
    label(x, top - (names.length - 1 - i) * POINTER_LINE, i === names.length - 1 ? `${name} ↓` : name, "oa-svg-ptr"),
  );
}

/** Height of one pointer label line, in drawing units. */
export const POINTER_LINE = 16;

/** Font size that keeps `text` inside a circle of radius r. */
export function fitFont(text, r) {
  const len = String(text).length;
  if (len <= 2) return 15;
  if (len === 3) return 13;
  return Math.max(9, Math.floor((r * 2.6) / len));
}

export function round(n) {
  return Math.round(n * 10) / 10;
}
