(() => {
  const code = document.getElementById("sdk-quickstart");
  const copy = document.getElementById("copy-sdk-top-btn");
  const tabs = document.querySelectorAll(".plat-tab");
  const activeTab = document.querySelector(".plat-tab.is-active");
  const commands = activeTab ? { [activeTab.dataset.plat]: code.textContent } : {};
  for (const template of document.querySelectorAll("template[data-platform]")) {
    commands[template.dataset.platform] = template.content.textContent;
  }

  const label = copy.textContent;
  let reset;
  for (const tab of tabs) {
    tab.addEventListener("click", () => {
      for (const button of tabs) {
        button.classList.toggle("is-active", button === tab);
        button.setAttribute("aria-pressed", String(button === tab));
      }
      code.textContent = commands[tab.dataset.plat];
      code.setAttribute("aria-label", tab.textContent + " commands");
      code.scrollLeft = 0;
      copy.textContent = label;
    });
  }

  copy.addEventListener("click", async () => {
    const text = code.textContent;
    clearTimeout(reset);
    try {
      await navigator.clipboard.writeText(text);
      if (code.textContent !== text) return;
      copy.textContent = "Copied";
    } catch {
      if (code.textContent !== text) return;
      window.getSelection()?.selectAllChildren(code);
      copy.textContent = "Copy selected text";
    }
    reset = setTimeout(() => { copy.textContent = label; }, 2500);
  });
})();
