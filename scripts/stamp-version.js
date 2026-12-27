// node scripts/stamp-version.js <nomor-build>  — versi = mayor.minor.build
const fs = require('fs');
const cur = JSON.parse(fs.readFileSync('version.js', 'utf8').match(/\{.*\}/)[0]);
const n = parseInt(process.argv[2], 10);
if (!(n >= 0)) throw new Error('nomor build tidak valid');
const version = cur.version.split('.').slice(0, 2).join('.') + '.' + n;
fs.writeFileSync('version.js', 'self.APP=' + JSON.stringify({ version, repo: process.env.GITHUB_REPOSITORY || cur.repo }) + ';\n');
console.log('Versi ' + version);
