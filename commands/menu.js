const configManager = require('../utils/config')
const fs = require('fs')

function generateMenuText() {
  const config = configManager.getConfig()
  return `*${config.BOT_NAME}*

*${config.BOT_DESC}*

      ?? AVAILABLE COMMANDS

??  .ai
    +- Chat dengan AI

??  .sticker
    +- Convert gambar ke sticker  
       (Kirim gambar lalu reply .sticker)

???  .toimg
    +- Convert sticker ke gambar

?  .brat [text]
    +- Generate brat sticker sesuai teks

??  .gass
    +- Roulette number generator (0–36)

??  .ut
    +- Ular Tangga multiplayer game

??  DOWNLOADER
    +- .ytmp3 [url]  ? YouTube MP3
    +- .ytmp4 [url]  ? YouTube Video
    +- .tt [url]     ? TikTok no watermark
    +- .ig [url]     ? Instagram post/reels

??  .ping
    +- Cek status & uptime bot

*_Developed by Berkah Tobrut Community_*`
}

async function handle(sock, msg, from, quoted) {
  const menuText = generateMenuText()

  if (fs.existsSync('./banner.png')) {
    const bannerImg = fs.readFileSync('./banner.png')
    await sock.sendMessage(from, {
      image: bannerImg,
      caption: menuText
    }, { quoted: msg })
  } else {
    await sock.sendMessage(from, {
      text: menuText
    }, { quoted: msg })
  }
}

module.exports = { handle }