// Draws the portraits of the Synchro era's original duelists (assets/data/synchro-duelists.json): flat shapes with one
// shadow tone and a dark outline, on a transparent square. Original drawings, no outside source.
// Run: node tools/portraits/draw_synchro_portraits.mjs [folder]   (Playwright; CHROMIUM=path picks another Chromium)
// To change a look, edit that duelist's colours or shapes below and run it again.
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const SIZE = 550;
const INK = "#1b1a26";

const shape = (d, fill, width = 4) =>
  `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;
const tone = (d, fill, opacity = 1) =>
  `<path d="${d}" fill="${fill}" opacity="${opacity}"/>`;
const line = (d, width = 3, color = INK) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** The same markup on both sides of the vertical axis x = 275. */
const mirror = (markup) =>
  `${markup}<g transform="translate(550 0) scale(-1 1)">${markup}</g>`;

/** Neck, face, ears, nose and eyes. jaw widens the chin; stern lowers the brows. */
function head({
  skin,
  shade,
  iris,
  brow,
  jaw = 0,
  stern = false,
  lashes = false,
  lip,
  mouth,
}) {
  const j = jaw;
  const brows = stern ? "M222 148 L262 160" : "M222 148 Q240 139 260 148";
  const eye = `
    <path d="M222 168 Q240 ${stern ? 158 : 153} 260 170 Q256 188 240 188 Q226 187 222 168Z" fill="#fff"/>
    <ellipse cx="243" cy="172" rx="9" ry="${stern ? 11 : 14}" fill="${iris}"/><ellipse cx="243" cy="174" rx="4.5" ry="7" fill="${INK}"/>
    <circle cx="239.500" cy="166" r="3.2" fill="#fff"/>
    ${line(`M219 170 Q238 ${stern ? 156 : 150} 262 171`, lashes ? 6 : 5)}${lashes ? line("M220 169 L212 163", 4) : ""}
    ${line("M228 188 Q240 192 252 187", 2)}${line(brows, 5, brow)}`;
  return `
    ${shape("M246 218 L244 270 L275 300 L306 270 L304 218Z", skin)}
    ${tone("M247 226 Q275 262 303 226 L304 244 Q275 274 246 246Z", shade)}
    ${mirror(shape(`M${207 - j / 2} 164 Q192 158 196 180 Q200 200 ${212 - j / 2} 200Z`, skin, 3.5))}
    ${shape(`M205 120 Q200 180 ${214 - j} 208 Q${232 - j} 240 ${262 - j} 254 Q275 260 ${288 + j} 254 Q${318 + j} 240 ${336 + j} 208 Q350 180 345 120 Q275 60 205 120Z`, skin)}
    ${tone("M207 124 Q275 92 343 124 L342 146 Q275 118 208 146Z", shade)}
    ${mirror(eye)}
    ${line("M277 194 L271 210 L278 211", 2.5)}
    ${lip ? tone("M260 228 Q275 222 290 228 Q275 239 260 228Z", lip) : ""}
    ${line(mouth, 3)}`;
}

const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">${body}</svg>`;

