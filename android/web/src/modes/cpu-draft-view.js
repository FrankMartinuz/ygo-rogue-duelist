// The screens of CPU Draft (rules in cpu-draft.js): start, a pick, a relic, the five opponents and the result, all in the
// game's page frame. mobile.js makes one CPUDraft, sends it every "cpu-draft:..." button and plays its duels as Free
// Duels. Looks in styles/mobile/_78-cpu-draft.scss.
import {
  DRAFT_RULES,
  draftDeck,
  draftDuelSetup,
  draftPhase,
  draftRecord,
  loadDraft,
  newDraft,
  pickNumber,
  recordDraftDuel,
  recordFinishedDraft,
  saveDraft,
  takePair,
  takeRelic,
} from "./cpu-draft.js";
import { relicArtwork, relicImage } from "../cosmetics/ui-art.js";

/** Every button of this mode starts its data-do with this. */
export const DRAFT_ACTION = "cpu-draft:";
const TYPE_MONSTER = 1,
  TYPE_SPELL = 2;
const PICKS = Object.values(DRAFT_RULES.picks).reduce((a, b) => a + b, 0);
const CHECK =
  '<svg class="draft-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-label="Won"><path d="M20 6 9 17l-5-5"/></svg>';
// Texts stay whole in their own element, so the translator finds them.
const tag = (text, tone = "") =>
  `<span class="draft-tag ${tone}">${text}</span>`;

export class CPUDraft {
  /**
   * host: {content() with the CPU decks, esc, image(id), cardTile(id), page(title, body), dialog(title, body),
   * closeDialog(), character() of the player, duel(setup), exit()}.
   */
  constructor(host) {
    this.host = host;
    this.content = host.content;
    this.draft = loadDraft(this.content);
    this.chosen = null;
  }
  button(label, action, extra = "", cls = "") {
    return `<button class="${cls}" data-do="${DRAFT_ACTION}${action}" ${extra}>${label}</button>`;
  }
  card(id) {
    return this.cards.get(id);
  }
  get cards() {
    return (this.byId ??= new Map(this.content.cards.map((c) => [c.id, c])));
  }
  render() {
    const phase = this.draft ? draftPhase(this.draft) : "start",
      { title, head = "", body, foot } = this[phase]();
    this.host.page(
      title,
      `<div class="cpu-draft cpu-draft-${phase}">${head ? `<div class="draft-status">${head}</div>` : ""}<div class="draft-body">${body}</div><div class="draft-foot">${foot}</div></div>`,
    );
  }

