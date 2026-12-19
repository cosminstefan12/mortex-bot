// MorteX Bot — comenzi extra (meniu organizat pe categorii, 200+ comenzi)
const fs = require("fs");
const path = require("path");
const os = require("os");
const crypto = require("crypto");

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const rnd = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const nowRO = () => new Date().toLocaleString("ro-RO", { timeZone: "Europe/Bucharest" });

// ---------- registrul de comenzi (pentru meniu) ----------
const CATS = [
  ["general", "📌", "GENERAL", [
    ["menu", "meniul principal"], ["allmenu", "toate comenzile"], ["ping", "verifică viteza"],
    ["info", "informații despre bot"], ["owner", "cine e ownerul"], ["runtime", "de cât timp merge"],
    ["speed", "test de viteză"], ["version", "versiunea botului"], ["prefix", "prefixul comenzilor"],
    ["rules", "regulile botului"], ["donate", "susține botul"], ["support", "ajutor / contact"],
    ["date", "data de azi"], ["time", "ora exactă"], ["calendar", "calendarul lunii"],
  ]],
  ["grup", "👥", "GRUP (admini)", [
    ["tagall", "etichetează toți membrii"], ["hidetag", "etichetează pe ascuns"],
    ["kick", "dă afară un membru"], ["add", "adaugă un membru"], ["promote", "fă admin"],
    ["demote", "scoate admin"], ["open", "deschide grupul"], ["close", "închide grupul"],
    ["link", "linkul de invitație"], ["revoke", "resetează linkul"], ["setname", "numele grupului"],
    ["setdesc", "descrierea grupului"], ["groupinfo", "info grup"], ["admins", "lista adminilor"],
    ["welcome", "mesaj bun venit on/off"], ["antilink", "șterge linkuri on/off"],
    ["warn", "avertizează un membru"], ["warnings", "vezi avertismentele"], ["resetwarn", "șterge avertismentele"],
    ["del", "șterge mesajul (reply)"], ["mute", "redu la tăcere @user"], ["unmute", "scoate mute"],
    ["setwelcome", "textul de bun venit"], ["setgoodbye", "textul de rămas-bun"],
    ["totalmembers", "câți membri sunt"], ["announce", "anunț către toți"], ["poll", "creează un sondaj"],
    ["pin", "fixează mesajul (reply)"], ["unpin", "desfixează mesajul"], ["antispam", "anti-spam on/off"],
    ["antibadword", "anti-înjurături on/off"], ["addbadword", "adaugă cuvânt interzis"],
    ["setppgroup", "poza grupului (reply la poză)"], ["leave", "botul părăsește grupul"],
  ]],
  ["muzica", "🎵", "MUZICĂ & VIDEO", [
    ["play", "trimite melodia audio"], ["video", "descarcă video YouTube"], ["ytmp3", "YouTube → mp3"],
    ["ytmp4", "YouTube → mp4"], ["tiktok", "descarcă video TikTok"], ["instagram", "descarcă de pe Instagram"],
    ["facebook", "descarcă de pe Facebook"], ["twitter", "descarcă de pe X/Twitter"],
    ["lyrics", "versurile unei melodii"], ["ytsearch", "caută pe YouTube"], ["scsearch", "caută pe SoundCloud"],
    ["sticker", "poză → sticker (reply)"], ["toimg", "sticker → poză (reply)"], ["getpp", "poza de profil @user"],
    ["avatar", "avatar random"], ["wallpaper", "wallpaper random"], ["meme", "un meme random"],
  ]],
  ["fun", "🎉", "FUN", [
    ["joke", "o glumă"], ["quote", "un citat"], ["fact", "fapt interesant"], ["truth", "adevăr"],
    ["dare", "provocare"], ["8ball", "bila magică"], ["coin", "cap sau pajură"], ["dice", "zarul"],
    ["rps", "piatră-hârtie-foarfecă"], ["ship", "compatibilitate ❤️"], ["rate", "notă 0-100"],
    ["pick", "alege pentru tine"], ["hug", "îmbrățișare"], ["slap", "palmă în joacă"], ["kiss", "sărut"],
    ["pat", "mângâiere"], ["poke", "împunsătură"], ["wink", "clipit din ochi"], ["cry", "plâns"],
    ["laugh", "râs"], ["dance", "dans"], ["sing", "cântat"], ["bite", "mușcătură în joacă"],
    ["compliment", "un compliment"], ["roast", "o glumă despre @user"], ["riddle", "o ghicitoare"],
    ["neverhave", "nu am făcut niciodată"], ["wouldyou", "ai prefera...?"], ["howcool", "cât de cool ești"],
    ["howcute", "cât de drăguț ești"], ["howevil", "cât de rău ești"], ["howlucky", "cât de norocos ești"],
    ["iq", "IQ-ul tău (în joacă)"], ["handsome", "cât de chipeș ești"], ["beautiful", "cât de frumos/frumoasă"],
    ["simprate", "nivel de simp"], ["character", "personajul tău"], ["personality", "personalitatea ta"],
    ["horoscope", "horoscopul zilei"], ["fortune", "norocul de azi"], ["advice", "un sfat"],
    ["motivation", "motivație"], ["poem", "o poezie scurtă"], ["story", "o poveste scurtă"],
    ["luckynumber", "numărul norocos"], ["dream", "interpretare vis"], ["superpower", "superputerea ta"],
  ]],
  ["jocuri", "🎮", "JOCURI", [
    ["slots", "păcănele"], ["roulette", "ruletă"], ["guessnumber", "ghicește numărul 1-100"],
    ["mathquiz", "quiz de mate"], ["trivia", "întrebare trivia"], ["answer", "răspunde la quiz"],
    ["anagram", "anagramă"], ["hangman", "spânzurătoarea"], ["lottery", "loterie"],
    ["scratch", "bilet răzuibil"], ["blackjack", "blackjack"], ["hit", "carte în blackjack"],
    ["stand", "stai în blackjack"], ["higherlower", "mai mare / mai mic"], ["capitalquiz", "quiz capitale"],
    ["emojiguess", "ghicește filmul din emoji"], ["wordchain", "lanț de cuvinte"], ["coinflip", "serie cap/pajură"],
    ["dice2", "două zaruri"], ["wheel", "roata norocului"],
  ]],
  ["economie", "💰", "ECONOMIE & RPG", [
    ["balance", "soldul tău"], ["daily", "bonus zilnic"], ["weekly", "bonus săptămânal"],
    ["work", "muncește pentru bani"], ["beg", "cerșește bani"], ["rob", "fură de la @user"],
    ["transfer", "trimite bani @user"], ["leaderboard", "top bogați"], ["rank", "rangul tău"],
    ["level", "nivelul și XP"], ["profile", "profilul tău"], ["inventory", "inventarul"],
    ["shop", "magazinul"], ["buy", "cumpără un item"], ["sell", "vinde un item"],
    ["fish", "pescuiește"], ["hunt", "vânează"], ["mine", "minează"], ["gamble", "pariază bani"],
    ["deposit", "depozitează în bancă"], ["withdraw", "scoate din bancă"], ["crime", "comite o infracțiune (joc)"],
    ["adventure", "pornește în aventură"], ["heal", "vindecă-te"],
  ]],
  ["unelte", "🛠️", "UNELTE & TEXT", [
    ["calc", "calculator"], ["bmi", "indice masă corporală"], ["age", "vârsta din data nașterii"],
    ["percent", "procent dintr-un număr"], ["convert", "conversii unități"], ["temp", "Celsius ↔ Fahrenheit"],
    ["currency", "curs valutar"], ["translate", "tradu text"], ["weather", "vremea într-un oraș"],
    ["qr", "cod QR din text"], ["password", "generator parole"], ["uuid", "generator UUID"],
    ["random", "număr random"], ["color", "culoare random"], ["shortlink", "scurtează un link"],
    ["ipinfo", "info despre un IP"], ["screenshot", "screenshot la un site"],
    ["reverse", "text invers"], ["uppercase", "MAJUSCULE"], ["lowercase", "minuscule"],
    ["capitalize", "Capitalize"], ["titlecase", "Titlu Fiecare Cuvânt"], ["countwords", "numără cuvintele"],
    ["countchars", "numără caracterele"], ["binary", "text → binar"], ["debinary", "binar → text"],
    ["base64", "text → base64"], ["debase64", "base64 → text"], ["morse", "text → morse"],
    ["demorse", "morse → text"], ["caesar", "cifru Caesar"], ["rot13", "ROT13"],
    ["palindrome", "e palindrom?"], ["repeat", "repetă textul"], ["say", "botul spune textul"],
    ["mock", "tExT mOcK"], ["uwu", "text uwu"], ["clap", "text 👏 cu 👏 aplauze"],
    ["fancy", "𝓽𝓮𝔁𝓽 𝓯𝓪𝓷𝓬𝔂"], ["smallcaps", "ᴛᴇxᴛ ᴍɪᴄ"], ["boldtext", "𝐭𝐞𝐱𝐭 𝐠𝐫𝐚𝐬"],
    ["italictext", "𝑡𝑒𝑥𝑡 𝑖𝑡𝑎𝑙𝑖𝑐"], ["monospace", "𝚝𝚎𝚡𝚝 𝚖𝚘𝚗𝚘"], ["emojify", "text cu emoji"],
    ["shuffle", "amestecă literele"], ["sortwords", "sortează cuvintele"],
  ]],
  ["cautare", "🔎", "CĂUTARE & INFO", [
    ["google", "caută pe web"], ["wiki", "Wikipedia"], ["define", "definiție cuvânt (EN)"],
    ["github", "profil GitHub"], ["npm", "pachet npm"], ["country", "info despre o țară"],
    ["book", "caută o carte"], ["movie", "caută un film"], ["bible", "verset biblic"],
    ["cat", "poză cu pisică"], ["dog", "poză cu câine"], ["fox", "poză cu vulpe"],
    ["panda", "poză cu panda"], ["bird", "poză cu pasăre"], ["koala", "poză cu koala"],
    ["duck", "poză cu rață"], ["animequote", "citat anime"], ["waifu", "poză anime"],
    ["neko", "poză neko"], ["husbando", "poză husbando"],
  ]],
  ["owner", "👑", "OWNER", [
    ["broadcast", "mesaj către toate grupurile"], ["block", "blochează @user"], ["unblock", "deblochează @user"],
    ["join", "botul intră în grup (link)"], ["setbio", "bio-ul botului"], ["setbotname", "numele botului"],
    ["addpremium", "dă premium @user"], ["delpremium", "scoate premium"], ["listpremium", "lista premium"],
    ["restart", "repornește botul"], ["announceall", "anunț global"], ["setstatus", "status WhatsApp"],
    ["cleardata", "șterge datele jocurilor"], ["botstats", "statistici bot"],
  ]],
];
const TOTAL = CATS.reduce((n, c) => n + c[3].length, 0);
const catByKey = Object.fromEntries(CATS.map((c) => [c[0], c]));
const ALIASES = { grupuri: "grup", group: "grup", muzică: "muzica", music: "muzica", joc: "jocuri", games: "jocuri", bani: "economie", economy: "economie", tools: "unelte", text: "unelte", search: "cautare", cautare2: "cautare" };

