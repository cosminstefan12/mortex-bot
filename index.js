const fs = require("fs");
const http = require("http");
const path = require("path");
const os = require("os");
const pino = require("pino");
// Pe Render folosim binarul standalone yt-dlp din ./bin (nu cere Python);
// local, fara binar, cade pe cel descarcat de youtube-dl-exec.
const ytDlpPath = path.join(__dirname, "bin", "yt-dlp");
const youtubedl = fs.existsSync(ytDlpPath)
  ? require("youtube-dl-exec").create(ytDlpPath)
  : require("youtube-dl-exec");
const qrcode = require("qrcode-terminal");
const {
  default: makeWASocket,
  DisconnectReason,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  Browsers,
  downloadMediaMessage,
} = require("@whiskeysockets/baileys");
const X = require("./extra");
const { handleExtra } = require("./handler");
const { handleExtra2 } = require("./handler2");
const { handleExtra3 } = require("./handler3");
const config = require("./config");

const PREFIX = config.prefix || ".";
const startedAt = Date.now();
const cooldowns = new Map();
const spamTrack = new Map();

// ---------- setari per grup (welcome / antilink), salvate pe disc ----------
const dataDir = path.join(__dirname, "data");
const settingsFile = path.join(dataDir, "settings.json");
let settings = {};
try {
  settings = JSON.parse(fs.readFileSync(settingsFile, "utf8"));
} catch {
  settings = {};
}
function saveSettings() {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(settingsFile, JSON.stringify(settings, null, 2));
}
function groupSettings(jid) {
  if (!settings[jid]) settings[jid] = { welcome: false, antilink: false };
  return settings[jid];
}

// ---------- ajutor ----------
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const numberOf = (jid = "") => String(jid).split("@")[0].split(":")[0].replace(/\D/g, "");
const jidOfNumber = (num) => `${String(num).replace(/\D/g, "")}@s.whatsapp.net`;
const mention = (jid) => `@${numberOf(jid)}`;