  // ---- Screens, one per phase ----
  start() {
    const step = (number, title, text) =>
        `<li><b>${number}</b><div><h3>${title}</h3><p>${text}</p></div></li>`,
      record = draftRecord();
    return {
      title: "CPU Draft",
      body: `<ol class="draft-steps">${step(1, "Build a deck", "Pick one pair of cards out of three, twenty times.")}${step(2, "Win five duels", "Each opponent is stronger than the last. After a win, choose a relic.")}${step(3, "Two defeats end the draft", "After the first one you play the same duel again.")}</ol>${record.played ? this.recordLine(record) : ""}`,
      foot: this.button("Start draft", "new", "", "primary"),
    };
  }
  recordLine(record) {
    const total = DRAFT_RULES.duels.length;
    return `<div class="draft-record">${tag(`Best result: ${record.best} / ${total}`, "gold")}${tag(`Drafts played: ${record.played}`)}${tag(`Perfect drafts: ${record.perfect}`)}</div>`;
  }
  pick() {
    const count = (test) =>
      this.draft.cards.filter((id) => test(this.card(id).data.type)).length;
    const monsters = count((type) => type & TYPE_MONSTER),
      spells = count((type) => type & TYPE_SPELL),
      traps = this.draft.cards.length - monsters - spells;
    return {
      title: "Pick a pair",
      head: `${tag(`Pick ${pickNumber(this.draft)} / ${PICKS}`)}<span class="draft-counts"><span>${monsters} Monsters</span><span>${spells} Spells</span><span>${traps} Traps</span></span>`,
      body: `<div class="draft-options">${this.draft.offer.map((pair, index) => this.pairOption(pair, index)).join("")}</div>`,
      foot: `<p class="draft-hint">Tap a card to read it, its name to choose the pair.</p>${this.deckButton()}${this.confirmButton("Take this pair")}`,
    };
  }
  pairOption({ cards, from }, index) {
    const { esc, image } = this.host,
      name = (id) => esc(this.card(id).name);
    return `<section class="draft-option ${this.chosen === index ? "chosen" : ""}"><div class="draft-pair">${cards.map((id) => `<button data-inspect="${id}" aria-label="${name(id)}"><img src="${image(id)}" alt="${name(id)}" draggable="false"></button>`).join("")}</div>${this.button(`${cards.map((id) => `<b>${name(id)}</b>`).join("")}<small>${esc(this.content.characters[from].name)}</small>`, "choose", `data-index="${index}" aria-pressed="${this.chosen === index}"`, "draft-choose")}</section>`;
  }
  relic() {
    const { esc } = this.host,
      option = (key, index) => {
        const [name, , text] = this.content.artifacts[key];
        return `<section class="draft-option draft-relic ${this.chosen === index ? "chosen" : ""}">${this.button(`${relicArtwork(relicImage(this.content.artifactInfo?.[key]?.art))}<span><b>${esc(name)}</b><small>${esc(text)}</small></span>`, "choose", `data-index="${index}" aria-pressed="${this.chosen === index}"`, "draft-choose")}</section>`;
      };
    return {
      title: "Choose a relic",
      head: this.standing(),
      body: `<div class="draft-options">${this.draft.relicOffer.map(option).join("")}</div>`,
      foot: `${this.deckButton()}${this.confirmButton("Take this relic")}`,
    };
  }
  duel() {
    return {
      title: "Next duel",
      head: this.standing(),
      body: `${this.ladder()}${this.relicRow()}`,
      foot: `${this.deckButton()}${this.button("Start duel", "duel", "", "primary")}`,
    };
  }
  over() {
    const won = this.draft.wins >= this.draft.opponents.length;
    return {
      title: won ? "Perfect draft!" : "The draft is over",
      head: this.standing(),
      body: `${this.ladder()}${this.relicRow()}${this.recordLine(draftRecord())}`,
      foot: `${this.deckButton()}${this.button("New draft", "new", "", "primary")}`,
    };
  }

