# DESIGN.md — Your Deadlines

Spesifikasi desain dan UI/UX untuk ruang kerja akademik berbasis semester. Disusun 22 Desember 2026.

**Sumber:** `PRODUCT.md`, `FEATURES.md`, `ARCHITECTURE.md`, empat screenshot referensi (R1 Notion tabel Docs, R2 Notion Preferences, R3 dashboard Supabase, R4 Notion workspace switcher), dan keputusan pemilik: tema **biru-hitam** dan **biru-putih**, dua mode.

**Urutan prioritas bila sumber berbeda:**

1. Keputusan pemilik terbaru (tema biru).
2. `FEATURES.md`, termasuk catatan "as built" dan permintaan pemilik v1.0–v1.2.
3. `ARCHITECTURE.md`.
4. `PRODUCT.md` (menggambarkan MVP awal).

**Status (2026-12-25):** dokumen ini adalah aturan desain yang berlaku sejak v1.4 (dulu `DESIGN_NEW.md`). Aturan lama v1.0 sampai v1.3 disimpan di `docs/archive/DESIGN_v1.md`; rujukan "DESIGN.md A19" di bawah menunjuk ke arsip itu. Nilai token dan kelas Tailwind yang dipakai ada di bagian 3.1 dan di catatan "Pemetaan ke kode" bagian 3.7.

**Penyesuaian v1.4 (2026-12-23, pemilik).** Dokumen ini hanya dipakai untuk **tampilan dan interaksi**. Teknis, logika, data, dan arsitektur aplikasi tidak berubah; bila dokumen ini menyinggung hal teknis (rute, batas, nama komponen, library), yang berlaku adalah kode dan `ARCHITECTURE.md`. Tidak ada fitur baru dalam redesain: bila spesifikasi menambah fitur, bagian itu **tidak dibangun** dan dicatat di `FUTURE.md` (bagian 11). Hasil audit asumsi terhadap kode ada di A13.2 (kolom "Status v1.4"). Keputusan pemilik yang mengubah isi dokumen:

- Rute daftar akun tetap `/signup`; batas semester 1-20 dan SKS 0-24 (kode).
- Bottom navigation tetap empat item (Beranda, Jadwal, Deadline, Lainnya).
- Kartu Nao diminimalkan secara default di layar sempit, tetap bisa dibuka seperti sebelumnya.
- Kotak presensi di popup jadwal tidak memberi judul default pada tautan.
- Halaman `/semesters` (ganti nama, hapus) tetap ada dan dijangkau dari pemilih semester ("Kelola semester").
- Newsreader sudah terpasang; tidak ada font baru. Logo baru: `src/icons/logo-icon.svg`, satu berkas untuk dua tema.
- Tema: lihat D-12 (gelap hampir hitam netral, biru sebagai aksen).

**Tidak tersedia saat penyusunan:** `DESIGN.md` lama, `DATABASE.md`, `TASK.md`, `V1_PLAN.md`, `V1_1_PLAN.md`, `V1_2_PLAN.md`, `FUTURE.md`, kode, logo, dan gambar karakter. Hal yang bergantung padanya ditandai **[Asumsi]** dan didaftar di §13.

**Rujukan lama.** `FEATURES.md` merujuk "DESIGN.md §19". Padanannya di dokumen ini:

| Rujukan di `FEATURES.md`                         | Isi                           | Lokasi baru |
| ------------------------------------------------ | ----------------------------- | ----------- |
| §16 "Layout details are in DESIGN.md section 19" | Tata letak Phase 2.5          | §6.5–§6.14  |
| §16.3 "see DESIGN.md 19.3"                       | Posisi panel saran pengerjaan | §6.7        |

---

# 1. Design Overview

## 1.1 Tujuan dokumen

Menjadi satu acuan untuk keputusan visual, tata letak, interaksi, dan teks antarmuka. Developer tidak perlu menebak; bila ada kasus yang tidak tercakup, ikuti prinsip di §1.3 lalu tambahkan keputusannya ke §13.

## 1.2 Gambaran arah: "Buku semester"

Ruang kerja yang tenang dan rata seperti dokumen Notion, dengan panel bergaris tipis dan angka yang tegas seperti dashboard Supabase, diwarnai biru tinta. Semester adalah "buku" yang sedang dibuka; semua isi layar mengikuti buku itu.

## 1.3 Design philosophy dan prinsip

| #   | Prinsip                                            | Artinya dalam praktik                                                                                             |
| --- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| P1  | Jawab dulu, hias belakangan                        | Jadwal hari ini dan deadline terdekat terlihat tanpa scroll di desktop.                                           |
| P2  | Semester selalu terlihat                           | Nama semester aktif ada di sidebar (desktop) atau bar atas (mobile) pada setiap halaman.                          |
| P3  | Garis, bukan bayangan                              | Pemisahan memakai border 1px dan jarak. Bayangan hanya untuk lapisan mengambang.                                  |
| P4  | Biru berarti "bisa ditindak" atau "sedang dipilih" | Biru tidak dipakai sebagai hiasan latar besar.                                                                    |
| P5  | Sistem tetap terpisah                              | Jadwal, Deadline, File, dan Kehadiran punya halaman, warna kategori, dan form sendiri. Tidak ada tautan otomatis. |
| P6  | Data jujur                                         | "Belum ada data", bukan `0`. Pertemuan yang belum terjadi bukan ketidakhadiran.                                   |
| P7  | Kepribadian di satu tempat                         | Karakter Nao adalah satu-satunya unsur ekspresif. Sisanya disiplin.                                               |

## 1.4 Pengalaman yang dituju

Pengguna membuka aplikasi dan dalam lima detik tahu: apa jadwal hari ini, apa yang paling mendesak, dan di mana materinya. Nada antarmuka ringan dan membantu, tidak menghakimi.

## 1.5 Alasan arah ini

- Masalah produk adalah informasi yang tercecer (`PRODUCT.md` §2). Tata letak rata, konsisten, dan mudah dipindai menjawab itu lebih baik daripada dashboard penuh grafik.
- Pemakai utama adalah pemilik sendiri, dipakai berulang tiap hari. Kepadatan informasi sedang dan dekorasi rendah mengurangi kelelahan.
- Referensi pemilik (Notion, Supabase) sama-sama netral, padat, dan bergaris tipis; warnanya diganti biru sesuai keputusan.

---

# 2. Design Direction & Visual Identity

| Aspek              | Keputusan                                                          |
| ------------------ | ------------------------------------------------------------------ |
| Design direction   | Produktivitas berbasis dokumen: rata, bergaris tipis, sidebar kiri |
| Personality        | Rapi, tenang, sigap, sedikit akrab                                 |
| Mood               | Meja belajar malam (gelap) dan kertas bergaris pagi (terang)       |
| Karakter antarmuka | Teks dan daftar lebih dominan daripada kartu dan grafik            |
| Formalitas         | Semi-kasual: sapaan hangat di kartu Nao, label aksi lugas          |
| Ikon               | Outline, satu gaya, untuk navigasi dan aksi                        |
| Ilustrasi          | Hanya karakter Nao (10 gambar) dan loader planet                   |
| Media              | Foto profil pengguna. Tidak ada foto stok atau banner              |
| Motif              | Garis halus pada latar (syarat v1.0) dan **pita pertemuan**        |

**Pita pertemuan (elemen khas).** Deretan kotak bernomor yang mewakili pertemuan 1, 2, 3, dan seterusnya, dengan status hadir, tidak hadir, atau belum dicatat. Nomornya memang berurutan, jadi penomoran membawa informasi. Dipakai di Kehadiran, detail mata kuliah, panel ringkas, kartu mata kuliah (versi mini), dan Statistik.

**Pengaruh referensi:** R1 menentukan sidebar, header halaman, tab pil, dan tabel bergaris. R2 menentukan baris pengaturan dan ring fokus biru. R3 menentukan panel berbingkai, ubin ikon + label + nilai, dan latar berpola. R4 menentukan pemilih semester dan komposisi empty state. Rincian di §14.

**Prinsip konsistensi:** satu fungsi, satu komponen; satu arti, satu warna; satu aksi, satu nama dari tombol sampai toast.

---

# 3. Design System

## 3.1 Color Palette

Tabel di bawah adalah **tabel token warna resmi**. Komponen hanya boleh memakai token, bukan HEX langsung.

### Latar, permukaan, border

Nilai v1.4 (netral, D-12). Di kode: `src/app/globals.css`. Nama Tailwind di kolom kanan.

| Token                 | Terang (putih)  | Gelap (hitam netral) | Pemakaian                           | Kelas Tailwind          |
| --------------------- | --------------- | -------------------- | ----------------------------------- | ----------------------- |
| `color-bg-canvas`     | `#FFFFFF`       | `#0A0A0B`            | Latar halaman                       | `bg-background`         |
| `color-bg-sidebar`    | `#F6F6F7`       | `#0E0E10`            | Sidebar, bottom nav                 | `bg-sidebar`            |
| `color-bg-surface`    | `#FFFFFF`       | `#111113`            | Panel, kartu                        | `bg-surface`            |
| (popover, dialog)     | `#FFFFFF`       | `#18181B`            | Popover, dialog, drawer             | `bg-surface-raised`     |
| `color-bg-subtle`     | `#F6F6F8`       | `#151518`            | Header tabel, blok info, bubble Nao | `bg-surface-muted`      |
| `color-bg-hover`      | `#EEEEF0`       | `#1D1D21`            | Hover baris dan item                | `bg-hover`              |
| `color-bg-selected`   | `#E4ECFD`       | `#14264A`            | Item aktif atau terpilih            | `bg-selected`           |
| `color-border`        | `#E4E4E8`       | `#26262B`            | Border panel, divider               | `border-line`           |
| (border tegas)        | `#CBCBD1`       | `#3A3A41`            | Pemisah yang lebih jelas            | `border-line-strong`    |
| `color-border-strong` | `#868690`       | `#71717B`            | Border input, checkbox, toggle mati | `border-line-input`     |
| `color-grid-line`     | `#F0F0F3`       | `#141416`            | Garis halus latar                   | `--grid-line` (body)    |
| `color-overlay`       | `#0A0A0E` 45%   | `#000000` 65%        | Scrim dialog dan drawer             | `--overlay`             |

### Teks

| Token                  | Terang    | Gelap     | Pemakaian               | Kelas Tailwind      |
| ---------------------- | --------- | --------- | ----------------------- | ------------------- |
| `color-text-primary`   | `#0F0F12` | `#EDEDEF` | Judul, isi              | `text-ink`          |
| `color-text-secondary` | `#4B4B55` | `#B0B0B9` | Deskripsi, label        | `text-ink-secondary`|
| `color-text-tertiary`  | `#5C5C66` | `#9A9AA4` | Caption, placeholder    | `text-ink-muted`    |
| `color-text-disabled`  | `#A0A0AA` | `#5C5C65` | Hanya elemen nonaktif   | `text-ink-disabled` |
| `color-text-link`      | `#1D5BD8` | `#7DAAFF` | Tautan, ikon aksi aktif | `text-link`, `text-accent` |

### Primary, secondary, accent

Biru adalah satu-satunya aksen. `--accent` (teks, ikon, tautan) dan `--primary` (isi tombol) dipisah supaya tombol di tema gelap tetap biru tua dengan teks putih, sedangkan teks biru tetap terang. Komponen lama yang memakai `bg-accent text-accent-contrast` tetap terbaca (tombol biru muda dengan teks gelap di tema gelap) sampai dipindah ke `bg-primary text-on-primary` di task 1.4.

| Token                      | Terang    | Gelap     | Pemakaian                           | Kelas Tailwind                     |
| -------------------------- | --------- | --------- | ----------------------------------- | ---------------------------------- |
| `color-primary`            | `#1D5BD8` | `#2D6AE3` | Tombol utama, toggle aktif          | `bg-primary`                       |
| `color-primary-hover`      | `#174BB5` | `#255BCB` | Hover tombol utama                  | `bg-primary-hover`                 |
| `color-primary-active`     | `#123C93` | `#1F4DB0` | Pressed                             | `bg-primary-active`                |
| `color-on-primary`         | `#FFFFFF` | `#FFFFFF` | Teks di atas primary dan solid      | `text-on-primary`                  |
| (accent, kode lama)        | `#1D5BD8` | `#7DAAFF` | Teks dan ikon biru; isi lama        | `text-accent`, `bg-accent`         |
| (teks di atas accent)      | `#FFFFFF` | `#0A0A0B` | Teks di atas `bg-accent`            | `text-accent-contrast`             |
| `color-primary-soft`       | `#E8F0FE` | `#14244A` | Secondary: tombol lunak, chip kelas | `bg-accent-soft`                   |
| `color-primary-soft-text`  | `#17489F` | `#B3CCFF` | Teks di atas primary-soft           | `text-accent-soft-text`            |
| `color-accent-violet`      | `#5B3FC4` | `#B6A3FF` | Aksen: belajar, ringkasan           | `text-violet`, `text-accent-secondary` |
| `color-accent-violet-soft` | `#EFEBFD` | `#221C46` | Latar aksen violet                  | `bg-violet-soft`                   |
| `color-focus`              | `#1D5BD8` | `#7DAAFF` | Ring fokus                          | `--focus-ring`                     |

### Semantik

| Token (teks / soft)       | Terang                | Gelap                 | Pemakaian                            |
| ------------------------- | --------------------- | --------------------- | ------------------------------------ |
| `color-success` / `-soft` | `#146C43` / `#E4F5EC` | `#5FD39A` / `#0F2E25` | Hadir, selesai, sukses               |
| `color-warning` / `-soft` | `#855000` / `#FDF1DC` | `#F2B95B` / `#33260F` | Hari ini, Due soon, prioritas sedang |
| `color-danger` / `-soft`  | `#B4232F` / `#FDE8EA` | `#FF8A93` / `#3A1620` | Terlambat, tidak hadir, error        |
| `color-danger-solid`      | `#B4232F`             | `#C22F3C`             | Tombol destruktif, kartu Urgent      |
| `color-info` / `-soft`    | `#0B6585` / `#E2F4FA` | `#5FC9E8` / `#0C2B38` | Informasi, kategori lain, tugas      |

Kelas Tailwind: `text-success` / `bg-success-soft`, dan seterusnya, `bg-danger-solid`.

### Warna kondisi interaksi

| Kondisi       | Aturan                                                                            |
| ------------- | --------------------------------------------------------------------------------- |
| Hover netral  | `color-bg-hover`                                                                  |
| Hover primary | `color-primary-hover`                                                             |
| Pressed       | `color-primary-active`; netral memakai `color-bg-selected`                        |
| Selected      | `color-bg-selected` + penanda non-warna (garis 2px, ikon centang, atau bobot 500) |
| Focus         | Ring 2px `color-focus`, offset 2px                                                |
| Disabled      | Teks `color-text-disabled`, latar `color-bg-subtle`, tanpa hover                  |

### Pemetaan domain (selalu disertai teks atau ikon)

