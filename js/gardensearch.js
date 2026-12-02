// The search page already contains the public index (task 0026).
const controls = document.querySelector("[data-garden-controls]");
if (controls) {
  const input = controls.querySelector("input");
  const count = controls.querySelector("[data-garden-count]");
  const entries = Array.from(document.querySelectorAll("[data-garden-text]"), (item) =>
    [item, item.dataset.gardenText.toLowerCase()]);
  function search() {
    const words = input.value.toLowerCase().trim().split(/\s+/);
    let visible = 0;
    for (const [item, text] of entries) {
      item.hidden = !words.every((word) => text.includes(word));
      if (!item.hidden) visible++;
    }
    count.textContent = visible + (visible === 1 ? " entry" : " entries");
  }
  input.addEventListener("input", search);
  controls.hidden = false;
  search();
}
