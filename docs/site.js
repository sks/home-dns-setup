// Copy buttons for commands, and checklists that remember their ticks on this device.
for (const pre of document.querySelectorAll(".prose pre")) {
  const wrap = document.createElement("div");
  wrap.className = "code";
  pre.replaceWith(wrap);
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Copy";
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(pre.textContent.trim());
      button.textContent = "Copied";
    } catch {
      getSelection().selectAllChildren(pre);
      button.textContent = "Selected";
    }
    setTimeout(() => (button.textContent = "Copy"), 2000);
  });
  wrap.append(pre, button);
}

const boxes = [...document.querySelectorAll(".task-list-item-checkbox")];
if (boxes.length) {
  const key = "checklist";
  // Saved by text, so editing the list doesn't move ticks to other items.
  const name = (box) => box.closest("li").textContent.trim().replace(/\s+/g, " ").slice(0, 60);
  let done = [];
  try {
    done = JSON.parse(localStorage.getItem(key)) ?? [];
  } catch {
    // Storage is off: ticking still works until the page closes.
  }
  const count = document.createElement("p");
  count.className = "count";
  count.setAttribute("role", "status");
  const update = () => {
    const n = boxes.filter((b) => b.checked).length;
    count.textContent = n === boxes.length ? "All done. You're ready to install." : `${n} of ${boxes.length} done`;
  };
  for (const box of boxes) {
    const label = document.createElement("label");
    const text = document.createElement("span");
    text.append(...[...box.parentNode.childNodes].filter((n) => n !== box));
    box.replaceWith(label);
    label.append(box, text);
    box.disabled = false;
    box.checked = done.includes(name(box));
    box.addEventListener("change", () => {
      update();
      try {
        localStorage.setItem(key, JSON.stringify(boxes.filter((b) => b.checked).map(name)));
      } catch {
        // See above.
      }
    });
  }
  document.querySelector(".prose ul").parentNode.querySelector("h2").before(count);
  update();
}