function header(config, pushName, uptime) {
  return `╭━━━〔 🤖 *${config.botName}* 〕━━━╮
┃ 👋 Salut, *${pushName || "prietene"}*!
┃ 👑 Owner: *${config.ownerName}*
┃ ⚡ Prefix: *${config.prefix || "."}*  •  ⏱️ ${uptime()}
┃ 📚 Comenzi: *${TOTAL}*
╰━━━━━━━━━━━━━━━━━━━━╯`;
}
function menuText(config, pushName, uptime) {
  const p = config.prefix || ".";
  const cats = CATS.map(([key, icon, name, cmds]) =>
    `┃ ${icon} *${name}* — ${cmds.length} comenzi\n┃    ↳ ${p}menu ${key}`).join("\n");
  return `${header(config, pushName, uptime)}

╭─「 📂 *CATEGORII* 」
${cats}
╰───────────────

⭐ *Cele mai folosite:*
➤ ${p}play nume melodie — muzică 🎵
➤ ${p}menu fun — distracție 🎉
➤ ${p}menu jocuri — jocuri 🎮
➤ ${p}allmenu — toate cele ${TOTAL} de comenzi

_Tip: scrie ${p}menu + categoria, ex. ${p}menu grup_`;
}
function categoryMenu(config, key, uptime) {
  const cat = catByKey[ALIASES[key] || key];
  if (!cat) return null;
  const p = config.prefix || ".";
  const [k, icon, name, cmds] = cat;
  const lines = cmds.map(([c, d]) => `┃ ➤ *${p}${c}* — ${d}`).join("\n");
  return `╭━━━〔 ${icon} *${name}* 〕━━━╮
┃ 📚 ${cmds.length} comenzi
╰━━━━━━━━━━━━━━━━━━━━╯
${lines}
╰───────────────
_Înapoi: ${p}menu • Toate: ${p}allmenu_`;
}
function allMenu(config, pushName, uptime) {
  const p = config.prefix || ".";
  const sections = CATS.map(([, icon, name, cmds]) =>
    `╭─「 ${icon} *${name}* 」\n` +
    cmds.map(([c, d]) => `┃ ➤ *${p}${c}* — ${d}`).join("\n") +
    `\n╰───────────────`).join("\n\n");
  return `${header(config, pushName, uptime)}\n\n${sections}\n\n_🤖 ${config.botName} • ${TOTAL} comenzi • Owner: ${config.ownerName}_`;
}

