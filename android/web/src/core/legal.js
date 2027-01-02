// The "Legal and privacy" window: who owns what, how to ask for a removal, the source code, and what the online servers
// keep. Italian for players who chose Italian, English for everyone else. The privacy part describes what the code in
// multiplayer/ does: change it together with them.
import { BUILD, EDITION, ORIGINAL } from "./edition.js";

const escape = (text) =>
  String(text).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const link = (url, text = url) =>
  `<a target="_blank" rel="noopener noreferrer" href="${escape(url)}">${escape(text)}</a>`;
const contactLink = (contact) =>
  /^https:\/\//.test(contact)
    ? link(contact)
    : link("mailto:" + contact, contact);
// The exact code of this build when the commit is known.
export const sourceURL = (edition = EDITION, build = BUILD) =>
  edition.repository &&
  edition.repository + (build.commit ? "/tree/" + build.commit : "");

const TEXTS = {
  en: {
    project: "An unofficial fan project",
    about: (name) =>
      `${name} is an amateur game made by fans. It is not made, approved or sponsored by Konami and has no connection with it.`,
    rights:
      "Yu-Gi-Oh!, its cards, characters, names, artwork and music belong to Kazuki Takahashi, Konami and their other rights holders. This project claims no rights over them.",
    money:
      "The game is free and earns nothing: no sales, no advertising, no subscriptions, no donations.",
    removal: "Removal requests",
    ask: (contact) =>
      `If you hold rights to something in this game and want it taken down, write to ${contact}. It will be removed.`,
    noContact: "A contact for removal requests will be given here.",
    credit: "Credits and source code",
    original: (author, url) =>
      `This is a modified version of YGO Rogue Duelist by ${author} (${url}), who released it for anyone to reuse. ${author} doesn't run this version and isn't responsible for it.`,
    engine: `Duels run on the rules engine and card scripts of ${link("https://github.com/ProjectIgnis", "Project Ignis")} / ${link("https://github.com/edo9300/edopro", "EDOPro")}, under the AGPL-3.0 license. Card data and pictures come partly from ${link("https://ygoprodeck.com/", "YGOPRODeck")}. The full list is in Settings › About and Tutorial › Credits.`,
    source: (url) => `Source code of this version: ${url}`,
    privacy: "Privacy",
    local:
      "Your progress is saved on your device. There are no accounts, no advertising and no tracking by third parties. What goes online is listed here.",
    rows: (open) => [
      [
        "Cloud save",
        "Only if you turn it on. The save is encrypted on your device and the server can't read it. It keeps the encrypted copy, an identifier and the time, and deletes them after 365 days without updates.",
      ],
      [
        "Linked devices",
        "Only if you link them. The server keeps unlocks, achievements, card sleeves and challenge levels under a random identifier, until you ask for their removal.",
      ],
      [
        "Online play",
        "The server keeps the name you choose, your cards and the room while they are needed, usually about a day. Chat is passed on and not stored. Duels may connect the players directly: then your opponent's device can see your IP address.",
      ],
      [
        "Replays and reports",
        "Sent only when you press the button: the duel's moves, Decks and relics, the game version, the time and what you write. " +
          (open
            ? "They are deleted after 30 days."
            : "They are kept until whoever runs the site deletes them."),
      ],
      [
        "Statistics",
        "Anonymous totals, such as duels won, without an identifier for you or your device. You can turn them off in Settings › Replays & Stats.",
      ],
      [
        "IP address",
        "Used for a moment to limit abuse and never saved by the game. The site runs on Cloudflare, which processes it to deliver the pages.",
      ],
      [
        "Other sites",
        "Looking for mods, their updates and their pictures contacts GitHub, gh-proxy.org and the original author's Mod Maker. If the online servers don't answer, the game contacts GitHub to see whether your connection works. Reports on GitHub are public and follow its rules.",
      ],
    ],
    erase: (contact) =>
      `${contact ? `To have online data deleted, write to ${contact}.` : "A contact for having online data deleted will be given here."} Data on your device goes away when you clear the site's data in the browser.`,
  },
  it: {
    project: "Un progetto amatoriale non ufficiale",
    about: (name) =>
      `${name} è un gioco amatoriale fatto da appassionati. Non è realizzato, approvato o sponsorizzato da Konami e non ha legami con essa.`,
    rights:
      "Yu-Gi-Oh!, le carte, i personaggi, i nomi, le illustrazioni e le musiche appartengono a Kazuki Takahashi, a Konami e agli altri titolari dei diritti. Questo progetto non rivendica alcun diritto su di essi.",
    money:
      "Il gioco è gratuito e non genera guadagni: niente vendite, pubblicità, abbonamenti o donazioni.",
    removal: "Richieste di rimozione",
    ask: (contact) =>
      `Se hai i diritti su qualcosa presente nel gioco e vuoi che sia tolto, scrivi a ${contact}. Verrà rimosso.`,
    noContact: "Qui sarà indicato un contatto per le richieste di rimozione.",
    credit: "Crediti e codice sorgente",
    original: (author, url) =>
      `Questa è una versione modificata di YGO Rogue Duelist di ${author} (${url}), che lo ha pubblicato lasciandone libero il riutilizzo. ${author} non gestisce questa versione e non ne è responsabile.`,
    engine: `I duelli usano il motore delle regole e gli script delle carte di ${link("https://github.com/ProjectIgnis", "Project Ignis")} / ${link("https://github.com/edo9300/edopro", "EDOPro")}, con licenza AGPL-3.0. Dati e immagini delle carte vengono in parte da ${link("https://ygoprodeck.com/", "YGOPRODeck")}. L'elenco completo è nei Crediti, nella sezione Informazioni delle Impostazioni.`,
    source: (url) => `Codice sorgente di questa versione: ${url}`,
    privacy: "Privacy",
    local:
      "I progressi sono salvati sul tuo dispositivo. Non ci sono account, pubblicità o tracciamento di terze parti. Qui è elencato ciò che va online.",
    rows: (open) => [
      [
        "Salvataggio cloud",
        "Solo se lo attivi. Il salvataggio è cifrato sul tuo dispositivo e il server non può leggerlo. Il server tiene la copia cifrata, un identificativo e l'ora, e li cancella dopo 365 giorni senza aggiornamenti.",
      ],
      [
        "Dispositivi collegati",
        "Solo se li colleghi. Il server tiene sblocchi, obiettivi, bustine protettive e livelli sfida sotto un identificativo casuale, finché non ne chiedi la rimozione.",
      ],
      [
        "Gioco online",
        "Il server tiene il nome che scegli, le tue carte e la stanza finché servono, di solito circa un giorno. La chat viene inoltrata e non conservata. Nei duelli i giocatori possono essere collegati direttamente: in quel caso il dispositivo dell'avversario può vedere il tuo indirizzo IP.",
      ],
      [
        "Replay e segnalazioni",
        "Inviati solo quando premi il pulsante: mosse, deck e reliquie del duello, versione del gioco, ora e ciò che scrivi. " +
          (open
            ? "Sono cancellati dopo 30 giorni."
            : "Restano finché chi gestisce il sito non li cancella."),
      ],
      [
        "Statistiche",
        "Totali anonimi, come i duelli vinti, senza un identificativo tuo o del dispositivo. Si disattivano nelle Impostazioni, sezione Replay e statistiche.",
      ],
      [
        "Indirizzo IP",
        "Usato per un momento per limitare gli abusi e mai salvato dal gioco. Il sito è su Cloudflare, che lo tratta per consegnare le pagine.",
      ],
      [
        "Altri siti",
        "La ricerca delle mod, dei loro aggiornamenti e delle loro immagini contatta GitHub, gh-proxy.org e il Mod Maker dell'autore originale. Se i server online non rispondono, il gioco contatta GitHub per capire se la connessione funziona. Le segnalazioni su GitHub sono pubbliche e seguono le sue regole.",
      ],
    ],
    erase: (contact) =>
      `${contact ? `Per far cancellare i dati online scrivi a ${contact}.` : "Qui sarà indicato un contatto per far cancellare i dati online."} I dati sul dispositivo spariscono cancellando i dati del sito nel browser.`,
  },
};
// Shown once, the first time the game opens: the heart of the notices, in the same two languages.
export function firstNotice(language, edition = EDITION) {
  const lang = language === "it" ? "it" : "en",
    text = TEXTS[lang];
  return {
    title: text.project,
    body: `<div class="legal-window" data-no-i18n lang="${lang}">${[
      text.about(escape(edition.name)),
      text.rights,
      text.money,
    ]
      .map((line) => `<p>${line}</p>`)
      .join("")}</div>`,
  };
}
// The window's body. data-no-i18n: the text is already in the player's language or in English.
export function legalMarkup(language, edition = EDITION, build = BUILD) {
  const lang = language === "it" ? "it" : "en",
    text = TEXTS[lang],
    contact = edition.contact && contactLink(edition.contact),
    source = sourceURL(edition, build);
  const part = (title, ...lines) =>
    `<h3>${title}</h3>${lines
      .filter(Boolean)
      .map((line) => `<p>${line}</p>`)
      .join("")}`;
  return `<div class="legal-window" data-no-i18n lang="${lang}">${part(text.project, text.about(escape(edition.name)), text.rights, text.money)}${part(text.removal, contact ? text.ask(contact) : text.noContact)}${part(text.credit, text.original(ORIGINAL.author, link(ORIGINAL.repository)), text.engine, source && text.source(link(source)))}${part(text.privacy, text.local)}<dl>${text
    .rows(build.open)
    .map(([name, line]) => `<dt>${name}</dt><dd>${line}</dd>`)
    .join("")}</dl><p>${text.erase(contact)}</p></div>`;
}
