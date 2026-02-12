const { spawn } = require('child_process')
const fs = require('fs')
const path = require('path')

async function downloadInstagram(url) {
  return new Promise((resolve, reject) => {
    const scriptPath = path.resolve(__dirname, 'python', 'ig_download.py')
    const downloadsDir = path.resolve(__dirname, '..', 'downloads')
    
    if (!fs.existsSync(downloadsDir)) {
      fs.mkdirSync(downloadsDir, { recursive: true })
    }
    
    console.log('Executing IG download:', url)
    
    const python = spawn('python3', [scriptPath, url], {
      cwd: process.cwd(),
      env: { ...process.env, PYTHONUNBUFFERED: '1' }
    })
    
    let output = ''
    let errorOutput = ''
    
    python.stdout.on('data', (data) => {
      output += data.toString()
      console.log('IG stdout:', data.toString())
    })
    
    python.stderr.on('data', (data) => {
      errorOutput += data.toString()
      console.log('IG stderr:', data.toString())
    })
    
    python.on('close', (code) => {
      console.log('IG exit code:', code)
      
      if (code !== 0) {
        const errorMsg = errorOutput.toLowerCase()
        if (errorMsg.includes('private') || errorMsg.includes('login') || errorMsg.includes('403')) {
          reject(new Error('private'))
        } else if (errorMsg.includes('not found') || errorMsg.includes('404')) {
          reject(new Error('not found'))
        } else if (errorMsg.includes('story') || errorMsg.includes('highlight')) {
          reject(new Error('story'))
        } else {
          reject(new Error(errorOutput || 'Download failed'))
        }
        return
      }
      
      const result = output.trim()
      console.log('IG result:', result)
      
      if (result.startsWith('TOOBIG:')) {
        const filePath = result.replace('TOOBIG:', '')
        if (!fs.existsSync(filePath)) {
          reject(new Error('File not found after TOOBIG'))
          return
        }
        resolve({ path: filePath, asDocument: true })
      } else if (result) {
        if (!fs.existsSync(result)) {
          // Cari file terbaru
          try {
            const files = fs.readdirSync(downloadsDir)
            const igFiles = files.filter(f => f.startsWith('ig_'))
            if (igFiles.length > 0) {
              const latest = igFiles
                .map(f => ({ name: f, time: fs.statSync(path.join(downloadsDir, f)).mtime }))
                .sort((a, b) => b.time - a.time)[0]
              resolve({ path: path.join(downloadsDir, latest.name), asDocument: false })
              return
            }
          } catch (e) {}
          reject(new Error('File not found: ' + result))
          return
        }
        resolve({ path: result, asDocument: false })
      } else {
        reject(new Error('No output from Python'))
      }
    })
    
    python.on('error', (err) => {
      reject(new Error(`Failed to start Python: ${err.message}`))
    })
    
    setTimeout(() => {
      python.kill()
      reject(new Error('Download timeout'))
    }, 120000)
  })
}

module.exports = { downloadInstagram }