// MorteX Bot — handler comenzi extra
const fs = require("fs");
const path = require("path");
const os = require("os");
const crypto = require("crypto");
const X = require("./extra");
const { pick, rnd, userOf, saveEcon, econ, SHOP, games, fetchJson, fetchBuffer } = X;

const compliments = ["Ești o rază de soare într-o zi ploioasă! ☀️", "Zâmbetul tău ar putea opri un război. 😄", "Ești mai cool decât un frigider plin cu înghețată. 🍦", "Dacă prostia ar fi aur, tu ai fi falit — ești prea deștept! 🧠", "Prezența ta face grupul mai bun. ✨"];
const roasts = ["ești dovada că evoluția poate merge și înapoi. 😂", "ai fața perfectă pentru radio. 📻", "ești ca o actualizare de Windows: nimeni nu te-a cerut, dar apari mereu. 💻", "dacă ar fi concurs de prostie, ai lua locul doi — ești prea prost ca să iei primul. 🏆", "ești motivul pentru care extratereștrii nu ne vizitează. 👽"];
const riddles = [["Ce are chei dar nu deschide uși?", "Pianul 🎹"], ["Ce urcă dar nu coboară niciodată?", "Vârsta 🎂"], ["Ce are gât dar nu are cap?", "Sticla 🍾"], ["Cu cât iei mai mult din mine, cu atât devin mai mare. Ce sunt?", "O groapă 🕳️"], ["Ce are ochi dar nu vede?", "Acul / cartoful 🥔"]];
const neverhave = ["Nu am adormit niciodată în timpul orei... sau am? 😴", "Nu am mâncat niciodată pizza la micul dejun. 🍕", "Nu am trimis niciodată un mesaj persoanei greșite. 📱", "Nu am cântat niciodată în duș. 🚿", "Nu am uitat niciodată ziua cuiva. 🎂"];
const wouldyou = ["Ai prefera să zbori sau să fii invizibil? 🦸", "Ai prefera pizza sau burger pentru totdeauna? 🍕🍔", "Ai prefera să trăiești fără telefon sau fără televizor? 📱📺", "Ai prefera să fii bogat și trist sau sărac și fericit? 💰😊", "Ai prefera trecutul sau viitorul? ⏳"];
const advices = ["Bea apă, dormi bine, nu te certa pe internet. 💧", "Nu lua decizii mari când ești obosit sau flămând. 🍔", "Începe cu pasul mic, azi. 👣", "Spune „nu” fără vinovăție. 🙅", "Sună-ți un prieten vechi. 📞"];
const motivations = ["Nu te opri când ești obosit, oprește-te când ai terminat. 🔥", "Disciplina bate motivația. 💪", "Fiecare expert a fost cândva începător. 🌱", "Greul de azi e forța de mâine. ⚡", "Crede în tine, chiar și când nimeni nu o face. ⭐"];
const poems = ["Luna privește peste sat,\nStelele clipesc neîncetat,\nVisul tău e pe drum,\nMâine va fi mai bun. 🌙", "Vântul șoptește prin copaci,\nPloaia cântă pe acoperiș,\nInima ta bate tare,\nSpre o zi mai mare. 🌧️", "Un bot mic cu suflet mare,\nTrimite mesaje cu ardoare,\nÎn grupul vostru vesel,\nE mereu un prieten fidel. 🤖"];
const stories = ["A fost odată un robot mic care voia să facă lumea să râdă. În fiecare zi trimitea o glumă în grup, până când tot satul a învățat să zâmbească. Sfârșit. 🤖", "Un iepure și o broască țestoasă au făcut o cursă pe WhatsApp. Iepurele a scris repede, dar țestoasa a răspuns cu .menu și a câștigat. 🐢", "Într-un grup îndepărtat, un admin a apăsat .tagall la 3 dimineața. Nimeni nu l-a iertat vreodată. 😂"];
const dreams = ["Visul tău înseamnă că urmează o schimbare bună. 🌈", "Subconștientul îți spune să te odihnești. 😴", "Urmează o veste neașteptată. 📩", "Ai nevoie de o aventură. 🗺️", "Cineva se gândește la tine. 💭"];
const powers = ["invizibilitate 👻", "zbor 🦅", "citirea gândurilor 🧠", "super-viteză ⚡", "controlul timpului ⏰", "teleportare 🌀", "super-forță 💪"];
const characters = ["Eroul curajos 🦸", "Vrăjitorul misterios 🧙", "Piratul aventurier 🏴‍☠️", "Ninja-ul tăcut 🥷", "Regele înțelept 👑", "Clovnul grupului 🤡"];
const personalities = ["extrovertit și plin de energie 🎉", "calm și gânditor 🌿", "creativ și visător 🎨", "lider natural 👑", "loial și de încredere 🤝", "misterios și interesant 🕵️"];
const horoscopes = ["Azi e ziua ta norocoasă! 🍀", "Fii atent la bani azi. 💸", "O persoană specială îți va scrie. 💌", "Evită conflictele, alege pacea. 🕊️", "Oportunitate nouă la orizont. 🌅", "Odihnește-te, mâine e mai bine. 🌙"];
const triviaQs = [
  ["Care e capitala Franței?", ["paris"]], ["Câte continente sunt pe Pământ?", ["7", "sapte", "șapte"]],
  ["Cine a pictat Mona Lisa?", ["da vinci", "leonardo"]], ["Care e cea mai mare planetă?", ["jupiter"]],
  ["Câte minute are o oră?", ["60"]], ["Care e capitala Japoniei?", ["tokyo"]],
  ["Ce gaz respirăm ca să trăim?", ["oxigen"]], ["Câte laturi are un triunghi?", ["3", "trei"]],
  ["Care e cel mai lung fluviu din lume?", ["nil"]], ["În ce an a căzut Zidul Berlinului?", ["1989"]],
];
const capitals = [["România", "bucuresti"], ["Italia", "roma"], ["Spania", "madrid"], ["Germania", "berlin"], ["Anglia", "londra"], ["Grecia", "atena"], ["Bulgaria", "sofia"], ["Ungaria", "budapesta"], ["Portugalia", "lisabona"], ["Olanda", "amsterdam"]];
const emojiFilms = [["🦁👑", "regele leu"], ["🕷️🧑", "spider-man"], ["🚢🧊💔", "titanic"], ["🧙💍", "stapanul inelelor"], ["🦖🏝️", "jurassic park"], ["👻🚫", "ghostbusters"]];
const hangWords = ["whatsapp", "calculator", "prietenie", "aventura", "ciocolata", "fotbal", "muzica", "vacanta"];
const anagramWords = ["marte", "carte", "floare", "soare", "luna", "stea", "munte", "mare"];