| Domain                                   | Nilai                               | Warna                        | Penanda tambahan                      |
| ---------------------------------------- | ----------------------------------- | ---------------------------- | ------------------------------------- |
| Kategori jadwal                          | Kelas / Belajar / Lainnya           | primary-soft / violet / info | Ikon topi wisuda / buku / titik       |
| Prioritas                                | Tinggi / Sedang / Rendah            | danger / warning / netral    | Ikon batang 3 / 2 / 1 + teks          |
| Jenis file                               | Materi / Ringkasan / Tugas          | primary-soft / violet / info | Ikon buku / daftar / papan klip       |
| Kehadiran                                | Hadir / Tidak hadir / Belum dicatat | success / danger / netral    | Centang / silang / border putus-putus |

Mata kuliah **tidak** diberi warna sendiri: model data tidak memilikinya.

### Kontras terukur (WCAG 2.x)

Diukur dengan skrip (rumus luminans relatif WCAG) pada nilai di atas, 2026-12-23. Semua pasangan yang diperiksa lolos.

| Pasangan                    | Terang | Gelap | Syarat |
| --------------------------- | ------ | ----- | ------ |
| text-primary di canvas      | 19,14  | 16,93 | 4,5    |
| text-secondary di canvas    | 8,62   | 9,19  | 4,5    |
| text-tertiary di canvas     | 6,61   | 7,10  | 4,5    |
| text-tertiary di hover      | 5,70   | 6,03  | 4,5    |
| text-tertiary di selected   | 5,57   | 5,36  | 4,5    |
| link di canvas              | 5,93   | 8,54  | 4,5    |
| link di selected            | 5,00   | 6,45  | 4,5    |
| on-primary di primary       | 5,93   | 4,90  | 4,5    |
| accent-contrast di accent   | 5,93   | 8,54  | 4,5    |
| primary-soft-text di soft   | 7,44   | 9,41  | 4,5    |
| putih di danger-solid       | 6,52   | 5,58  | 4,5    |
| success di success-soft     | 5,70   | 7,84  | 4,5    |
| warning di warning-soft     | 5,98   | 8,33  | 4,5    |
| danger di danger-soft       | 5,56   | 7,08  | 4,5    |
| info di info-soft           | 5,77   | 7,76  | 4,5    |
| violet di violet-soft       | 6,09   | 7,31  | 4,5    |
| border input di surface     | 3,60   | 3,91  | 3,0    |

Selain tabel ini skrip juga memeriksa teks sekunder, tertiary, link, dan teks semantik di atas canvas, surface, popover, sidebar, hover, dan selected, serta border input di atas semua permukaan.
`color-border` sengaja lembut karena hanya dekoratif; batas yang wajib terlihat (input, checkbox) memakai `color-border-strong`.

### Mode terang dan gelap

- Pilihan di Pengaturan: **Sistem** (default), **Terang**, **Gelap** **[Asumsi: pilihan "Sistem" ada]**.
- Tema diterapkan sebelum halaman tergambar agar tidak berkedip.
- **D-12 (pemilik, v1.4):** tema gelap didominasi hitam netral (bukan biru-hitam bernuansa biru); biru dipakai sebagai aksen (primary, fokus, item terpilih, tautan). Tema terang tetap putih dengan abu netral dan aksen biru yang sama. Nilai pada tabel di atas sudah netral (diterapkan di task 1.1) dan kontras AA sudah diukur ulang.
- Gelap bukan inversi: elevasi dinyatakan dengan permukaan yang lebih terang, dan warna semantik dibuat lebih pastel.

## 3.2 Typography

Ditetapkan pemilik (`FEATURES.md` §19.8).

| Keluarga                              | Fallback                  | Dipakai untuk                                                                            |
| ------------------------------------- | ------------------------- | ---------------------------------------------------------------------------------------- |
| **Ubuntu** 400, 500, 700              | `system-ui, sans-serif`   | Judul, menu, nama tugas, isi, label                                                      |
| **JetBrains Mono** 400, 500 (tabular) | `ui-monospace, monospace` | Angka, tanggal, jam, label semester, prioritas, kode mata kuliah **[Asumsi untuk kode]** |
| **Newsreader** 400                    | `Georgia, serif`          | Hanya kutipan                                                                            |

Ubuntu tidak memiliki bobot 600; jangan memintanya (browser akan mensintesis bold).

| Token          | Ukuran / line height                | Bobot | Letter spacing | Pemakaian                              |
| -------------- | ----------------------------------- | ----- | -------------- | -------------------------------------- |
| `type-display` | 32 / 40                             | 700   | -0.01em        | Nama di profil, judul auth             |
| `type-h1`      | 24 / 32 (mobile 20 / 28)            | 700   | -0.005em       | Judul halaman                          |
| `type-h2`      | 18 / 26                             | 500   | 0              | Judul section                          |
| `type-h3`      | 15 / 22                             | 500   | 0              | Judul panel dan kartu                  |
| `type-body-lg` | 16 / 26                             | 400   | 0              | Teks pengantar, onboarding             |
| `type-body`    | 14 / 22                             | 400   | 0              | Default antarmuka                      |
| `type-label`   | 13 / 18                             | 500   | 0              | Label form, header tabel, tombol kecil |
| `type-small`   | 13 / 20                             | 400   | 0              | Teks pendukung                         |
| `type-caption` | 12 / 16                             | 400   | 0.01em         | Caption, label bottom nav              |
| `type-data`    | 13 / 20 mono                        | 400   | 0              | Tanggal, jam, kode                     |
| `type-stat`    | 28 / 36 mono                        | 500   | -0.01em        | Angka statistik                        |
| `type-timer`   | 48 / 56 mono                        | 500   | -0.02em        | Pomodoro                               |
| `type-quote`   | 20 / 30 Newsreader (mobile 18 / 28) | 400   | 0              | Kutipan                                |

Aturan: sentence case di semua tempat, tanpa label huruf kapital semua. Panjang baris teks maksimum 70 karakter. Input memakai 16px di mobile agar iOS tidak memperbesar halaman. Ukuran ditulis dalam `rem` saat implementasi (1rem = 16px).

## 3.3 Spacing System

Basis 4px.

| Token      | px  | Kapan dipakai                                                      |
| ---------- | --- | ------------------------------------------------------------------ |
| `space-1`  | 4   | Ikon ke badge, antar chip rapat                                    |
| `space-2`  | 8   | Ikon ke teks, antar tombol sejajar                                 |
| `space-3`  | 12  | Padding baris daftar, label ke isi                                 |
| `space-4`  | 16  | Antar komponen dalam section, padding kartu, margin halaman mobile |
| `space-5`  | 20  | Padding panel desktop, antar field form                            |
| `space-6`  | 24  | Padding dialog, gutter grid desktop, margin tablet                 |
| `space-8`  | 32  | Antar section, margin halaman desktop                              |
| `space-10` | 40  | Padding atas konten desktop pada halaman sempit                    |
| `space-12` | 48  | Jarak blok besar (onboarding, empty state halaman)                 |
| `space-16` | 64  | Padding vertikal halaman auth                                      |

Aturan: jarak dalam kelompok selalu lebih kecil daripada jarak antar kelompok. Gunakan `gap`, bukan margin per anak. Setiap halaman workspace memiliki padding bawah 208px (desktop, setinggi kartu Nao beserta karakternya) dan 144px (mobile, pil Nao dan bottom nav) supaya konten terakhir tidak tertutup.

## 3.4 Layout & Grid

| Token                                            | Nilai                                                       |
| ------------------------------------------------ | ----------------------------------------------------------- |
| `size-sidebar` / `size-rail`                     | 248px / 64px                                                |
| `size-header` / `size-topbar` / `size-bottomnav` | 52px / 56px / 64px + safe area                              |
| `width-auth`                                     | 400px                                                       |
| `width-narrow`                                   | 720px (pengaturan, profil, form semester)                   |
| `width-default`                                  | 1120px (dashboard, file, kehadiran, mata kuliah, statistik) |
| `width-wide`                                     | 1280px (jadwal, deadline)                                   |

- Grid 12 kolom di ≥1024px (gutter 24px), 8 kolom di 768–1023px (gutter 16px), 4 kolom di <768px (gutter 12px).
- Konten diletakkan di tengah area utama; judul, toolbar, dan isi rata kiri pada satu garis yang sama.
- Margin halaman: 32px (≥1200), 24px (768–1199), 16px (<768).

## 3.5 Shape & Surface

| Token                   | Nilai                                                                        | Pemakaian                                            |
| ----------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------- |
| `radius-xs`             | 4px                                                                          | Badge, chip kalender, kotak pertemuan                |
| `radius-sm`             | 6px                                                                          | Tombol, input, item navigasi                         |
| `radius-md`             | 8px                                                                          | Panel, kartu, popover                                |
| `radius-lg`             | 12px                                                                         | Dialog, drawer, bottom sheet (sudut atas), kartu Nao |
| `radius-full`           | 999px                                                                        | Avatar, toggle, badge hitungan, tab pil              |
| `border-1` / `border-2` | 1px / 2px                                                                    | Default / seleksi dan fokus                          |
| `shadow-pop`            | Terang `0 4px 16px rgba(14,26,51,.12)`; gelap `0 4px 16px rgba(0,0,0,.5)`    | Dropdown, popover, toast, kartu Nao                  |
| `shadow-modal`          | Terang `0 16px 48px rgba(14,26,51,.20)`; gelap `0 20px 56px rgba(0,0,0,.65)` | Dialog, drawer                                       |

**Hierarki permukaan:** canvas → panel (border, tanpa bayangan) → popover (`shadow-pop`) → dialog (`shadow-modal` + scrim). Kartu tidak boleh ditumpuk di dalam kartu; di dalam panel gunakan divider.

**Garis halus latar:** grid kotak 32px, garis 1px `color-grid-line`, hanya pada canvas. Panel bersifat opak. Tidak ada gradien dekoratif.

## 3.6 Iconography & Illustration

- Outline, grid 24px, garis 1,75px, ujung membulat. Pakai set ikon yang sudah ada di proyek; jangan menambah library baru hanya untuk desain ini.
- Ukuran: 16px (dalam teks dan badge), 20px (navigasi, tombol), 24px (bottom nav), 40px (empty state).
- Tombol hanya-ikon wajib memiliki `aria-label` dan tooltip.
- Tidak ada emoji sebagai ikon halaman (berbeda dari R1 dan R4).
- Karakter Nao: gambar 1:1 1000×1000px, sepuluh emosi (idle, happy, blink, talking, thinking, worried, sleepy, waving, blushing, angry). Jangan diwarnai ulang atau dipotong selain versi mini.
- Loader: planet dengan cincin putus-putus, warna `color-primary`, berputar cepat–lambat (§10).
- Logo: berkas baru `src/icons/logo-icon.svg` (satu berkas untuk dua tema, menggantikan versi terang dan gelap). Kredit "made by Nnaory, 2026" dipertahankan.

## 3.7 Design Tokens

Token warna: **tabel §3.1** (satu sumber, tidak disalin agar tidak berbeda). Token lain:

| Kelompok   | Token                                                                                                                                                                      |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typography | `font-sans`, `font-mono`, `font-serif`, `type-*` (§3.2)                                                                                                                    |
| Spacing    | `space-1,2,3,4,5,6,8,10,12,16` = 4–64px                                                                                                                                    |
| Radius     | `radius-xs 4`, `sm 6`, `md 8`, `lg 12`, `full 999`                                                                                                                         |
| Shadow     | `shadow-pop`, `shadow-modal`                                                                                                                                               |
| Layout     | `size-sidebar 248`, `size-rail 64`, `size-header 52`, `size-topbar 56`, `size-bottomnav 64`, `width-auth 400`, `width-narrow 720`, `width-default 1120`, `width-wide 1280` |
| Control    | `control-sm 32`, `control-md 36`, `control-lg 44` (tinggi)                                                                                                                 |
| Motion     | `duration-fast 120ms`, `duration-base 180ms`, `duration-slow 260ms`, `ease-out cubic-bezier(.2,0,0,1)`, `ease-in cubic-bezier(.4,0,1,1)`                                   |
| Z-index    | `z-content 0`, `z-sticky 10`, `z-nav 20`, `z-mascot 30`, `z-popover 40`, `z-dialog 50`, `z-toast 60`                                                                       |

**Pemetaan ke kode (task 1.2, `src/app/globals.css`).**

- Tipografi: kelas Tailwind `text-display`, `text-h1`, `text-h2`, `text-h3`, `text-body-lg`, `text-body`, `text-label`, `text-small`, `text-caption`, `text-data`, `text-stat`, `text-timer`, `text-quote` (ukuran, line height, spasi huruf, dan bobot sesuai tabel). Teks dasar halaman 14/22. Input 16px di bawah 768px.
- Spasi: skala bawaan Tailwind sudah 4px (`p-4` = 16px), jadi `space-N` = `N` pada Tailwind.
- Radius: `rounded-xs` 4, `rounded-sm` 6, `rounded-md` 8, `rounded-lg` 12 (skala bawaan Tailwind diganti). `rounded-xl` dan `rounded-2xl` tetap ada untuk komponen lama dan dihapus per halaman.
- Bayangan: hanya `shadow-pop` dan `shadow-modal`. Nama lama dipetakan: `shadow-sm` dan `shadow-xs` jadi tanpa bayangan; `shadow-md` dan `shadow-lg` jadi `shadow-pop`; `shadow-xl` dan `shadow-2xl` jadi `shadow-modal`. Nilainya netral (abu-hitam), bukan biru.
- Lebar: `max-w-auth` 400, `max-w-narrow` 720, `max-w-default` 1120, `max-w-wide` 1280. Ukuran shell dan kontrol sebagai variabel CSS: `--size-sidebar`, `--size-rail`, `--size-header`, `--size-topbar`, `--size-bottomnav`, `--control-sm|md|lg` (dipakai dengan `w-(--size-sidebar)`).
- Motion: transisi bawaan 120ms dengan easing keluar; `--duration-fast|base|slow` 120/180/260ms, `--ease-out`, `--ease-in`; `animate-skeleton` (1,4s); loader planet 1,6s.
- Z-index: memakai kelas Tailwind `z-10` (sticky), `z-20` (nav), `z-30` (kartu Nao), `z-40` (popover), `z-50` (dialog), `z-60` (toast), sama dengan tabel.
---

# 4. Responsive Design

## 4.1 Breakpoint

| Nama      | Rentang     | Navigasi              | Grid     |
| --------- | ----------- | --------------------- | -------- |
| `mobile`  | 0–767px     | Bar atas + bottom nav | 4 kolom  |
| `tablet`  | 768–1023px  | Rail 64px             | 8 kolom  |
| `laptop`  | 1024–1199px | Rail 64px             | 12 kolom |
| `desktop` | ≥1200px     | Sidebar 248px         | 12 kolom |

Dua kolom 2:1 (Jadwal, Deadline, Dashboard) aktif mulai 1024px. Lebar minimum yang didukung 320px.

## 4.2 Perilaku per elemen

