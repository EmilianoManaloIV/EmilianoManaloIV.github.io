// The build indexes only published writing. The ordinary R&D lists also work
// without scripts. Search stays local to this page (task 0031).
const controls = document.querySelector("[data-garden-controls]");
if (controls) {
  const input = controls.querySelector("input");
  const count = controls.querySelector("[data-garden-count]");
  const results = document.querySelector("[data-garden-results]");
  const browse = document.querySelector("[data-rd-browse]");
  const archive = document.getElementById("entries");
  const entries = Array.from(results.children, (item) => [item, item.dataset.gardenText.toLowerCase()]);
  function search() {
    const query = input.value.trim().toLowerCase();
    const words = query.split(/\s+/);
    let matches = 0;
    for (const [item, text] of entries) {
      item.hidden = !words.every((word) => text.includes(word));
      if (!item.hidden) matches++;
    }
    results.hidden = !query;
    browse.hidden = archive.hidden = Boolean(query);
    count.textContent = !query ? "" : matches ? matches + (matches === 1 ? " result" : " results") :
      "No matches. Try another word or clear your search.";
  }
  input.addEventListener("input", search);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && input.value) {
      event.preventDefault();
      input.value = "";
      search();
    }
  });
  controls.hidden = false;
  search();
}