function astra() {
  const suit = "#3d4152";
  const dark = "#2a2d3b";
  const teal = "#5cc8c0";
  const tealDark = "#3a9c98";
  const hair = "#2c2b3d";
  return svg(`
    ${shape("M204 90 Q176 150 186 236 L214 226 L206 160Z M346 90 Q374 150 364 236 L336 226 L344 160Z", "#201f2e")}
    ${shape("M150 300 Q96 322 84 400 L70 552 L150 552 L170 400Z", suit)}
    ${shape("M400 300 Q454 322 462 388 L480 470 L420 500 L382 400Z", suit)}
    ${shape("M238 262 Q176 282 148 302 Q156 420 178 552 L372 552 Q394 420 402 302 Q374 282 312 262 L275 304Z", suit)}
    ${tone("M152 306 Q160 430 182 550 L222 550 Q190 430 186 290Z", dark)}
    ${shape("M172 290 L204 276 L262 400 L262 552 L236 552 L232 410Z", teal, 3)}
    ${shape("M378 290 L346 276 L288 400 L288 552 L314 552 L318 410Z", teal, 3)}
    ${tone("M236 410 L246 440 L246 550 L237 550Z M314 410 L304 440 L304 550 L313 550Z", tealDark)}
    ${line("M275 304 L275 552", 4)}${tone("M270 330 h10 v16 h-10Z", "#d9dce8")}
    ${shape("M234 250 L222 276 L270 322 L275 302Z", dark)}${shape("M316 250 L328 276 L280 322 L275 302Z", dark)}
    ${shape("M150 298 Q108 312 94 360 L150 372 L172 330Z", teal, 3.5)}${shape("M400 298 Q442 312 456 360 L400 372 L378 330Z", teal, 3.5)}
    ${line("M104 424 L152 430", 3, teal)}${line("M100 446 L150 452", 3, teal)}
    <g transform="translate(6 4)">
      ${shape("M330 470 Q322 378 412 374 Q506 376 506 470 Q504 540 452 552 L372 552 Q332 530 330 470Z", "#eef0f6")}
      ${tone("M470 396 Q504 420 503 470 Q500 536 452 550 L430 550 Q478 500 470 396Z", "#c3c8d8")}
      ${shape("M336 452 Q398 428 470 446 Q478 486 460 508 Q394 522 342 504 Q332 480 336 452Z", "#25435a")}
      ${tone("M350 460 Q392 444 432 448 L404 506 Q372 510 350 500Z", teal, 0.55)}
      ${shape("M400 376 Q414 372 428 376 L432 434 Q416 430 398 433Z", teal, 3)}
    </g>
    ${shape("M462 384 Q496 400 494 440 Q470 470 434 462 Q414 458 416 444 Q446 444 452 424Z", dark)}
    ${line("M424 450 Q436 454 446 450 M434 440 Q446 446 458 440", 3, teal)}
    ${head({ skin: "#f2cdb0", shade: "#d9a78b", iris: "#2fa79f", brow: hair, lashes: true, mouth: "M258 229 Q276 240 294 224" })}
    ${shape("M222 70 L208 26 L246 46 L262 12 L286 42 L320 22 L324 70Z", hair)}
    ${shape("M198 176 Q176 92 226 52 Q280 18 334 54 Q376 92 352 176 L338 140 L330 168 L312 118 L296 152 L280 108 L254 156 L244 122 L220 168 L214 140Z", hair)}
    ${tone("M214 90 Q240 50 290 48 Q250 66 232 104Z", "#4b4a66")}
    ${shape("M282 40 Q318 44 330 78 Q342 120 330 168 L312 118 Q304 76 270 50Z", "#f4f5fb", 3.5)}
    ${tone("M320 84 Q332 120 328 152 L317 116Z", "#c9cde0")}`);
}

