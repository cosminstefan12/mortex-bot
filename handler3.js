// MorteX Bot — handler comenzi extra 3 (grup extins + owner)
const X = require("./extra");
const { userOf, saveEcon, econ } = X;

const GROUP_EXTRA = ["warn", "warnings", "resetwarn", "del", "mute", "unmute", "setwelcome", "setgoodbye",
  "totalmembers", "announce", "poll", "pin", "unpin", "antispam", "antibadword", "addbadword", "setppgroup", "leave"];
const OWNER_CMDS = ["broadcast", "block", "unblock", "join", "setbio", "setbotname", "addpremium",
  "delpremium", "listpremium", "restart", "announceall", "setstatus", "cleardata", "botstats"];

async function handleExtra3(ctx) {
  const { sock, msg, from, sender, cmd, args, argText, reply, isGroup, isOwner, targetsOf, mention, numberOf, PREFIX, config, groupSettings, saveSettings, downloadMedia, isAdmin, contextOf } = ctx;
  const target = () => targetsOf(msg, args)[0];

  if (OWNER_CMDS.includes(cmd)) {
    if (!isOwner) return reply(`⛔ Doar ownerul poate folosi comanda asta.`), true;
    switch (cmd) {
      case "broadcast": case "announceall": {
        if (!argText) return reply(`📢 Folosește: ${PREFIX}${cmd} [mesaj]`), true;
        const groups = await sock.groupFetchAllParticipating().catch(() => ({}));
        let sent = 0;
        for (const jid of Object.keys(groups)) {
          await sock.sendMessage(jid, { text: `📢 *Anunț de la owner:*\n${argText}` }).then(() => sent++).catch(() => {});
        }
        return reply(`✅ Anunț trimis în ${sent} grupuri.`), true;
      }
      case "block": case "unblock": {
        const t = target(); if (!t) return reply(`🚫 Folosește: ${PREFIX}${cmd} @user`), true;
        await sock.updateBlockStatus(t, cmd === "block" ? "block" : "unblock");
        return reply(`✅ ${mention(t)} a fost ${cmd === "block" ? "blocat" : "deblocat"}.`, [t]), true;
      }
      case "join": {
        const code = (argText.match(/chat\.whatsapp\.com\/([A-Za-z0-9]+)/) || [])[1] || argText.trim();
        if (!code) return reply(`🔗 Folosește: ${PREFIX}join [link grup]`), true;
        try { await sock.groupAcceptInvite(code); return reply(`✅ Am intrat în grup!`), true; }
        catch { return reply(`❌ Nu am putut intra (link invalid/expirat).`), true; }
      }
      case "setbio": if (!argText) return reply(`✍️ Folosește: ${PREFIX}setbio [text]`), true;
        await sock.updateProfileStatus(argText); return reply(`✅ Bio actualizat!`), true;
      case "setbotname": if (!argText) return reply(`✍️ Folosește: ${PREFIX}setbotname [nume]`), true;
        await sock.updateProfileName(argText); return reply(`✅ Nume actualizat: *${argText}*`), true;
      case "setstatus": if (!argText) return reply(`✍️ Folosește: ${PREFIX}setstatus [text]`), true;
        await sock.updateProfileStatus(argText); return reply(`✅ Status actualizat!`), true;
      case "addpremium": case "delpremium": {
        const t = target(); if (!t) return reply(`⭐ Folosește: ${PREFIX}${cmd} @user`), true;
        const num = numberOf(t);
        if (cmd === "addpremium") { if (!econ.premium.includes(num)) econ.premium.push(num); }
        else econ.premium = econ.premium.filter((n) => n !== num);
        saveEcon();
        return reply(`⭐ ${mention(t)} ${cmd === "addpremium" ? "este acum premium!" : "nu mai e premium."}`, [t]), true;
      }
      case "listpremium":
        return reply(econ.premium.length ? `⭐ *Premium:*\n${econ.premium.map((n) => `• @${n}`).join("\n")}` : `⭐ Nimeni premium încă.`, econ.premium.map((n) => `${n}@s.whatsapp.net`)), true;
      case "cleardata": econ.users = {}; saveEcon(); return reply(`🧹 Datele jocurilor au fost șterse.`), true;
      case "botstats": {
        const groups = await sock.groupFetchAllParticipating().catch(() => ({}));
        return reply(`📊 *Statistici ${config.botName}*\n👥 Grupuri: ${Object.keys(groups).length}\n🎮 Jucători: ${Object.keys(econ.users).length}\n⭐ Premium: ${econ.premium.length}\n📚 Comenzi: ${X.TOTAL}`), true;
      }
      case "restart":
        await reply(`🔄 Repornesc... (pe Render gratuit va trebui reasociere pe site)`);
        setTimeout(() => process.exit(0), 1000);
        return true;
    }
  }

  if (!GROUP_EXTRA.includes(cmd)) return false;
  if (!isGroup) return reply(`⚠️ Comanda asta merge doar într-un grup.`), true;
  const meta = await sock.groupMetadata(from).catch(() => null);
  if (!meta) return reply(`❌ Nu am putut citi grupul.`), true;
  const participants = meta.participants;
  const senderIsAdmin = isAdmin(participants, sender) || isOwner;
  const botIsAdmin = isAdmin(participants, sock.user?.id || "");
  const gs = groupSettings(from);
  if (!gs.warns) gs.warns = {};
  if (!gs.muted) gs.muted = [];
  if (!gs.badwords) gs.badwords = [];

  if (cmd === "totalmembers") return reply(`👥 Grupul *${meta.subject}* are *${participants.length} membri*.`), true;
  if (cmd === "warnings") {
    const t = target() || sender;
    return reply(`⚠️ ${mention(t)} are *${gs.warns[numberOf(t)] || 0}/3* avertismente.`, [t]), true;
  }
  if (!senderIsAdmin) return reply(`⛔ Doar adminii pot folosi comanda asta.`), true;

  switch (cmd) {
    case "warn": {
      const t = target(); if (!t) return reply(`⚠️ Folosește: ${PREFIX}warn @user`), true;
      const num = numberOf(t);
      gs.warns[num] = (gs.warns[num] || 0) + 1; saveSettings();
      if (gs.warns[num] >= 3 && botIsAdmin) {
        gs.warns[num] = 0; saveSettings();
        await sock.groupParticipantsUpdate(from, [t], "remove").catch(() => {});
        return reply(`🚪 ${mention(t)} a primit 3 avertismente și a fost dat afară!`, [t]), true;
      }
      return reply(`⚠️ ${mention(t)}, avertisment *${gs.warns[num]}/3*! La 3 ești dat afară.`, [t]), true;
    }
    case "resetwarn": {
      const t = target(); if (!t) return reply(`⚠️ Folosește: ${PREFIX}resetwarn @user`), true;
      gs.warns[numberOf(t)] = 0; saveSettings();
      return reply(`✅ Avertismentele lui ${mention(t)} au fost șterse.`, [t]), true;
    }
    case "del": {
      const ctxq = contextOf(msg);
      if (!ctxq?.stanzaId) return reply(`🗑️ Dă reply la mesajul de șters cu ${PREFIX}del`), true;
      await sock.sendMessage(from, { delete: { remoteJid: from, id: ctxq.stanzaId, participant: ctxq.participant, fromMe: false } }).catch(() => {});
      return true;
    }
    case "mute": case "unmute": {
      const t = target(); if (!t) return reply(`🔇 Folosește: ${PREFIX}${cmd} @user`), true;
      const num = numberOf(t);
      if (cmd === "mute") { if (!gs.muted.includes(num)) gs.muted.push(num); }
      else gs.muted = gs.muted.filter((n) => n !== num);
      saveSettings();
      return reply(cmd === "mute" ? `🔇 ${mention(t)} a fost redus la tăcere (mesajele lui vor fi șterse).` : `🔊 ${mention(t)} poate scrie din nou.`, [t]), true;
    }
    case "setwelcome": if (!argText) return reply(`👋 Folosește: ${PREFIX}setwelcome Bine ai venit, @user!`), true;
      gs.welcomeText = argText; gs.welcome = true; saveSettings(); return reply(`✅ Text de bun venit setat și activat!`), true;
    case "setgoodbye": if (!argText) return reply(`👋 Folosește: ${PREFIX}setgoodbye Pa, @user!`), true;
      gs.goodbyeText = argText; gs.welcome = true; saveSettings(); return reply(`✅ Text de rămas-bun setat!`), true;
    case "announce": {
      if (!argText) return reply(`📢 Folosește: ${PREFIX}announce [text]`), true;
      const all = participants.map((p) => p.id);
      await sock.sendMessage(from, { text: `📢 *ANUNȚ*\n\n${argText}\n\n${all.map(mention).join(" ")}`, mentions: all });
      return true;
    }
    case "poll": {
      const parts = argText.split("|").map((s) => s.trim()).filter(Boolean);
      if (parts.length < 3) return reply(`📊 Folosește: ${PREFIX}poll Întrebare? | Opțiune1 | Opțiune2`), true;
      await sock.sendMessage(from, { poll: { name: parts[0], values: parts.slice(1), selectableCount: 1 } });
      return true;
    }
    case "pin": case "unpin": {
      const ctxq = contextOf(msg);
      if (!ctxq?.stanzaId) return reply(`📌 Dă reply la mesaj cu ${PREFIX}${cmd}`), true;
      try {
        await sock.sendMessage(from, { pin: { remoteJid: from, id: ctxq.stanzaId, participant: ctxq.participant, fromMe: false }, type: cmd === "pin" ? 1 : 2, time: 604800 });
        return reply(cmd === "pin" ? `📌 Mesaj fixat!` : `📌 Mesaj desfixat!`), true;
      } catch { return reply(`❌ Nu am putut ${cmd === "pin" ? "fixa" : "desfixa"} mesajul.`), true; }
    }
    case "antispam": case "antibadword": {
      const key = cmd === "antispam" ? "antispam" : "antibadword";
      const on = ["on", "pornit", "1"].includes((args[0] || "").toLowerCase());
      const off = ["off", "oprit", "0"].includes((args[0] || "").toLowerCase());
      if (!on && !off) return reply(`Folosește: ${PREFIX}${cmd} on / off`), true;
      gs[key] = on; saveSettings();
      return reply(`${on ? "✅" : "❌"} *${cmd}* este acum ${on ? "pornit" : "oprit"}.`), true;
    }
    case "addbadword": {
      if (!argText) return reply(`🚫 Folosește: ${PREFIX}addbadword [cuvânt]`), true;
      gs.badwords.push(argText.toLowerCase()); gs.antibadword = true; saveSettings();
      return reply(`🚫 Cuvântul a fost adăugat la lista interzisă.`), true;
    }
    case "setppgroup": {
      if (!botIsAdmin) return reply(`⚠️ Fă-mă admin ca să schimb poza grupului.`), true;
      const media = await downloadMedia(msg);
      if (!media) return reply(`🖼️ Dă reply la o poză cu ${PREFIX}setppgroup`), true;
      try {
        const sharp = require("sharp");
        const jpg = await sharp(media).resize(640, 640, { fit: "cover" }).jpeg().toBuffer();
        await sock.updateProfilePicture(from, jpg);
        return reply(`✅ Poza grupului a fost schimbată!`), true;
      } catch { return reply(`❌ Nu am putut schimba poza.`), true; }
    }
    case "leave":
      await reply(`👋 Pa! MorteX Bot părăsește grupul.`);
      await sock.groupLeave(from).catch(() => {});
      return true;
  }
  return false;
}

module.exports = { handleExtra3, GROUP_EXTRA, OWNER_CMDS };
