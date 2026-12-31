// The shadow relic screen (mockup approved 2026-12-31): a tap marks a relic, and one button below takes the marked one.
// mobile.js and tag-ui.js draw a button in every relic's box, as they always did; mountShadowChoice hides those and
// passes the press on to the marked relic's own button, so both screens keep their actions. Layout: _62-run-screens.scss.

export function mountShadowChoice(page, { tr = (text) => text } = {}) {
  const footer = page?.querySelector(":scope > footer"),
    options = [...(page?.querySelectorAll(".cursed-options > article") || [])],
    own = (option) => option.querySelector(":scope > button:not(.fusion-hint)");
  if (!footer || !options.length) return;
  page.classList.add("picks-one");
  const take = document.createElement("button");
  take.type = "button";
  take.className = "primary shadow-take";
  take.textContent = tr("Choose relic");
  take.disabled = true;
  footer.append(take);
  let marked = null;
  const mark = (option) => {
    marked = option;
    for (const each of options)
      each.setAttribute("aria-pressed", String(each === option));
    take.textContent = tr("Take {0}").replace(
      "{0}",
      option.querySelector("h2").textContent,
    );
    take.disabled = !own(option) || own(option).disabled;
  };
  for (const option of options) {
    option.tabIndex = 0;
    option.setAttribute("role", "button");
    option.setAttribute("aria-pressed", "false");
    option.addEventListener("click", (event) => {
      if (!event.target.closest("button")) mark(option);
    });
    option.addEventListener("keydown", (event) => {
      if (event.target !== option || !["Enter", " "].includes(event.key))
        return;
      event.preventDefault();
      mark(option);
    });
  }
  take.addEventListener("click", (event) => {
    event.stopPropagation();
    if (marked) own(marked).click();
  });
}
