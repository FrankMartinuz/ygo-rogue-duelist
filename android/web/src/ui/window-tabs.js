// The row of tabs under a window's title (mockups of 2026-12-31): one look for every window that has parts or a filter.
// Looks: styles/mobile/_61-windows.scss. Used by the duel log and the pile windows.

/** tabs: [key, label] in order; attr: the data attribute that carries the key; current: the open one. */
export const tabsMarkup = (tabs, attr, current, label) =>
  `<nav class="window-tabs" role="tablist" aria-label="${label}">${tabs.map(([key, text]) => `<button type="button" role="tab" ${attr}="${key}" aria-selected="${key === current}">${text}</button>`).join("")}</nav>`;

/** Marks `button` as the open tab of its row. */
export function openTab(button) {
  for (const tab of button.parentElement.children)
    tab.setAttribute("aria-selected", String(tab === button));
}