| Elemen           | Desktop ≥1200                            | 768–1199                                                    | Mobile <768                                                                    |
| ---------------- | ---------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Navigasi         | Sidebar penuh                            | Rail ikon + tooltip; tombol membuka sidebar sebagai overlay | Bottom nav 5 item                                                              |
| Header halaman   | Judul kiri, tanggal-jam dan amplop kanan | Sama                                                        | Bar atas: judul, amplop. Tanggal-jam di baris kedua, rata kanan, format pendek |
| Page actions     | Sejajar toolbar, kanan                   | Sama                                                        | Aksi utama lebar penuh di bawah judul; aksi sekunder di menu `⋯`               |
| Panel 2:1        | Berdampingan                             | ≥1024 berdampingan; <1024 bertumpuk                         | Bertumpuk                                                                      |
| Tabel            | Kolom lengkap                            | Sembunyikan kolom sekunder                                  | Menjadi daftar dua baris; tidak ada scroll horizontal                          |
| Grid kartu       | `auto-fill, minmax(200px, 1fr)`          | Sama                                                        | 2 kolom; 1 kolom di <360px                                                     |
| Kartu Kehadiran  | 2 per baris                              | 2 per baris di ≥1024, 1 di bawahnya                         | 1 per baris                                                                    |
| Form             | Label di atas, maksimum 480px            | Sama                                                        | Lebar penuh, input 16px, kontrol 44px                                          |
| Dialog           | Tengah, 480 / 640px                      | Sama, margin 24px                                           | Bottom sheet, tinggi maks 92dvh, footer lengket                                |
| Drawer ringkasan | Kanan, 360px                             | Kanan, 360px                                                | Bottom sheet                                                                   |
| Toast            | Bawah tengah                             | Bawah tengah                                                | Atas, di bawah bar atas                                                        |
| Kartu Nao        | 304×120, kanan bawah                     | Sama                                                        | Default diminimalkan di layar sempit (**v1.4**); bisa dibuka lagi kapan saja seperti sebelumnya, dan pilihan pengguna di `localStorage` (`yd-card-min`) menang; di atas bottom nav                          |
| Obrolan AI       | Panel 400×600 kanan bawah                | Sama                                                        | Layar penuh                                                                    |
| Dinding catatan  | Dialog hampir penuh                      | Sama                                                        | Layar penuh, papan dapat digeser                                               |

**Disembunyikan atau dipindahkan di mobile:** kolom kode dan SKS digabung ke baris kedua; kredit pembuat pindah ke bagian bawah Pengaturan; chip profil pindah ke menu "Lainnya"; pratinjau mini pita pertemuan tetap tampil.

## 4.3 Overflow dan scrolling

- Body tidak pernah scroll horizontal.
- Hanya elemen ini yang scroll internal: daftar acara Jadwal, grid jam tampilan minggu (bila tidak muat), isi dialog, isi popover, pesan obrolan, papan catatan.
- Nama panjang: judul kartu maksimum 2 baris, baris tabel 1 baris dengan elipsis dan teks penuh di `title` serta tampilan detail.
- URL tidak pernah ditampilkan penuh di daftar; tampilkan judul dan domain.
- Pakai `dvh` dan `env(safe-area-inset-*)` untuk elemen tetap (aplikasi juga berjalan sebagai PWA).

---

# 5. Application Layout & Navigation

## 5.1 Jenis layout

| Layout     | Dipakai oleh                         | Komposisi                                                       |
| ---------- | ------------------------------------ | --------------------------------------------------------------- |
| Auth       | Login, Daftar, Error auth            | Logo + kartu 400px di tengah, latar garis halus, tanpa navigasi |
| Onboarding | Semester baru (belum punya semester) | Logo, menu akun kecil kanan atas, konten 720px                  |
| Workspace  | Semua halaman utama                  | Sidebar/rail/bottom nav + header + konten + kartu Nao           |
| Statis     | `offline.html`                       | Mandiri, tanpa dependensi                                       |

```
Desktop ≥1200
┌──────────────┬──────────────────────────────────────────────┐
│[Logo]        │ Dashboard        Selasa, 22 Des 2026 09.41 ✉ │ 52px
│[Semester 5 ⌄]├──────────────────────────────────────────────┤
│              │        ┌── konten, maks 1120px ──┐           │
│ Dashboard    │        │                         │           │
│ Jadwal       │        └─────────────────────────┘           │
│ Deadline     │                                              │
│ File         │                                   ┌────────┐ │
│ Kehadiran    │                                   │  Nao   │ │
│ Mata kuliah  │                                   └────────┘ │
│ Statistik    │                                              │
│ ───────      │                                              │
│ Pengaturan   │                                              │
│ (foto) Nama  │                                              │
│ kredit       │                                              │
└──────────────┴──────────────────────────────────────────────┘
```

## 5.2 Sidebar

- Latar `color-bg-sidebar`, border kanan 1px, tinggi penuh, tidak ikut scroll konten.
- Urutan: logo (tinggi 52px) → **pemilih semester** → navigasi utama → (ruang kosong) → Pengaturan → chip profil → kredit (`type-caption`).
- Item: tinggi 36px, padding horizontal 12px, ikon 20px, jarak 12px, `radius-sm`.

| State item | Tampilan                                                                                                        |
| ---------- | --------------------------------------------------------------------------------------------------------------- |
| Inactive   | Teks dan ikon `text-secondary`, tanpa latar                                                                     |
| Hover      | `bg-hover`, teks `text-primary`                                                                                 |
| Active     | `bg-selected`, teks `text-primary` 500, ikon `text-link`, garis kiri 2px `color-primary`, `aria-current="page"` |
| Focus      | Ring fokus                                                                                                      |

Halaman turunan (`/courses/[id]`, `/files/[courseId]`) menandai induknya aktif. Profil aktif ditandai pada chip profil.

**Rail 64px:** ikon 20px di tengah, target 44×44, tooltip kanan, pemilih semester menjadi tombol bertuliskan nomor semester (mono).

## 5.3 Pemilih semester (dari R4, dipindah ke atas)

Semester adalah konteks seluruh layar, jadi diletakkan di atas navigasi, bukan di bawah seperti R4.

- **Pemicu:** tombol 44px, border 1px, "Semester 5" (mono 500) + ikon chevron naik-turun.
- **Popover 264px:** header "Semester 5" dan "6 mata kuliah, 20 SKS"; daftar semua semester (urut nomor) dengan centang pada yang aktif; divider; "Semester baru" (teks `text-link`, ikon tambah) menuju `/semesters/new`; di bawahnya "Kelola semester" menuju `/semesters` (ganti nama dan hapus, sudah ada di aplikasi).
- **Memilih:** popover tertutup, pemicu menampilkan spinner, seluruh konten workspace menampilkan skeleton sampai data baru siap, lalu toast "Sekarang menampilkan Semester 4". Data semester lama tidak boleh terlihat bercampur.
- Bila pengguna berada di halaman turunan milik semester lama (folder atau detail mata kuliah), arahkan ke induknya.
- Pilihan disimpan dan dipulihkan saat kembali.

Logout ada di menu chip profil: Profil, Pengaturan, divider, Keluar.

## 5.4 Bottom navigation (mobile)

Empat item seperti sekarang: **Beranda, Jadwal, Deadline, Lainnya** (keputusan pemilik, v1.4; File ada di "Lainnya"). "Lainnya" membuka bottom sheet: Mata kuliah, File, Kehadiran, Statistik, Profil, Semester, Pengaturan, Keluar. Ikon 24px + label 12px; target minimum 48×48. Aktif: ikon dan label `text-link`, pil `bg-selected` di belakang ikon. Bila halaman aktif ada di "Lainnya", item "Lainnya" yang aktif.

Bar atas mobile: judul halaman (kiri), tombol semester ringkas "Smt 5", amplop.

## 5.5 Header halaman

- Tinggi 52px, lengket, latar `bg-canvas` opak, border bawah 1px.
- Kiri: breadcrumb (hanya halaman turunan) atau judul ringkas yang muncul setelah judul halaman tergulir.
- Kanan: **tanggal dan jam nyata** (`type-data`, `text-secondary`), diperbarui tiap menit; lalu tombol amplop.
- Jam dibaca di klien. Sediakan lebar tetap 240px (mobile 150px) agar tidak ada lompatan tata letak.
- Tidak ada `aria-live` pada jam.

## 5.6 Judul halaman, breadcrumb, page actions

```
Judul (h1)                              [Sekunder] [Utama]
Deskripsi satu kalimat (opsional)
─ toolbar: tab/filter kiri ─────────── kontrol kanan ─
```

- Jarak header ke judul 32px; judul ke toolbar 24px; toolbar ke konten 16px.
- Maksimum **satu** tombol primary per area halaman.
- Breadcrumb hanya pada `/files/[courseId]` dan `/courses/[id]`: "File / Basis Data". Di mobile menjadi tautan kembali "‹ File".

## 5.7 Footer

Tidak ada footer global. Kredit ada di sidebar (desktop) dan bawah Pengaturan.

## 5.8 Urutan lapisan

Kartu Nao berada di atas konten dan di bawah popover serta dialog. Saat dialog atau drawer terbuka, kartu Nao tertutup scrim. Toast tidak boleh menimpa kartu Nao.

---

# 6. Page-by-Page Design Specification

## 6.0 Daftar halaman dan overlay

| No   | Halaman                   | Rute                            | Layout                 |
| ---- | ------------------------- | ------------------------------- | ---------------------- |
| 6.1  | Login                     | `/login`                        | Auth                   |
| 6.2  | Daftar akun               | `/signup`   | Auth                   |
| 6.3  | Error autentikasi         | `/auth/error`                   | Auth                   |
| 6.4  | Semester baru             | `/semesters/new`                | Onboarding / Workspace |
| 6.5  | Dashboard                 | `/`                             | Workspace              |
| 6.6  | Jadwal                    | `/schedule`                     | Workspace              |
| 6.7  | Deadline                  | `/deadlines`                    | Workspace              |
| 6.8  | File (folder)             | `/files`                        | Workspace              |
| 6.9  | Folder mata kuliah        | `/files/[courseId]`             | Workspace              |
| 6.10 | Kehadiran                 | `/attendance`                   | Workspace              |
| 6.11 | Mata kuliah               | `/courses`                      | Workspace              |
| 6.12 | Detail mata kuliah        | `/courses/[id]`                 | Workspace              |
| 6.13 | Statistik                 | `/statistics` | Workspace              |
| 6.14 | Profil                    | `/profile`                      | Workspace              |
| 6.15 | Pengaturan                | `/settings`   | Workspace              |
| 6.16 | Offline                   | `offline.html`                  | Statis                 |
| 6.17 | Tidak ditemukan dan error | 404, error boundary             | Workspace / Auth       |
| 6.18 | Popup kotak pesan         | overlay                         | —                      |
| 6.19 | Kartu sapaan Nao          | overlay                         | —                      |
| 6.20 | Obrolan AI                | overlay                         | —                      |
| 6.21 | Dinding catatan           | overlay di Profil               | —                      |

`/auth/callback` dan `POST /api/chat` tidak punya UI. Pengguna semua halaman adalah mahasiswa pemilik akun; halaman 6.1–6.3 untuk pengunjung yang belum masuk. Teks di bawah ditulis dalam Bahasa Indonesia; padanan Inggris (bahasa default) ada di §11.

---

## 6.1 Login

**A. Overview.** Masuk dengan email + kata sandi atau Google. Dibuka saat pertama datang, setelah keluar, atau setelah sesi kedaluwarsa (tidak dipakai lebih dari 7 hari).

**B. Layout.** Vertikal di tengah: logo 40px → judul "Masuk" (`display`) → deskripsi "Ruang kerja akademikmu per semester." → notice (bila ada) → kartu 400px (padding 24): tombol Google → divider "atau" → email → kata sandi → tombol "Masuk" → tautan "Belum punya akun? Daftar".

**C. Komponen**

| Komponen         | Isi dan struktur                                                                               | Ukuran, variasi, interaksi                                     |
| ---------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Tombol Google    | Logo "G" resmi + "Lanjutkan dengan Google"                                                     | Secondary, 44px, lebar penuh; loading saat redirect            |
| Field email      | Label, input `type=email`                                                                      | 44px, `autocomplete=email`                                     |
| Field kata sandi | Label, input, tombol mata                                                                      | `autocomplete=current-password`; tombol "Tampilkan kata sandi" |
| Tombol Masuk     | Teks                                                                                           | Primary 44px lebar penuh; loading "Sedang masuk…"              |
| Notice sesi      | Ikon info + "Kamu keluar otomatis karena lebih dari 7 hari tidak dipakai. Silakan masuk lagi." | info-soft; hanya pada `?expired=1`                             |
| Error form       | Ikon + pesan di atas field                                                                     | danger-soft, `role="alert"`                                    |

**D. Interaksi**

| Aksi                      | Hasil                                                                       |
| ------------------------- | --------------------------------------------------------------------------- |
| Kirim dengan field kosong | Error per field; fokus ke field pertama yang salah                          |
| Kredensial salah          | "Email atau kata sandi salah." Email tetap terisi, kata sandi dipertahankan |
| Berhasil                  | Ke semester aktif; tanpa semester ke `/semesters/new`                       |
| Google                    | Redirect ke Google; gagal ke §6.3                                           |

**E. Responsif.** <768px: kartu tanpa border, lebar penuh margin 16px, mulai 32px dari atas agar keyboard tidak menutupi tombol.

**F. Prioritas.** Tombol "Masuk" (satu-satunya primary) → field → tombol Google.

## 6.2 Daftar akun

**A. Overview.** Membuat akun; pengguna langsung masuk karena verifikasi email dimatikan (v1.1). Halaman terpisah dari Login (`/signup`).

**B. Layout.** Sama dengan 6.1; judul "Buat akun"; tautan "Sudah punya akun? Masuk".

**C. Komponen.** Tombol Google, email, kata sandi (`autocomplete=new-password`, teks bantu berisi aturan sandi yang berlaku di Supabase), tombol primary "Daftar". Tidak ada username.

**D. Interaksi.** Berhasil → `/semesters/new`. Email sudah terdaftar → error pada field email dengan tautan "Masuk". Sandi tidak memenuhi aturan → error pada field sandi. Tidak ada layar "cek email".

**E. Responsif.** Sama dengan 6.1. **F. Prioritas.** Tombol "Daftar" → field.

## 6.3 Error autentikasi

**A. Overview.** Muncul bila masuk dengan Google gagal (`?reason=google`).

**B. Layout.** Auth: ikon peringatan 40px → judul "Gagal masuk dengan Google" → penjelasan → tombol.

**C. Komponen.** Pesan "Proses masuk tidak selesai. Coba lagi, atau masuk dengan email dan kata sandi."; tombol primary "Coba lagi"; tombol secondary "Kembali ke halaman masuk".

**D. Interaksi.** "Coba lagi" mengulang alur Google; tombol kedua ke `/login`. **E.** Tombol bertumpuk di mobile. **F.** Judul → "Coba lagi".

## 6.4 Semester baru (termasuk keadaan belum punya semester)

**A. Overview.** Membuat semester beserta mata kuliahnya dalam satu kali simpan (atomik). Dibuka pengguna baru, setelah reset akun, atau dari pemilih semester.