function textOf(msg) {
  const m = msg.message || {};
  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    ""
  ).trim();
}
function contextOf(msg) {
  const m = msg.message || {};
  return (
    m.extendedTextMessage?.contextInfo ||
    m.imageMessage?.contextInfo ||
    m.videoMessage?.contextInfo ||
    {}
  );
}
function targetsOf(msg, args) {
  const ctx = contextOf(msg);
  const mentioned = ctx.mentionedJid || [];
  if (mentioned.length) return mentioned;
  if (ctx.participant) return [ctx.participant]; // raspuns la un mesaj
  const num = (args.join(" ").match(/\d{7,15}/) || [])[0];
  return num ? [jidOfNumber(num)] : [];
}
function participantIds(p) {
  return [p.id, p.lid, p.phoneNumber].filter(Boolean).map(numberOf);
}
function isAdmin(participants, jid) {
  const num = numberOf(jid);
  const p = participants.find((x) => participantIds(x).includes(num));
  return Boolean(p && (p.admin === "admin" || p.admin === "superadmin"));
}
function uptime() {
  const s = Math.floor((Date.now() - startedAt) / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `${h}h ${m}m ${sec}s`;
}

// ---------- texte fun ----------
const jokes = [
  "De ce nu se cearta niciodata doi pereti? Pentru ca se intalnesc la colt.",
  "Ce face un peste cand e obosit? Se culca pe fundul apei... la propriu.",
  "De ce a traversat gaina strada? Ca sa ajunga pe partea cealalta a glumei.",
  "Cum se numeste un caine magician? Labracadabrador.",
  "Ce spune un perete altui perete? Ne vedem la colt!",
  "De ce nu joaca scheletii fotbal? Nu au curaj... le lipsesc matele.",
  "Ce face o albina in sala de sport? Zumba.",
  "Cum iti dai seama ca un elefant a fost in frigider? Dupa urmele din unt.",
];
const quotes = [
  "Nu numara zilele, fa zilele sa conteze. — Muhammad Ali",
  "Cea mai buna cale de a prezice viitorul este sa-l creezi. — Peter Drucker",
  "Succesul nu e final, esecul nu e fatal: curajul de a continua conteaza. — Winston Churchill",
  "Fii schimbarea pe care vrei sa o vezi in lume. — Mahatma Gandhi",
  "Singura limita este cea pe care ti-o pui singur.",
];
const truths = [
  "Care e cel mai rusinos lucru pe care l-ai facut vreodata?",
  "Ai mintit vreodata ca sa scapi de o intalnire? Povesteste.",
  "Care e cel mai ciudat vis pe care ti-l amintesti?",
  "Ce obicei ai si nu l-ai recunoaste in public?",
  "Care a fost cea mai proasta scuza pe care ai folosit-o?",
  "Daca ai putea sterge o amintire, care ar fi?",
];
const dares = [
  "Trimite un mesaj vocal in care canti 10 secunde dintr-o melodie.",
  "Schimba-ti poza de profil cu una amuzanta pentru o ora.",
  "Scrie-i ultimului contact: 'Am visat ca mi-ai furat papucii.'",
  "Fa 15 flotari si trimite dovada in grup.",
  "Vorbește urmatoarele 5 mesaje doar in rime.",
  "Pune ca status: 'Am pierdut o provocare in grup.' pentru o ora.",
];
const facts = [
  "Mierea nu se strica niciodata. Arheologii au gasit miere comestibila veche de 3000 de ani.",
  "Caracatitele au trei inimi.",
  "Bananalele sunt, botanic vorbind, fructe de padure. Capsunile nu sunt.",
  "Un fulger este de cinci ori mai fierbinte decat suprafata Soarelui.",
  "Wombatii fac caca in forma de cub.",
  "Inima unei balene albastre este cat o masina mica.",
];
const ballAnswers = [
  "Da, sigur.", "Nu, in niciun caz.", "Poate... intreaba mai tarziu.",
  "Semnele spun ca da.", "Slabe sanse.", "100% da!", "Nu conta pe asta.",
  "Clar da.", "Mai bine nu-ti spun acum.", "Probabil nu.",
];

function menuText(pushName, category) {
  if (category) {
    const cat = X.categoryMenu(config, category.toLowerCase(), uptime);
    if (cat) return cat;
  }
  return X.menuText(config, pushName, uptime);
}

// ---------- bot ----------
let sockRef = null;
let botOnline = false;
let botRegistered = false;
let pairingCodeCache = null;
let pairingInProgress = false;

async function requestPairing(number) {
  const num = numberOf(number);
  if (botOnline || botRegistered) return { ok: true, online: true };
  if (!sockRef) throw new Error("Botul inca porneste, incearca in cateva secunde.");
  if (pairingCodeCache) return { ok: true, code: pairingCodeCache };
  if (pairingInProgress) throw new Error("Codul se genereaza deja, asteapta putin.");
  pairingInProgress = true;
  try {
    const code = await sockRef.requestPairingCode(num);
    pairingCodeCache = code;
    console.log(`\n🔑 Cod de asociere: ${code}`);
    return { ok: true, code };
  } finally {
    pairingInProgress = false;
  }
}

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState(path.join(__dirname, "auth"));
  const { version } = await fetchLatestBaileysVersion().catch(() => ({ version: undefined }));

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: "silent" }),
    browser: Browsers.macOS("Chrome"),
  });

  sockRef = sock;
  botRegistered = Boolean(state.creds.registered);
  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", ({ connection, lastDisconnect, qr }) => {
    if (qr && !config.pairingNumber) {
      console.log("\n📷 Scaneaza codul QR cu WhatsApp > Dispozitive asociate:\n");
      qrcode.generate(qr, { small: true });
    }
    if (connection === "open") {
      botOnline = true;
      botRegistered = true;
      pairingCodeCache = null;
      console.log(`✅ ${config.botName} este online! Scrie ${PREFIX}menu intr-un grup.`);
    }
    if (connection === "close") {
      botOnline = false;
      const code = lastDisconnect?.error?.output?.statusCode;
      if (code === DisconnectReason.loggedOut) {
        console.log("❌ Deconectat definitiv. Resetez sesiunea si repornesc pentru o noua asociere.");
        botRegistered = false;
        pairingCodeCache = null;
        fs.rmSync(path.join(__dirname, "auth"), { recursive: true, force: true });
        setTimeout(startBot, 3000);
      } else {
        console.log("🔄 Conexiune intrerupta, ma reconectez...");
        setTimeout(startBot, 3000);
      }
    }
  });

  // Mesaj de bun venit / ramas-bun
  sock.ev.on("group-participants.update", async ({ id, participants, action }) => {
    if (!groupSettings(id).welcome) return;
    for (const jid of participants) {
      const gs = groupSettings(id);
      const fill = (t) => t.replace(/@user/g, mention(jid));
      const text =
        action === "add"
          ? fill(gs.welcomeText || `👋 Bun venit în grup, @user! Scrie ${PREFIX}menu ca să vezi ce pot face.`)
          : action === "remove"
            ? fill(gs.goodbyeText || `👋 @user a părăsit grupul. Drum bun!`)
            : null;
      if (text) await sock.sendMessage(id, { text, mentions: [jid] }).catch(() => {});
    }
  });

  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    if (type !== "notify") return;
    for (const msg of messages) {
      try {
        await handleMessage(sock, msg);
      } catch (err) {
        console.error("Eroare la procesarea mesajului:", err);
      }
    }
  });
}

