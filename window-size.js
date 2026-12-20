// The grip changes only the floating desktop window.
const resizeGrip = document.createElement("button");
resizeGrip.type = "button";
resizeGrip.className = "window-resize";
resizeGrip.setAttribute("aria-label", "Resize window. Use arrow keys, or double-click to reset");
resizeGrip.title = "Drag to resize · double-click to reset";
panel.append(resizeGrip);

function resetWindowSize() {
  if (panel.classList.contains("user-sized")) resetPosition();
  panel.style.removeProperty("--window-width");
  panel.style.removeProperty("--window-height");
  panel.classList.remove("user-sized");
}

function resizeWindow(dx, dy) {
  if (
    !isDesktop() ||
    onPhone() ||
    panel.hidden ||
    !wide.matches ||
    panel.classList.contains("expanded") ||
    isFullPage()
  )
    return;
  const rect = panel.getBoundingClientRect();
  const dock = nav.getBoundingClientRect();
  const header = menubar.getBoundingClientRect();
  const leftLimit = dock.height > dock.width && dock.right < innerWidth / 2 ? dock.right : 0;
  const topLimit = header.top < innerHeight / 2 ? header.bottom : 0;
  const bottomLimit = dock.width >= dock.height && dock.top > innerHeight / 2 ? dock.top : innerHeight;
  const maxWidth = Math.max(0, innerWidth - leftLimit - 20);
  const maxHeight = Math.max(0, bottomLimit - topLimit - pet.offsetHeight - 20);
  // Leave room for the desktop game controls and project editor at minimum width.
  const width = Math.min(maxWidth, Math.max(740, rect.width + dx));
  const height = Math.min(maxHeight, Math.max(240, rect.height + dy));
  panel.classList.add("user-sized");
  panel.style.setProperty("--window-width", width + "px");
  panel.style.setProperty("--window-height", height + "px");
  // Grid placement recenters on size changes. Keep the opposite corner anchored.
  const left = Math.max(leftLimit + 10, Math.min(rect.left, innerWidth - width - 10));
  const top = Math.max(topLimit + pet.offsetHeight + 10, Math.min(rect.top, bottomLimit - height - 10));
  panel.style.setProperty("--x", left - panel.offsetLeft + "px");
  panel.style.setProperty("--y", top - panel.offsetTop + "px");
}

let resizeDrag;
resizeGrip.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || !event.isPrimary) return;
  event.preventDefault();
  resizeDrag = { x: event.clientX, y: event.clientY };
  resizeGrip.setPointerCapture(event.pointerId);
});
resizeGrip.addEventListener("pointermove", (event) => {
  if (!resizeDrag || !resizeGrip.hasPointerCapture(event.pointerId)) return;
  resizeWindow(event.clientX - resizeDrag.x, event.clientY - resizeDrag.y);
  resizeDrag = { x: event.clientX, y: event.clientY };
});
resizeGrip.addEventListener("lostpointercapture", () => {
  resizeDrag = null;
});
resizeGrip.addEventListener("dblclick", resetWindowSize);
resizeGrip.addEventListener("keydown", (event) => {
  const step = event.shiftKey ? 40 : 10;
  const deltas = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
  if (event.key === "Home") {
    event.preventDefault();
    resetWindowSize();
  } else if (deltas[event.key]) {
    event.preventDefault();
    resizeWindow(...deltas[event.key]);
  }
});
window.addEventListener("hashchange", resetWindowSize);
window.addEventListener("resize", resetWindowSize);
