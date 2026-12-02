// Comment panel: what happens on this step and why.
// The element has aria-live="polite" (see player.html), so screen readers read every new comment.

export function createCommentView(el, { locale } = {}) {
  if (locale) el.lang = locale;

  return {
    show(text) {
      el.textContent = text ?? "";
    },

    destroy() {
      el.textContent = "";
      el.removeAttribute("lang");
    },
  };
}