// ---------- .play rapid: SoundCloud + YouTube in paralel, primul castiga ----------
const { spawn } = require("child_process");
let playBusy = false;
const playCache = new Map(); // query normalizat -> {file, title}
function ytDlpBinary() {
  const candidates = [
    path.join(__dirname, "bin", "yt-dlp"),
    path.join(__dirname, "node_modules", "youtube-dl-exec", "bin", "yt-dlp"),
  ];
  return candidates.find((c) => fs.existsSync(c)) || null;
}
function downloadAttempt(source, query, stamp, children) {
  return new Promise((resolve, reject) => {
    const bin = ytDlpBinary();
    const isUrl = /^https?:\/\//.test(query);
    const target = isUrl ? query : source === "sc" ? `scsearch8:${query}` : `ytsearch1:${query}`;
    const args = [
      "--no-check-certificates", "--no-warnings", "--ignore-errors",
      "--max-downloads", "1", "--match-filter", "duration < 600",
      "--socket-timeout", "10", "--retries", "1", "--fragment-retries", "1",
      "--concurrent-fragments", "4",
      "-f", "bestaudio[ext=m4a][abr>=96][abr<=160]/bestaudio[abr<=128]/bestaudio[filesize<16M]/bestaudio",
      "--max-filesize", "16M",
      "-o", path.join(os.tmpdir(), `${stamp}-%(title)s.%(ext)s`),
    ];
    // Fara player_client fortat: clientul implicit yt-dlp primeste formatele audio;
    // android/ios dau "Requested format is not available" pentru multe melodii.
    args.push(target);
    const finish = () => {
      const file = fs.readdirSync(os.tmpdir()).find((f) => f.startsWith(stamp + "-") && !f.endsWith(".part"));
      if (file) resolve(file);
      else reject(new Error(source + " nu a gasit melodia"));
    };
    if (bin) {
      const child = spawn(bin, args, { stdio: "ignore" });
      children.push(child);
      const timer = setTimeout(() => { try { child.kill("SIGKILL"); } catch {} }, 60000);
      child.on("error", (e) => { clearTimeout(timer); reject(e); });
      child.on("close", () => { clearTimeout(timer); finish(); });
    } else {
      // Rezerva fara binar standalone: prin youtube-dl-exec
      youtubedl(target, {
        format: "bestaudio[ext=m4a][abr>=96][abr<=160]/bestaudio[abr<=128]/bestaudio",
        maxFilesize: "16M", ignoreErrors: true, maxDownloads: 1,
        matchFilter: "duration < 600", noWarnings: true, noCheckCertificates: true,
        output: path.join(os.tmpdir(), `${stamp}-%(title)s.%(ext)s`),
      }, { timeout: 60000 }).then(finish).catch(() => finish());
    }
  });
}
async function playSong(sock, msg, from, query) {
  if (!query) return sock.sendMessage(from, { text: `🎵 Folosește: ${PREFIX}play nume melodie` }, { quoted: msg });
  const cacheKey = query.toLowerCase().trim();
  const cached = playCache.get(cacheKey);
  if (cached && fs.existsSync(cached.file)) {
    const buffer = fs.readFileSync(cached.file);
    await sock.sendMessage(from, { audio: buffer, mimetype: "audio/mp4", ptt: false, fileName: cached.title + ".m4a" }, { quoted: msg });
    return sock.sendMessage(from, { text: `🎵 *${cached.title}* ⚡ (din cache)` });
  }
  if (playBusy) return sock.sendMessage(from, { text: "⏳ Descarc deja o melodie, așteaptă puțin." }, { quoted: msg });
  playBusy = true;
  const stamp = `play-${Date.now()}`;
  const children = [];
  try {
    await sock.sendMessage(from, { text: `🔎 Caut: *${query}*...` }, { quoted: msg });
    const isUrl = /^https?:\/\//.test(query);
    const attempts = isUrl
      ? [downloadAttempt("yt", query, stamp + "a", children)]
      : [
          downloadAttempt("sc", query, stamp + "a", children),
          downloadAttempt("yt", query, stamp + "b", children),
        ];
    let file;
    try {
      file = await Promise.any(attempts);
    } catch {
      // A doua sansa: cautare simplificata (fara diacritice, doar titlul dupa "-")
      const simple = query.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .split("-").pop().trim();
      if (isUrl || !simple || simple.toLowerCase() === query.toLowerCase()) throw new Error("negasit");
      file = await Promise.any([
        downloadAttempt("sc", simple, stamp + "c", children),
        downloadAttempt("yt", simple, stamp + "d", children),
      ]);
    }
    for (const c of children) { try { c.kill("SIGKILL"); } catch {} }
    const filePath = path.join(os.tmpdir(), file);
    const title = file.replace(/^play-\d+[a-d]-/, "").replace(/\.[^.]+$/, "");
    const buffer = fs.readFileSync(filePath);
    if (buffer.length > 16 * 1024 * 1024) throw new Error("Fișierul e prea mare pentru WhatsApp.");
    // Cache pentru data viitoare (instant)
    const cacheFile = path.join(os.tmpdir(), `cache-${Buffer.from(cacheKey).toString("hex").slice(0, 40)}.m4a`);
    try { fs.copyFileSync(filePath, cacheFile); playCache.set(cacheKey, { file: cacheFile, title }); } catch {}
    const ext = path.extname(file).slice(1).toLowerCase();
    const mimetype = ext === "mp3" ? "audio/mpeg" : ext === "ogg" || ext === "opus" ? "audio/ogg" : "audio/mp4";
    await sock.sendMessage(from, { audio: buffer, mimetype, ptt: false, fileName: `${title}.${ext}` }, { quoted: msg });
    await sock.sendMessage(from, { text: `🎵 *${title}*` });
  } catch (err) {
    console.error("Eroare .play:", String(err.message || err).slice(0, 200));
    await sock.sendMessage(from, {
      text: "❌ Nu am găsit melodia. Încearcă cu artistul + numele exact, ex: .play Adi - Totul Meu",
    }, { quoted: msg }).catch(() => {});
  } finally {
    playBusy = false;
    for (const c of children) { try { c.kill("SIGKILL"); } catch {} }
    for (const f of fs.readdirSync(os.tmpdir()).filter((f) => f.startsWith(stamp))) {
      try { fs.unlinkSync(path.join(os.tmpdir(), f)); } catch {}
    }
  }
}

