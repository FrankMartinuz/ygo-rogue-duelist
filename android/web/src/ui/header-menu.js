// On phones a screen's header keeps its title, LP and coins, and its buttons open from one menu button. Wider screens show
// the buttons in the header (styles/mobile/_53-route-lanes.scss). Called by mobile.js after it draws a screen.
const LINES =
  '<svg class="navigation-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';

export function mountHeaderMenu(page) {
  const header = page?.querySelector(":scope > header"),
    tools = header?.querySelector(".tools");
  if (!tools) return;
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "navigation-icon-button header-menu-toggle";
  toggle.setAttribute("aria-label", "Menu");
  toggle.innerHTML = LINES;
  const show = (open) => {
    header.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", open);
  };
  show(false);
  tools.append(toggle);
  header.classList.add("has-menu");
  toggle.addEventListener("click", () =>
    show(!header.classList.contains("menu-open")),
  );
  // A press anywhere else on the page closes it; a press on one of its buttons does too, after doing its work.
  page.addEventListener("click", (event) => {
    if (!event.target.closest(".header-menu-toggle")) show(false);
  });
  header.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !header.classList.contains("menu-open"))
      return;
    event.stopPropagation();
    show(false);
    toggle.focus();
  });
}
