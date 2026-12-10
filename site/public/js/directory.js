// Progressive-enhancement filter for /directory/.
const searchInput = document.querySelector("[data-dir-search]");
const buttons = Array.from(document.querySelectorAll("[data-dir-filter]"));
const items = Array.from(document.querySelectorAll("[data-dir-item]"));
const countEl = document.querySelector("[data-dir-count]");

let activeKind = "all";

function applyFilter() {
  const query = (searchInput && "value" in searchInput ? String(searchInput.value) : "").trim().toLowerCase();
  let visible = 0;
  for (const item of items) {
    const kind = item.getAttribute("data-kind") || "";
    const text = (item.getAttribute("data-search") || "").toLowerCase();
    const matchKind = activeKind === "all" || kind === activeKind;
    const matchText = !query || text.includes(query);
    const show = matchKind && matchText;
    if (show) {
      item.removeAttribute("hidden");
      visible += 1;
    } else {
      item.setAttribute("hidden", "");
    }
  }
  if (countEl) {
    countEl.textContent = `Showing ${visible} of ${items.length} entries`;
  }
}

for (const btn of buttons) {
  btn.addEventListener("click", () => {
    activeKind = btn.getAttribute("data-dir-filter") || "all";
    for (const b of buttons) {
      b.setAttribute("aria-pressed", b === btn ? "true" : "false");
    }
    applyFilter();
  });
}

if (searchInput) {
  searchInput.addEventListener("input", applyFilter);
}