async function handleMessage(sock, msg) {
  if (!msg.message || msg.key.remoteJid === "status@broadcast") return;
  const from = msg.key.remoteJid;
  const isGroup = from.endsWith("@g.us");
  const sender = msg.key.participant || from;
  const body = textOf(msg);
  if (!body) return;

  const reply = (text, mentions = []) =>
    sock.sendMessage(from, { text, mentions }, { quoted: msg });

  // Antilink: sterge linkurile trimise de non-admini
  if (isGroup && groupSettings(from).antilink && /(https?:\/\/|chat\.whatsapp\.com)/i.test(body)) {
    const meta = await sock.groupMetadata(from).catch(() => null);
    if (meta && !isAdmin(meta.participants, sender) && !msg.key.fromMe) {
      await sock.sendMessage(from, { delete: msg.key }).catch(() => {});
      await sock.sendMessage(from, {
        text: `🚫 ${mention(sender)}, linkurile nu sunt permise in acest grup!`,
        mentions: [sender],
      });
      return;
    }
  }

  // XP pentru activitate
  if (!msg.key.fromMe) {
    const u = X.userOf(sender);
    u.xp += 1 + Math.floor(Math.random() * 5);
    if (u.xp >= u.level * 100) { u.xp = 0; u.level++; u.coins += 100; }
    X.saveEcon();
  }
  // Mute / anti-badword / anti-spam
  if (isGroup && !msg.key.fromMe) {
    const gs = groupSettings(from);
    const senderNum = numberOf(sender);
    const bad = gs.antibadword && (gs.badwords || []).some((w) => body.toLowerCase().includes(w));
    if ((gs.muted || []).includes(senderNum) || bad) {
      await sock.sendMessage(from, { delete: msg.key }).catch(() => {});
      if (bad) await sock.sendMessage(from, { text: `🚫 ${mention(sender)}, limbaj interzis în acest grup!`, mentions: [sender] }).catch(() => {});
      return;
    }
    if (gs.antispam) {
      const key = from + ":" + senderNum;
      const arr = (spamTrack.get(key) || []).filter((t) => Date.now() - t < 10000);
      arr.push(Date.now()); spamTrack.set(key, arr);
      if (arr.length > 6) {
        await sock.sendMessage(from, { delete: msg.key }).catch(() => {});
        return;
      }
    }
  }
  if (!body.startsWith(PREFIX)) return;
  const [rawCmd, ...args] = body.slice(PREFIX.length).trim().split(/\s+/);
  const cmd = (rawCmd || "").toLowerCase();
  const argText = args.join(" ");

  // Anti-spam: o comanda la 2 secunde per persoana
  const last = cooldowns.get(sender) || 0;
  if (Date.now() - last < 2000 && !msg.key.fromMe) return;
  cooldowns.set(sender, Date.now());

  const isOwner =
    msg.key.fromMe || config.ownerNumbers.map(numberOf).includes(numberOf(sender));

  // --- comenzi generale + fun (merg si in privat, si in grup) ---
  switch (cmd) {
    case "menu": case "help": case "meniu":
      return reply(menuText(msg.pushName, args[0]));
    case "ping": {
      const t = Date.now();
      await reply("🏓 Pong!");
      return sock.sendMessage(from, { text: `⚡ Viteza: ${Date.now() - t}ms • Uptime: ${uptime()}` });
    }
    case "info":
      return reply(`🤖 *${config.botName}*\nOwner: ${config.ownerName}\nPrefix: ${PREFIX}\nUptime: ${uptime()}\nScrie ${PREFIX}menu pentru comenzi.`);
    case "owner":
      return reply(`👑 Ownerul botului este *${config.ownerName}*.`);
    case "play": case "muzica": case "song":
      return playSong(sock, msg, from, argText);
    case "joke": case "gluma":
      return reply(`😂 ${pick(jokes)}`);
    case "quote": case "citat":
      return reply(`💬 ${pick(quotes)}`);
    case "fact":
      return reply(`🧠 ${pick(facts)}`);
    case "truth": case "adevar":
      return reply(`🤫 *Adevar:* ${pick(truths)}`);
    case "dare": case "provocare":
      return reply(`🔥 *Provocare:* ${pick(dares)}`);
    case "8ball":
      if (!argText) return reply(`🎱 Pune si o intrebare: ${PREFIX}8ball o sa castig azi?`);
      return reply(`🎱 ${pick(ballAnswers)}`);
    case "coin": case "moneda":
      return reply(`🪙 A iesit: *${pick(["Cap", "Pajura"])}*!`);
    case "dice": case "zar":
      return reply(`🎲 Ai dat: *${1 + Math.floor(Math.random() * 6)}*`);
    case "rate":
      return reply(`📊 *${argText || "asta"}* primeste nota *${Math.floor(Math.random() * 101)}/100*`);
    case "pick": {
      const options = argText.split("|").map((s) => s.trim()).filter(Boolean);
      if (options.length < 2) return reply(`🤔 Foloseste: ${PREFIX}pick pizza|burger|salata`);
      return reply(`🎯 Aleg: *${pick(options)}*`);
    }
    case "rps": {
      const choices = ["piatra", "hartie", "foarfeca"];
      const mine = pick(choices);
      const yours = (args[0] || "").toLowerCase();
      if (!choices.includes(yours)) return reply(`✊ Foloseste: ${PREFIX}rps piatra / hartie / foarfeca`);
      const beats = { piatra: "foarfeca", foarfeca: "hartie", hartie: "piatra" };
      const result = yours === mine ? "Egalitate! 🤝" : beats[yours] === mine ? "Ai castigat! 🎉" : "Am castigat eu! 😎";
      return reply(`Tu: *${yours}* • Eu: *${mine}*\n${result}`);
    }
    case "ship": {
      const targets = targetsOf(msg, args);
      const a = targets[0] || sender;
      const b = targets[1] || sender;
      const pct = Math.floor(Math.random() * 101);
      const hearts = "❤️".repeat(Math.max(1, Math.round(pct / 20)));
      return reply(`💘 ${mention(a)} + ${mention(b)}\nCompatibilitate: *${pct}%* ${hearts}`, [a, b]);
    }
    case "hug": case "slap": {
      const [target] = targetsOf(msg, args);
      if (!target) return reply(`Foloseste: ${PREFIX}${cmd} @user`);
      const text = cmd === "hug"
        ? `🤗 ${mention(sender)} il/o imbratiseaza pe ${mention(target)}!`
        : `👋💥 ${mention(sender)} ii da o palma (in joaca) lui ${mention(target)}!`;
      return reply(text, [sender, target]);
    }
  }

  // --- comenzi extra (200+) ---
  const ctx = {
    sock, msg, from, sender, cmd, args, argText, reply, isGroup, isOwner,
    targetsOf, mention, numberOf, PREFIX, config, uptime, groupSettings, saveSettings,
    isAdmin, contextOf, youtubedl,
    downloadMedia: async (m) => {
      const ctxq = contextOf(m);
      const quoted = ctxq.quotedMessage;
      const targetMsg = quoted
        ? { key: { remoteJid: from, id: ctxq.stanzaId, participant: ctxq.participant }, message: quoted }
        : m;
      const type = Object.keys(targetMsg.message || {})[0];
      if (!["imageMessage", "videoMessage", "stickerMessage"].includes(type)) return null;
      return downloadMediaMessage(targetMsg, "buffer", {}, { logger: pino({ level: "silent" }) }).catch(() => null);
    },
  };
  try {
    if (await handleExtra(ctx)) return;
    if (await handleExtra2(ctx)) return;
    if (await handleExtra3(ctx)) return;
  } catch (err) {
    console.error("Eroare comanda extra:", cmd, String(err.message || err).slice(0, 200));
    return reply("❌ A apărut o eroare la comanda asta. Încearcă din nou.");
  }

  // --- comenzi de grup ---
  const groupCmds = ["tagall","hidetag","kick","add","promote","demote","open","close",
    "link","revoke","resetlink","setname","setdesc","groupinfo","admins","welcome","antilink"];
  if (!groupCmds.includes(cmd)) return; // comanda necunoscuta: tacem

  if (!isGroup) return reply("⚠️ Comanda asta merge doar intr-un grup.");
  const meta = await sock.groupMetadata(from);
  const participants = meta.participants;
  const botJid = sock.user?.id || "";
  const senderIsAdmin = isAdmin(participants, sender) || isOwner;
  const botIsAdmin = isAdmin(participants, botJid);

  if (cmd === "groupinfo") {
    const admins = participants.filter((p) => p.admin).length;
    return reply(`👥 *${meta.subject}*\nMembri: ${participants.length}\nAdmini: ${admins}\nDescriere: ${meta.desc || "-"}`);
  }
  if (cmd === "admins") {
    const admins = participants.filter((p) => p.admin).map((p) => p.id);
    return reply(`👑 *Adminii grupului:*\n${admins.map((j) => `• ${mention(j)}`).join("\n")}`, admins);
  }

  // Restul sunt doar pentru admini
  if (!senderIsAdmin) return reply("⛔ Doar adminii pot folosi comanda asta.");

  switch (cmd) {
    case "tagall": {
      const all = participants.map((p) => p.id);
      const text = `📢 *${argText || "Atentie toata lumea!"}*\n\n${all.map((j) => mention(j)).join(" ")}`;
      return sock.sendMessage(from, { text, mentions: all });
    }
    case "hidetag": {
      const all = participants.map((p) => p.id);
      return sock.sendMessage(from, { text: argText || "📢", mentions: all });
    }
    case "welcome": case "antilink": {
      const on = ["on", "pornit", "1"].includes((args[0] || "").toLowerCase());
      const off = ["off", "oprit", "0"].includes((args[0] || "").toLowerCase());
      if (!on && !off) return reply(`Foloseste: ${PREFIX}${cmd} on / off`);
      groupSettings(from)[cmd] = on;
      saveSettings();
      return reply(`${on ? "✅" : "❌"} *${cmd}* este acum ${on ? "pornit" : "oprit"} in acest grup.`);
    }
  }

  // Comenzile de mai jos au nevoie ca botul sa fie admin
  if (!botIsAdmin) return reply("⚠️ Fa-ma admin in grup ca sa pot face asta.");

  switch (cmd) {
    case "kick": case "promote": case "demote": {
      const targets = targetsOf(msg, args);
      if (!targets.length) return reply(`Foloseste: ${PREFIX}${cmd} @user (sau reply la mesajul lui)`);
      const action = cmd === "kick" ? "remove" : cmd;
      await sock.groupParticipantsUpdate(from, targets, action);
      const done = { kick: "a fost dat afara 🚪", promote: "este acum admin 👑", demote: "nu mai este admin" }[cmd];
      return reply(`✅ ${targets.map(mention).join(", ")} ${done}.`, targets);
    }
    case "add": {
      const targets = targetsOf(msg, args);
      if (!targets.length) return reply(`Foloseste: ${PREFIX}add 407xxxxxxxx`);
      const res = await sock.groupParticipantsUpdate(from, targets, "add");
      const failed = (res || []).filter((r) => r.status !== "200");
      return reply(failed.length
        ? "⚠️ Nu am putut adauga persoana (poate are setari de confidentialitate). Trimite-i linkul cu .link"
        : `✅ ${targets.map(mention).join(", ")} a fost adaugat in grup!`, targets);
    }
    case "open":
      await sock.groupSettingUpdate(from, "not_announcement");
      return reply("🔓 Grupul este deschis: toata lumea poate scrie.");
    case "close":
      await sock.groupSettingUpdate(from, "announcement");
      return reply("🔒 Grupul este inchis: doar adminii pot scrie.");
    case "link": {
      const code = await sock.groupInviteCode(from);
      return reply(`🔗 Link de invitatie:\nhttps://chat.whatsapp.com/${code}`);
    }
    case "revoke": case "resetlink":
      await sock.groupRevokeInvite(from);
      return reply("♻️ Linkul vechi a fost anulat. Scrie .link pentru unul nou.");
    case "setname":
      if (!argText) return reply(`Foloseste: ${PREFIX}setname Numele nou`);
      await sock.groupUpdateSubject(from, argText);
      return reply(`✅ Numele grupului este acum: *${argText}*`);
    case "setdesc":
      if (!argText) return reply(`Foloseste: ${PREFIX}setdesc Descrierea noua`);
      await sock.groupUpdateDescription(from, argText);
      return reply("✅ Descrierea grupului a fost actualizata.");
  }
}