function iris() {
  const coat = "#7d2f4f";
  const coatDark = "#5b2039";
  const hair = "#a8324a";
  const hairDark = "#7c2338";
  const leaf = "#5f9a63";
  const rose = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
    ${shape("M-30 8 L-52 20 L-34 26Z M30 8 L52 20 L34 26Z", leaf, 3)}
    ${shape("M0 -30 Q28 -34 32 -6 Q36 24 0 32 Q-36 24 -32 -6 Q-28 -34 0 -30Z", "#e0566f", 3.5)}
    ${line("M-20 -8 Q0 -26 20 -6 Q22 14 0 16 Q-14 12 -10 0 Q0 -10 8 2", 3, "#8c2440")}</g>`;
  return svg(`
    ${shape("M200 80 Q132 150 148 260 Q116 330 142 410 Q166 380 176 400 Q190 350 210 360 L340 360 Q360 350 374 400 Q384 380 408 410 Q434 330 402 260 Q418 150 350 80Z", hairDark)}
    ${shape("M170 300 Q112 318 100 390 L84 552 L166 552 L182 400Z", coat)}${shape("M380 300 Q438 318 450 390 L466 552 L384 552 L368 400Z", coat)}
    ${shape("M240 264 Q196 284 168 302 Q190 400 186 470 L170 552 L380 552 L364 470 Q360 400 382 302 Q354 284 310 264 L275 340Z", coat)}
    ${tone("M172 306 Q194 400 190 470 L176 550 L214 550 Q226 420 200 290Z", coatDark)}
    ${shape("M240 264 L275 380 L310 264 L292 284 L275 300 L258 284Z", "#f0c9ae")}
    ${shape("M240 264 L214 282 L232 330 L275 420 L318 330 L336 282 L310 264 L275 380Z", "#2f3b33")}
    ${line("M275 420 L275 552", 4)}
    ${line("M200 552 Q216 500 196 462 Q182 430 206 400", 6, leaf)}${shape("M196 470 L176 462 L190 452Z M202 500 L224 494 L212 484Z M196 426 L176 418 L192 408Z", leaf, 2.5)}
    ${line("M350 552 Q334 500 354 462 Q368 430 344 400", 6, leaf)}${shape("M354 470 L374 462 L360 452Z M348 500 L326 494 L338 484Z", leaf, 2.5)}
    ${head({ skin: "#f6d4bd", shade: "#deac95", iris: "#5f9a4a", brow: hairDark, lashes: true, lip: "#c23f5a", mouth: "M260 228 Q276 234 291 226" })}
    ${shape("M196 210 Q166 110 218 58 Q275 16 332 58 Q384 110 354 210 Q346 160 326 124 Q300 130 268 96 Q246 136 214 142 Q202 170 196 210Z", hair)}
    ${tone("M222 74 Q262 38 316 62 Q262 60 228 112Z", "#cf5468")}
    ${shape("M196 200 Q176 250 186 300 Q196 330 180 356 Q160 320 164 270 Q166 220 192 168Z M354 200 Q374 250 364 300 Q354 330 370 356 Q390 320 386 270 Q384 220 358 168Z", hair)}
    ${rose(338, 84, 0.95)}${rose(275, 436, 0.62)}`);
}

function neuro() {
  const coat = "#e9ecf4";
  const coatDark = "#b9bfd4";
  const hair = "#c4cfe0";
  const glow = "#8f6fe0";
  return svg(`
    ${shape("M162 296 Q104 314 92 384 L76 552 L164 552 L184 400Z", coat)}
    ${shape("M388 296 Q446 314 456 384 L466 552 L384 552 L366 400Z", coat)}
    ${shape("M240 262 Q190 280 160 298 Q176 420 162 552 L388 552 Q374 420 390 298 Q360 280 310 262 L275 330Z", coat)}
    ${tone("M166 302 Q182 420 168 550 L204 550 Q216 420 194 288Z", coatDark)}
    ${shape("M242 262 L232 300 L262 552 L288 552 L318 300 L308 262 L275 300Z", "#473c6e")}
    ${tone("M236 302 L264 550 L274 550 L274 306 L256 290Z", "#352c55")}
    ${shape("M238 262 L206 290 L226 348 L210 362 L256 470 L246 330Z", coat)}${shape("M312 262 L344 290 L324 348 L340 362 L294 470 L304 330Z", coat)}
    ${shape("M240 246 L238 282 L275 306 L312 282 L310 246 L275 274Z", "#5b4d8c")}
    ${[330, 380, 430].map((y) => `<circle cx="275" cy="${y}" r="7" fill="${glow}" stroke="${INK}" stroke-width="3"/>`).join("")}
    <circle cx="430" cy="318" r="58" fill="${glow}" opacity=".22"/><circle cx="430" cy="318" r="40" fill="${glow}" opacity=".4"/>
    ${line("M398 318 Q414 296 430 318 T462 318", 5, "#efe8ff")}${line("M430 276 L430 288 M430 348 L430 360 M388 318 L380 318 M472 318 L480 318", 4, glow)}
    ${shape("M392 444 L470 438 Q484 490 462 530 L440 552 L372 552 Q390 500 392 444Z", coat)}${tone("M394 500 Q390 530 378 550 L404 550 Q412 490 400 450Z", coatDark)}
    ${shape("M398 452 Q392 420 404 396 L394 372 Q398 362 408 370 L420 392 L424 364 Q432 356 438 366 L440 392 L456 372 Q466 370 464 382 L454 408 Q474 400 476 410 Q468 434 462 448Z", "#473c6e")}
    ${head({ skin: "#e6c4ae", shade: "#c79c86", iris: glow, brow: "#8e9ab3", stern: true, mouth: "M256 230 Q278 236 296 222" })}
    ${shape("M200 184 Q176 110 214 66 Q262 22 322 48 Q378 78 350 184 L340 132 Q300 128 268 88 Q250 124 212 134Z", hair)}
    ${tone("M224 74 Q262 42 316 60 Q270 62 236 104Z", "#eef3fb")}
    ${shape("M322 48 Q356 40 372 62 Q360 62 352 74Z M214 66 Q184 62 172 86 Q186 82 200 92Z", hair)}
    ${shape("M200 132 Q275 104 350 132 L350 150 Q275 122 200 150Z", "#473c6e", 3.5)}<circle cx="275" cy="127" r="11" fill="${glow}" stroke="${INK}" stroke-width="3.5"/><circle cx="272" cy="124" r="3.500" fill="#fff"/>
    ${mirror(`<circle cx="241" cy="173" r="27" fill="#dcd2ff" opacity=".28"/><circle cx="241" cy="173" r="27" fill="none" stroke="${INK}" stroke-width="4"/>`)}${line("M268 171 Q275 166 282 171", 4)}`);
}

function rocco() {
  const jacket = "#8c2f2b";
  const jacketDark = "#651f1f";
  const metal = "#d7a441";
  const hair = "#e2803a";
  return svg(`
    ${shape("M150 288 Q62 306 46 396 L40 520 L120 552 L176 410Z", jacket)}${shape("M400 288 Q488 306 504 396 L510 520 L430 552 L374 410Z", jacket)}
    ${shape("M232 262 Q176 272 142 292 Q160 420 150 552 L400 552 Q390 420 408 292 Q374 272 318 262 L275 296Z", "#2b2a36")}
    ${line("M206 330 Q244 362 275 350 Q306 362 344 330", 3, "#4a4859")}
    ${shape("M228 258 L142 290 Q160 420 146 552 L226 552 Q232 420 206 330Z", jacket)}${shape("M322 258 L408 290 Q390 420 404 552 L324 552 Q318 420 344 330Z", jacket)}
    ${tone("M148 296 Q164 420 152 550 L180 550 Q190 420 172 286Z M402 296 Q386 420 398 550 L370 550 Q360 420 378 286Z", jacketDark)}
    ${shape("M232 240 L196 262 L206 340 L252 300Z", jacketDark)}${shape("M318 240 L354 262 L344 340 L298 300Z", jacketDark)}
    ${mirror(
      shape("M150 284 Q92 290 66 342 L112 356 L170 322Z", metal, 3.5) +
        [
          [90, 332],
          [116, 314],
          [144, 302],
        ]
          .map(([x, y]) =>
            shape(
              `M${x - 9} ${y} L${x - 8} ${y - 26} L${x + 9} ${y - 4}Z`,
              "#f0cf85",
              3,
            ),
          )
          .join(""),
    )}
    ${shape("M44 470 Q40 420 110 428 L330 440 Q372 446 366 484 Q360 512 318 510 L100 534 Q48 532 44 470Z", jacket)}
    ${shape("M506 470 Q512 408 440 420 L236 458 Q196 468 204 498 Q212 524 250 518 L452 536 Q504 528 506 470Z", jacket)}
    ${tone("M212 500 Q222 520 252 513 L452 531 Q492 526 501 484 Q480 512 440 508Z", jacketDark)}
    ${shape("M268 452 L236 458 Q196 468 204 498 Q212 524 250 518 L280 520Z", "#2b2a36")}${line("M216 476 L244 474 M212 492 L244 490 M220 508 L246 504", 3, metal)}
    ${shape("M330 446 L346 428 Q372 420 384 436 L392 448 Q380 462 352 458Z", "#2b2a36")}
    ${head({ skin: "#d9a07a", shade: "#b67c5b", iris: "#c9812a", brow: "#a5511f", jaw: -8, stern: true, mouth: "M252 228 Q280 240 300 220" })}
    ${tone("M226 216 Q275 250 324 216 Q312 242 284 251 Q275 254 266 251 Q238 242 226 216Z", "#7a4a33", 0.35)}
    ${line("M308 196 L326 218 M312 212 L322 202", 3.5, "#8c4b35")}
    ${shape("M198 170 Q186 120 204 96 L182 70 L216 74 L214 32 L246 58 L268 8 L292 54 L330 22 L332 68 L370 58 L348 96 Q364 120 352 170 L340 128 Q275 96 210 128Z", hair)}
    ${tone("M222 84 L224 54 L248 76 L268 32 L286 72 L316 48 L312 80 Q268 68 222 92Z", "#f7ab62")}
    ${shape("M202 122 Q275 84 348 122 L348 142 Q275 104 202 142Z", "#2b2a36", 3.5)}
    ${mirror(shape("M216 108 Q244 94 268 98 L266 122 Q240 122 220 132Z", "#e8a23c", 3.5) + tone("M226 110 Q242 102 254 102 L236 122 L226 124Z", "#fbe0a4"))}`);
}

const PORTRAITS = {
  "astra-voss": astra,
  "opponents/iris-spina": iris,
  "opponents/dottor-neuro": neuro,
  "opponents/rocco-brace": rocco,
};

const out = process.argv[2] ?? join(ROOT, "assets/img");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE } });
for (const [name, draw] of Object.entries(PORTRAITS)) {
  await page.setContent(
    `<style>body{margin:0}svg{display:block}</style>${draw()}`,
  );
  const file = join(out, `${name}.png`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, await page.screenshot({ omitBackground: true }));
}
await browser.close();