**B. Layout.** Konten 720px: judul "Buat semester" (pertama kali: "Mulai dengan semester pertamamu") → deskripsi → panel "Semester" → panel "Mata kuliah" (baris berulang) → footer aksi.

**C. Komponen**

| Komponen           | Isi                                                  | Ukuran dan interaksi                                              |
| ------------------ | ---------------------------------------------------- | ----------------------------------------------------------------- |
| Nomor semester     | Label, input angka 1–20 (`LIMITS.semesterNumber`)           | Lebar 120px, mono; tanpa nama kustom                              |
| Baris mata kuliah  | Nama (flex), Kode (140px), SKS (80px), tombol hapus  | Gap 12; minimal 1 baris (aturan persis: `src/lib/validation/academic.ts`); hapus nonaktif bila hanya 1 |
| Tambah mata kuliah | Ikon + "Tambah mata kuliah"                          | Tombol ghost di bawah baris terakhir (pola R1)                    |
| Ringkasan          | "3 mata kuliah, 9 SKS" (mono)                        | Kiri footer, hidup                                                |
| Aksi               | "Batal" (bila sudah punya semester), "Buat semester" | Primary                                                           |

Tidak ada field dosen, kelas, atau catatan mata kuliah.

**D. Interaksi.** Enter pada SKS baris terakhir menambah baris. Hapus baris berisi langsung hilang tanpa dialog (belum tersimpan). Nomor semester sudah ada → error pada field. Berhasil → semester baru aktif, ke Dashboard, toast "Semester 5 dibuat". Keluar dengan isian belum disimpan → dialog "Buang perubahan?".

**E. Responsif.** Mobile: tiap mata kuliah menjadi blok (Nama penuh; Kode + SKS satu baris; hapus di pojok); tombol utama lengket di bawah.

**F. Prioritas.** Judul → nomor semester → daftar mata kuliah → "Buat semester".

**Keadaan belum punya semester.** Rute workspace lain tidak me-redirect dari dalam halaman; tampilkan empty state: "Belum ada semester" + "Buat semester untuk mulai mengatur jadwal, deadline, file, dan kehadiran." + tombol "Buat semester".

---

## 6.5 Dashboard

**A. Overview.** Gambaran cepat semester aktif. Konteks: dibuka setiap hari, sering di ponsel sebelum atau sesudah kelas. Fitur: jadwal hari ini, deadline terdekat, ubin mata kuliah + ringkasan, minggu ini, catatan waktu terbaru, kutipan, file terbaru diunggah dan dibuka, Pomodoro. Tidak berbentuk grid kartu statistik.

**B. Layout**

```
┌ Jadwal hari ini (8 kol) ───────────┐ ┌ Deadline terdekat (4 kol) ┐
└────────────────────────────────────┘ └───────────────────────────┘
Mata kuliah semester ini                                [Lihat semua]
[ubin] [ubin] [ubin] [ubin] [ubin]
┌ Minggu ini (8 kol) ────────────────┐ ┌ Catatan terbaru (4 kol) ──┐
└────────────────────────────────────┘ └───────────────────────────┘
          “kutipan acak”, Penulis                     (12 kol, tanpa bingkai)
┌ Baru ditambahkan (6 kol) ──┐ ┌ Baru dibuka (6 kol) ───────────────┐
└────────────────────────────┘ └────────────────────────────────────┘
┌ Pomodoro (12 kol) ──────────────────────────────────────────────────┐
```

Jarak antar baris 32px.

**C. Komponen**

| Komponen                | Isi dan hierarki                                                                                            | Ukuran, variasi, interaksi                                                                                                            |
| ----------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Panel Jadwal hari ini   | Judul h3; baris: jam `08.00–09.40` (mono, kolom 104px), nama (500), lokasi (small), chip kategori           | Acara berlangsung: garis kiri 2px primary + teks "Sedang berlangsung". Selesai: teks tertiary. Klik baris membuka detail acara (§6.6) |
| Panel Deadline terdekat | Maks 5 belum selesai, urut tenggat (terlambat di atas): checkbox, nama, tenggat mono, prioritas, sisa waktu | Centang menandai selesai dengan toast "Urungkan". Klik nama membuka form edit                                                         |
| Ubin mata kuliah        | Kode (mono caption), nama (h3, 2 baris), "3 SKS", pita pertemuan mini (kotak 8px)                           | Min 200×120; selected: border 2px primary                                                                                             |
| Drawer ringkasan        | Lihat §7 "CourseQuickPanel"                                                                                 | 360px                                                                                                                                 |
| Minggu ini              | 7 kolom Senin–Minggu: nama hari, tanggal mono, "2 acara", "1 tenggat"                                       | Hari ini: `bg-selected` + teks "Hari ini". Klik menuju `/schedule`                                                                    |
| Catatan terbaru         | Tanggal mono, 4 baris awal catatan                                                                          | Klik menuju catatan di `/profile`. Tidak bergantung semester                                                                          |
| Kutipan                 | `type-quote`, penulis `small` secondary bila ada                                                            | Tanpa bingkai, rata tengah, maks 640px, `lang="en"`. Berganti tiap halaman dibuka; tidak diterjemahkan                                |
| Daftar file terbaru ×2  | Maks 5: ikon jenis, judul, **nama mata kuliah**, tanggal                                                    | Klik membuka tab baru dan mencatat waktu dibuka                                                                                       |
| Pomodoro                | §7 "PomodoroCard"                                                                                           | Paling bawah                                                                                                                          |

Ubin "streak kehadiran" tidak disertakan: "Minggu ini" sudah memenuhi "item lain yang berguna" tanpa menambah angka yang menekan.

**D. Interaksi**

| Aksi                  | Hasil                                                                                                           |
| --------------------- | --------------------------------------------------------------------------------------------------------------- |
| Klik ubin mata kuliah | Drawer ringkasan terbuka: kehadiran, progres ringkasan, kelas berikutnya, jumlah tautan                         |
| Pintasan di drawer    | Kehadiran `/attendance#course-<id>`, File `/files/<id>`, Jadwal `/schedule?course=<id>`, Detail `/courses/<id>` |
| Centang deadline      | Baris memudar lalu keluar daftar; toast 6 detik dengan "Urungkan"                                               |
| Buka tautan           | Tab baru; daftar "Baru dibuka" diperbarui pada kunjungan berikutnya                                             |

**Keadaan.** Tiap panel memiliki skeleton dan empty state sendiri: "Tidak ada jadwal hari ini" [Tambah kegiatan]; "Tidak ada deadline yang menunggu" [Tambah deadline]; "Belum ada mata kuliah" [Tambah mata kuliah]; "Belum ada catatan" [Tulis catatan]; "Belum ada tautan" / "Belum ada tautan yang dibuka". Kutipan memuat terpisah dan tidak boleh menahan halaman; bila API gagal pakai daftar bawaan tanpa pesan error.

**E. Responsif.** ≥1024 seperti di atas. 768–1023: semua panel selebar penuh, kecuali dua daftar file yang berdampingan (4 + 4 dari 8 kolom). Mobile: urutan Jadwal → Deadline → Mata kuliah (2 kolom) → Minggu ini (7 kolom ringkas: huruf hari, tanggal, titik) → Catatan → Kutipan → Baru ditambahkan → Baru dibuka → Pomodoro.

**F. Prioritas.** 1) Jadwal hari ini, 2) deadline terlambat atau dekat (warna semantik), 3) mata kuliah, 4) sisanya lebih tenang.

---

## 6.6 Jadwal

**A. Overview.** Mengelola kegiatan berbasis waktu, termasuk berulang mingguan. Konteks: mengecek "apa yang harus dilakukan jam sekian" dan menyusun jadwal awal semester. Fitur: bulan/minggu, daftar lalu/mendatang, CRUD, pengulangan, filter mata kuliah, impor `.ics`, kotak presensi.

**B. Layout (lebar 1280px)**

```
Jadwal                                   [Impor .ics] [+ Tambah kegiatan]
[Bulan|Minggu]  ‹ Desember 2026 ›  [Hari ini]      (Mata kuliah: Basis Data ×)
┌ Kalender (2/3, diam) ─────────────┐ ┌ Daftar (1/3) ────────────────┐
│ Sen Sel Rab Kam Jum Sab Min       │ │ [‹ Sudah lewat | Akan datang ›]
│                                   │ │ Selasa, 22 Desember   ↕ scroll│
│                                   │ │  08.00 Basis Data            │
└───────────────────────────────────┘ └──────────────────────────────┘
```

Tinggi area = `100dvh` − header − judul/toolbar (minimum 480px). Hanya daftar yang scroll. Saat kartu Nao terbuka, area scroll daftar diberi padding bawah 208px agar baris terakhir bisa digulir ke atas kartu.

**C. Komponen**

| Komponen               | Isi                                                                                                       | Ukuran, variasi, interaksi                                                                      |
| ---------------------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Segmented Bulan/Minggu | 2 opsi                                                                                                    | 32px; pilihan diingat                                                                           |
| Navigasi periode       | ‹, label periode (mono), ›, "Hari ini"                                                                    | Tombol 32px dengan label aria                                                                   |
| Kalender bulan         | Minggu mulai Senin; sel: tanggal mono, chip "08.00 Nama"                                                  | Chip 20px, maks 3 (2 di <1200) lalu "+2 lagi". Hari ini: tanggal dalam lingkaran primary        |
| Kalender minggu        | Kolom hari, sumbu jam 06.00–22.00, meluas bila ada acara di luar rentang                                  | Tinggi jam menyesuaikan, min 32px; bila tidak muat, hanya grid jam yang scroll                  |
| Sakelar lalu/mendatang | "‹ Sudah lewat" dan "Akan datang ›"                                                                       | Default Akan datang. Mencakup periode yang sedang tampil **[Asumsi]**                           |
| Daftar acara           | **Satu tanggal per grup**; baris: rentang jam mono, nama, lokasi, chip kategori, ikon ulang, ikon centang | Baris min 56px                                                                                  |
| Chip filter            | "Mata kuliah: …" + ×                                                                                      | Hanya bila `?course=` valid; id tak dikenal diabaikan                                           |
| Popup detail acara     | Nama (h3), tanggal, jam, lokasi, kategori, mata kuliah, pengulangan, catatan                              | 400px. Tombol: **Edit**, **Kehadiran** (hanya kategori Kelas yang punya mata kuliah), **Tutup** |

**Form kegiatan (dialog 480px)**

| Field          | Aturan                                                           |
| -------------- | ---------------------------------------------------------------- |
| Nama kegiatan  | Wajib                                                            |
| Kategori       | Select; default Kelas                                            |
| Mata kuliah    | Opsional; hanya mata kuliah semester aktif                       |
| Tanggal        | Wajib                                                            |
| Mulai, Selesai | Wajib; selesai harus setelah mulai (tidak melewati tengah malam) |
| Lokasi         | Opsional                                                         |
| Ulangi         | Tidak / Setiap minggu; bila mingguan muncul "Berakhir pada"      |
| Catatan        | Textarea opsional                                                |

**Kotak presensi.** Saat **Kehadiran** ditekan, detail bergeser ke kiri dan kotak muncul di sampingnya (dialog melebar ke 760px, dua panel 360 + 400). Pola yang sama untuk **Edit** (panel kanan berisi form kegiatan).

| Elemen          | Aturan                                                                                                                     |
| --------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Judul           | "Kehadiran — Basis Data" + tanggal kejadian                                                                                |
| Nomor pertemuan | Select angka, pita pertemuan sebagai petunjuk; default pertemuan berikutnya yang belum dicatat (`defaultMeetingId`)                |
| Status          | Segmented "Hadir" / "Tidak hadir"; tanpa default                                                                           |
| Tautan opsional | Accordion "Tambah tautan pertemuan": Materi, Tugas, Ringkasan (judul dan URL diisi pengguna, maksimal `PRESENCE_MAX_FILES`; tanpa judul default, keputusan pemilik v1.4) |
| Aksi            | "Batal", "Simpan kehadiran"; "Hapus centang" bila sudah dicentang                                                          |

Simpan mencatat kehadiran, menambah tautan bila diisi, dan mencentang **kejadian** tersebut dalam satu transaksi. Kelas yang belum mulai: tombol Kehadiran nonaktif dengan teks "Bisa dicatat setelah kelas dimulai". Kelas lampau bisa dicatat dan diubah. "Hapus centang" tidak menghapus kehadiran atau tautan; katakan itu di dialog konfirmasi. Deadline tidak pernah dibuat dari sini.

**Impor `.ics` (dialog 640px, 2 langkah)**

1. **Pilih file:** area drop + "Pilih file". Teks bantu: "File .ics, maksimal 1 MB dan 500 acara. Isi file hanya dibaca."
2. **Pratinjau:** tabel berisi checkbox, judul, tanggal, jam, ulang, select kategori, select mata kuliah. Bagian terlipat "Dilewati (3)" berisi judul dan alasan: seharian penuh, melewati tengah malam, aturan ulang tidak didukung, pengecualian satu hari. Footer: "Kembali", "Simpan 12 kegiatan".

**D. Interaksi**

| Aksi                                                          | Hasil                                                                                                               |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Klik sel kosong                                               | Form baru dengan tanggal terisi                                                                                     |
| Klik "+2 lagi"                                                | Popover daftar acara hari itu                                                                                       |
| Klik acara (kalender, daftar, dashboard)                      | Popup detail                                                                                                        |
| Simpan form                                                   | Tombol loading sampai data baru tampil; dialog tutup; toast "Kegiatan disimpan"                                     |
| Edit kegiatan berulang                                        | Berlaku ke seluruh seri; tulis "Perubahan berlaku untuk semua pengulangan" **[Asumsi]**                             |
| Hapus                                                         | Tautan "Hapus kegiatan" di form edit → konfirmasi; menyebut bahwa centang ikut terhapus, kehadiran dan tautan tetap |
| Ubah kategori, mata kuliah, atau tanggal acara yang dicentang | Peringatan inline: centang yang tidak lagi cocok akan dihapus                                                       |

**Keadaan.** Skeleton kalender dan 5 baris daftar. Kosong: "Belum ada kegiatan di periode ini" [Tambah kegiatan] [Impor .ics]. Filter tanpa hasil: "Tidak ada kegiatan untuk Basis Data" [Hapus filter]. Error impor: tipe salah, terlalu besar, lebih dari 500, tidak ada acara yang didukung.

**E. Responsif.** 1024–1199 tetap 2:1. 768–1023: kalender di atas (lengket), daftar di bawah. Mobile: kalender bulan ringkas (sel 40px, titik kategori), tetap menempel di atas, bisa diciutkan ke satu minggu; hanya daftar yang bergerak. Tampilan minggu menjadi strip 7 hari. Panel detail dan presensi bergantian penuh dengan tombol "‹ Detail". Pada tinggi layar <600px atau zoom besar, kalender tidak lagi lengket agar konten tetap terjangkau.

**F. Prioritas.** Kalender → daftar mendatang → "Tambah kegiatan".

---

## 6.7 Deadline

