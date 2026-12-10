// Progressive-enhancement copy helper for /ai/ snippets.
const statusEl = document.querySelector("[data-copy-status]");

for (const button of document.querySelectorAll("button[data-copy]")) {
  const original = button.textContent || "Copy";
  button.hidden = false;
  button.addEventListener("click", async () => {
    const id = button.getAttribute("data-copy");
    const target = id ? document.getElementById(id) : null;
    const text = target ? target.textContent || "" : "";
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ok = false;
    }
    if (!ok && target) {
      const range = document.createRange();
      range.selectNodeContents(target);
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(range);
      }
    }
    button.textContent = ok ? "Copied" : "Selected";
    if (statusEl) {
      statusEl.textContent = ok
        ? "Copied to clipboard."
        : "Clipboard unavailable. Text selected for manual copy.";
    }
    window.setTimeout(() => {
      button.textContent = original;
    }, 2000);
  });
}
