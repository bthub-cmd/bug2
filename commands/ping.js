const { formatTime, getUptime } = require('../utils/helpers')
const configManager = require('../utils/config')

async function handle(sock, msg, from, startTime) {
  const uptime = getUptime(startTime)
  const config = configManager.getConfig()
  const lastDisconnect = formatTime(config.LAST_DISCONNECT)

  return sock.sendMessage(from, {
    text: `🏓 *PONG!*\n\n🟢 Status: Online\n⏱️ Uptime: ${uptime}\n🔌 Last Disconnect: ${lastDisconnect}`
  }, { quoted: msg })
}

module.exports = { handle }