**A. Overview.** Mengelola kewajiban bertenggat dan memberi saran urutan pengerjaan. Konteks: "apa yang harus selesai dan kapan". Fitur: CRUD, selesai/belum, prioritas, catatan, saran.

**B. Layout (1280px).** Judul + "Tambah deadline" → dua kolom: daftar berkelompok (2/3) | panel **Saran pengerjaan** (1/3, **kolom kanan**, lengket di bawah header).

**C. Komponen**

| Komponen       | Isi                                                                                                                              | Ukuran, variasi, interaksi                                                                        |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Grup           | **Terlambat, Hari ini, Mendatang, Selesai** + jumlah                                                                             | Bisa diciutkan; Selesai tertutup secara default; grup kosong disembunyikan                        |
| Baris deadline | Checkbox; nama (500); tanggal-jam mono; badge prioritas; sisa waktu; ikon catatan; `⋯`                                           | Min 56px. Terlambat: sisa waktu danger + ikon. Selesai: nama tercoret, secondary                  |
| Panel saran    | "Urutan untuk hari ini": daftar bernomor 3 item, tiap item nama + alasan                                                         | Alasan: "Terlambat 3 hari", "Prioritas tinggi, tenggat 2 hari lagi". Skor angka tidak ditampilkan |
| Form deadline  | Nama, Tanggal, Waktu (opsional; kosong berarti akhir hari 23.59, tampilkan "Tanpa jam"), Prioritas (segmented; default Sedang), Catatan (opsional) | Dialog 480px                                                                                      |

Tidak ada field mata kuliah atau tautan file.

**Aturan saran** (`FEATURES.md` §16.3): skor = bobot prioritas (Tinggi 3, Sedang 2, Rendah 1) × bobot urgensi (terlambat 5, ≤24 jam 4, ≤3 hari 3, ≤7 hari 2, lebih lama 1). Seri diputuskan oleh tenggat lebih awal. Hanya membaca deadline.

**D. Interaksi**

| Aksi                       | Hasil                                                                        |
| -------------------------- | ---------------------------------------------------------------------------- |
| Centang                    | Pindah ke Selesai; saran dihitung ulang; toast "Ditandai selesai" [Urungkan] |
| Hapus centang              | Kembali ke grup sesuai tenggat                                               |
| Klik baris atau item saran | Form edit                                                                    |
| `⋯` → Hapus                | Konfirmasi: "Hapus 'Laporan praktikum'? Tindakan ini tidak bisa dibatalkan." |
| Simpan                     | Dialog menunggu data baru, lalu toast                                        |

**Keadaan.** Skeleton 6 baris. Kosong: "Belum ada deadline. Catat tugas atau kewajiban pertamamu." [Tambah deadline]. Semua selesai: "Semua sudah selesai" di daftar, panel saran "Tidak ada yang perlu dikejar hari ini".

**E. Responsif.** <1024: panel saran pindah ke **atas** daftar, ringkas (hanya item 1) dengan "Lihat 2 lainnya". Mobile: baris dua tingkat (nama; tanggal + prioritas + sisa waktu); target checkbox 44px; form sebagai bottom sheet.

**F. Prioritas.** Grup Terlambat dan Hari ini → saran nomor 1 → "Tambah deadline".

---

## 6.8 File (folder)

**A. Overview.** Indeks tautan eksternal, satu folder per mata kuliah. Konteks: "di mana materi mata kuliah X". Halaman ini **tidak pernah** menampilkan tautan semua mata kuliah tercampur.

**B. Layout.** Judul "File" + deskripsi "Tautan materi, tugas, dan ringkasan per mata kuliah." + "Tambah tautan" → grid folder.

**C. Komponen**

| Komponen      | Isi                                                              | Ukuran dan interaksi                    |
| ------------- | ---------------------------------------------------------------- | --------------------------------------- |
| Ubin folder   | Ikon folder 32px primary, nama (2 baris), kode mono, "12 tautan" | Min 200×128; seluruh ubin adalah tautan |
| Tambah tautan | Dialog §6.9 dengan select Mata kuliah di atas                    | Primary                                 |

**D. Interaksi.** Klik folder → `/files/[courseId]`. Folder tanpa tautan tetap tampil dengan "Kosong".

**Keadaan.** Skeleton 6 ubin; tanpa mata kuliah: "Folder muncul setelah kamu menambahkan mata kuliah." [Tambah mata kuliah].

**E. Responsif.** 2 kolom di mobile; 1 kolom <360px. **F.** Nama mata kuliah → jumlah tautan.

## 6.9 Folder mata kuliah

**A. Overview.** Tautan milik satu mata kuliah; disaring menurut jenis.

**B. Layout.** Breadcrumb "File / Basis Data" → judul + "Tambah tautan" → tab pil **Semua, Materi, Ringkasan, Tugas** (dengan jumlah) → tabel.

**C. Komponen**

| Komponen     | Isi                                                                                                        | Catatan                                                                       |
| ------------ | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Tabel tautan | Judul (500) + domain (caption), Jenis (badge), Pertemuan (mono, "—" bila kosong), Ditambahkan (mono), aksi | Baris 48px. Aksi selalu terlihat: ikon "Buka di tab baru" + `⋯` (Edit, Hapus) |
| Baris tambah | "+ Tambah tautan" di bawah tabel                                                                           | Pola R1                                                                       |
| Form tautan  | Judul, URL, Jenis (segmented) wajib; Pertemuan (angka) opsional                                            | Dialog 480px; label URL "Tautan Google Drive"                                 |

**D. Interaksi.** Klik judul → tab baru (`rel="noopener noreferrer"`), dicatat sebagai terakhir dibuka tanpa menunggu. URL tidak valid → "Masukkan tautan lengkap yang diawali https://". Hapus → konfirmasi "Hanya tautan di aplikasi yang dihapus. File di Google Drive tidak berubah." Tab disimpan di state halaman.

**Keadaan.** Kosong: "Folder ini masih kosong" [Tambah tautan]. Filter kosong: "Belum ada ringkasan di folder ini". ID mata kuliah dari semester lain → 404.

**E. Responsif.** 768–1023: sembunyikan kolom Ditambahkan. Mobile: daftar dua baris (judul; badge + pertemuan), tab bisa digeser horizontal di dalam kontainernya.

**F.** Judul tautan → jenis → metadata.

## 6.10 Kehadiran

**A. Overview.** Mencatat dan meninjau kehadiran per pertemuan bernomor. Konteks: setelah kelas, atau mengecek riwayat.

**B. Layout.** Judul "Kehadiran" + legenda (Hadir, Tidak hadir, Belum dicatat) → grid kartu mata kuliah, **dua per baris**, tinggi mengikuti isi.

**C. Komponen**

| Komponen        | Isi                                                                                                                                        | Ukuran dan interaksi                                      |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| Kartu kehadiran | Header: nama (h3), kode mono; ringkasan "12 dari 14 hadir (86%)"; pita pertemuan                                                           | `id="course-<id>"`, padding 16; tinggi tidak dipaksa sama |
| Kotak pertemuan | Nomor `01` (mono). Hadir: isi success-soft, border success, ikon centang. Tidak hadir: danger-soft, ikon silang. Belum: border putus-putus | 36×36 (44×44 sentuh), gap 8, membungkus ke bawah          |
| Popover catat   | "Pertemuan 7" + segmented Hadir / Tidak hadir                                                                                              | 220px; tersimpan saat dipilih                             |

Persentase hanya dari pertemuan yang sudah dicatat. Belum ada catatan: "Belum ada data", bukan 0%. Cara pertemuan dibuat mengikuti model yang ada **[Asumsi; lihat Q-05]**.

**D. Interaksi.** Klik kotak → popover → pilih → kotak menampilkan spinner → diperbarui; toast "Pertemuan 7: Hadir". Mengubah status langsung tanpa konfirmasi (bisa dibalik). Datang dari `#course-<id>`: scroll ke kartu dan sorot border primary 1,5 detik. Keyboard: panah berpindah antar kotak, Enter membuka popover. Tidak ada status sakit atau izin.

**Keadaan.** Skeleton 4 kartu; tanpa mata kuliah: empty state dengan [Tambah mata kuliah]; gagal simpan: kotak kembali ke status semula + toast error.

**E. Responsif.** <1024: satu kartu per baris. **F.** Pita pertemuan → ringkasan → legenda.

## 6.11 Mata kuliah

**A. Overview.** Mengelola mata kuliah semester aktif, tampilan daftar atau kartu seperti Google Drive.

**B. Layout.** Judul + "Tambah mata kuliah" → toolbar: total "6 mata kuliah, 20 SKS" kiri, toggle Daftar/Kartu kanan → isi.

**C. Komponen**

| Komponen        | Isi                                                      | Catatan                      |
| --------------- | -------------------------------------------------------- | ---------------------------- |
| Toggle tampilan | Ikon daftar/kisi dengan label aria                       | Pilihan diingat              |
| Tabel (daftar)  | Nama, Kode, SKS, Kehadiran, Ringkasan, `⋯` (Edit, Hapus) | Baris 48px                   |
| Kartu persegi   | Kode, nama, SKS, pita mini                               | `aspect-ratio: 1`, min 200px |
| Form            | Nama, Kode, SKS (0–24), semua wajib          | Dialog 400px                 |

**D. Interaksi.** Kartu → drawer ringkasan (sama dengan Dashboard). Baris daftar → detail. Hapus → dialog destruktif yang menyebut data terkait yang ikut terhapus (ambil dari aturan database, lihat Q-09).

**Keadaan.** Kosong: "Belum ada mata kuliah di semester ini" [Tambah mata kuliah].

**E.** Mobile: daftar dua baris; kartu 2 kolom. **F.** Nama → kehadiran/ringkasan.

## 6.12 Detail mata kuliah

**A. Overview.** Seluruh konteks satu mata kuliah tanpa menggabungkan sistem: hanya membaca dan menautkan.

**B. Layout.** Breadcrumb → nama (h1), "IF301, 3 SKS" (mono), [Edit] `⋯` → baris 4 ubin ringkasan → pintasan (Kehadiran, File, Jadwal) → tabel "Pertemuan".

**C. Komponen**

| Komponen                 | Isi                                                                                                       |
| ------------------------ | --------------------------------------------------------------------------------------------------------- |
| Ubin ringkasan (pola R3) | Ikon dalam kotak 48px + label + nilai: Kehadiran, Ringkasan ("4 dari 5 materi"), Kelas berikutnya, Tautan |
| Tabel pertemuan          | No (mono), Kehadiran (badge), Materi, Ringkasan, Tugas (ikon tautan atau "—")                             |

Rumus progres ringkasan mengikuti logika yang sudah ada (`src/lib/courses/`).

**D. Interaksi.** Klik status → popover catat. Klik ikon tautan → buka; lebih dari satu → menu. Edit → dialog 6.11.

**Keadaan.** "Belum ada pertemuan yang dicatat"; "Tidak ada jadwal berikutnya"; 404 untuk ID tak dikenal.

**E.** Ubin 4 → 2×2 di mobile; tabel menjadi daftar per pertemuan. **F.** Nama → ubin → tabel.

## 6.13 Statistik

**A. Overview.** Ringkasan semester aktif dari data nyata. Konteks: evaluasi berkala.

**B. Layout.** Judul "Statistik" + "Semester 5" → enam section berurutan.

**C. Komponen**

| Section                 | Visual                                                                        |
| ----------------------- | ----------------------------------------------------------------------------- |
| Ringkasan akademik      | 4 ubin: mata kuliah, SKS, pertemuan tercatat, deadline selesai                |
| Dokumentasi mata kuliah | Tabel per mata kuliah: bar cakupan Materi, Ringkasan, Tugas dengan teks "4/5" |
| Kehadiran               | Bar horizontal per mata kuliah: porsi hadir dan tidak hadir + persen          |
| Deadline                | Selesai, belum, terlambat; rincian per prioritas                              |
| Aktivitas akademik      | Bar kolom kegiatan per minggu **[Asumsi; ikuti `src/lib/statistics/`]**       |
| Sorotan                 | Maksimal 3 kalimat fakta, mis. "Kehadiran tertinggi: Basis Data"              |

Grafik dibuat sendiri (CSS/SVG), tanpa library. Tiap grafik punya angka tertulis atau tabel setara. Tidak hadir memakai pola garis selain warna. Data kosong: "Belum ada data". Pertemuan yang belum berlangsung tidak dihitung sebagai absen.

**D. Interaksi.** Nama mata kuliah → detail. Hover/fokus bar → tooltip angka. Halaman hanya baca.

**Keadaan.** Skeleton per section; semester baru: satu empty state "Statistik muncul setelah ada data kehadiran, file, atau deadline."

**E.** Mobile: ubin 2×2; baris tabel menjadi kartu dengan tiga bar bertumpuk; grafik mingguan menampilkan 8 minggu terakhir dengan tombol lihat semua. **F.** Ringkasan → kehadiran → sisanya.

## 6.14 Profil

**A. Overview.** Identitas pengguna, catatan waktu, dan fitur tambahan. Tidak bergantung semester.

**B. Layout (720px).** Header profil (foto 96px, nama `display`, email, bio) → "Edit profil" → **Fitur lain** (Pomodoro) di bawah bio → **Catatan waktu** (kartu dinding + daftar).

**C. Komponen**

| Komponen       | Isi                                                   | Ukuran dan interaksi                                                              |
| -------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------- |
| Editor foto    | Pratinjau bulat, "Ganti foto", "Hapus foto"           | Browser mengecilkan ke 384×384, maks 300 KB, JPG/PNG/WebP; tanpa foto: huruf awal |
| Form profil    | Nama, Bio, field lain yang sudah ada                  | Email hanya baca; tanpa username; "Simpan profil"                                 |
| PomodoroCard   | §7                                                    | Status sama dengan Dashboard                                                      |
| Form catatan   | Tanggal (default hari ini), teks                      | Batas karakter mengikuti validasi yang ada                                        |
| Daftar catatan | Tanggal mono, isi, Edit, Hapus                        | Terbaru di atas                                                                   |
| Kartu dinding  | Pratinjau mini bermotif grid + "Buka dinding catatan" | Membuka §6.21                                                                     |

**D. Interaksi.** Foto tidak valid → error spesifik (tipe atau ukuran). Hapus foto → konfirmasi. Simpan → toast "Profil disimpan". Hapus catatan → konfirmasi.

**Keadaan.** "Belum ada catatan. Tulis cerita singkat tentang hari ini." Upload: spinner di atas foto.

**E.** Mobile: header rata tengah, kontrol lebar penuh. **F.** Identitas → edit → catatan.

## 6.15 Pengaturan

**A. Overview.** Preferensi dan pengelolaan akun.

**B. Layout (720px, pola baris R2).** Judul + deskripsi → section berdivider. Tiap baris: label (500) + penjelasan (secondary) kiri, kontrol kanan; padding vertikal 16.

