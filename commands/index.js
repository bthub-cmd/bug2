const owner = require('./owner')
const menu = require('./menu')
const ai = require('./ai')
const sticker = require('./sticker')
const toimg = require('./toimg')
const brat = require('./brat')
const ping = require('./ping')
const ularTangga = require('./ulartangga')
const { parseGassCommand } = require('../utils/helpers')
const { downloadYouTube, downloadYouTubeVideo } = require('../downloader/youtube')
const { downloadTikTok } = require('../downloader/tiktok')
const { downloadInstagram } = require('../downloader/instagram')
const fs = require('fs')
const path = require('path')

module.exports = async function(sock, msg, from, sender, body, startTime) {
  const quoted = msg.message.extendedTextMessage?.contextInfo?.quotedMessage

  // ===== .gass COMMAND (Roulette) =====
  const gassCmd = parseGassCommand(body)
  if (gassCmd) {
    const randomNumber = Math.floor(Math.random() * 37)
    const userNumber = sender.split('@')[0]
    const color = randomNumber === 0 ? "?? GREEN!" : randomNumber % 2 === 0 ? "? BLACK" : "?? RED"
    
    return sock.sendMessage(
      from,
      {
        text: `@${userNumber} *_Spun the wheel and got : ${randomNumber}${color}??_*`,
        mentions: [sender]
      },
      { quoted: msg }
    )
  }

  // ===== DOWNLOADER COMMANDS =====
  
  // YouTube MP3
  if (body.startsWith('.ytmp3 ')) {
    const url = body.replace('.ytmp3 ', '').trim()
    
    await sock.sendMessage(from, {
      text: '? Downloading audio from YouTube...'
    }, { quoted: msg })
    
    try {
      const filePath = await downloadYouTube(url)
      const audioBuffer = fs.readFileSync(filePath)
      
      await sock.sendMessage(from, {
        audio: audioBuffer,
        mimetype: 'audio/mpeg',
        fileName: path.basename(filePath)
      }, { quoted: msg })
      
      fs.unlinkSync(filePath)
      
    } catch (err) {
      let errorMsg = '? Failed to download'
      if (err.message.includes('private')) {
        errorMsg = '? Video ini private atau tidak tersedia'
      } else if (err.message.includes('copyright')) {
        errorMsg = '? Video diblokir karena copyright'
      } else if (err.message.includes('not available')) {
        errorMsg = '? Video tidak ditemukan atau sudah dihapus'
      } else {
        errorMsg = `? Failed: ${err.message || 'Download error'}`
      }
      
      await sock.sendMessage(from, {
        text: errorMsg
      }, { quoted: msg })
    }
    return
  }

  // YouTube MP4
  if (body.startsWith('.ytmp4 ') || body.startsWith('.ytvid ')) {
    const url = body.replace(/\.(ytmp4|ytvid) /, '').trim()
    
    await sock.sendMessage(from, {
      text: '? Downloading video from YouTube...'
    }, { quoted: msg })
    
    try {
      const result = await downloadYouTubeVideo(url)
      const videoBuffer = fs.readFileSync(result.path)
      const filename = path.basename(result.path)
      
      if (result.asDocument) {
        await sock.sendMessage(from, {
          document: videoBuffer,
          mimetype: 'video/mp4',
          fileName: `YouTube_${filename}`,
          caption: '? Downloaded from YouTube (Document - Large file)'
        }, { quoted: msg })
      } else {
        await sock.sendMessage(from, {
          video: videoBuffer,
          caption: '? Downloaded from YouTube'
        }, { quoted: msg })
      }
      
      fs.unlinkSync(result.path)
      
    } catch (err) {
      let errorMsg = '? Failed to download'
      if (err.message.includes('private')) {
        errorMsg = '? Video ini private atau tidak tersedia'
      } else if (err.message.includes('copyright')) {
        errorMsg = '? Video diblokir karena copyright'
      } else if (err.message.includes('not available')) {
        errorMsg = '? Video tidak ditemukan atau sudah dihapus'
      } else {
        errorMsg = `? Failed: ${err.message || 'Download error'}`
      }
      
      await sock.sendMessage(from, {
        text: errorMsg
      }, { quoted: msg })
    }
    return
  }

  // TikTok
  if (body.startsWith('.tt ') || body.startsWith('.tiktok ')) {
    const url = body.replace(/\.(tt|tiktok) /, '').trim()
    
    await sock.sendMessage(from, {
      text: '? Downloading from TikTok...'
    }, { quoted: msg })
    
    try {
      const result = await downloadTikTok(url)
      const videoBuffer = fs.readFileSync(result.path)
      const filename = path.basename(result.path)
      
      if (result.asDocument) {
        await sock.sendMessage(from, {
          document: videoBuffer,
          mimetype: 'video/mp4',
          fileName: `TikTok_${filename}`,
          caption: '? Downloaded from TikTok (Document - Large file)'
        }, { quoted: msg })
      } else {
        await sock.sendMessage(from, {
          video: videoBuffer,
          caption: '? Downloaded from TikTok (No Watermark)'
        }, { quoted: msg })
      }
      
      fs.unlinkSync(result.path)
      
    } catch (err) {
      let errorMsg = '? Failed to download'
      if (err.message.includes('private')) {
        errorMsg = '? Video TikTok ini private atau tidak tersedia'
      } else if (err.message.includes('not found')) {
        errorMsg = '? Video tidak ditemukan atau sudah dihapus'
      } else {
        errorMsg = `? Failed: ${err.message || 'Download error'}`
      }
      
      await sock.sendMessage(from, {
        text: errorMsg
      }, { quoted: msg })
    }
    return
  }

  // Instagram
  if (body.startsWith('.ig ') || body.startsWith('.instagram ')) {
    const url = body.replace(/\.(ig|instagram) /, '').trim()
    
    await sock.sendMessage(from, {
      text: '? Downloading from Instagram...'
    }, { quoted: msg })
    
    try {
      const result = await downloadInstagram(url)
      const mediaBuffer = fs.readFileSync(result.path)
      const filename = path.basename(result.path)
      const ext = path.extname(filename).toLowerCase()
      
      if (ext === '.mp4') {
        if (result.asDocument) {
          await sock.sendMessage(from, {
            document: mediaBuffer,
            mimetype: 'video/mp4',
            fileName: `IG_${filename}`,
            caption: '? Downloaded from Instagram (Document - Large file)'
          }, { quoted: msg })
        } else {
          await sock.sendMessage(from, {
            video: mediaBuffer,
            caption: '? Downloaded from Instagram'
          }, { quoted: msg })
        }
      } else {
        await sock.sendMessage(from, {
          image: mediaBuffer,
          caption: '? Downloaded from Instagram'
        }, { quoted: msg })
      }
      
      fs.unlinkSync(result.path)
      
    } catch (err) {
      let errorMsg = '? Failed to download Instagram media'
      
      // Deteksi error private account dengan lebih akurat
      if (err.message.includes('private')) {
        errorMsg = '? Gagal mengunduh!\n\n?? Akun Instagram ini **PRIVATE** atau memerlukan login.\n\n?? Solusi:\n• Pastikan link dari akun public\n• Untuk akun private, tidak bisa diunduh'
      } else if (err.message.includes('not found')) {
        errorMsg = '? Post tidak ditemukan atau sudah dihapus'
      } else if (err.message.includes('story')) {
        errorMsg = '? Story/Highlight memerlukan cookies login.\n?? Gunakan link post/reels saja'
      } else {
        errorMsg = `? Failed: ${err.message || 'Download error'}\n\n?? Tips:\n• Pastikan link valid\n• Akun harus public\n• Gunakan link post/reels (bukan story)'`
      }
      
      await sock.sendMessage(from, {
        text: errorMsg
      }, { quoted: msg })
    }
    return
  }

  // ===== OWNER COMMANDS =====
  
  if (body.startsWith('.code ')) {
    return owner.handleCode(sock, msg, from, sender, body)
  }

  if (body.startsWith('.setname ')) {
    return owner.handleSetName(sock, msg, from, sender, body)
  }

  if (body.startsWith('.setdesc ')) {
    return owner.handleSetDesc(sock, msg, from, sender, body)
  }

  if (body === '.setbannerimg' && quoted?.imageMessage) {
    return owner.handleSetBanner(sock, msg, from, sender, quoted)
  }

if (body.startsWith('.broadcast')) {
  return owner.handleBroadcast(sock, msg, from, sender, body)
}

  // ===== OTHER COMMANDS =====

  if (body === '.menu') {
    return menu.handle(sock, msg, from, quoted)
  }

  if (body === '.ping') {
    return ping.handle(sock, msg, from, startTime)
  }

  if (body.startsWith('.brat ')) {
    return brat.handle(sock, msg, from, body)
  }

  if (body === '.sticker' && quoted?.imageMessage) {
    return sticker.handle(sock, msg, from, quoted)
  }

  if (body.startsWith('.ai ')) {
    return ai.handle(sock, msg, from, body)
  }

  if (body === '.toimg' && quoted?.stickerMessage) {
    return toimg.handle(sock, msg, from, quoted)
  }

  // ===== ULAR TANGGA =====
  if (body.startsWith('.ut')) {
    return ularTangga.handler(sock, msg, from, sender, body)
  }
}