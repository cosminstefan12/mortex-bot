// MorteX Bot — handler comenzi extra 2 (economie, unelte, căutare, media, grup, owner)
const fs = require("fs");
const path = require("path");
const os = require("os");
const crypto = require("crypto");
const X = require("./extra");
const { calcSafe, MORSE, DEMORSE, fontMap, SMALLCAPS } = require("./handler");
const { pick, rnd, userOf, saveEcon, econ, SHOP, fetchJson, fetchBuffer } = X;

const ANIMALS = {
  cat: "https://api.thecatapi.com/v1/images/search", dog: "https://api.thedogapi.com/v1/images/search",
  fox: "https://randomfox.ca/floof/", panda: "https://some-random-api.com/animal/panda",
  bird: "https://some-random-api.com/animal/bird", koala: "https://some-random-api.com/animal/koala",
  duck: "https://random-d.uk/api/v2/random",
};

async function handleExtra2(ctx) {
  const { sock, msg, from, sender, cmd, args, argText, reply, isGroup, isOwner, targetsOf, mention, numberOf, PREFIX, config, groupSettings, saveSettings, downloadMedia, isAdmin, youtubedl } = ctx;
  const me = userOf(sender);
  const target = () => targetsOf(msg, args)[0];
  const needText = () => { if (!argText) { reply(`✍️ Folosește: ${PREFIX}${cmd} [text]`); return true; } return false; };
  const cooldown = (key, ms) => {
    const last = me.last[key] || 0;
    if (Date.now() - last < ms) { reply(`⏳ Mai așteaptă ${Math.ceil((ms - (Date.now() - last)) / 60000)} minute.`); return true; }
    me.last[key] = Date.now(); saveEcon(); return false;
  };
  const sendImage = async (url, caption) => {
    const buf = await fetchBuffer(url);
    await sock.sendMessage(from, { image: buf, caption }, { quoted: msg });
    return true;
  };

  // ----- economie -----
  switch (cmd) {
    case "balance": return reply(`💰 *Soldul tău*\n🪙 Portofel: *${me.coins}* monede\n🏦 Bancă: *${me.bank}* monede`), true;
    case "daily": if (cooldown("daily", 20 * 3600e3)) return true; me.coins += 200; saveEcon(); return reply(`🎁 Bonus zilnic: *+200 monede* 🪙`), true;
    case "weekly": if (cooldown("weekly", 6 * 24 * 3600e3)) return true; me.coins += 1000; saveEcon(); return reply(`🎁 Bonus săptămânal: *+1000 monede* 🪙`), true;
    case "work": { if (cooldown("work", 3600e3)) return true; const earn = rnd(50, 300); me.coins += earn; saveEcon(); return reply(`💼 Ai muncit ca ${pick(["programator 💻", "livrator 🛵", "bucătar 👨‍🍳", "profesor 📚", "mecanic 🔧"])} și ai câștigat *${earn} monede* 🪙`), true; }
    case "beg": { if (cooldown("beg", 600e3)) return true; const earn = rnd(0, 80); me.coins += earn; saveEcon(); return reply(earn ? `🙏 Cineva ți-a dat *${earn} monede* 🪙` : `😢 Nimeni nu ți-a dat nimic.`), true; }
    case "fish": { if (cooldown("fish", 900e3)) return true; const c = pick(["pește mic 🐟", "pește mare 🐠", "un bocanc vechi 👢", "un crab 🦀", "o comoară mică 💰"]); const earn = c.includes("comoară") ? 300 : c.includes("bocanc") ? 0 : rnd(20, 120); me.coins += earn; if (earn) me.inv["peste"] = (me.inv["peste"] || 0) + 1; saveEcon(); return reply(`🎣 Ai prins: *${c}*${earn ? ` (+${earn} monede)` : ""}`), true; }
    case "hunt": { if (cooldown("hunt", 900e3)) return true; const c = pick(["iepure 🐰", "vulpe 🦊", "nimic, a fugit 💨", "cerb 🦌"]); const earn = c.includes("nimic") ? 0 : rnd(40, 180); me.coins += earn; saveEcon(); return reply(`🏹 Ai vânat: *${c}*${earn ? ` (+${earn} monede)` : ""}`), true; }
    case "mine": { if (cooldown("mine", 900e3)) return true; const c = pick(["cărbune ⚫", "fier 🔩", "aur 🪙", "diamant 💎", "piatră 🪨"]); const earn = { "cărbune ⚫": 30, "fier 🔩": 80, "aur 🪙": 400, "diamant 💎": 1500, "piatră 🪨": 5 }[c]; me.coins += earn; saveEcon(); return reply(`⛏️ Ai minat: *${c}* (+${earn} monede)`), true; }
    case "crime": { if (cooldown("crime", 1800e3)) return true; if (Math.random() < 0.5) { const earn = rnd(100, 500); me.coins += earn; saveEcon(); return reply(`🦹 Ai reușit lovitura! +*${earn} monede* 🪙`), true; } const fine = Math.min(me.coins, rnd(50, 250)); me.coins -= fine; saveEcon(); return reply(`🚔 Te-a prins poliția! Amendă: *${fine} monede*`), true; }
    case "adventure": { if (cooldown("adventure", 1800e3)) return true; const earn = rnd(50, 600); const dmg = rnd(0, 30); me.coins += earn; me.hp = Math.max(1, me.hp - dmg); saveEcon(); return reply(`🗺️ Aventură încheiată! +*${earn} monede* 🪙, HP rămas: *${me.hp}* ❤️`), true; }
    case "heal": { if (me.coins < 100) return reply(`❤️ Vindecarea costă 100 monede, ai doar ${me.coins}.`), true; me.coins -= 100; me.hp = 100; saveEcon(); return reply(`💊 Te-ai vindecat complet! HP: *100* ❤️`), true; }
    case "rob": {
      const t = target(); if (!t) return reply(`🦹 Folosește: ${PREFIX}rob @user`), true;
      if (cooldown("rob", 1800e3)) return true;
      const victim = userOf(t);
      if (victim.coins < 50) return reply(`😢 ${mention(t)} e prea sărac ca să-l furi.`, [t]), true;
      if (Math.random() < 0.45) { const steal = rnd(20, Math.floor(victim.coins / 2)); victim.coins -= steal; me.coins += steal; saveEcon(); return reply(`🦹 Ai furat *${steal} monede* de la ${mention(t)}!`, [t]), true; }
      const fine = Math.min(me.coins, 100); me.coins -= fine; saveEcon();
      return reply(`🚔 Ai fost prins furând de la ${mention(t)}! Amendă ${fine} monede.`, [t]), true;
    }
    case "transfer": {
      const t = target(); const amount = parseInt(args.find((a) => /^\d+$/.test(a)));
      if (!t || !amount || amount <= 0) return reply(`💸 Folosește: ${PREFIX}transfer @user 100`), true;
      if (me.coins < amount) return reply(`😢 Nu ai destule monede (ai ${me.coins}).`), true;
      me.coins -= amount; userOf(t).coins += amount; saveEcon();
      return reply(`💸 Ai trimis *${amount} monede* lui ${mention(t)}`, [t]), true;
    }
    case "deposit": case "withdraw": {
      const amount = (args[0] || "").toLowerCase() === "all" ? (cmd === "deposit" ? me.coins : me.bank) : parseInt(args[0]);
      if (!amount || amount <= 0) return reply(`🏦 Folosește: ${PREFIX}${cmd} 100 / all`), true;
      if (cmd === "deposit") { if (me.coins < amount) return reply(`😢 Nu ai destule monede.`), true; me.coins -= amount; me.bank += amount; }
      else { if (me.bank < amount) return reply(`😢 Nu ai destule în bancă.`), true; me.bank -= amount; me.coins += amount; }
      saveEcon(); return reply(`🏦 Gata! Portofel: *${me.coins}* • Bancă: *${me.bank}*`), true;
    }
    case "gamble": {
      const amount = parseInt(args[0]);
      if (!amount || amount <= 0) return reply(`🎲 Folosește: ${PREFIX}gamble 100`), true;
      if (me.coins < amount) return reply(`😢 Nu ai destule monede.`), true;
      const win = Math.random() < 0.45;
      me.coins += win ? amount : -amount; saveEcon();
      return reply(win ? `🎉 Ai câștigat *${amount} monede*! Sold: ${me.coins}` : `😢 Ai pierdut *${amount} monede*. Sold: ${me.coins}`), true;
    }
    case "leaderboard": {
      const top = Object.entries(econ.users).sort((a, b) => (b[1].coins + b[1].bank) - (a[1].coins + a[1].bank)).slice(0, 10);
      if (!top.length) return reply(`🏆 Nimeni încă în top.`), true;
      const medals = ["🥇", "🥈", "🥉"];
      return reply(`🏆 *Top bogați*\n${top.map(([id, u], i) => `${medals[i] || `${i + 1}.`} @${id} — *${u.coins + u.bank}* 🪙`).join("\n")}`, top.map(([id]) => `${id}@s.whatsapp.net`)), true;
    }
    case "rank": case "level": {
      const need = me.level * 100;
      return reply(`⭐ *Nivel ${me.level}* • XP: *${me.xp}/${need}*\n${"█".repeat(Math.round((me.xp / need) * 10))}${"░".repeat(10 - Math.round((me.xp / need) * 10))}`), true;
    }
    case "profile": return reply(`👤 *Profilul tău*\n⭐ Nivel: ${me.level} (${me.xp} XP)\n🪙 Monede: ${me.coins} • 🏦 Bancă: ${me.bank}\n❤️ HP: ${me.hp}\n🎒 Iteme: ${Object.values(me.inv).reduce((a, b) => a + b, 0)}`), true;
    case "inventory": {
      const items = Object.entries(me.inv).filter(([, n]) => n > 0);
      return reply(items.length ? `🎒 *Inventar*\n${items.map(([k, n]) => `${SHOP[k]?.emoji || "📦"} ${k} x${n}`).join("\n")}` : `🎒 Inventarul e gol. Vezi ${PREFIX}shop`), true;
    }
    case "shop": return reply(`🛒 *Magazin*\n${Object.entries(SHOP).map(([k, v]) => `${v.emoji} *${k}* — ${v.price} 🪙`).join("\n")}\n\nCumpără: ${PREFIX}buy [item] • Vinde: ${PREFIX}sell [item]`), true;
    case "buy": case "sell": {
      const item = (args[0] || "").toLowerCase();
      if (!SHOP[item]) return reply(`🛒 Item necunoscut. Vezi ${PREFIX}shop`), true;
      if (cmd === "buy") {
        if (me.coins < SHOP[item].price) return reply(`😢 Îți trebuie ${SHOP[item].price} monede, ai ${me.coins}.`), true;
        me.coins -= SHOP[item].price; me.inv[item] = (me.inv[item] || 0) + 1;
      } else {
        if (!me.inv[item]) return reply(`🎒 Nu ai ${item} în inventar.`), true;
        me.inv[item]--; me.coins += Math.floor(SHOP[item].price / 2);
      }
      saveEcon(); return reply(`${SHOP[item].emoji} Gata! Sold: *${me.coins} monede*`), true;
    }
  }

  // ----- unelte & text -----
  switch (cmd) {
    case "calc": { if (needText()) return true; try { return reply(`🧮 ${argText} = *${calcSafe(argText)}*`), true; } catch { return reply(`❌ Expresie invalidă. Ex: ${PREFIX}calc 12*8+5`), true; } }
    case "bmi": {
      const [kg, cm] = args.map(Number);
      if (!kg || !cm) return reply(`⚖️ Folosește: ${PREFIX}bmi 70 175 (kg, cm)`), true;
      const bmi = kg / Math.pow(cm / 100, 2);
      const cat = bmi < 18.5 ? "subponderal" : bmi < 25 ? "normal ✅" : bmi < 30 ? "supraponderal" : "obezitate";
      return reply(`⚖️ BMI: *${bmi.toFixed(1)}* (${cat})`), true;
    }
    case "age": {
      const d = new Date(args[0]);
      if (isNaN(d)) return reply(`🎂 Folosește: ${PREFIX}age 2005-06-15`), true;
      const years = Math.floor((Date.now() - d) / (365.25 * 24 * 3600e3));
      return reply(`🎂 Ai *${years} ani* (${Math.floor((Date.now() - d) / 86400e3)} zile)`), true;
    }
    case "percent": {
      const [p, n] = args.map(Number);
      if (isNaN(p) || isNaN(n)) return reply(`% Folosește: ${PREFIX}percent 20 150`), true;
      return reply(`📊 ${p}% din ${n} = *${(p * n) / 100}*`), true;
    }
    case "temp": {
      const v = Number(args[0]); if (isNaN(v)) return reply(`🌡️ Folosește: ${PREFIX}temp 25`), true;
      return reply(`🌡️ ${v}°C = *${(v * 9 / 5 + 32).toFixed(1)}°F*\n${v}°F = *${((v - 32) * 5 / 9).toFixed(1)}°C*`), true;
    }
    case "convert": {
      const v = Number(args[0]); const unit = (args[1] || "").toLowerCase();
      const table = { km: [v * 0.621, "mile"], mile: [v * 1.609, "km"], kg: [v * 2.205, "lb"], lb: [v * 0.454, "kg"], cm: [v / 2.54, "inch"], inch: [v * 2.54, "cm"], m: [v * 3.281, "ft"], ft: [v * 0.305, "m"], l: [v * 0.264, "gal"], gal: [v * 3.785, "l"] };
      if (isNaN(v) || !table[unit]) return reply(`🔄 Folosește: ${PREFIX}convert 10 km (km/mile/kg/lb/cm/inch/m/ft/l/gal)`), true;
      return reply(`🔄 ${v} ${unit} = *${table[unit][0].toFixed(3)} ${table[unit][1]}*`), true;
    }
    case "currency": {
      const amount = Number(args[0]) || 1; const fromC = (args[1] || "eur").toUpperCase(); const toC = (args[2] || "ron").toUpperCase();
      try {
        const d = await fetchJson(`https://api.exchangerate-api.com/v4/latest/${fromC}`);
        const rate = d.rates?.[toC]; if (!rate) throw new Error("valută necunoscută");
        return reply(`💱 ${amount} ${fromC} = *${(amount * rate).toFixed(2)} ${toC}*`), true;
      } catch { return reply(`❌ Nu am putut afla cursul. Ex: ${PREFIX}currency 100 eur ron`), true; }
    }
    case "translate": {
      const lang = (args[0] || "").toLowerCase(); const text = args.slice(1).join(" ");
      if (!lang || !text) return reply(`🌐 Folosește: ${PREFIX}translate en salut, ce faci? (en/es/fr/de/it/ro...)`), true;
      try {
        const d = await fetchJson(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=autodetect|${lang}`);
        return reply(`🌐 *${d.responseData.translatedText}*`), true;
      } catch { return reply(`❌ Traducerea a eșuat.`), true; }
    }
    case "weather": {
      if (needText()) return true;
      try {
        const d = await fetchJson(`https://wttr.in/${encodeURIComponent(argText)}?format=j1`);
        const c = d.current_condition[0];
        return reply(`🌤️ *Vremea în ${argText}*\n🌡️ ${c.temp_C}°C (se simte ${c.FeelsLikeC}°C)\n☁️ ${c.weatherDesc[0].value}\n💧 Umiditate: ${c.humidity}%\n💨 Vânt: ${c.windspeedKmph} km/h`), true;
      } catch { return reply(`❌ Nu am găsit vremea pentru „${argText}”.`), true; }
    }
    case "qr": { if (needText()) return true; return sendImage(`https://api.qrserver.com/v1/create-qr-code/?size=512x512&data=${encodeURIComponent(argText)}`, `📷 Cod QR: ${argText}`); }
    case "password": {
      const len = Math.min(64, Math.max(6, parseInt(args[0]) || 16));
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";
      return reply(`🔐 Parolă generată:\n\`\`\`${Array.from(crypto.randomBytes(len)).map((b) => chars[b % chars.length]).join("")}\`\`\``), true;
    }
    case "uuid": return reply(`🆔 \`${crypto.randomUUID()}\``), true;
    case "random": { const max = parseInt(args[0]) || 100; return reply(`🎲 Număr random 1-${max}: *${rnd(1, max)}*`), true; }
    case "color": { const hex = crypto.randomBytes(3).toString("hex").toUpperCase(); return reply(`🎨 Culoare random: *#${hex}*`), true; }
    case "shortlink": {
      if (needText()) return true;
      try { const d = await fetchJson(`https://is.gd/create.php?format=json&url=${encodeURIComponent(argText)}`); return reply(`🔗 ${d.shorturl || "Eroare"}`), true; }
      catch { return reply(`❌ Nu am putut scurta linkul.`), true; }
    }
    case "ipinfo": {
      if (needText()) return true;
      try { const d = await fetchJson(`https://ipapi.co/${encodeURIComponent(args[0])}/json/`); return reply(`🌐 *${args[0]}*\n📍 ${d.city}, ${d.country_name}\n🏢 ${d.org || "-"}`), true; }
      catch { return reply(`❌ IP invalid sau serviciu indisponibil.`), true; }
    }
    case "screenshot": { if (needText()) return true; const url = argText.startsWith("http") ? argText : "https://" + argText; return sendImage(`https://image.thum.io/get/width/1000/${url}`, `📸 ${url}`); }
    case "reverse": if (needText()) return true; return reply([...argText].reverse().join("")), true;
    case "uppercase": if (needText()) return true; return reply(argText.toUpperCase()), true;
    case "lowercase": if (needText()) return true; return reply(argText.toLowerCase()), true;
    case "capitalize": if (needText()) return true; return reply(argText.charAt(0).toUpperCase() + argText.slice(1).toLowerCase()), true;
    case "titlecase": if (needText()) return true; return reply(argText.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())), true;
    case "countwords": if (needText()) return true; return reply(`🔢 Cuvinte: *${argText.split(/\s+/).filter(Boolean).length}*`), true;
    case "countchars": if (needText()) return true; return reply(`🔢 Caractere: *${argText.length}* (fără spații: ${argText.replace(/\s/g, "").length})`), true;
    case "binary": if (needText()) return true; return reply([...Buffer.from(argText)].map((b) => b.toString(2).padStart(8, "0")).join(" ")), true;
    case "debinary": { if (needText()) return true; try { return reply(Buffer.from(argText.trim().split(/\s+/).map((b) => parseInt(b, 2))).toString()), true; } catch { return reply(`❌ Binar invalid.`), true; } }
    case "base64": if (needText()) return true; return reply(Buffer.from(argText).toString("base64")), true;
    case "debase64": if (needText()) return true; return reply(Buffer.from(argText, "base64").toString()), true;
    case "morse": if (needText()) return true; return reply(argText.toLowerCase().split("").map((c) => MORSE[c] || (c === " " ? "/" : "")).join(" ")), true;
    case "demorse": if (needText()) return true; return reply(argText.split(" ").map((c) => c === "/" ? " " : DEMORSE[c] || "").join("")), true;
    case "caesar": case "rot13": {
      if (needText()) return true;
      const shift = cmd === "rot13" ? 13 : 3;
      return reply(argText.replace(/[a-z]/gi, (c) => { const base = c <= "Z" ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - base + shift) % 26 + base); })), true;
    }
    case "palindrome": { if (needText()) return true; const clean = argText.toLowerCase().replace(/[^a-z0-9]/g, ""); return reply(clean === [...clean].reverse().join("") ? `✅ Da, e palindrom!` : `❌ Nu e palindrom.`), true; }
    case "repeat": { const n = Math.min(10, parseInt(args[0]) || 3); const text = args.slice(1).join(" ") || argText; if (!text) return reply(`🔁 Folosește: ${PREFIX}repeat 3 salut`), true; return reply(Array(n).fill(text).join("\n")), true; }
    case "say": if (needText()) return true; return sock.sendMessage(from, { text: argText }), true;
    case "mock": if (needText()) return true; return reply([...argText].map((c, i) => i % 2 ? c.toUpperCase() : c.toLowerCase()).join("")), true;
    case "uwu": if (needText()) return true; return reply(argText.replace(/[rl]/gi, "w") + " uwu 🥺"), true;
    case "clap": if (needText()) return true; return reply(argText.split(/\s+/).join(" 👏 ") + " 👏"), true;
    case "fancy": if (needText()) return true; return reply(fontMap(argText, 0x1D4D0, 0x1D4EA, null)), true;
    case "boldtext": if (needText()) return true; return reply(fontMap(argText, 0x1D400, 0x1D41A, 0x1D7CE)), true;
    case "italictext": if (needText()) return true; return reply(fontMap(argText, 0x1D434, 0x1D44E, null)), true;
    case "monospace": if (needText()) return true; return reply(fontMap(argText, 0x1D670, 0x1D68A, 0x1D7F6)), true;
    case "smallcaps": if (needText()) return true; return reply([...argText.toLowerCase()].map((c) => SMALLCAPS[c] || c).join("")), true;
    case "emojify": if (needText()) return true; return reply(argText.split(/\s+/).map((w) => w + " " + pick(["✨", "🔥", "💯", "😎", "🚀", "❤️"])).join(" ")), true;
    case "shuffle": if (needText()) return true; return reply([...argText].sort(() => Math.random() - 0.5).join("")), true;
    case "sortwords": if (needText()) return true; return reply(argText.split(/\s+/).sort().join(" ")), true;
  }

  // ----- căutare & imagini -----
  if (ANIMALS[cmd]) {
    try {
      const d = await fetchJson(ANIMALS[cmd]);
      const url = Array.isArray(d) ? d[0]?.url : d.image || d.url || d.link;
      if (!url) throw new Error("fără poză");
      return sendImage(url, `${{ cat: "🐱", dog: "🐶", fox: "🦊", panda: "🐼", bird: "🐦", koala: "🐨", duck: "🦆" }[cmd]}`);
    } catch { return reply(`❌ Nu am putut aduce poza, încearcă din nou.`), true; }
  }
  switch (cmd) {
    case "google": {
      if (needText()) return true;
      try {
        const d = await fetchJson(`https://api.duckduckgo.com/?q=${encodeURIComponent(argText)}&format=json&no_html=1`);
        const text = d.AbstractText || d.RelatedTopics?.find((t) => t.Text)?.Text;
        return reply(text ? `🔎 *${argText}*\n${text.slice(0, 800)}${d.AbstractURL ? `\n${d.AbstractURL}` : ""}` : `🔎 Nu am găsit un răspuns direct. Caută aici: https://duckduckgo.com/?q=${encodeURIComponent(argText)}`), true;
      } catch { return reply(`❌ Căutarea a eșuat.`), true; }
    }
    case "wiki": {
      if (needText()) return true;
      try {
        const d = await fetchJson(`https://ro.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(argText.replace(/ /g, "_"))}`);
        return reply(`📚 *${d.title}*\n${(d.extract || "").slice(0, 900)}\n${d.content_urls?.desktop?.page || ""}`), true;
      } catch { return reply(`❌ Nu am găsit articolul „${argText}” pe Wikipedia RO.`), true; }
    }
    case "define": {
      if (needText()) return true;
      try {
        const d = await fetchJson(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(args[0])}`);
        const def = d[0].meanings[0].definitions[0].definition;
        return reply(`📖 *${args[0]}*: ${def}`), true;
      } catch { return reply(`❌ Nu am găsit definiția (doar engleză).`), true; }
    }
    case "github": {
      if (needText()) return true;
      try {
        const d = await fetchJson(`https://api.github.com/users/${encodeURIComponent(args[0])}`);
        return reply(`🐙 *${d.login}* ${d.name ? `(${d.name})` : ""}\n📦 Repo-uri: ${d.public_repos} • 👥 Urmăritori: ${d.followers}\n${d.html_url}`), true;
      } catch { return reply(`❌ Utilizator GitHub negăsit.`), true; }
    }
    case "npm": {
      if (needText()) return true;
      try {
        const d = await fetchJson(`https://registry.npmjs.org/${encodeURIComponent(args[0])}/latest`);
        return reply(`📦 *${d.name}* v${d.version}\n${d.description || ""}`), true;
      } catch { return reply(`❌ Pachet npm negăsit.`), true; }
    }
    case "country": {
      if (needText()) return true;
      try {
        const d = await fetchJson(`https://restcountries.com/v3.1/name/${encodeURIComponent(argText)}`);
        const c = d[0];
        return reply(`🌍 *${c.name.common}*\n🏙️ Capitala: ${c.capital?.[0] || "-"}\n👥 Populație: ${c.population.toLocaleString("ro-RO")}\n🗺️ Regiune: ${c.region}`), true;
      } catch { return reply(`❌ Țară negăsită (scrie în engleză, ex. Romania).`), true; }
    }
    case "book": {
      if (needText()) return true;
      try {
        const d = await fetchJson(`https://openlibrary.org/search.json?title=${encodeURIComponent(argText)}&limit=3`);
        if (!d.docs?.length) throw new Error("gol");
        return reply(`📚 *Cărți găsite:*\n${d.docs.map((b) => `• *${b.title}* — ${b.author_name?.[0] || "?"} (${b.first_publish_year || "?"})`).join("\n")}`), true;
      } catch { return reply(`❌ Nu am găsit cartea.`), true; }
    }
    case "movie": {
      if (needText()) return true;
      try {
        const d = await fetchJson(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(argText)}`);
        if (!d.length) throw new Error("gol");
        const s = d[0].show;
        return reply(`🎬 *${s.name}* (${s.premiered?.slice(0, 4) || "?"})\n⭐ Rating: ${s.rating?.average || "-"}\n🎭 Gen: ${(s.genres || []).join(", ")}`), true;
      } catch { return reply(`❌ Nu am găsit filmul/serialul.`), true; }
    }
    case "bible": {
      try {
        const d = await fetchJson(`https://bible-api.com/${encodeURIComponent(argText || "john 3:16")}`);
        return reply(`✝️ *${d.reference}*\n${d.text.trim()}`), true;
      } catch { return reply(`❌ Verset negăsit. Ex: ${PREFIX}bible john 3:16`), true; }
    }
    case "animequote": {
      try { const d = await fetchJson(`https://animechan.io/api/v1/quotes/random`); const q = d.data; return reply(`🌸 „${q.content}”\n— ${q.character?.name} (${q.anime?.name})`), true; }
      catch { return reply(`❌ Serviciul de citate anime nu răspunde.`), true; }
    }
    case "waifu": case "neko": case "husbando": {
      try { const d = await fetchJson(`https://api.waifu.pics/sfw/${cmd === "waifu" ? "waifu" : cmd === "neko" ? "neko" : "husbando"}`); return sendImage(d.url, "🌸"); }
      catch { return reply(`❌ Nu am putut aduce poza.`), true; }
    }
    case "meme": {
      try { const d = await fetchJson(`https://meme-api.com/gimme`); return sendImage(d.url, `😂 ${d.title}`); }
      catch { return reply(`❌ Nu am putut aduce meme-ul.`), true; }
    }
    case "wallpaper": return sendImage(`https://picsum.photos/1080/1920?random=${Date.now()}`, "🖼️ Wallpaper random");
    case "avatar": return sendImage(`https://i.pravatar.cc/512?u=${Date.now()}`, "👤 Avatar random");
    case "getpp": {
      const t = target() || sender;
      try { const url = await sock.profilePictureUrl(t, "image"); return sendImage(url, `📸 ${mention(t)}`); }
      catch { return reply(`❌ ${mention(t)} nu are poză publică.`, [t]), true; }
    }
    case "lyrics": {
      if (needText()) return true;
      const [artist, ...songParts] = argText.split("-").map((s) => s.trim());
      if (!songParts.length) return reply(`🎤 Folosește: ${PREFIX}lyrics Artist - Melodie`), true;
      try {
        const d = await fetchJson(`https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(songParts.join(" - "))}`);
        if (!d.lyrics) throw new Error("gol");
        return reply(`🎤 *${artist} - ${songParts.join(" - ")}*\n\n${d.lyrics.slice(0, 3500)}`), true;
      } catch { return reply(`❌ Nu am găsit versurile.`), true; }
    }
    case "ytsearch": case "scsearch": {
      if (needText()) return true;
      try {
        const prefix = cmd === "ytsearch" ? "ytsearch5" : "scsearch5";
        const info = await youtubedl(`${prefix}:${argText}`, { dumpSingleJson: true, flatPlaylist: true, noWarnings: true, skipDownload: true, noCheckCertificates: true }, { timeout: 60000 });
        const entries = info.entries || [];
        if (!entries.length) throw new Error("gol");
        return reply(`🔎 *Rezultate ${cmd === "ytsearch" ? "YouTube" : "SoundCloud"}:*\n${entries.map((e, i) => `${i + 1}. *${e.title}*${e.duration ? ` (${Math.floor(e.duration / 60)}:${String(Math.floor(e.duration % 60)).padStart(2, "0")})` : ""}`).join("\n")}\n\nRedă cu ${PREFIX}play [nume]`), true;
      } catch { return reply(`❌ Căutarea a eșuat.`), true; }
    }
  }

  // ----- media download / sticker -----
  if (["video", "ytmp4", "ytmp3", "tiktok", "instagram", "facebook", "twitter"].includes(cmd)) {
    if (needText()) return true;
    const stamp = `dl-${Date.now()}`;
    try {
      await reply(`⏳ Descarc, așteaptă puțin...`);
      const isAudio = cmd === "ytmp3";
      const url = /^https?:\/\//.test(argText) ? argText : `ytsearch1:${argText}`;
      await youtubedl(url, {
        format: isAudio ? "bestaudio[ext=m4a]/bestaudio" : "best[height<=480][ext=mp4]/best[height<=480]/best",
        maxFilesize: "16M", noPlaylist: true, noWarnings: true, noCheckCertificates: true,
        extractorArgs: "youtube:player_client=android,ios,web",
        output: path.join(os.tmpdir(), `${stamp}.%(ext)s`),
      }, { timeout: 120000 });
      const file = fs.readdirSync(os.tmpdir()).find((f) => f.startsWith(stamp + ".") && !f.endsWith(".part"));
      if (!file) throw new Error("descărcare eșuată");
      const buf = fs.readFileSync(path.join(os.tmpdir(), file));
      fs.unlinkSync(path.join(os.tmpdir(), file));
      if (buf.length > 16 * 1024 * 1024) return reply(`❌ Fișierul e prea mare pentru WhatsApp (max 16MB).`), true;
      if (isAudio) await sock.sendMessage(from, { audio: buf, mimetype: "audio/mp4" }, { quoted: msg });
      else await sock.sendMessage(from, { video: buf, caption: "🎬 Gata!" }, { quoted: msg });
      return true;
    } catch (e) {
      console.error("Eroare download:", String(e.message || e).slice(0, 200));
      return reply(`❌ Nu am putut descărca. Verifică linkul sau încearcă altul.`), true;
    }
  }
  if (cmd === "sticker" || cmd === "toimg") {
    try {
      const media = await downloadMedia(msg);
      if (!media) return reply(cmd === "sticker" ? `🖼️ Dă reply la o poză cu ${PREFIX}sticker` : `🖼️ Dă reply la un sticker cu ${PREFIX}toimg`), true;
      const sharp = require("sharp");
      if (cmd === "sticker") {
        const webp = await sharp(media).resize(512, 512, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp().toBuffer();
        await sock.sendMessage(from, { sticker: webp }, { quoted: msg });
      } else {
        const png = await sharp(media).png().toBuffer();
        await sock.sendMessage(from, { image: png, caption: "🖼️ Gata!" }, { quoted: msg });
      }
      return true;
    } catch (e) {
      console.error("Eroare sticker:", e.message);
      return reply(`❌ Nu am putut converti. Dă reply la o poză/sticker.`), true;
    }
  }

  return false;
}

module.exports = { handleExtra2 };