| Section        | Baris      | Kontrol                                                                                                                                                           |
| -------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tampilan       | Tema       | Select: Sistem, Terang, Gelap                                                                                                                                     |
| Tampilan       | Bahasa     | Select: English, Bahasa Indonesia                                                                                                                                 |
| Nao            | Obrolan AI | Toggle, default **mati**. Teks: "Saat aktif, pertanyaanmu dan ringkasan data akademikmu dikirim ke Google Gemini untuk dijawab. Maksimal 10 pertanyaan per hari." |
| Akun           | Email      | Teks                                                                                                                                                              |
| Akun           | Google     | "Hubungkan Google" atau "Terhubung"                                                                                                                               |
| Zona berbahaya | Reset akun | Tombol destruktif outline                                                                                                                                         |
| Zona berbahaya | Hapus akun | Tombol destruktif solid                                                                                                                                           |

Penutup: "made by Nnaory, 2026".

**C. Dialog destruktif**

| Dialog     | Isi                                                                                                             | Konfirmasi                             |
| ---------- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| Reset akun | "Semua semester beserta isinya, catatan, profil, dan foto akan dihapus. Akun (email dan cara masuk) tetap ada." | Email + kata sandi; "Reset semua data" |
| Hapus akun | "Akun dan seluruh data, termasuk foto, dihapus permanen. Tidak ada salinan."                                    | Email + kata sandi; "Hapus akun saya"  |

Akun khusus Google: email + masuk ulang dengan Google maksimal 10 menit sebelumnya; dialog menampilkan tombol "Masuk ulang dengan Google".

**D. Interaksi.** Tema dan bahasa berlaku seketika, toast "Tersimpan" (dalam bahasa baru). Toggle gagal → kembali ke posisi semula + toast error. Konfirmasi salah → error di dialog. Reset berhasil → keluar ke `/login`; setelah masuk lagi, ke semester baru.

**Keadaan.** Skeleton baris; tombol destruktif loading dan dialog tidak bisa ditutup selama proses.

**E.** Mobile: select pindah ke bawah teks; toggle tetap di kanan. **F.** Judul section; zona berbahaya paling bawah, border danger.

## 6.16 Offline

**A.** Ditampilkan service worker ketika halaman gagal dimuat. Data akademik tidak di-cache. **B/C.** Tengah layar: ikon, "Kamu sedang offline", "Sambungkan internet lalu coba lagi.", tombol "Coba lagi". Mandiri: CSS di dalam file, teks EN dan ID di dalam file, font sistem, tema tersimpan. **D.** Tombol memuat ulang. **E.** Satu kolom. **F.** Judul → tombol.

Saat token warna berubah, perbarui juga file ini, naikkan `CACHE_VERSION`, dan sesuaikan warna manifest serta ikon PWA.

## 6.17 Tidak ditemukan dan error

**A.** 404 (ID dari semester lain atau rute salah) dan error tak terduga. **B/C.** Di dalam shell workspace bila sudah masuk: ikon 40px, judul "Halaman tidak ditemukan" atau "Ada yang tidak beres", satu kalimat, tombol "Ke Dashboard" atau "Coba lagi". **D.** "Coba lagi" merender ulang. Jangan tampilkan stack trace. **E.** Sama di semua ukuran. **F.** Judul → tombol.

---

## 6.18 Popup kotak pesan

**A.** Pesan satu arah dari pengembang (yang baru, pemeliharaan, kabar lain). Bukan halaman dan bukan item menu.

**B/C.** Tombol amplop di header dengan badge hitungan (mono, "99+" maksimum). Popover 360×maks 480: judul "Kotak pesan" → daftar: label jenis, tanggal, teks, tombol hapus. Belum dibaca: titik primary + teks 500. Tanpa gambar, banner, atau kolom balasan.

**D.** Ketuk pesan → ditandai dibaca **[Asumsi]**. Hapus → "Hapus pesan ini? Pesan tidak bisa dikembalikan." Kosong: "Belum ada pesan." Error: "Pesan gagal dimuat." [Coba lagi].

**E.** Mobile: bottom sheet. **F.** Belum dibaca di atas penanda visual.

## 6.19 Kartu sapaan Nao

**A.** Sapaan, peringatan deadline, dan pintu ke obrolan. Ada di semua halaman workspace. Menggantikan kartu ekspresi v1.0.

**B.** Tetap di kanan bawah (24px). Kartu 304×120, `radius-lg`, `shadow-pop`. Karakter 168×168 berdiri di garis bawah kartu pada sisi kiri, melewati tepi atas 48px. Area teks 152px di kanan: sapaan (maks 3 baris), tombol kecil "Tanya Nao", tombol minimalkan 28px di pojok.

**C. Level** (dari deadline belum selesai yang paling mendesak)

| Level    | Syarat          | Kartu                        | Emosi            | Label + ikon                 |
| -------- | --------------- | ---------------------------- | ---------------- | ---------------------------- |
| Normal   | Selain di bawah | surface                      | idle dan lainnya | —                            |
| Due soon | < 3 jam         | warning-soft, border warning | worried          | "Segera" + jam               |
| Urgent   | < 1 jam         | danger-solid, teks putih     | angry            | "Mendesak" + segitiga        |
| Overdue  | Lewat ≤ 3 jam   | danger-solid, teks putih     | angry            | "Terlambat" + lingkaran seru |

Teks mengikuti level dan menyebut nama deadline. Versi minimal: pil 48px berisi avatar 32px + "Nao" atau label level; warnanya sama dengan level.

**D.** Klik karakter → ganti emosi dan kalimat. "Minimalkan" → pil; status diingat di perangkat. Klik pil → buka. "Tanya Nao" → §6.20. Pengumuman pembaca layar hanya saat level berubah (`role="status"`).

**Keadaan.** Gambar dimuat lebih dulu; bila gagal, kartu tetap berfungsi dengan teks. Animasi berhenti saat tab tersembunyi.

**E.** Pada tinggi layar <600px, mulai dalam keadaan diminimalkan. Mobile: di atas bottom nav, kanan 12px; default diminimalkan (bisa dibuka lagi; pilihan tersimpan), namun level Urgent/Overdue ditampilkan jelas pada pil. **F.** Pada level normal kartu harus tenang; hanya level mendesak yang boleh mendominasi.

## 6.20 Obrolan AI

**A.** Nao menjawab pertanyaan tentang data pengguna di aplikasi. Hanya baca, menolak topik lain, 10 pertanyaan per hari, mati sampai diaktifkan.

**B.** Panel 400×600: header (avatar, "Nao", "Sisa 7 dari 10 hari ini", tutup) → area pesan → composer.

**C.** Pesan pembuka perkenalan Nao; 3 contoh pertanyaan sebagai chip ("Apa jadwalku besok?"); bubble pengguna `primary-soft` kanan; bubble Nao `bg-subtle` kiri; textarea 1–4 baris; tombol "Kirim".

**D.** Enter mengirim, Shift+Enter baris baru. Jawaban mengalir (streaming); indikator "Nao sedang berpikir…" dengan emosi thinking; kirim nonaktif. Pembaca layar mengumumkan jawaban setelah selesai, bukan per potongan. Esc menutup dan fokus kembali ke pemicu.

| Keadaan          | Tampilan                                                               |
| ---------------- | ---------------------------------------------------------------------- |
| Belum diaktifkan | Penjelasan + "Aktifkan di Pengaturan"                                  |
| Kuota habis      | Composer nonaktif: "Pertanyaan hari ini sudah habis. Coba lagi besok." |
| Gagal            | "Nao belum bisa menjawab." [Coba lagi]; teks pertanyaan tidak hilang   |
| Tidak tersedia   | "Obrolan sedang tidak tersedia."                                       |
| Sesi habis (401) | "Sesimu berakhir." [Masuk lagi]                                        |

Riwayat hanya selama tab terbuka (`sessionStorage`, maksimal 40 giliran); tidak disimpan di server.

**E.** Mobile: layar penuh, composer menempel di atas keyboard. **F.** Jawaban terbaru → composer → sisa kuota.

## 6.21 Dinding catatan

**A.** Menata catatan waktu secara bebas di papan.

**B.** Dialog hampir penuh (margin 24): header (judul, "Catatan baru", tutup) → papan bermotif grid 32px → **folder** 72px di kanan bawah.

**C.** Semua catatan 160×160, `bg-surface`, border, `radius-md`: tanggal mono + beberapa baris awal + `⋯`. Boleh ditumpuk; yang terakhir disentuh di atas. Folder menampilkan jumlah; manajernya berupa panel daftar dengan "Kembalikan ke papan", "Edit", "Hapus".

**D.** Seret untuk memindah; posisi disimpan saat dilepas. Seret ke folder (folder menyorot) → disimpan, tidak digambar. **Alternatif tanpa seret (wajib):** menu `⋯` berisi "Simpan ke folder", "Edit", "Hapus", "Pindahkan"; dengan keyboard panah menggeser 8px (Shift 32px), Enter membuka, Esc batal. Gagal simpan posisi → catatan kembali + toast.

**Keadaan.** Kosong: "Papanmu masih kosong" [Catatan baru]. Folder kosong: "Folder kosong".

**E.** Mobile: layar penuh, papan bisa digeser dua arah; seret catatan dimulai dari pegangan agar tidak bentrok dengan scroll. **F.** Catatan → folder → aksi header.

---

# 7. Reusable Component Specification

Komponen bersama ditempatkan di `src/components/ui/` dan `src/components/shell/`.

## 7.1 Button

| Variant          | Tampilan                             | Pakai untuk                        |
| ---------------- | ------------------------------------ | ---------------------------------- |
| `primary`        | Latar primary, teks putih            | Satu aksi utama per area           |
| `secondary`      | surface, border-strong, teks primary | Aksi pendamping                    |
| `soft`           | primary-soft (pola R4)               | Aksi di empty state dan onboarding |
| `ghost`          | Transparan, teks secondary           | Toolbar, "+ Tambah …"              |
| `danger`         | danger-solid                         | Konfirmasi destruktif              |
| `danger-outline` | Border dan teks danger               | Pemicu destruktif                  |

Ukuran: `sm` 32px (padding 12), `md` 36px (16), `lg` 44px (20). Radius 6, ikon 16/20 di kiri, gap 8. Ikon-saja berbentuk persegi. Loading: spinner 16px + label proses ("Menyimpan…"), lebar tetap, `aria-busy`, klik ganda diabaikan. Mobile: tinggi minimum 44px.

## 7.2 Field (Input, Textarea, Select, Date, Time, File)

- Struktur: label (`type-label`) → 6px → kontrol → 6px → teks bantu atau error.
- Kontrol 36px (mobile 44px), padding 12, border 1px `border-strong`, radius 6, latar surface.
- Textarea min 80px, bisa diperbesar vertikal. Select, date, dan time memakai kontrol native.
- Label field opsional diberi "(opsional)"; field tanpa penanda berarti wajib.
- State: hover (border primary), focus (ring 2px), error (border danger + ikon + teks, `aria-invalid`, `aria-describedby`), disabled.
- Placeholder hanya contoh, bukan pengganti label.

## 7.3 Checkbox, Toggle, Segmented, Tabs

| Komponen     | Spesifikasi                                                                                          | Pakai untuk                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Checkbox     | 20px, radius 4, centang putih di primary; target 44px                                                | Status deadline, pilihan impor                                   |
| Toggle       | 36×20, knob 16; mati `border-strong`, hidup primary                                                  | Preferensi yang langsung berlaku                                 |
| Segmented    | Tinggi 32 (44 sentuh), wadah `bg-subtle`, pilihan aktif surface + border + 500; semantik radio group | Bulan/Minggu, Hadir/Tidak, Prioritas, lalu/mendatang, mode timer |
| Tab pil (R1) | Tinggi 32, radius full, aktif `bg-selected`                                                          | Filter jenis file                                                |

Radio tunggal tidak diperlukan; segmented menggantikannya.

## 7.4 Panel, Card, Tile, ListRow

- **Panel:** border 1px, radius 8, padding 20 (mobile 16), header h3 + aksi kanan. Tanpa bayangan.
- **Tile** (folder, mata kuliah, statistik): seluruh area dapat diklik, hover border primary; tidak melompat atau membesar.
- **ListRow:** min 48px, divider 1px, hover `bg-hover`. Aksi tidak boleh hanya muncul saat hover.
- **CourseQuickPanel:** drawer 360px: kode, nama, SKS → 4 baris angka (Kehadiran, Ringkasan, Kelas berikutnya, Tautan) → pita pertemuan → 4 tombol pintasan. Dipakai Dashboard dan Mata kuliah.
- **PomodoroCard:** segmented Fokus / Istirahat pendek / Istirahat panjang; waktu `type-timer`; "Mulai"/"Jeda", "Atur ulang"; pengaturan durasi dilipat (default 25/5/15 **[Asumsi]**). Selesai: teks "Waktu fokus selesai" diumumkan sekali; tanpa suara otomatis. Status di browser, sinkron antar tab.
- **MeetingStrip:** ukuran `mini` 8px (tanpa nomor, disertai teks ringkas) dan `full` 36px (§6.10).

## 7.5 Table

Header `type-label` secondary dengan latar `bg-subtle`, baris 48px, divider horizontal saja, angka rata kanan, mono untuk tanggal dan kode. Di <768px menjadi ListRow dua baris. Tanpa pagination: data satu semester kecil; grup yang bisa diciutkan sudah cukup.

## 7.6 Badge dan Chip

Tinggi 20px, radius 4, padding 6, `type-caption` 500, latar soft + teks semantik + ikon 12px bila membawa status. Badge hitungan berbentuk bulat. Chip filter 28px dengan tombol ×.

## 7.7 Dialog, Drawer, Sheet, ConfirmDialog

- Dialog: lebar 400 / 480 / 640 / 760, radius 12, padding 24, header (judul h2 + ×), footer kanan: sekunder lalu utama.
- Focus trap, Esc menutup, fokus kembali ke pemicu, scroll latar terkunci.
- Form yang sudah diubah: klik scrim tidak menutup; × atau Esc memunculkan "Buang perubahan?".
- Drawer 360px dari kanan; bottom sheet di mobile dengan radius atas 12 dan tombol tutup (gestur bukan satu-satunya cara).
- ConfirmDialog: judul berupa pertanyaan yang menyebut objek; fokus awal pada "Batal"; tombol utama menyebut aksinya ("Hapus deadline").

## 7.8 Popover, Dropdown, Tooltip

Popover: surface, border, radius 8, `shadow-pop`, padding 8. Item menu 36px (mobile 44), item destruktif dipisah divider dan berwarna danger. Tooltip: latar `text-primary`, teks `bg-canvas`, caption, muncul setelah 400ms pada hover atau langsung pada fokus; tidak pernah berisi informasi satu-satunya.

## 7.9 Navigation item, Breadcrumb, SemesterSwitcher, HeaderClock, ProfileChip

Lihat §5. ProfileChip: foto 28px (atau huruf awal) + nama 1 baris; menu Profil, Pengaturan, Keluar.

## 7.10 Toast

360px, surface, border, `shadow-pop`, ikon semantik + satu kalimat + aksi opsional. Sukses 4 detik, dengan "Urungkan" 6 detik, error menetap sampai ditutup. Maksimum 3. Berhenti saat hover atau fokus. `role="status"` (error `role="alert"`).

