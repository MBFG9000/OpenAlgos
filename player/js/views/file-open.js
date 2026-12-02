// "Открыть свой урок": a file picker button plus drag-and-drop of a file anywhere on the page.
// Shared by the catalog and the player. Calls onFile(file) with the chosen File.

export function bindFileOpening({ buttons, input, overlay, onFile }) {
  for (const button of buttons) {
    button?.addEventListener("click", () => input.click());
  }

  input.addEventListener("change", () => {
    const file = input.files?.[0];
    input.value = ""; // so picking the same file again fires "change" again
    if (file) onFile(file);
  });

  // dragenter/dragleave fire for every child element, so count them to know when
  // the file really left the window.
  let depth = 0;
  const carriesFiles = (event) => Array.from(event.dataTransfer?.types ?? []).includes("Files");

  window.addEventListener("dragenter", (event) => {
    if (!carriesFiles(event)) return;
    event.preventDefault();
    depth += 1;
    overlay.hidden = false;
  });

  window.addEventListener("dragover", (event) => {
    if (!carriesFiles(event)) return;
    event.preventDefault(); // allows dropping
    event.dataTransfer.dropEffect = "copy";
  });

  window.addEventListener("dragleave", (event) => {
    if (!carriesFiles(event)) return;
    depth = Math.max(0, depth - 1);
    if (depth === 0) overlay.hidden = true;
  });

  window.addEventListener("drop", (event) => {
    if (!carriesFiles(event)) return;
    event.preventDefault(); // otherwise the browser opens the file itself
    depth = 0;
    overlay.hidden = true;
    const file = event.dataTransfer.files?.[0];
    if (file) onFile(file);
  });
}
