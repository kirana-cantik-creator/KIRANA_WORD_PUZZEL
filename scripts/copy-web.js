// Salin file web ke www/ untuk Capacitor
const fs = require('fs');
fs.rmSync('www', { recursive: true, force: true });
fs.mkdirSync('www');
for (const f of fs.readdirSync('.')) if (/\.(html|css|js)$/.test(f) || f === 'manifest.json') fs.copyFileSync(f, 'www/' + f);
for (const d of ['assets', 'icons']) fs.cpSync(d, 'www/' + d, { recursive: true });
console.log('www/ siap');
