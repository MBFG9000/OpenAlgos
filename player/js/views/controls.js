// Controls: first, back, play/pause, forward, last, step slider, "Шаг 5 из 42", speed and
// keyboard shortcuts. The panel does not know the timeline: main.js passes it plain commands.
//
//   const controls = createControls(el, { total, commands });
//   controls.show(index);            // after every step
//   controls.setPlaying(true/false); // after every play-state change
//
// commands: { first, prev, next, last, toggle, go(index), setSpeed(speed), copyLink? }

export const SPEEDS = [0.5, 1, 2];

const ICONS = {
  first: "M3 5h2.5v14H3z M13.5 5v14L6 12z M21.5 5v14L14 12z",
  prev: "M5 5h2.5v14H5z M19 5v14L9 12z",
  play: "M7 4.5v15l12.5-7.5z",
  pause: "M6.5 5h4v14h-4z M13.5 5h4v14h-4z",
  next: "M5 5v14l10-7z M16.5 5H19v14h-2.5z",
  last: "M2.5 5v14L10 12z M10.5 5v14l7.5-7z M18.5 5H21v14h-2.5z",
};

export function createControls(container, { total, commands }) {
  const buttons = {
    first: iconButton("first", "В начало (Home)", () => commands.first()),
    prev: iconButton("prev", "Назад (←)", () => commands.prev()),
    play: iconButton("play", "Пуск (пробел)", () => commands.toggle()),
    next: iconButton("next", "Вперёд (→)", () => commands.next()),
    last: iconButton("last", "В конец (End)", () => commands.last()),
  };
  buttons.play.classList.add("btn-primary");

  const group = document.createElement("div");
  group.className = "controls-buttons";
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Шаги урока");
  group.append(...Object.values(buttons));

  const slider = document.createElement("input");
  slider.type = "range";
  slider.className = "step-slider";
  slider.min = "1";
  slider.max = String(total);
  slider.step = "1";
  slider.value = "1";
  slider.setAttribute("aria-label", "Номер шага");
  slider.addEventListener("input", () => commands.go(Number(slider.value) - 1));

  const counter = document.createElement("span");
  counter.className = "step-counter";

  const speed = document.createElement("label");
  speed.className = "speed";
  speed.append("Скорость");
  const select = document.createElement("select");
  for (const value of SPEEDS) {
    const option = document.createElement("option");
    option.value = String(value);
    option.textContent = `${String(value).replace(".", ",")}×`;
    option.selected = value === 1;
    select.append(option);
  }
  select.addEventListener("change", () => commands.setSpeed(Number(select.value)));
  speed.append(select);

  const extra = document.createElement("div");
  extra.className = "controls-extra";
  extra.append(speed);

  if (commands.copyLink) {
    const link = document.createElement("button");
    link.type = "button";
    link.className = "btn";
    link.textContent = "Ссылка на этот шаг";
    link.addEventListener("click", () => commands.copyLink());
    extra.append(link);
  }

  container.replaceChildren(group, counter, slider, extra);
  const unbindKeys = bindKeyboard(commands);

  return {
    /** Update after a step change (index is 0-based). */
    show(index) {
      counter.textContent = `Шаг ${index + 1} из ${total}`;
      slider.value = String(index + 1);
      slider.setAttribute("aria-valuetext", counter.textContent);
      setDisabled(buttons.first, index === 0);
      setDisabled(buttons.prev, index === 0);
      setDisabled(buttons.next, index === total - 1);
      setDisabled(buttons.last, index === total - 1);
    },

    setPlaying(playing) {
      setIcon(buttons.play, playing ? "pause" : "play");
      const label = playing ? "Пауза (пробел)" : "Пуск (пробел)";
      buttons.play.setAttribute("aria-label", label);
      buttons.play.title = label;
    },

    destroy() {
      unbindKeys();
      container.replaceChildren();
    },
  };
}

/**
 * ← → steps, space play/pause, Home / End. Ignored while typing in a field, with modifier
 * keys (so browser shortcuts keep working), and for space on a focused button or link,
 * where space already means "press this".
 */
export function bindKeyboard(commands, target = document) {
  const onKey = (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (isTyping(event.target)) return;
    const action = {
      ArrowLeft: commands.prev,
      ArrowRight: commands.next,
      Home: commands.first,
      End: commands.last,
      " ": commands.toggle,
    }[event.key];
    if (!action) return;
    if (event.key === " " && event.target.closest?.("button, a, summary")) return;
    event.preventDefault();
    action();
  };
  target.addEventListener("keydown", onKey);
  return () => target.removeEventListener("keydown", onKey);
}

function isTyping(el) {
  if (!el || !el.closest) return false;
  return Boolean(el.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])"));
}

function iconButton(icon, label, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn icon-btn";
  button.setAttribute("aria-label", label);
  button.title = label;
  setIcon(button, icon);
  button.addEventListener("click", () => {
    if (button.getAttribute("aria-disabled") !== "true") onClick();
  });
  return button;
}

function setIcon(button, icon) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", ICONS[icon]);
  svg.append(path);
  button.replaceChildren(svg);
}

// aria-disabled instead of disabled: a disabled button drops keyboard focus,
// which would throw the user out of the control group on the first or last step.
function setDisabled(button, disabled) {
  button.setAttribute("aria-disabled", String(disabled));
}