const VERBS = {
  kiss: ["💋", "îl/o sărută pe"], pat: ["🫳", "îl/o mângâie pe"], poke: ["👉", "îl/o împunge pe"],
  wink: ["😉", "îi face cu ochiul lui"], cry: ["😭", "plânge după"], laugh: ["😂", "râde cu"],
  dance: ["💃", "dansează cu"], sing: ["🎤", "îi cântă lui"], bite: ["🦷", "îl/o mușcă în joacă pe"],
};
const RATES = {
  howcool: ["😎", "Cool"], howcute: ["🥰", "Drăguț"], howevil: ["😈", "Rău"], howlucky: ["🍀", "Norocos"],
  handsome: ["😏", "Chipeș"], beautiful: ["🌸", "Frumos/Frumoasă"], simprate: ["🥺", "Simp"],
};
const ANIMALS = {
  cat: "https://api.thecatapi.com/v1/images/search",
  dog: "https://api.thedogapi.com/v1/images/search",
  fox: "https://randomfox.ca/floof/",
  panda: "https://some-random-api.com/animal/panda",
  bird: "https://some-random-api.com/animal/bird",
  koala: "https://some-random-api.com/animal/koala",
  duck: "https://random-d.uk/api/v2/random",
};

function calcSafe(expr) {
  if (!/^[\d\s+\-*/().%^]+$/.test(expr)) throw new Error("expresie invalidă");
  const js = expr.replace(/\^/g, "**").replace(/%/g, "/100");
  const val = Function(`"use strict"; return (${js})`)();
  if (typeof val !== "number" || !isFinite(val)) throw new Error("rezultat invalid");
  return Math.round(val * 1e10) / 1e10;
}
const MORSE = { a: ".-", b: "-...", c: "-.-.", d: "-..", e: ".", f: "..-.", g: "--.", h: "....", i: "..", j: ".---", k: "-.-", l: ".-..", m: "--", n: "-.", o: "---", p: ".--.", q: "--.-", r: ".-.", s: "...", t: "-", u: "..-", v: "...-", w: ".--", x: "-..-", y: "-.--", z: "--..", 0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-", 5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----." };
const DEMORSE = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));
function fontMap(text, upperStart, lowerStart, digitStart) {
  return [...text].map((ch) => {
    const c = ch.codePointAt(0);
    if (c >= 65 && c <= 90 && upperStart) return String.fromCodePoint(upperStart + c - 65);
    if (c >= 97 && c <= 122 && lowerStart) return String.fromCodePoint(lowerStart + c - 97);
    if (c >= 48 && c <= 57 && digitStart) return String.fromCodePoint(digitStart + c - 48);
    return ch;
  }).join("");
}
const SMALLCAPS = { a: "ᴀ", b: "ʙ", c: "ᴄ", d: "ᴅ", e: "ᴇ", f: "ꜰ", g: "ɢ", h: "ʜ", i: "ɪ", j: "ᴊ", k: "ᴋ", l: "ʟ", m: "ᴍ", n: "ɴ", o: "ᴏ", p: "ᴘ", q: "ǫ", r: "ʀ", s: "ꜱ", t: "ᴛ", u: "ᴜ", v: "ᴠ", w: "ᴡ", x: "x", y: "ʏ", z: "ᴢ" };