## 7.11 Loading, Skeleton, EmptyState, ErrorBlock

- **Loader planet:** 64px, hanya untuk muat awal aplikasi dan perpindahan berat.
- **PageSkeleton:** bentuk mengikuti halaman, blok `bg-subtle`; dipakai per halaman.
- **Spinner:** 16px di tombol dan sel.
- **EmptyState:** ikon 40px tertiary → judul h3 → satu kalimat → tombol `soft`. Di panel padding 24, di halaman 48.
- **ErrorBlock:** ikon danger + pesan + "Coba lagi".

---

# 8. Interaction & State Specification

## 8.1 Interaction states

| Komponen          | Default | Hover  | Focus | Pressed | Selected        | Disabled            | Loading |
| ----------------- | ------- | ------ | ----- | ------- | --------------- | ------------------- | ------- |
| Button            | ✓       | ✓      | ring  | ✓       | —               | ✓                   | ✓       |
| Field             | ✓       | border | ring  | —       | —               | ✓                   | —       |
| Nav item          | ✓       | ✓      | ring  | ✓       | aktif           | —                   | —       |
| Row / Tile        | ✓       | ✓      | ring  | ✓       | tile            | —                   | —       |
| Kotak pertemuan   | ✓       | ✓      | ring  | ✓       | popover terbuka | belum boleh dicatat | ✓       |
| Toggle / Checkbox | ✓       | ✓      | ring  | —       | ✓               | ✓                   | ✓       |

Pressed: latar satu tingkat lebih gelap (terang) atau lebih terang (gelap) untuk netral; `color-primary-active` untuk primary. Tanpa efek membesar atau melompat.

## 8.2 Application states

| State                  | Yang dilihat                                                             | Yang bisa dilakukan             |
| ---------------------- | ------------------------------------------------------------------------ | ------------------------------- |
| Initial                | Shell + skeleton; jam menunggu klien                                     | Navigasi                        |
| Loading data           | Skeleton per halaman atau panel                                          | Panel lain tetap bisa dipakai   |
| Loading aksi           | Tombol atau sel berspinner; dialog tetap terbuka sampai data baru tampil | Menunggu; batal hanya bila aman |
| Empty (belum ada data) | EmptyState dengan ajakan                                                 | Membuat item pertama            |
| No result (filter)     | "Tidak ada …" + nama filter                                              | Hapus filter                    |
| Success                | Toast + data diperbarui                                                  | Urungkan bila tersedia          |
| Validation             | Error di bawah field + fokus ke yang pertama                             | Perbaiki; isian tidak hilang    |
| Error halaman          | ErrorBlock                                                               | Coba lagi                       |
| Error aksi             | Toast error, tampilan kembali ke nilai lama                              | Ulangi                          |
| Disabled               | Kontrol redup + alasan tertulis di dekatnya                              | —                               |
| Terbatas               | Kuota obrolan habis; obrolan mati; data semester lain = 404              | Tautan ke tindakan terkait      |
| Offline                | `offline.html`                                                           | Coba lagi                       |
| Sesi berakhir          | `/login?expired=1`                                                       | Masuk lagi                      |

Tidak ada optimistic update kecuali checkbox deadline dan sakelar tema; keduanya kembali ke nilai lama bila gagal.

## 8.3 Feedback & Confirmation

| Aksi                    | Feedback                                                    |
| ----------------------- | ----------------------------------------------------------- |
| Buat / ubah             | "Deadline disimpan", "Kegiatan disimpan", "Tautan disimpan" |
| Selesai / batal selesai | "Ditandai selesai" [Urungkan]                               |
| Catat kehadiran         | "Pertemuan 7: Hadir"                                        |
| Impor                   | "12 kegiatan disimpan"                                      |
| Ganti semester          | "Sekarang menampilkan Semester 4"                           |
| Gagal                   | "Tidak bisa menyimpan. Periksa koneksi lalu coba lagi."     |

| Perlu konfirmasi                                       | Kekuatan                                                   |
| ------------------------------------------------------ | ---------------------------------------------------------- |
| Hapus deadline, kegiatan, tautan, catatan, pesan, foto | ConfirmDialog                                              |
| Hapus mata kuliah                                      | ConfirmDialog yang merinci dampak                          |
| Hapus centang kehadiran                                | ConfirmDialog non-destruktif                               |
| Reset dan hapus akun                                   | Dialog dengan email + kata sandi (atau masuk ulang Google) |

Tanpa konfirmasi: centang deadline, ubah status hadir, pindah catatan, ganti tema atau bahasa. Semua status disampaikan dengan teks atau ikon, bukan warna saja.

---

# 9. Accessibility & Usability

Target: **WCAG 2.2 AA**.

- **Kontras:** teks ≥4,5:1, teks besar dan elemen UI ≥3:1 (§3.1). Teks di atas garis latar tetap diukur terhadap canvas; garis dijaga sangat tipis.
- **Keyboard:** semua fungsi dapat dipakai; urutan tab mengikuti visual; tautan "Lewati ke konten". Kalender: grid dengan panah, Enter membuka. Segmented dan tab: panah kiri/kanan.
- **Fokus:** ring 2px + offset 2px, tidak pernah dihapus, tidak tertutup header lengket atau kartu Nao (`scroll-padding`).
- **Semantik:** satu `h1` per halaman, landmark `nav`, `main`, `aside`; daftar dan tabel memakai elemen aslinya.
- **Form:** label terlihat, error tertaut ke field, pesan menjelaskan cara memperbaiki. Login mendukung password manager dan tempel.
- **Sentuh:** 44×44px di mobile (minimum mutlak 24×24).
- **Gerak seret:** selalu ada alternatif klik (dinding catatan).
- **Pembaca layar:** nama kotak pertemuan "Pertemuan 7, hadir"; kalender "Selasa 22 Desember, 2 acara"; badge amplop "Kotak pesan, 2 belum dibaca"; karakter `alt=""`.
- **Bahasa:** `<html lang>` mengikuti pengaturan; kutipan `lang="en"`.
- **Zoom:** dapat dipakai pada 200% dan reflow 320px; elemen lengket dilepas bila ruang tidak cukup.
- **Warna:** tidak pernah satu-satunya pembawa arti.
- **Konsistensi:** tombol utama selalu di kanan footer dialog; "Hapus" selalu di menu `⋯` atau bawah form.

---

# 10. Motion & Microinteraction

| Elemen                  | Animasi                                                       | Durasi / easing                      |
| ----------------------- | ------------------------------------------------------------- | ------------------------------------ |
| Hover, warna            | Transisi warna dan border                                     | 120ms ease-out                       |
| Popover, dropdown       | Fade + geser 4px                                              | 120ms masuk, 90ms keluar             |
| Dialog                  | Fade + geser 8px                                              | 180ms ease-out; keluar 120ms ease-in |
| Drawer, sheet           | Geser                                                         | 260ms ease-out                       |
| Panel detail → presensi | Geser ke kiri, panel baru masuk                               | 260ms                                |
| Grup deadline           | Buka/tutup tinggi                                             | 180ms                                |
| Centang selesai         | Centang tergambar, baris memudar                              | 180ms                                |
| Toast                   | Fade + geser                                                  | 180ms                                |
| Loader planet           | Cincin putus-putus berputar dengan percepatan dan perlambatan | 1,6s ease-in-out berulang            |
| Skeleton                | Denyut opasitas halus                                         | 1,4s                                 |
| Karakter Nao            | Gerak CSS kecil per emosi, kedip                              | Halus; berhenti saat tab tersembunyi |
| Perpindahan halaman     | Tidak ada                                                     | —                                    |

Tidak ada animasi masuk berurutan pada kartu. Tidak ada kedipan lebih dari 3 kali per detik, termasuk level mendesak.

**`prefers-reduced-motion: reduce`:** semua geser menjadi fade ≤100ms atau instan; loader menjadi gambar diam dengan teks "Memuat…"; karakter diam (pergantian emosi tanpa gerak); denyut skeleton mati.

---

# 11. Content & Copywriting Guidelines

## 11.1 Suara dan gaya

Lugas, ramah, singkat. Bicara kepada pengguna sebagai "kamu" (ID) dan "you" (EN) **[Asumsi; samakan dengan kamus `id.ts`]**. Sentence case. Tanpa menyalahkan, tanpa jargon teknis, tanpa tanda seru pada error.

- **Judul halaman:** kata benda pendek ("Jadwal").
- **Deskripsi:** satu kalimat tentang kegunaan halaman, hanya bila membantu.
- **Tombol:** kata kerja + objek ("Tambah deadline"), sama sampai ke toast ("Deadline disimpan").
- **Placeholder:** contoh ("mis. Laporan praktikum 3").
- **Tooltip:** nama aksi, maksimal 4 kata.
- **Empty state:** apa yang kosong + langkah berikutnya.
- **Error:** apa yang terjadi + cara memperbaiki.
- **Sukses:** bentuk lampau singkat.

Semua teks antarmuka adalah kunci di `en.ts` **dan** `id.ts`. Data buatan pengguna, kutipan, dan dokumen tidak diterjemahkan.

## 11.2 Glosarium dan teks kunci

| English (default)                                   | Bahasa Indonesia                                                       |
| --------------------------------------------------- | ---------------------------------------------------------------------- |
| Dashboard                                           | Dashboard                                                              |
| Schedule                                            | Jadwal                                                                 |
| Deadlines                                           | Deadline                                                               |
| Files                                               | File                                                                   |
| Attendance                                          | Kehadiran                                                              |
| Courses                                             | Mata kuliah                                                            |
| Statistics                                          | Statistik                                                              |
| Settings / Profile                                  | Pengaturan / Profil                                                    |
| Semester 5                                          | Semester 5                                                             |
| Meeting                                             | Pertemuan                                                              |
| Present / Absent / Not recorded                     | Hadir / Tidak hadir / Belum dicatat                                    |
| Material / Summary / Task                           | Materi / Ringkasan / Tugas                                             |
| High / Medium / Low                                 | Tinggi / Sedang / Rendah                                               |
| Overdue / Today / Upcoming / Completed              | Terlambat / Hari ini / Mendatang / Selesai                             |
| Due soon / Urgent / Overdue                         | Segera / Mendesak / Terlambat                                          |
| Add deadline / Add event / Add link / Add course    | Tambah deadline / Tambah kegiatan / Tambah tautan / Tambah mata kuliah |
| Save / Cancel / Delete / Edit / Close               | Simpan / Batal / Hapus / Edit / Tutup                                  |
| Log in / Log out / Sign up                          | Masuk / Keluar / Daftar                                                |
| Work suggestion                                     | Saran pengerjaan                                                       |
| Nothing scheduled today                             | Tidak ada jadwal hari ini                                              |
| No deadlines waiting                                | Tidak ada deadline yang menunggu                                       |
| No data yet                                         | Belum ada data                                                         |
| Enter a full link that starts with https://         | Masukkan tautan lengkap yang diawali https://                          |
| End time must be after start time                   | Jam selesai harus setelah jam mulai                                    |
| This field is required                              | Bagian ini wajib diisi                                                 |
| Couldn't save. Check your connection and try again. | Tidak bisa menyimpan. Periksa koneksi lalu coba lagi.                  |
| Deadline saved                                      | Deadline disimpan                                                      |

Istilah tetap: "Kegiatan" untuk item jadwal, "Tautan" untuk entri File Manager (bukan "upload"; aplikasi tidak menyimpan file), "Pertemuan" untuk sesi kelas. Panel dashboard berjudul "Baru ditambahkan" walau `FEATURES.md` menyebutnya "recently uploaded", karena yang ditambahkan adalah tautan.

## 11.3 Format

| Data                      | English                                 | Indonesia                                 |
| ------------------------- | --------------------------------------- | ----------------------------------------- |
| Tanggal panjang           | Tuesday, December 22, 2026              | Selasa, 22 Desember 2026                  |
| Tanggal pendek            | Tue, Dec 22                             | Sel, 22 Des                               |
| Jam (24 jam) **[Asumsi]** | 14:30                                   | 14.30                                     |
| Rentang                   | 08:00–09:40                             | 08.00–09.40                               |
| Sisa waktu                | in 2 days, 3 hours left, 3 days overdue | 2 hari lagi, sisa 3 jam, terlambat 3 hari |
| Jumlah                    | 1 link / 12 links                       | 1 tautan / 12 tautan                      |
| Persen                    | 86%                                     | 86%                                       |

Pekan dimulai Senin. Relatif dipakai untuk ≤7 hari, selebihnya tanggal.

---

# 12. Implementation-Oriented Design Guidelines

## 12.1 Token dan tema

- Definisikan token §3 sebagai CSS custom properties; satu blok terang, satu blok gelap. Komponen tidak menulis HEX.
- Font dimuat lewat kemampuan bawaan Next.js (`next/font`), subset latin.
- Perbarui juga hal yang tidak membaca token otomatis: `offline.html`, warna `manifest.ts`, `theme-color`, ikon PWA.

## 12.2 Hubungan dengan arsitektur

| Arsitektur                                      | Konsekuensi desain                                                       |
| ----------------------------------------------- | ------------------------------------------------------------------------ |
| Suspense per halaman                            | Setiap halaman punya skeleton yang bentuknya sesuai                      |
| Jam hanya di klien                              | "Hari ini", sisa waktu, dan jam header punya placeholder berukuran tetap |
| Server Actions + `useServerUpdate`              | Dialog tetap terbuka dan loading sampai data baru tampil                 |
| `FormResult` berisi `Msg`                       | Error ditampilkan per field dari kunci terjemahan                        |
| Tanpa `redirect()` dari komponen ter-stream     | Gunakan empty state (mis. belum ada semester)                            |
| Halaman dan layout dirender paralel             | Setiap halaman menangani data kosong sendiri                             |
| Komponen ikon tidak bisa dioper Server → Client | Operkan kunci nama ikon                                                  |
| Kalender memakai UTC `YYYY-MM-DD`               | Tidak perlu library tanggal                                              |
| Service worker                                  | Jangan merancang fitur yang mengandaikan data tersedia offline           |
| RLS                                             | Tidak ada tampilan "milik orang lain"; data tak dikenal = 404            |

Desain ini tidak menambah backend, library grafik, library animasi, library tanggal, atau library komponen.

## 12.3 Aturan konsistensi

- Cek §7 sebelum membuat komponen baru; tambah varian, bukan salinan.
- Halaman baru memakai `width-*`, header, dan toolbar yang sama.
- Responsif dibuat mobile-first dengan breakpoint §4.1.
- Aset: ikon dan loader sebagai SVG; gambar Nao dimuat lebih dulu; foto profil lewat alamat bertanda tangan dengan `<img>` biasa.

## 12.4 Larangan

- Jangan memakai warna mentah, bobot Ubuntu 600, emoji sebagai ikon, atau label huruf kapital semua.
- Jangan menumpuk kartu di dalam kartu atau memberi bayangan pada panel.
- Jangan menyembunyikan aksi di balik hover saja.
- Jangan membuat tautan otomatis antara Jadwal, Deadline, dan File di luar kotak presensi.
- Jangan menampilkan `0` untuk data yang belum ada.
- Jangan menulis teks antarmuka langsung di komponen; lewat i18n.
- Jangan menambah pencarian global, notifikasi push, atau halaman yang tidak ada di §6.