// ---------- site de asociere (pe Render, la linkul serviciului) ----------
const pairingPage = `<!doctype html>
<html lang="ro"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>MorteX Bot — Asociere WhatsApp</title>
<style>
  body{font-family:system-ui,sans-serif;background:#0b141a;color:#e9edef;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;padding:20px;box-sizing:border-box}
  .card{background:#111b21;border:1px solid #222d34;border-radius:16px;padding:28px;max-width:420px;width:100%;text-align:center}
  h1{font-size:24px;margin:0 0 8px} p{color:#8696a0;line-height:1.5}
  input{width:100%;box-sizing:border-box;padding:14px;border-radius:10px;border:1px solid #2a3942;background:#202c33;color:#e9edef;font-size:18px;text-align:center;margin:14px 0}
  button{width:100%;padding:14px;border:0;border-radius:10px;background:#00a884;color:#fff;font-size:17px;font-weight:600;cursor:pointer}
  button:disabled{opacity:.5}
  #code{font-size:34px;font-weight:700;letter-spacing:3px;margin:20px 0 6px;color:#25d366;word-break:break-all}
  #msg{margin-top:14px;min-height:24px}
  .steps{text-align:left;color:#8696a0;font-size:14px;line-height:1.7;margin-top:18px}
</style></head><body>
<div class="card">
  <h1>🤖 MorteX Bot</h1>
  <p id="status">Verific starea botului…</p>
  <input id="num" inputmode="tel" placeholder="407xxxxxxxx" autocomplete="tel">
  <button id="btn">Generează codul</button>
  <div id="code"></div>
  <div id="msg"></div>
  <div class="steps">
    1. Bagă numărul tău de WhatsApp (cu 40 în față).<br>
    2. Apasă „Generează codul”.<br>
    3. În WhatsApp: Setări → Dispozitive asociate → Asociază un dispozitiv → Asociază cu numărul de telefon.<br>
    4. Introdu codul afișat aici, rapid.
  </div>
</div>
<script>
const $=id=>document.getElementById(id);
async function status(){
  try{const r=await fetch('/status');const d=await r.json();
    $('status').textContent=d.online?'✅ Botul este online! Scrie .menu într-un grup.':'Botul așteaptă asocierea cu WhatsApp.';
    if(d.online){$('btn').disabled=true;$('num').disabled=true;}
  }catch(e){$('status').textContent='Botul pornește…';}
}
status();setInterval(status,5000);
$('btn').onclick=async()=>{
  const number=$('num').value.replace(/\D/g,'');
  if(number.length<10){$('msg').textContent='⚠️ Bagă numărul complet, ex. 407xxxxxxxx';return;}
  $('btn').disabled=true;$('msg').textContent='⏳ Generez codul…';$('code').textContent='';
  try{
    const r=await fetch('/pair',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({number})});
    const d=await r.json();
    if(d.online){$('msg').textContent='✅ Botul este deja online!';status();return;}
    if(!r.ok||!d.code)throw new Error(d.error||'Nu am putut genera codul.');
    $('code').textContent=d.code.slice(0,4)+'-'+d.code.slice(4);
    $('msg').textContent='Introdu codul acum în WhatsApp. Expiră repede!';
  }catch(e){$('msg').textContent='❌ '+e.message;$('btn').disabled=false;}
};
</script></body></html>`;

