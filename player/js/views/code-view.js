// Code panel: the lesson's code with line numbers; highlights and scrolls to the current line.

export function createCodeView(container, code) {
  const list = document.createElement("ol");
  list.className = "code-lines";

  code.lines.forEach((text, i) => {
    const item = document.createElement("li");
    item.className = "code-line";
    item.dataset.line = String(i + 1);

    const number = document.createElement("span");
    number.className = "code-num";
    number.setAttribute("aria-hidden", "true");
    number.textContent = String(i + 1);

    const source = document.createElement("code");
    source.className = "code-src";
    source.textContent = text === "" ? " " : text;

    item.append(number, source);
    list.append(item);
  });

  container.replaceChildren(list);
  let current = null;

  return {
    /** Highlight line `line` (counting from 1). */
    show(line) {
      if (current) {
        current.classList.remove("is-current");
        current.removeAttribute("aria-current");
      }
      current = list.children[line - 1] ?? null;
      if (!current) return;
      current.classList.add("is-current");
      current.setAttribute("aria-current", "step");
      keepInView(container, current);
    },

    destroy() {
      container.replaceChildren();
    },
  };
}

// Scroll only the code box (not the page) so the line has a little context above and below.
function keepInView(box, line) {
  if (box.scrollHeight <= box.clientHeight) return;
  const margin = line.offsetHeight * 2;
  const top = line.offsetTop - margin;
  const bottom = line.offsetTop + line.offsetHeight + margin;
  if (top < box.scrollTop) {
    box.scrollTop = Math.max(0, top);
  } else if (bottom > box.scrollTop + box.clientHeight) {
    box.scrollTop = bottom - box.clientHeight;
  }
}
