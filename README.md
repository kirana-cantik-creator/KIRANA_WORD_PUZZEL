# Kirana Word Puzzle
Game pencarian kata Bahasa Indonesia oleh **KIRANA CANTIK**. HTML5/CSS/JavaScript murni, offline, PWA.

## Jalankan
`python3 -m http.server 8000` lalu buka http://localhost:8000

## GitHub Pages
1. Buat repository baru, unggah **isi** folder ini (index.html harus di akar).
2. Settings → Pages → Deploy from a branch → `main` / root.
3. Buka alamatnya di Chrome Android → menu ⋮ → Instal aplikasi. Buka sekali saat online, setelah itu bisa offline.

Versi naik otomatis setiap ZIP baru diekstrak (mayor.minor.jumlah commit).

## Membuat APK
### Lewat GitHub (tanpa komputer)
1. Pastikan file `.github/workflows/build-apk.yml` ikut terunggah (folder tersembunyi; bila terlewat, buat lewat Add file → Create new file dengan nama persis itu).
2. Tab **Actions** → **Build APK** → **Run workflow**.
3. Setelah selesai, unduh artifact `kirana-word-puzzle-apk`, ekstrak, pasang `app-debug.apk`.

### Di komputer (Node 22, JDK 21, Android Studio)
```
npm install
npm run android:add
npm run android:icons
npx cap open android
```
Tambahkan `<uses-permission android:name="android.permission.VIBRATE" />` di `android/app/src/main/AndroidManifest.xml`.
Setelah mengubah kode web: `npm run android:sync`.
Untuk Play Store: di Android Studio pilih Build → Generate Signed App Bundle, simpan keystore baik-baik.

## Supabase (opsional)
1. Buat project, jalankan `supabase.sql` di SQL Editor.
2. Isi `url` dan `anonKey` di `online.js` (jangan pakai service_role).
3. Aktifkan Email, dan Google bila perlu; tambahkan alamat GitHub Pages di Authentication → URL Configuration.

Batasan: login Google hanya untuk versi web (APK butuh deep link tambahan; gunakan email). Skor dikirim dari perangkat sehingga bisa dicurangi; untuk kompetisi berhadiah diperlukan validasi di server.

## Menambah bahasa
Tambahkan `KAMUS.en` (struktur sama dengan `id`) dan `TEKS.en` di `dictionary.js`, opsi pada pilihan Bahasa di `screens.js`, serta pakai `KAMUS[settings.lang]` di `levels.js`, `game.js`, dan `screens.js`. Saat ini hanya Bahasa Indonesia; sebagian teks antarmuka belum melewati `T()`.

## Catatan
- Level dibuat dari seed tetap, jadi sama di semua perangkat. Mengubah kamus akan mengubah isi level.
- `npm test` memvalidasi 2.000 level + 3.000 puzzle acak.

## Struktur
dictionary.js (kamus) · levels.js (generator/solver) · game.js (gameplay) · screens.js (menu) · rewards.js · storage.js · daily.js · audio.js · online.js

## Pembaruan, tanda tangan APK, dan Gist
- APK ditandatangani dengan `scripts/debug.keystore` agar pembaruan bisa menimpa versi lama. Kunci ini ikut terlihat di repository public, jadi jangan dipakai untuk Play Store.
- Workflow Build APK menerbitkan APK ke halaman Releases; tombol Pembaruan di aplikasi membacanya (repository harus public).
- Sinkron Gist memakai token GitHub berizin `gist` saja.