if (process.env.PORT) {
  http
    .createServer(async (req, res) => {
      const sendJson = (status, obj) => {
        res.writeHead(status, { "Content-Type": "application/json" });
        res.end(JSON.stringify(obj));
      };
      if (req.url === "/health") {
        res.writeHead(200, { "Content-Type": "text/plain" });
        return res.end("ok");
      }
      if (req.url === "/status") return sendJson(200, { online: botOnline, registered: botRegistered });
      if (req.url === "/pair" && req.method === "POST") {
        let body = "";
        req.on("data", (c) => { body += c; if (body.length > 1000) req.destroy(); });
        req.on("end", async () => {
          try {
            const { number } = JSON.parse(body || "{}");
            const num = numberOf(number || "");
            const allowed = config.ownerNumbers.map(numberOf).filter(Boolean);
            if (allowed.length && !allowed.includes(num)) {
              return sendJson(403, { error: "Numarul nu este cel al ownerului botului." });
            }
            if (num.length < 10 || num.length > 15) return sendJson(400, { error: "Numar invalid." });
            const result = await requestPairing(num);
            return sendJson(200, result);
          } catch (e) {
            console.error("Eroare generare cod:", e.message);
            return sendJson(500, { error: "Nu am putut genera codul. Asteapta un minut si incearca din nou." });
          }
        });
        return;
      }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(pairingPage);
    })
    .listen(process.env.PORT, () => console.log(`🌐 Site de asociere pe portul ${process.env.PORT}`));
}

startBot().catch((err) => {
  console.error("Nu am putut porni botul:", err);
  process.exit(1);
});
