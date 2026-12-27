// Izin mikrofon (rekam sapaan) dan nomor versi APK
const fs = require('fs');
const { version } = JSON.parse(fs.readFileSync('version.js', 'utf8').match(/\{.*\}/)[0]);
const [a, b, c] = version.split('.').map(Number);
const manifest = 'android/app/src/main/AndroidManifest.xml';
let m = fs.readFileSync(manifest, 'utf8');
for (const p of ['RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS'])
  if (!m.includes('permission.' + p)) m = m.replace('</manifest>', `    <uses-permission android:name="android.permission.${p}" />\n</manifest>`);
fs.writeFileSync(manifest, m);
const gradle = 'android/app/build.gradle';
let g = fs.readFileSync(gradle, 'utf8');
g = g.replace(/versionCode \d+/, 'versionCode ' + (a * 1000000 + b * 10000 + c)).replace(/versionName "[^"]*"/, `versionName "${version}"`);
fs.writeFileSync(gradle, g);
console.log('Android: versi ' + version);
