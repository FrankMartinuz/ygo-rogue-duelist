// The buttons of the Language window (main menu flag, Settings > Display). Imported by mobile.js.
import { LANGUAGES, currentLanguage } from "../core/i18n.js";

// One button per language, in its own name (never translated) and without a flag; the language in use is filled and has a tick.
export function languageListMarkup() {
  const current = currentLanguage();
  return `<div class="window-body"><div class="language-list">${LANGUAGES.map(
    ([code, name]) =>
      code === current
        ? `<button data-do="set-language" data-lang="${code}" class="active main-action" aria-current="true"><span data-no-i18n>${name}</span><b class="language-tick" aria-hidden="true">✓</b></button>`
        : `<button data-do="set-language" data-lang="${code}" class="" data-no-i18n><span>${name}</span></button>`,
  ).join("")}</div></div>`;
}
