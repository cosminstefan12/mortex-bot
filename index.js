const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, downloadMediaMessage } = require('@whiskeysockets/baileys');
const pino = require('pino');
const yts = require('yt-search');
const ytdlp = require('yt-dlp-exec');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PREFIX = '.';
const OWNER = '40770811929'; // numarul tau, fara +
const BOT_NUMBER = '40770811929'; // numarul botului, fara +, fara spatii

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('session');
  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: 'silent' }),
    browser: ['Ubuntu', 'Chrome', '20.0.04'],
    printQRInTerminal: false
  });

  if (!sock.authState.creds.registered) {
    if (!BOT_NUMBER || BOT_NUMBER === '40700000000') {
      console.log('EROARE: Pune numarul botului la BOT_NUMBER in index.js');
    } else {
      setTimeout(async () => {
        try {
          const code = await sock.requestPairingCode(BOT_NUMBER.replace(/[^0-9]/g, ''));
          const formatted = code?.match(/.{1,4}/g)?.join('-') || code;
          console.log('==============================');
          console.log('PAIR CODE:', formatted);
          console.log('WhatsApp > Dispozitive conectate > Conecteaza un dispozitiv > Conecteaza cu numarul de telefon');
          console.log('==============================');
        } catch (e) {
          console.error('Eroare pair code:', e);
        }
      }, 3000);
    }
  }

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect } = update;
    if (connection === 'open') console.log('Mortex Bot este online.');
    if (connection === 'close') {
      const reconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      if (reconnect) startBot();
      else console.log('Deconectat. Sterge folderul session si cere alt pair code.');
    }
  });

  sock.ev.on('group-participants.update', async (update) => {
    const { id, participants, action } = update;
    if (action === 'add') {
      for (const user of participants) {
        await sock.sendMessage(id, {
          text: `Bine ai venit in grup, @${user.split('@')[0]}.\nScrie .menu pentru comenzi.`,
          mentions: [user]
        });
      }
    }
    if (action === 'remove') {
      for (const user of participants) {
        await sock.sendMessage(id, {
          text: `@${user.split('@')[0]} a parasit grupul.`,
          mentions: [user]
        });
      }
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;

    const from = msg.key.remoteJid;
    const isGroup = from.endsWith('@g.us');
    const sender = msg.key.participant || from;

    const text =
      msg.message.conversation ||
      msg.message.extendedTextMessage?.text ||
      msg.message.imageMessage?.caption ||
      msg.message.videoMessage?.caption ||
      '';

    if (!text.startsWith(PREFIX)) return;

    const args = text.slice(PREFIX.length).trim().split(/\s+/);
    const command = args.shift().toLowerCase();
    const q = args.join(' ');
    const reply = (t) => sock.sendMessage(from, { text: t }, { quoted: msg });

    let groupMeta = null;
    let isAdmin = false;
    let isBotAdmin = false;

    if (isGroup) {
      groupMeta = await sock.groupMetadata(from);
      const admins = groupMeta.participants.filter(p => p.admin).map(p => p.id);
      isAdmin = admins.includes(sender);
      const botNumber = sock.user.id.split(':')[0] + '@s.whatsapp.net';
      isBotAdmin = admins.includes(botNumber);
    }

    const mentioned = msg.message.extendedTextMessage?.contextInfo?.mentionedJid || [];
    const quotedMsg = msg.message.extendedTextMessage?.contextInfo?.quotedMessage;

    switch (command) {
      case 'menu':
      case 'help':
        return reply(
`╭━━━〔 MORTEX BOT 〕━━━╮
┃ Prefix: .
┃ Status: Online
╰━━━━━━━━━━━━━━━━━━╯

╭─〔 MUZICA 〕
│ .play <nume piesa>
│ .play <link YouTube>
╰────────────

╭─〔 GRUP 〕
│ .tagall
│ .hidetag <text>
│ .groupinfo
│ .link
│ .kick @user
│ .add 407xxxxxxxx
│ .promote @user
│ .demote @user
│ .setname <nume>
│ .setdesc <descriere>
│ .open
│ .close
╰────────────

╭─〔 UTIL 〕
│ .ping
│ .owner
│ .sticker
│ .profile @user
╰────────────

╭─〔 FUN 〕
│ .coin
│ .dice
│ .rate
│ .truth
│ .dare
│ .joke
╰────────────`
        );

      case 'play':
      case 'song':
      case 'audio': {
        if (!q) return reply('Exemplu: .play Eminem Mockingbird');
        await reply('Caut piesa...');

        let video = null;
        try {
          if (q.includes('youtube.com') || q.includes('youtu.be')) {
            const idMatch = q.match(/(?:v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{11})/);
            if (!idMatch) return reply('Link YouTube invalid.');
            video = await yts({ videoId: idMatch[1] });
          } else {
            const result = await yts(q);
            video = result.videos[0];
          }
        } catch (e) {
          console.error(e);
          return reply('Nu am gasit piesa. Incearca alt nume.');
        }

        if (!video) return reply('Nu am gasit nimic pe YouTube.');

        const durationSeconds = video.seconds || video.duration?.seconds || 0;
        if (durationSeconds > 600) return reply('Piesa e prea lunga. Maxim 10 minute.');

        const title = video.title || 'Audio';
        const url = video.url || `https://youtube.com/watch?v=${video.videoId}`;
        const thumb = video.thumbnail || video.image || null;

        if (thumb) {
          await sock.sendMessage(from, {
            image: { url: thumb },
            caption: `🎵 *${title}*\n⏱ Durata: ${video.timestamp || video.duration?.timestamp || '-'}\n👤 Canal: ${video.author?.name || '-'}\n\nDescarc audio, asteapta putin...`
          }, { quoted: msg }).catch(() => reply(`🎵 ${title}\nDescarc audio...`));
        } else {
          await reply(`🎵 ${title}\nDescarc audio...`);
        }

        const filePath = path.join(os.tmpdir(), `mortex-${Date.now()}.mp3`);

        try {
          await ytdlp(url, {
            extractAudio: true,
            audioFormat: 'mp3',
            audioQuality: 0,
            output: filePath,
            noPlaylist: true,
            ffmpegLocation: require('ffmpeg-static'),
            addHeader: [
              'referer:youtube.com',
              'user-agent:Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36'
            ]
          });

          if (!fs.existsSync(filePath)) return reply('Descarcarea a esuat. Incearca alta piesa.');

          const stats = fs.statSync(filePath);
          if (stats.size > 16 * 1024 * 1024) {
            fs.unlinkSync(filePath);
            return reply('Fisierul e prea mare pentru WhatsApp. Alege o piesa mai scurta.');
          }

          await sock.sendMessage(from, {
            audio: fs.readFileSync(filePath),
            mimetype: 'audio/mpeg',
            fileName: `${title}.mp3`,
            ptt: false
          }, { quoted: msg });

        } catch (e) {
          console.error('PLAY ERROR:', e);
          return reply('Eroare la descarcare. YouTube a blocat cererea sau piesa e restrictionata. Incearca alta piesa.');
        } finally {
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }
        return;
      }

      case 'ping': {
        const start = Date.now();
        await reply('Pong');
        return reply(`Viteza: ${Date.now() - start} ms`);
      }

      case 'owner':
        return reply(`Owner: wa.me/${OWNER}`);

      case 'coin':
        return reply(Math.random() < 0.5 ? 'Cap' : 'Pajura');

      case 'dice':
        return reply(`Zar: ${Math.floor(Math.random() * 6) + 1}`);

      case 'rate':
        return reply(`Scor: ${Math.floor(Math.random() * 101)}/100`);

      case 'truth': {
        const list = ['Care e cel mai mare secret al tau?', 'Pe cine ai mintit ultima data?', 'Care e cea mai mare frica a ta?', 'Ce ai face cu 10.000 de lei acum?'];
        return reply(list[Math.floor(Math.random() * list.length)]);
      }

      case 'dare': {
        const list = ['Trimite ultima poza din galerie.', 'Trimite un mesaj vocal de 10 secunde.', 'Pune o poza de profil aleasa de grup pentru o ora.', 'Scrie numele tau invers in grup.'];
        return reply(list[Math.floor(Math.random() * list.length)]);
      }

      case 'joke': {
        const list = ['De ce nu se joaca scheletele la v-ati ascunselea? Pentru ca se vad prin ei.', 'Ce face un calculator cand ii e frig? Deschide Windows.', 'De ce a trecut puiul strada? Sa ajunga pe partea cealalta.'];
        return reply(list[Math.floor(Math.random() * list.length)]);
      }

      case 'sticker': {
        const image = msg.message.imageMessage || quotedMsg?.imageMessage;
        const video = msg.message.videoMessage || quotedMsg?.videoMessage;
        if (!image && !video) return reply('Trimite o poza/video cu .sticker sau raspunde la media cu .sticker');
        try {
          const { Sticker, StickerTypes } = require('wa-sticker-formatter');
          const buffer = await downloadMediaMessage(msg, 'buffer', {});
          const sticker = new Sticker(buffer, { pack: 'Mortex Bot', author: 'Mortex', type: StickerTypes.FULL, quality: 70 });
          return sock.sendMessage(from, await sticker.toMessage(), { quoted: msg });
        } catch {
          return reply('Nu am putut crea stickerul.');
        }
      }

      case 'groupinfo': {
        if (!isGroup) return reply('Comanda merge doar in grup.');
        return reply(`Grup: ${groupMeta.subject}\nMembri: ${groupMeta.participants.length}\nAdmini: ${groupMeta.participants.filter(p => p.admin).length}\nDescriere: ${groupMeta.desc || '-'}`);
      }

      case 'tagall': {
        if (!isGroup) return reply('Comanda merge doar in grup.');
        if (!isAdmin) return reply('Doar adminii pot folosi .tagall');
        const mentions = groupMeta.participants.map(p => p.id);
        const list = mentions.map(id => `@${id.split('@')[0]}`).join('\n');
        return sock.sendMessage(from, { text: `${q || 'Atentie tuturor'}\n\n${list}`, mentions });
      }

      case 'hidetag': {
        if (!isGroup) return reply('Comanda merge doar in grup.');
        if (!isAdmin) return reply('Doar adminii pot folosi .hidetag');
        if (!q) return reply('Exemplu: .hidetag Salut tuturor');
        const mentions = groupMeta.participants.map(p => p.id);
        return sock.sendMessage(from, { text: q, mentions });
      }

      case 'link': {
        if (!isGroup) return reply('Comanda merge doar in grup.');
        if (!isBotAdmin) return reply('Botul trebuie sa fie admin pentru link.');
        const code = await sock.groupInviteCode(from);
        return reply(`https://chat.whatsapp.com/${code}`);
      }

      case 'kick':
      case 'promote':
      case 'demote': {
        if (!isGroup) return reply('Comanda merge doar in grup.');
        if (!isAdmin) return reply('Doar adminii pot folosi comanda asta.');
        if (!isBotAdmin) return reply('Botul trebuie sa fie admin.');
        if (!mentioned[0]) return reply(`Exemplu: .${command} @user`);
        const action = command === 'kick' ? 'remove' : command;
        await sock.groupParticipantsUpdate(from, [mentioned[0]], action);
        return reply('Gata.');
      }

      case 'add': {
        if (!isGroup) return reply('Comanda merge doar in grup.');
        if (!isAdmin) return reply('Doar adminii pot adauga membri.');
        if (!isBotAdmin) return reply('Botul trebuie sa fie admin.');
        const number = q.replace(/[^0-9]/g, '');
        if (!number) return reply('Exemplu: .add 407xxxxxxxx');
        await sock.groupParticipantsUpdate(from, [`${number}@s.whatsapp.net`], 'add');
        return reply('Am incercat sa adaug numarul.');
      }

      case 'setname': {
        if (!isGroup || !isAdmin || !isBotAdmin) return reply('Ai nevoie de admin, iar botul trebuie sa fie admin.');
        if (!q) return reply('Exemplu: .setname Nume Nou');
        await sock.groupUpdateSubject(from, q);
        return reply('Numele grupului a fost schimbat.');
      }

      case 'setdesc': {
        if (!isGroup || !isAdmin || !isBotAdmin) return reply('Ai nevoie de admin, iar botul trebuie sa fie admin.');
        if (!q) return reply('Exemplu: .setdesc Descriere noua');
        await sock.groupUpdateDescription(from, q);
        return reply('Descrierea a fost schimbata.');
      }

      case 'open':
      case 'close': {
        if (!isGroup || !isAdmin || !isBotAdmin) return reply('Ai nevoie de admin, iar botul trebuie sa fie admin.');
        await sock.groupSettingUpdate(from, command === 'open' ? 'not_announcement' : 'announcement');
        return reply(command === 'open' ? 'Grup deschis. Toti pot scrie.' : 'Grup inchis. Doar adminii pot scrie.');
      }

      case 'profile': {
        const target = mentioned[0] || sender;
        try {
          const url = await sock.profilePictureUrl(target, 'image');
          return sock.sendMessage(from, { image: { url }, caption: `Profil: @${target.split('@')[0]}`, mentions: [target] }, { quoted: msg });
        } catch {
          return reply('Utilizatorul nu are poza de profil publica.');
        }
      }

      default:
        return;
    }
  });
}

startBot().catch(err => console.error(err));