// ---------- date economie / jocuri ----------
const dataDir = path.join(__dirname, "data");
const econFile = path.join(dataDir, "economy.json");
let econ = { users: {}, premium: [] };
try { econ = JSON.parse(fs.readFileSync(econFile, "utf8")); } catch {}
if (!econ.users) econ.users = {};
if (!econ.premium) econ.premium = [];
function saveEcon() {
  try { fs.mkdirSync(dataDir, { recursive: true }); fs.writeFileSync(econFile, JSON.stringify(econ)); } catch {}
}
function userOf(jid) {
  const id = String(jid).split("@")[0].split(":")[0];
  if (!econ.users[id]) econ.users[id] = { coins: 100, bank: 0, xp: 0, level: 1, hp: 100, inv: {}, last: {} };
  return econ.users[id];
}
const SHOP = {
  "peste": { price: 50, emoji: "🐟" }, "iepure": { price: 80, emoji: "🐰" },
  "aur": { price: 500, emoji: "🪙" }, "diamant": { price: 2000, emoji: "💎" },
  "sabie": { price: 1000, emoji: "⚔️" }, "scut": { price: 800, emoji: "🛡️" },
  "potiune": { price: 150, emoji: "🧪" }, "masina": { price: 10000, emoji: "🚗" },
  "casa": { price: 50000, emoji: "🏠" }, "coroana": { price: 25000, emoji: "👑" },
};
const games = new Map(); // cheia: chat+sender sau chat

async function fetchJson(url, opts = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 15000);
  try {
    const r = await fetch(url, { ...opts, signal: ctrl.signal, headers: { "User-Agent": "MorteXBot/2.0", ...(opts.headers || {}) } });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}
async function fetchBuffer(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { "User-Agent": "MorteXBot/2.0" } });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return Buffer.from(await r.arrayBuffer());
  } finally { clearTimeout(t); }
}

module.exports = { CATS, TOTAL, menuText, categoryMenu, allMenu, userOf, saveEcon, econ, SHOP, games, fetchJson, fetchBuffer, pick, rnd, nowRO };