---

# 13. Design Decisions & Open Questions

## 13.1 Finalized decisions

| ID   | Keputusan                                                              | Alasan                                          |
| ---- | ---------------------------------------------------------------------- | ----------------------------------------------- |
| D-01 | Biru-hitam dan biru-putih menggantikan netral dan hijau pada referensi | Keputusan pemilik                               |
| D-02 | Ubuntu, JetBrains Mono, Newsreader                                     | Keputusan pemilik (§19.8)                       |
| D-03 | Sidebar 248 / rail 64 / bottom nav                                     | Pola R1 dan struktur shell yang ada             |
| D-04 | Pemilih semester di atas navigasi                                      | Semester adalah konteks global                  |
| D-05 | Panel bergaris tanpa bayangan                                          | R1, R3; tenang untuk pemakaian harian           |
| D-06 | Saran pengerjaan di kolom kanan; di atas daftar pada layar <1024       | Daftar tetap utama                              |
| D-07 | Pita pertemuan sebagai elemen khas                                     | Berasal dari struktur data nyata                |
| D-08 | Pengaturan sebagai halaman dengan baris ala R2, bukan modal            | Punya alur destruktif panjang                   |
| D-09 | Kotak pesan sebagai popup amplop                                       | Catatan "as built" menggantikan rencana halaman |
| D-10 | Tanpa warna per mata kuliah                                            | Menghindari makna palsu dan kebisingan          |
| D-11 | Tema gelap bukan inversi                                               | Keterbacaan                                     |
| D-12 | Tema gelap hampir hitam netral, biru sebagai aksen; terang putih netral | Keputusan pemilik (v1.4)                        |
| D-15 | Catatan di dinding tetap kertas berwarna dengan selotip (tampilan v1.1), bukan kartu `surface` polos; bingkai dan kontrol mengikuti desain baru | Keputusan pemilik (v1.4, 2026-12-25) | Tinggi kontrol dan tombol 44px di semua layar (bukan 36px di desktop); disabled tanpa `opacity`; kesalahan field memakai ikon | `AGENTS.md` (target sentuh 44px, status tidak hanya warna) | Dokumen ini hanya menentukan tampilan; teknis dan fitur mengikuti kode  | Keputusan pemilik (v1.4)                        |

## 13.2 Assumptions

Diaudit terhadap kode pada 2026-12-23 (task 0.1 `V1_4_PLAN.md`). "Status v1.4" adalah yang berlaku.

| ID   | Asumsi                                                                                            | Status v1.4 |
| ---- | ------------------------------------------------------------------------------------------------- | ----------- |
| A-01 | Rute `/register`, `/settings`, `/statistics`                                                      | Diubah: `/signup`; lainnya cocok |
| A-02 | Tiga kategori jadwal: Kelas, Belajar, Lainnya                                                     | Cocok |
| A-03 | Ada pilihan tema "Sistem"                                                                         | Cocok (Terang, Gelap, Sistem); default dicek di task 1.1 |
| A-04 | Komposisi bottom nav: Dashboard, Jadwal, Deadline, File, Lainnya                                  | Diubah: empat item, File di "Lainnya" |
| A-05 | Batas nomor semester 1-14 dan SKS 1-8; minimal satu mata kuliah                                   | Diubah: semester 1-20, SKS 0-24 |
| A-06 | Waktu deadline default 23.59; prioritas default Sedang                                            | Diubah: waktu opsional (kosong = akhir hari); prioritas Sedang cocok |
| A-07 | Edit kegiatan berulang berlaku untuk seluruh seri                                                 | Cocok |
| A-08 | Daftar lalu/mendatang mengikuti periode kalender                                                  | Diubah: daftar samping berbasis waktu (sudah selesai atau belum), bukan periode kalender yang tampil; ikuti kode |
| A-09 | Kartu Nao default diminimalkan di mobile                                                          | Diubah: default minimal di layar sempit, tetap bisa dibuka |
| A-10 | Pesan ditandai dibaca saat diketuk                                                                | Cocok: membuka pesan menandainya dibaca |
| A-11 | Riwayat obrolan tidak disimpan                                                                    | Cocok (`sessionStorage`, tab saja) |
| A-12 | Durasi Pomodoro 25/5/15                                                                           | Cocok (bisa diatur) |
| A-13 | Format jam 24 jam; sapaan "kamu"                                                                  | Cocok: sapaan "kamu" dipakai di `id.ts` (tanpa "Anda"); jam 24 jam. Beda istilah: lihat `V1_4_PLAN.md` bagian 6 |
| A-14 | Kode mata kuliah memakai mono                                                                     | Diterima sebagai desain: kode ditampilkan mono di mana pun muncul (kode saat ini mono hanya di sebagian tempat) |
| A-15 | Pemetaan Due soon <3 jam, Urgent <1 jam, Overdue lewat 3 jam                                      | Diubah: dua level (1-3 jam; <1 jam atau lewat sampai 3 jam); label dipetakan ke dua level |
| A-16 | Judul default tautan dari kotak presensi                                                          | Ditolak: kotak presensi sudah menambah tautan, tanpa judul default; ide dicatat di `FUTURE.md` |
| A-17 | Semua kegiatan membuka popup detail yang sama; tombol Kehadiran hanya untuk Kelas ber-mata kuliah | Cocok pada intinya (popup yang sama, panel Kehadiran hanya untuk kategori Kelas); kasus kelas tanpa mata kuliah diperiksa di task 3.4 |
| A-18 | Folder mata kuliah punya tab "Semua" sebagai default                                              | Diterima sebagai tampilan: tab pil memfilter kategori yang ada (Materi, Ringkasan, Tugas); tanpa data baru |
## 13.3 Open questions

| ID   | Belum diputuskan                              | Mengapa perlu                                           | Dampak                                                          | Perbarui        |
| ---- | --------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------- | --------------- |
| Q-01 | Nasib `DESIGN.md` lama                        | Mungkin berisi detail "as built" yang tidak ada di sini | Menimpanya bisa menghilangkan keputusan dan memutus rujukan §19 | Seluruh dokumen |
| Q-02 | Apakah warna gambar Nao cocok dengan biru     | Aset tidak tersedia                                     | Mungkin perlu latar netral di belakang karakter                 | §3.6, §6.19     |
| Q-03 | Warna logo dan ikon PWA                       | Logo tidak tersedia                                     | Identitas bisa tidak serasi                                     | §3.6, §6.16     |
| Q-04 | Lupa kata sandi                               | Tidak ada di dokumen                                    | Pengguna email bisa terkunci                                    | §6.1            |
| Q-05 | Cara pertemuan dibuat dan jumlahnya           | Model detail ada di `DATABASE.md`                       | Bentuk pita dan pilihan nomor                                   | §6.6, §6.10     |
| Q-06 | Rumus progres ringkasan                       | Ditunda di `FEATURES.md` §14                            | Teks progres                                                    | §6.12, §6.13    |
| Q-07 | Pengecualian satu kejadian pada seri          | Belum didukung pada impor                               | Dialog edit/hapus                                               | §6.6            |
| Q-08 | Apakah tautan non-Drive diterima              | MVP menyebut Drive                                      | Validasi dan label                                              | §6.9            |
| Q-09 | Edit/hapus semester; dampak hapus mata kuliah (**terjawab v1.4:** `/semesters` sudah mendukung ganti nama dan hapus) | Tidak dirinci                                           | Menu pemilih semester dan teks konfirmasi                       | §5.3, §6.11     |
| Q-10 | Batas karakter catatan, bio, nama             | Ada di dokumen rencana yang tidak tersedia              | Penghitung karakter                                             | §6.14           |

## 13.4 Konflik antar dokumen

| ID   | Konflik                                                                                                                     | Penanganan di desain                                                     |
| ---- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| K-01 | `PRODUCT.md` §12 mengecualikan AI, analitik, notifikasi; `FEATURES.md` v1.2 menambah obrolan AI, statistik, kotak pesan     | Ikut `FEATURES.md`                                                       |
| K-02 | `FEATURES.md` §20: Google sign-up belum dijadwalkan; `ARCHITECTURE.md` §18 menulis Google sign-in dan PWA seperti sudah ada | Selesai: keduanya sudah dirilis di v1.3                             |
| K-03 | §19.5 menyebut halaman kotak pesan, catatan akhirnya menyebut popup                                                         | Popup                                                                    |
| K-04 | §16.5 melarang tautan campuran; §16.1 meminta daftar tautan terbaru lintas mata kuliah                                      | Larangan berlaku di File Manager; dashboard menampilkan nama mata kuliah |
| K-05 | §2.2 hanya email/sandi; §18 arsitektur mengenal akun khusus Google                                                          | Dialog reset/hapus menangani keduanya                                    |
| K-06 | Arsitektur §17 masih menjelaskan kartu ekspresi                                                                             | Sudah diganti kartu Nao (§18.3)                                          |
| K-07 | `theme-color` PWA mengikuti sistem, bukan pilihan di Pengaturan                                                             | Keterbatasan yang diterima                                               |

## 13.5 Potential improvements (bukan bagian spesifikasi)

Lupa kata sandi (butuh email sendiri); judul default untuk tautan dari kotak presensi; pintasan "tambah cepat"; pencarian tautan di dalam folder; densitas ringkas untuk tabel; opsi mematikan kartu Nao sepenuhnya. Semuanya perlu keputusan pemilik.

---

# 14. Reference Mapping

| Ref                              | Diadopsi                                                                                                             | Dimodifikasi                                                                                               | Tidak dipakai                                                              | Alasan                                                        | Terpengaruh                                |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------ |
| **R1** Notion, tabel Docs        | Sidebar berkelompok; judul + deskripsi; tab pil; toolbar dengan tombol utama kanan; tabel bergaris; baris "+ Tambah" | Abu netral → biru-hitam; aksi selalu terlihat; konten di tengah dengan lebar maksimum                      | Emoji halaman, deretan banyak ikon toolbar, promosi agen, pencarian global | Rapi dan mudah dipindai; fitur yang tak ada tidak dimunculkan | Shell, File, Mata kuliah, Deadline         |
| **R2** Notion Preferences        | Baris label + penjelasan + kontrol; section berdivider; ring fokus biru; select dan toggle ringkas                   | Halaman, bukan modal; zona berbahaya ditambahkan                                                           | Pencarian pengaturan, navigasi dua panel                                   | Jumlah pengaturan sedikit                                     | Pengaturan, form                           |
| **R3** Supabase                  | Panel bergaris tipis; ubin ikon + label + nilai; pemilih konteks dengan badge dan chevron; latar berpola; angka mono | Hijau → biru; label huruf kapital → sentence case; titik → garis halus (syarat v1.0); rail hanya di tablet | Diagram infrastruktur, pencarian Ctrl K, banner notifikasi                 | Ketegasan data tanpa kesan alat developer                     | Statistik, detail mata kuliah, panel, rail |
| **R4** Notion workspace switcher | Popover dengan header, daftar bercentang, "+ baru" biru, keluar terpisah; tombol biru lunak; kolom baca terpusat     | Menjadi pemilih semester di **atas** sidebar; keluar dipindah ke menu profil                               | Upgrade, undang anggota, multi-akun, ilustrasi AI                          | Pola ganti konteks yang sudah akrab                           | Pemilih semester, onboarding, empty state  |

R1, R2, dan R4 paling menentukan struktur; R3 menentukan cara menampilkan angka.

---

# 15. Traceability dan validasi

## 15.1 Fitur → halaman dan komponen

| `FEATURES.md`        | Fitur                                    | Halaman          | Komponen utama                |
| -------------------- | ---------------------------------------- | ---------------- | ----------------------------- |
| §2, §19.9            | Email/sandi, sesi kedaluwarsa            | 6.1, 6.2         | Field, notice                 |
| §3, §11              | Semester, ganti, persistensi             | 6.4, §5.3        | SemesterSwitcher              |
| §4, §16.4            | Mata kuliah, daftar/kartu, ringkasan     | 6.11, 6.12       | Table, Tile, CourseQuickPanel |
| §5, §16.1            | Dashboard lengkap                        | 6.5              | Panel, Tile, daftar           |
| §6, §16.2            | Jadwal, berulang, filter, lalu/mendatang | 6.6              | Calendar, Segmented           |
| §7                   | Deadline, prioritas, status              | 6.7              | ListRow, Checkbox             |
| §16.3                | Saran pengerjaan                         | 6.7              | Panel saran                   |
| §8, §16.5            | File Manager folder                      | 6.8, 6.9         | Tile, Table, Tab pil          |
| §8.6                 | Progres ringkasan                        | 6.12, 6.13       | Ubin, bar                     |
| §9, §10, §16.6       | Pertemuan dan kehadiran                  | 6.10, 6.12       | MeetingStrip                  |
| §16.7                | Profil, foto, catatan                    | 6.14             | Editor foto, form             |
| §17.1                | Impor `.ics`                             | 6.6              | Dialog 2 langkah              |
| §17.2                | Dua bahasa                               | 6.15, §11        | Select                        |
| §17.3 → §18.3, §19.1 | Kartu sapaan dan level deadline          | 6.19             | Kartu Nao                     |
| §17.4                | Jam header, kredit, logo, garis, loader  | §3.5, §3.6, §5.5 | HeaderClock, loader           |
| §18.1                | Pomodoro                                 | 6.5, 6.14        | PomodoroCard                  |
| §18.2                | Dinding catatan                          | 6.21             | Papan, folder                 |
| §18.4, §19.2         | Hapus dan reset akun                     | 6.15             | Dialog destruktif             |
| §18.5                | Email konfirmasi (dibatalkan)            | —                | Tidak ada UI                  |
| §19.3                | Presensi dari jadwal                     | 6.6, 6.5         | Popup detail dua panel        |
| §19.4                | Statistik                                | 6.13             | Ubin, grafik                  |
| §19.5                | Kotak pesan                              | 6.18             | Popover                       |
| §19.6                | Obrolan AI                               | 6.20, 6.15       | Panel obrolan                 |
| §19.7                | README                                   | —                | Bukan UI                      |
| §19.8                | Font dan tanggal                         | §3.2, §11.3      | —                             |
| §20                  | Fitur masa depan                         | —                | Sengaja tidak didesain        |
| Arsitektur §18       | Google sign-in, PWA offline              | 6.1–6.3, 6.16    | Tombol Google                 |

## 15.2 Checklist validasi

- [x] Setiap fitur UI di `FEATURES.md` terpetakan.
- [x] Tidak menambah teknologi di luar arsitektur.
- [x] Setiap halaman memiliki spesifikasi; komponen berulang dikumpulkan di §7.
- [x] Token, responsif, state interaksi, dan state aplikasi terdokumentasi.
- [x] Empat referensi terpetakan.
- [x] Hal yang belum pasti ditandai dan didaftar.
- [ ] Belum diuji pada kode, aset, atau perangkat nyata.