  // ---- Parts ----
  standing() {
    const { wins, defeats, opponents } = this.draft;
    return `${tag(`Duels won: ${wins} / ${opponents.length}`, "green")}${tag(`Defeats: ${defeats} / ${DRAFT_RULES.defeats}`, defeats ? "red" : "")}`;
  }
  // The five opponents; those after the next one stay hidden.
  ladder() {
    const { wins, opponents } = this.draft,
      over = draftPhase(this.draft) === "over";
    return `<ol class="draft-ladder">${opponents
      .map(({ id }, index) => {
        const known = index <= wins,
          duelist = this.content.characters[id],
          state =
            index < wins
              ? "won"
              : index === wins
                ? over
                  ? "lost"
                  : "next"
                : "";
        return `<li class="${state}">${known ? `<img src="assets/${duelist.sprite}" alt="" draggable="false">` : "<i>?</i>"}<div><small>Duel ${index + 1}</small><b>${known ? this.host.esc(duelist.name) : "Unknown opponent"}</b></div>${state === "won" ? CHECK : ""}</li>`;
      })
      .join("")}</ol>`;
  }
  relicRow() {
    const { relics } = this.draft;
    return relics.length
      ? `<section class="draft-relics"><h3>Your relics</h3><div>${relics.map((key) => `<button data-do="${DRAFT_ACTION}relic" data-key="${key}" aria-label="${this.host.esc(this.content.artifacts[key][0])}">${relicArtwork(relicImage(this.content.artifactInfo?.[key]?.art))}</button>`).join("")}</div></section>`
      : "";
  }
  deckButton() {
    return this.button(
      "View deck",
      "deck",
      this.draft.cards.length ? "" : "disabled",
    );
  }
  confirmButton(label) {
    return this.button(
      label,
      "confirm",
      this.chosen === null ? "disabled" : "",
      "primary",
    );
  }
  showDeck() {
    const { main, extra } = draftDeck(this.draft, this.content),
      kind = (id) => {
        const { type } = this.card(id).data;
        return type & TYPE_MONSTER ? 0 : type & TYPE_SPELL ? 1 : 2;
      },
      sorted = [...main].sort(
        (a, b) =>
          kind(a) - kind(b) ||
          (this.card(b).level || 0) - (this.card(a).level || 0) ||
          this.card(a).name.localeCompare(this.card(b).name),
      ),
      grid = (ids) =>
        `<div class="cardgrid pile-pictures">${ids.map((id) => this.host.cardTile(id)).join("")}</div>`;
    this.host.dialog(
      "Your deck",
      `<div class="window-body"><h3>Main Deck: ${main.length}</h3>${grid(sorted)}${extra.length ? `<h3>Extra Deck: ${extra.length}</h3><p>Fusion Monsters whose materials are all in your deck join it by themselves.</p>${grid(extra)}` : ""}</div>${draftPhase(this.draft) === "over" ? "" : `<div class="window-actions">${this.button("Abandon draft", "abandon")}</div>`}`,
    );
  }

  // ---- Buttons ----
  /** One button of this mode: `name` is its data-do after DRAFT_ACTION, `el` the button. */
  act(name, el) {
    const { host } = this;
    if (name === "deck") return this.showDeck();
    if (name === "duel")
      return host.duel(
        draftDuelSetup(this.draft, this.content, host.character()),
      );
    if (name === "relic") {
      const [title, , text] = this.content.artifacts[el.dataset.key];
      return host.dialog(
        host.esc(title),
        `<div class="window-body"><p>${host.esc(text)}</p></div>`,
      );
    }
    if (name === "abandon")
      return host.dialog(
        "Abandon draft",
        `<div class="window-body"><p>This deck and its duels are lost. The draft does not count in your record.</p></div><div class="window-actions">${this.button("Keep playing", "close")}${this.button("Abandon draft", "drop", "", "primary")}</div>`,
      );
    if (name === "close") return host.closeDialog();
    if (name === "drop") {
      host.closeDialog();
      this.draft = null;
    } else if (name === "new") this.draft = newDraft(this.content);
    else if (name === "choose") {
      this.chosen = Number(el.dataset.index);
      return this.render();
    } else if (name === "confirm" && this.chosen !== null) {
      if (draftPhase(this.draft) === "pick")
        takePair(this.draft, this.chosen, this.content);
      else takeRelic(this.draft, this.chosen);
    } else return;
    this.chosen = null;
    saveDraft(this.draft);
    this.render();
  }
  /** A duel's result (0 the player, 1 the CPU, 2 a draw). Returns the lines of the result window. */
  finishDuel(winner) {
    recordDraftDuel(this.draft, winner, this.content);
    saveDraft(this.draft);
    const { wins, defeats, opponents } = this.draft,
      over = draftPhase(this.draft) === "over";
    if (over) recordFinishedDraft(this.draft);
    return [
      winner === 2
        ? "A draw does not count: you play this duel again."
        : over
          ? winner === 0
            ? "You won every duel of the draft!"
            : "That was your last defeat: the draft is over."
          : winner === 0
            ? "You move on to the next opponent."
            : "You can still play this duel again.",
      `Duels won: ${wins} / ${opponents.length}`,
      `Defeats: ${defeats} / ${DRAFT_RULES.defeats}`,
    ];
  }
}