async function handleExtra(ctx) {
  const { sock, msg, from, sender, cmd, args, argText, reply, isGroup, isOwner, targetsOf, mention, PREFIX, config, uptime, groupSettings, saveSettings, downloadMedia, isAdmin } = ctx;
  const me = userOf(sender);
  const target = () => targetsOf(msg, args)[0];
  const needText = () => { if (!argText) { reply(`✍️ Folosește: ${PREFIX}${cmd} [text]`); return true; } return false; };
  const cooldown = (key, ms) => {
    const last = me.last[key] || 0;
    if (Date.now() - last < ms) { reply(`⏳ Mai așteaptă ${Math.ceil((ms - (Date.now() - last)) / 1000)}s.`); return true; }
    me.last[key] = Date.now(); saveEcon(); return false;
  };

  // ----- general extra -----
  switch (cmd) {
    case "allmenu": return reply(X.allMenu(config, msg.pushName, uptime)), true;
    case "runtime": return reply(`⏱️ Botul merge de: *${uptime()}*`), true;
    case "speed": { const t = Date.now(); await reply("🏓"); return reply(`⚡ ${Date.now() - t}ms`), true; }
    case "version": return reply(`🤖 *${config.botName}* v2.0 — ${X.TOTAL} comenzi`), true;
    case "prefix": return reply(`⚡ Prefixul este: *${PREFIX}*`), true;
    case "rules": return reply(`📜 *Reguli*\n1. Nu spama comenzile.\n2. Respectă membrii grupului.\n3. Comenzile de grup sunt pentru admini.\n4. Distracție plăcută! 🎉`), true;
    case "donate": return reply(`❤️ Mulțumim! Vorbește cu ownerul *${config.ownerName}* dacă vrei să susții botul.`), true;
    case "support": return reply(`🆘 Ai o problemă? Scrie-i ownerului *${config.ownerName}* sau încearcă ${PREFIX}menu.`), true;
    case "date": return reply(`📅 Azi este: *${new Date().toLocaleDateString("ro-RO", { timeZone: "Europe/Bucharest", weekday: "long", day: "numeric", month: "long", year: "numeric" })}*`), true;
    case "time": return reply(`🕐 Ora exactă (România): *${new Date().toLocaleTimeString("ro-RO", { timeZone: "Europe/Bucharest" })}*`), true;
    case "calendar": {
      const d = new Date(); const y = d.getFullYear(), m = d.getMonth();
      const first = new Date(y, m, 1); const days = new Date(y, m + 1, 0).getDate();
      let cal = `📅 *${d.toLocaleDateString("ro-RO", { month: "long", year: "numeric" })}*\nLu Ma Mi Jo Vi Sâ Du\n`;
      let row = "   ".repeat((first.getDay() + 6) % 7);
      for (let i = 1; i <= days; i++) {
        row += String(i).padStart(2, " ") + (i === d.getDate() ? "*" : " ");
        if ((i + ((first.getDay() + 6) % 7)) % 7 === 0) { cal += row + "\n"; row = ""; }
      }
      return reply(cal + row), true;
    }
  }

  // ----- fun extra -----
  if (VERBS[cmd]) {
    const t = target() || sender;
    const [emoji, verb] = VERBS[cmd];
    return reply(`${emoji} ${mention(sender)} ${verb} ${mention(t)}!`, [sender, t]), true;
  }
  if (RATES[cmd]) {
    const t = target();
    const who = t ? mention(t) : (argText || "Tu");
    const pct = rnd(0, 100);
    return reply(`${RATES[cmd][0]} *${who}* — ${RATES[cmd][1]}: *${pct}%*\n${"█".repeat(Math.round(pct / 10))}${"░".repeat(10 - Math.round(pct / 10))}`, t ? [t] : []), true;
  }
  switch (cmd) {
    case "compliment": { const t = target(); return reply(`💐 ${t ? mention(t) + ", " : ""}${pick(compliments)}`, t ? [t] : []), true; }
    case "roast": { const t = target() || sender; return reply(`🔥 ${mention(t)}, ${pick(roasts)}`, [t]), true; }
    case "riddle": { const [q, a] = pick(riddles); return reply(`🧩 *Ghicitoare:* ${q}\n\n||Răspuns: ${a}||`), true; }
    case "neverhave": return reply(`🙊 ${pick(neverhave)}`), true;
    case "wouldyou": return reply(`🤔 ${pick(wouldyou)}`), true;
    case "advice": return reply(`💡 ${pick(advices)}`), true;
    case "motivation": return reply(`🔥 ${pick(motivations)}`), true;
    case "poem": return reply(`📜\n${pick(poems)}`), true;
    case "story": return reply(`📖 ${pick(stories)}`), true;
    case "dream": return reply(`💭 ${pick(dreams)}`), true;
    case "superpower": return reply(`🦸 Superputerea ta este: *${pick(powers)}*`), true;
    case "character": return reply(`🎭 Personajul tău: *${pick(characters)}*`), true;
    case "personality": return reply(`🧬 Ești o persoană *${pick(personalities)}*`), true;
    case "horoscope": return reply(`🔮 *Horoscop${argText ? " " + argText : ""}:* ${pick(horoscopes)}`), true;
    case "fortune": return reply(`🥠 Norocul tău azi: *${rnd(0, 100)}%* — ${pick(horoscopes)}`), true;
    case "luckynumber": return reply(`🍀 Numărul tău norocos azi: *${rnd(1, 99)}*`), true;
    case "iq": return reply(`🧠 IQ-ul tău (în joacă): *${rnd(60, 160)}*`), true;
  }

  // ----- jocuri -----
  const gkey = from + ":" + sender;
  switch (cmd) {
    case "slots": {
      const icons = ["🍒", "🍋", "🍇", "💎", "⭐", "🔔", "7️⃣"];
      const r = [pick(icons), pick(icons), pick(icons)];
      const win = r[0] === r[1] && r[1] === r[2] ? "🎉 JACKPOT!" : (r[0] === r[1] || r[1] === r[2] || r[0] === r[2]) ? "✨ Aproape! Două la fel!" : "😢 N-ai câștigat, mai încearcă!";
      return reply(`🎰 | ${r.join(" | ")} |\n${win}`), true;
    }
    case "roulette": {
      const n = rnd(0, 36); const color = n === 0 ? "🟢 verde" : n % 2 ? "🔴 roșu" : "⚫ negru";
      return reply(`🎡 Ruleta s-a oprit la: *${n}* (${color})`), true;
    }
    case "dice2": { const a = rnd(1, 6), b = rnd(1, 6); return reply(`🎲🎲 Ai dat *${a}* și *${b}* — total *${a + b}*`), true; }
    case "coinflip": return reply(`🪙 Serie: ${Array.from({ length: 5 }, () => pick(["Cap", "Pajură"])).join(" • ")}`), true;
    case "wheel": return reply(`🎡 Roata norocului: *${pick(["100 monede 🪙", "nimic 😢", "o îmbrățișare 🤗", "500 monede 💰", "o glumă 😂", "JACKPOT 💎"])}*`), true;
    case "lottery": return reply(`🎟️ Numerele tale norocoase: *${[...new Set(Array.from({ length: 6 }, () => rnd(1, 49)))].sort((a, b) => a - b).join(", ")}*`), true;
    case "scratch": return reply(`🎫 Ai răzuit biletul... *${pick(["nimic 😢", "10 monede 🪙", "50 monede 🪙", "100 monede 💰", "o stea ⭐"])}*`), true;
    case "guessnumber": {
      const guess = parseInt(args[0]);
      let g = games.get(gkey + ":guess");
      if (!g || isNaN(guess)) {
        games.set(gkey + ":guess", { n: rnd(1, 100), tries: 0 });
        return reply(`🔢 Am ales un număr între 1 și 100. Ghicește cu ${PREFIX}guessnumber [număr]`), true;
      }
      g.tries++;
      if (guess === g.n) { games.delete(gkey + ":guess"); me.coins += 50; saveEcon(); return reply(`🎉 Corect! Era *${g.n}*, din ${g.tries} încercări. +50 monede 🪙`), true; }
      return reply(guess < g.n ? "📈 Mai mare!" : "📉 Mai mic!"), true;
    }
    case "mathquiz": case "trivia": case "capitalquiz": case "emojiguess": case "anagram": case "hangman": {
      let q, answers, hint = "";
      if (cmd === "mathquiz") { const a = rnd(2, 50), b = rnd(2, 50), op = pick(["+", "-", "*"]); const val = op === "+" ? a + b : op === "-" ? a - b : a * b; q = `🧮 Cât face *${a} ${op} ${b}*?`; answers = [String(val)]; }
      else if (cmd === "trivia") { const [tq, ta] = pick(triviaQs); q = `❓ ${tq}`; answers = ta; }
      else if (cmd === "capitalquiz") { const [country, cap] = pick(capitals); q = `🌍 Care e capitala țării *${country}*?`; answers = [cap]; }
      else if (cmd === "emojiguess") { const [e, f] = pick(emojiFilms); q = `🎬 Ghicește filmul: ${e}`; answers = [f]; }
      else if (cmd === "anagram") { const w = pick(anagramWords); q = `🔤 Anagramă: *${[...w].sort(() => Math.random() - 0.5).join("")}* — ce cuvânt e?`; answers = [w]; }
      else { const w = pick(hangWords); q = `🪢 Spânzurătoarea: *${"_ ".repeat(w.length)}* (${w.length} litere)`; answers = [w]; hint = ` Prima literă: ${w[0]}`; }
      games.set(gkey + ":quiz", { answers });
      return reply(`${q}${hint}\nRăspunde cu ${PREFIX}answer [răspuns]`), true;
    }
    case "answer": {
      const g = games.get(gkey + ":quiz");
      if (!g) return reply(`❓ Nu ai un quiz activ. Începe cu ${PREFIX}trivia`), true;
      const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
      if (g.answers.some((a) => norm(argText).includes(norm(a)))) {
        games.delete(gkey + ":quiz"); me.coins += 30; saveEcon();
        return reply(`🎉 Corect! +30 monede 🪙`), true;
      }
      return reply(`❌ Greșit, mai încearcă!`), true;
    }
    case "blackjack": {
      const card = () => rnd(2, 11);
      const hand = [card(), card()]; const dealer = [card(), card()];
      games.set(gkey + ":bj", { hand, dealer });
      return reply(`🃏 Cărțile tale: *${hand.join(", ")}* (total ${hand.reduce((a, b) => a + b, 0)})\nDealer: *${dealer[0]}, ?*\n${PREFIX}hit = carte • ${PREFIX}stand = stai`), true;
    }
    case "hit": case "stand": {
      const g = games.get(gkey + ":bj");
      if (!g) return reply(`🃏 Începe cu ${PREFIX}blackjack`), true;
      const sum = (h) => h.reduce((a, b) => a + b, 0);
      if (cmd === "hit") {
        g.hand.push(rnd(2, 11));
        if (sum(g.hand) > 21) { games.delete(gkey + ":bj"); return reply(`💥 Ai depășit 21! Cărți: ${g.hand.join(", ")} (${sum(g.hand)}). Ai pierdut 😢`), true; }
        return reply(`🃏 Cărțile tale: *${g.hand.join(", ")}* (total ${sum(g.hand)})\n${PREFIX}hit / ${PREFIX}stand`), true;
      }
      while (sum(g.dealer) < 17) g.dealer.push(rnd(2, 11));
      games.delete(gkey + ":bj");
      const mine = sum(g.hand), theirs = sum(g.dealer);
      const res = theirs > 21 || mine > theirs ? "🎉 Ai câștigat!" : mine === theirs ? "🤝 Egalitate!" : "😢 Dealerul câștigă.";
      if (res.includes("câștigat")) { me.coins += 40; saveEcon(); }
      return reply(`🃏 Tu: *${mine}* • Dealer: *${theirs}* (${g.dealer.join(", ")})\n${res}`), true;
    }
    case "higherlower": {
      const cur = rnd(1, 100); const next = rnd(1, 100);
      const guess = (args[0] || "").toLowerCase();
      if (!["mare", "mic", "higher", "lower"].includes(guess)) return reply(`🔢 Numărul e *${cur}*. Următorul e mai mare sau mai mic? ${PREFIX}higherlower mare/mic`), true;
      const win = (["mare", "higher"].includes(guess) && next > cur) || (["mic", "lower"].includes(guess) && next < cur);
      return reply(`🔢 Era *${next}* — ${win ? "🎉 Ai ghicit!" : "😢 N-ai ghicit."}`), true;
    }
    case "wordchain": {
      const word = (args[0] || "").toLowerCase();
      if (!word) return reply(`🔗 Scrie un cuvânt: ${PREFIX}wordchain marte`), true;
      const last = games.get(from + ":chain");
      if (last && word[0] !== last.slice(-1)) return reply(`❌ Cuvântul trebuie să înceapă cu *${last.slice(-1).toUpperCase()}* (ultimul: ${last})`), true;
      games.set(from + ":chain", word);
      return reply(`✅ *${word}* — următorul cuvânt începe cu *${word.slice(-1).toUpperCase()}*`), true;
    }
  }
  return false;
}

module.exports = { handleExtra, calcSafe, MORSE, DEMORSE, fontMap, SMALLCAPS };
