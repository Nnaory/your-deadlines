> **Archived 2026-12-25.** These were the design rules of v1.0 to v1.3 (the warm look). Since v1.4 the rules are in `docs/DESIGN.md`. Kept as a record: the "as built" notes and section 19 explain why pages work the way they do.

# DESIGN.md

> **Product:** Academic Productivity Workspace  
> **Design direction:** Academic Fieldbook — Bold Editorial  
> **Color modes:** Light + Dark  
> **Status:** Design specification v1.0

Dokumen ini menjadi acuan visual dan perilaku antarmuka aplikasi. Tujuannya bukan membuat dashboard administrasi yang kaku, melainkan sebuah **ruang kerja akademik personal**: terasa seperti fieldbook atau jurnal belajar yang rapi, tetapi tetap cepat dipakai untuk mengatur jadwal, deadline, materi, dan progres perkuliahan.

---

## 1. Design Identity

### 1.1 Konsep utama

**Academic Fieldbook** menggabungkan tiga karakter:

- **Editorial:** tipografi berkarakter, hierarki teks tegas, judul yang terasa seperti halaman jurnal atau publikasi.
- **Swiss Grid:** alignment presisi, struktur kolom yang konsisten, jarak yang terukur, dan informasi yang mudah dipindai.
- **Modular Workspace:** konten disusun menjadi bagian-bagian fungsional yang fleksibel, bukan satu halaman panjang yang padat.

Karakter visual yang ingin dicapai:

- Bold, tetapi tidak berisik.
- Akademik, tetapi tidak terlihat seperti aplikasi kampus formal.
- Hangat dan personal, tetapi tetap profesional.
- Memiliki detail visual yang khas, tanpa mengorbankan kecepatan penggunaan.

### 1.2 Bukan seperti apa?

Hindari membuat antarmuka yang terasa seperti:

- Template admin dashboard SaaS yang generik.
- Kloning Notion dengan semua hal berupa card putih.
- Aplikasi sekolah formal yang penuh tabel dan warna status.
- Website editorial yang cantik tetapi sulit digunakan untuk menyelesaikan pekerjaan.
- Antarmuka futuristik dengan glow, gradient berlebihan, atau efek glassmorphism.

### 1.3 Kata kunci visual

`Fieldbook` · `Editorial` · `Warm` · `Structured` · `Bold` · `Personal` · `Functional`

---

## 2. Design Principles

Semua keputusan UI sebaiknya mengikuti prinsip berikut.

### 2.1 Content first

Informasi akademik adalah fokus utama. Dekorasi, ilustrasi, dan ornamen tidak boleh mengalahkan nama mata kuliah, waktu kelas, deadline, atau progres.

### 2.2 Strong hierarchy

Pengguna harus bisa membedakan informasi utama, pendukung, dan metadata hanya dengan melihat ukuran, weight, posisi, dan kontrasnya.

### 2.3 Quiet interface, clear signals

Gunakan warna aksen secara terarah. Jangan memberi semua elemen warna mencolok. Warna kuat dipakai untuk aksi utama, status penting, atau visualisasi progres.

### 2.4 Scannable over decorative

Jadwal dan deadline harus mudah dipindai. Utamakan daftar terstruktur, grouping berdasarkan waktu, dan label yang jelas dibanding card dekoratif berukuran besar.

### 2.5 Consistent semester context

Semester aktif harus selalu terlihat dan mudah diganti. Pengguna tidak boleh bingung sedang melihat data semester yang mana.

### 2.6 Functional on every screen

Layout harus tetap nyaman di laptop maupun ponsel. Versi mobile bukan sekadar desktop yang diperkecil.

---

## 3. Color System

Identitas utama menggunakan **Terracotta & Ochre**. Terracotta menjadi aksen utama yang hangat dan ekspresif. Ochre menjadi aksen pendamping untuk penanda, progres, highlight, dan detail visual.

Warna dasar menggunakan ivory dan charcoal, bukan putih murni atau hitam murni.

### 3.1 Brand palette

| Token | Hex | Penggunaan |
|---|---|---|
| Terracotta | `#B96545` | Identitas visual, aksen, detail editorial |
| Terracotta Strong | `#A6533A` | Tombol utama dan teks aksen pada light mode |
| Terracotta Dark Mode | `#D27A5C` | Aksen utama pada dark mode |
| Ochre | `#E5B77C` | Highlight, indikator progres, detail dekoratif |
| Ochre Deep | `#C99A54` | Aksen pendamping pada dark mode atau elemen berkontras tinggi |

**Aturan:** jangan memakai ochre muda sebagai teks kecil di atas background terang. Gunakan ochre sebagai fill/highlight dengan teks gelap, atau gunakan `Ochre Deep` bila membutuhkan warna aksen yang lebih kuat.

### 3.2 Light mode

| Token | Hex | Penggunaan |
|---|---|---|
| `--background` | `#F4F0E8` | Latar utama aplikasi, warm ivory |
| `--surface` | `#FBF8F2` | Panel dan area konten |
| `--surface-raised` | `#FFFDF8` | Dialog, popover, dropdown, elemen di atas surface |
| `--surface-muted` | `#EAE3D8` | Area sekunder, selected row yang lembut |
| `--text-primary` | `#29251F` | Teks utama |
| `--text-secondary` | `#6B6258` | Deskripsi dan teks pendukung |
| `--text-muted` | `#897F73` | Metadata yang tidak dominan |
| `--border` | `#DCD3C6` | Garis pemisah dan border |
| `--border-strong` | `#BFB3A3` | Border aktif atau penekanan struktur |
| `--accent` | `#A6533A` | Aksi utama dan teks aksen |
| `--accent-soft` | `#F0DDD4` | Background aksen lembut |
| `--accent-secondary` | `#C99A54` | Aksen ochre yang lebih kuat |
| `--highlight` | `#F1E2C8` | Highlight dengan teks gelap |

### 3.3 Dark mode

Dark mode bukan sekadar membalik warna light mode. Pertahankan nuansa kertas dan tinta, tetapi ubah menjadi charcoal hangat dengan surface yang memiliki sedikit perbedaan tingkat kecerahan.

| Token | Hex | Penggunaan |
|---|---|---|
| `--background` | `#1E1D1A` | Latar utama aplikasi |
| `--surface` | `#272521` | Panel dan area konten |
| `--surface-raised` | `#302D27` | Dialog, popover, dropdown |
| `--surface-muted` | `#343027` | Area sekunder dan selected row |
| `--text-primary` | `#F3EEE5` | Teks utama |
| `--text-secondary` | `#C2B8AA` | Deskripsi dan teks pendukung |
| `--text-muted` | `#968B7B` | Metadata yang tidak dominan |
| `--border` | `#403A32` | Garis pemisah dan border |
| `--border-strong` | `#62584A` | Border aktif atau penekanan struktur |
| `--accent` | `#D27A5C` | Aksi utama dan aksen |
| `--accent-soft` | `#493027` | Background aksen lembut |
| `--accent-secondary` | `#E5B77C` | Aksen ochre |
| `--highlight` | `#4A3D2B` | Highlight dengan teks terang |

### 3.4 Semantic colors

Warna status harus konsisten di kedua mode. Nilai final dapat disesuaikan saat implementasi untuk memenuhi kontras.

| Makna | Light mode | Dark mode | Contoh penggunaan |
|---|---|---|---|
| Success | `#477653` | `#83B18B` | Selesai, hadir, berhasil disimpan |
| Warning | `#98651F` | `#E2B568` | Deadline dekat, perlu perhatian |
| Danger | `#A4433D` | `#E08A80` | Terlambat, gagal, tindakan destruktif |
| Info | `#526F83` | `#91B3C8` | Informasi netral |

Jangan mengandalkan warna saja untuk menyampaikan status. Tambahkan label, ikon, atau teks yang menjelaskan maknanya.

### 3.5 Aturan penggunaan warna

- Background utama harus tetap dominan netral.
- Terracotta digunakan untuk primary action, active navigation, dan highlight yang penting.
- Ochre digunakan lebih hemat: penanda, progres, angka penting, dan highlight kecil.
- Jangan membuat setiap card memiliki warna aksen sendiri.
- Hindari gradient sebagai dekorasi default. Gradient hanya boleh dipakai sangat halus bila memang mendukung hierarki.
- Gunakan border tipis dan perbedaan surface untuk memisahkan area; jangan mengandalkan shadow besar.

---

## 4. Typography

Tipografi adalah salah satu pembentuk identitas utama Academic Fieldbook.

### 4.1 Font pairing

Rekomendasi pasangan font:

| Peran | Font | Karakter |
|---|---|---|
| Display / editorial heading | **Newsreader** | Serif editorial, akademik, hangat |
| UI / body | **DM Sans** | Bersih, modern, mudah dibaca |
| Numeric metadata / code | **IBM Plex Mono** | Presisi untuk waktu, kode, dan angka tertentu |

**Perubahan v1.2 (permintaan owner, diputuskan):** **Ubuntu** untuk judul, menu, nama tugas, dan teks UI; **JetBrains Mono** untuk angka, tanggal deadline, jam, label semester, dan badge prioritas (tabular, menggantikan IBM Plex Mono); font **quote tetap Newsreader**. DM Sans dihapus. Ubuntu tidak punya bobot 600, jadi pakai 400, 500, 700. Rencana lengkap di `docs/V1_2_PLAN.md` bagian 11.1. Tabel di atas tetap sebagai catatan keadaan v1.0 dan v1.1. **Sudah dibangun di v1.2** (token `--font-sans`, `--font-display`, `--font-mono`, `--font-quote` di `src/app/globals.css`; `font-semibold` dipetakan ke 700). Format tanggal bahasa Inggris: hari, bulan, tanggal, tahun.

Gunakan font dengan fallback system yang sesuai. Bila memakai Google Fonts melalui Next.js, muat font melalui `next/font/google` agar lebih terkontrol dan tidak menambah ketergantungan pada pemanggilan font eksternal saat runtime.

### 4.2 Hierarki tipografi

| Style | Ukuran desktop | Ukuran mobile | Weight | Penggunaan |
|---|---:|---:|---|---|
| Display | 40–48 px | 32–36 px | 500–600 | Judul halaman tertentu / welcome |
| H1 | 32–36 px | 28–32 px | 600–700 | Judul halaman |
| H2 | 24–28 px | 22–24 px | 600–700 | Judul section |
| H3 | 18–20 px | 18 px | 600–700 | Judul panel / item |
| Body | 14–16 px | 14–16 px | 400 | Konten utama |
| Small | 12–13 px | 12–13 px | 400–500 | Metadata dan helper text |
| Eyebrow | 10–12 px | 10–12 px | 600 | Label section, uppercase seperlunya |

Gunakan Newsreader untuk display dan beberapa heading editorial. Gunakan DM Sans untuk tombol, form, navigasi, tabel, deskripsi, dan sebagian besar konten aplikasi. Jangan memakai serif untuk semua teks.

### 4.3 Typography rules

- Judul halaman boleh besar dan tegas, tetapi tetap ringkas.
- Metadata seperti tanggal, kode mata kuliah, dan waktu boleh memakai IBM Plex Mono.
- Hindari terlalu banyak uppercase. Gunakan hanya untuk eyebrow label atau kategori pendek.
- Batasi penggunaan bold dalam satu area agar hierarki tetap jelas.
- Pastikan line-height body nyaman, sekitar 1.45–1.65.

---

## 5. Layout & Grid

### 5.1 Desktop shell

Gunakan layout workspace dengan sidebar tetap dan area konten utama.

- Sidebar: sekitar 232–256 px.
- Main content: fleksibel, dengan lebar baca yang dijaga.
- Maksimum lebar konten: sekitar 1440 px.
- Page padding: 32 px pada layar besar, 24 px pada laptop kecil.
- Gunakan grid 12 kolom untuk halaman yang membutuhkan beberapa panel.

Sidebar memuat identitas aplikasi, semester aktif, navigasi utama, dan akses pengaturan. Area konten memiliki page heading, konteks halaman, dan konten utama.

### 5.2 Tablet

- Sidebar dapat berubah menjadi sidebar ringkas atau drawer.
- Konten dua kolom dapat berubah menjadi satu kolom jika ruang tidak cukup.
- Jangan mengecilkan ukuran teks untuk memaksa layout desktop tetap bertahan.

### 5.3 Mobile

- Gunakan top bar ringkas dengan nama halaman dan akses semester.
- Navigasi utama menggunakan bottom navigation untuk akses cepat.
- Bottom navigation menampilkan: **Home**, **Schedule**, **Deadlines**, dan **More**.
- Menu **More** memberi akses ke Courses, File Manager, Attendance, dan Settings.
- Panel yang bertumpuk di desktop berubah menjadi alur vertikal.
- Modal kompleks sebaiknya berubah menjadi full-screen sheet atau halaman khusus.

### 5.4 Breakpoints awal

Breakpoint berikut adalah titik awal, bukan aturan kaku:

| Nama | Lebar |
|---|---:|
| Mobile | `< 640 px` |
| Tablet | `640–1023 px` |
| Desktop | `1024–1279 px` |
| Wide desktop | `≥ 1280 px` |

Komponen harus menyesuaikan berdasarkan ruang yang tersedia, bukan hanya ukuran perangkat.

### 5.5 Spacing scale

Gunakan basis 4 px agar ritme layout konsisten.

`4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64 · 80`

- 4–8 px: jarak elemen kecil.
- 12–16 px: jarak dalam komponen.
- 20–24 px: padding panel dan jarak antarkelompok.
- 32–48 px: jarak section.
- 64–80 px: ruang besar untuk halaman editorial atau empty state.

---

## 6. Application Shell & Navigation

### 6.1 Desktop navigation

Urutan navigasi yang direkomendasikan:

1. Dashboard
2. Schedule
3. Deadlines
4. Courses
5. File Manager
6. Attendance

Settings ditempatkan terpisah di bagian bawah sidebar.

Navigasi aktif menggunakan penanda terracotta yang jelas, bukan background warna kuat di seluruh sidebar. Gunakan ikon sederhana dengan label teks.

### 6.2 Semester selector

Semester adalah konteks utama data akademik.

- Selector harus terlihat di desktop dan mudah diakses di mobile.
- Tampilkan semester yang sedang aktif dengan nama/nomor yang mudah dikenali.
- Mengganti semester harus memberi indikasi yang jelas bahwa seluruh data halaman mengikuti semester baru.
- Pilihan semester terakhir dapat dipulihkan saat pengguna kembali.
- Bila belum ada semester, tampilkan empty state untuk membuat semester pertama.

### 6.3 Theme selector

Sediakan tiga pilihan: **Light**, **Dark**, dan **System**.

- System mengikuti preferensi perangkat.
- Pilihan manual harus tetap tersimpan saat pengguna kembali.
- Perpindahan mode tidak boleh mengubah layout atau menghilangkan konteks halaman.
- Hindari flash warna yang berbeda saat aplikasi pertama kali dimuat.

---

## 7. Page Design Specifications

> **Catatan (refinement):** permintaan pengguna setelah build Phase 2 dicatat di bagian 19. Jika ada konflik dengan tata letak 7.x di bawah, bagian 19 yang berlaku.

## 7.1 Dashboard

**Tujuan:** memberi gambaran cepat tentang apa yang perlu dilakukan hari ini dan dalam waktu dekat.

Prioritas konten:

1. Sapaan atau judul kontekstual dan semester aktif.
2. **Today's Schedule** sebagai fokus jadwal hari ini.
3. **Upcoming Deadlines** sebagai fokus pekerjaan yang perlu diselesaikan.
4. Ringkasan progres akademik yang tidak mendominasi halaman.

Arahan visual:

- Hindari dashboard yang dipenuhi banyak card statistik.
- Gunakan dua area utama untuk jadwal dan deadline.
- Jadwal menampilkan rentang waktu, nama kegiatan/mata kuliah, lokasi, dan kategori.
- Deadline menampilkan nama tugas, tanggal/jam, prioritas, dan status.
- Gunakan label seperti `Today`, `Tomorrow`, atau tanggal terformat untuk membantu pemindaian.
- Sediakan empty state yang informatif ketika belum ada jadwal atau deadline.

Dashboard tidak perlu menjadi tempat mengelola semua detail. Aksi lanjutan mengarah ke halaman Schedule atau Deadlines.

## 7.2 Schedule

**Tujuan:** melihat dan mengelola kegiatan berdasarkan waktu.

Informasi event:

- Nama kegiatan.
- Tanggal atau hari.
- Waktu mulai dan selesai.
- Lokasi.
- Kategori.
- Pengulangan, bila ada.
- Catatan, bila ada.

Arahan visual:

- Sediakan tampilan yang mudah dibaca berdasarkan hari/minggu, dengan list sebagai alternatif yang nyaman di mobile.
- Urutkan event secara kronologis.
- Tampilkan waktu secara menonjol, tetapi nama kegiatan tetap menjadi fokus.
- Bedakan kelas, belajar mandiri, dan kegiatan lain melalui label kategori yang konsisten.
- Jadwal berulang mingguan perlu memiliki penanda pengulangan.
- Detail event dapat dibuka melalui drawer/modal atau halaman detail sesuai kompleksitas form.

Jangan membuat kalender terlalu padat dengan teks kecil. Saat satu hari memiliki banyak event, tampilkan ringkasan yang bisa dibuka.

## 7.3 Deadlines

**Tujuan:** menjadi daftar pengingat tugas dan hal yang harus diselesaikan.

Informasi deadline:

- Nama tugas/pengingat.
- Tanggal dan waktu.
- Prioritas.
- Status selesai/belum selesai.
- Catatan, bila ada.

Arahan visual:

- Default view dikelompokkan berdasarkan waktu, misalnya Overdue, Today, Upcoming, dan Completed.
- Deadline yang terlambat harus mudah dikenali, tetapi tidak memakai warna merah secara berlebihan.
- Prioritas ditampilkan sebagai label ringkas, bukan elemen dekoratif besar.
- Aksi menandai selesai harus mudah ditemukan.
- Item selesai tetap dapat dilihat melalui filter atau section Completed.

**Batas konsep:** Deadline berdiri sendiri sebagai pengingat. Deadline tidak wajib terhubung ke file, materi, atau task di File Manager.

## 7.4 Courses

**Tujuan:** melihat daftar mata kuliah dalam semester aktif dan membuka konteks tiap mata kuliah.

Informasi utama mata kuliah:

- Nama mata kuliah.
- Kode mata kuliah.
- Jumlah SKS.

Arahan visual:

- Gunakan list atau compact panel yang mudah dipindai.
- Nama mata kuliah menjadi teks utama; kode dan SKS menjadi metadata.
- Hindari card besar yang hanya berisi tiga informasi sederhana.
- Detail mata kuliah menjadi tempat melihat ringkasan pertemuan, materi, dan progres.

## 7.5 File Manager

**Tujuan:** mengelompokkan tautan file akademik agar mudah ditemukan kembali.

Kategori file:

- Material
- Task
- Summary

Arahan visual:

- Sediakan filter berdasarkan mata kuliah dan kategori.
- Tampilkan nama file/link, mata kuliah, kategori, dan aksi membuka tautan.
- Gunakan ikon file/link yang konsisten dan tidak berlebihan.
- Tampilkan domain atau indikator tautan eksternal bila membantu pengguna mengenali tujuan link.
- Form tambah file meminta URL dan metadata yang dibutuhkan; file aktual tetap berada di Google Drive.
- Empty state menjelaskan bahwa pengguna dapat menambahkan tautan Google Drive.

**Batas konsep:** File Manager menyimpan dan mengorganisasi URL. MVP tidak mengunggah atau menyimpan file fisik di aplikasi.

## 7.6 Attendance & Course Meetings

**Tujuan:** melacak kehadiran dan progres ringkasan pertemuan.

Arahan visual utama:

- Gunakan visualisasi berbentuk **contribution grid**: kumpulan kotak pertemuan yang lebih besar dan lebih mudah dipahami daripada heatmap kecil.
- Setiap kotak mewakili satu pertemuan.
- Pengguna dapat memilih kotak untuk melihat detail pertemuan.
- Tampilkan ringkasan jumlah pertemuan, hadir, tidak hadir, dan progres ringkasan.

Contoh informasi ringkas:

`Meeting 5` · `Summary 4/5` · `1 summary remaining`

Aturan visualisasi:

- Status kehadiran dan progres ringkasan adalah dua informasi yang berbeda.
- Gunakan fill/outline untuk status kehadiran.
- Gunakan titik kecil, ikon, atau indikator tambahan untuk status summary bila pertemuan memiliki materi.
- Sediakan legenda yang selalu dapat ditemukan.
- Jangan mengandalkan warna saja; gunakan tooltip, label, atau ikon.
- Pertemuan yang belum berlangsung harus terlihat berbeda dari pertemuan yang sudah berlangsung.
- Ketidakhadiran karena sakit/izin tetap ditampilkan sebagai tidak hadir sesuai aturan produk.
- Summary hanya diwajibkan ketika pertemuan memiliki materi.

Detail pertemuan dapat memuat nomor pertemuan, tanggal, status kehadiran, materi, dan status summary. Bila ada tugas dari pertemuan, pengguna boleh diarahkan untuk membuat Deadline, tetapi keduanya tetap entitas yang terpisah.

---

## 8. Component Design Language

### 8.1 Buttons

| Variant | Penggunaan | Gaya |
|---|---|---|
| Primary | Aksi utama, misalnya Create atau Save | Terracotta solid, teks kontras |
| Secondary | Aksi pendamping | Surface dengan border |
| Ghost | Aksi ringan di toolbar/list | Tanpa background tetap |
| Destructive | Hapus atau tindakan berisiko | Semantic danger |
| Link | Navigasi kontekstual | Teks aksen, tanpa tampilan tombol penuh |

Aturan:

- Setiap area sebaiknya memiliki satu primary action yang jelas.
- Label tombol memakai kata kerja spesifik: `Add deadline`, `Save schedule`, `Create semester`.
- Sediakan hover, focus, active, disabled, dan loading state.
- Ukuran target sentuh mobile disarankan minimal 44 × 44 px.

### 8.2 Surfaces / panels

- Gunakan surface untuk mengelompokkan konten, bukan membungkus setiap item.
- Radius sudut moderat, sekitar 8–14 px.
- Border tipis lebih diutamakan daripada shadow tebal.
- Shadow hanya untuk elemen yang benar-benar mengambang, seperti dropdown dan dialog.
- Hindari efek glassmorphism.

### 8.3 Inputs & forms

- Label selalu terlihat; jangan hanya mengandalkan placeholder.
- Helper text dan error message ditempatkan dekat input.
- Required/optional harus jelas.
- Validasi tampil dekat field yang bermasalah.
- Gunakan date/time picker yang tetap nyaman dengan keyboard dan layar sentuh.
- Form panjang dibagi menjadi kelompok yang masuk akal.
- Tombol Save dan Cancel harus konsisten posisinya.

### 8.4 Badges & status labels

- Gunakan bentuk pill sederhana.
- Batasi jumlah warna status.
- Label harus pendek dan eksplisit, misalnya `High`, `Completed`, `Overdue`, `Material`.
- Jangan menggunakan badge untuk teks deskriptif panjang.

### 8.5 Lists & tables

- Gunakan list untuk event, deadline, dan file yang perlu dipindai cepat.
- Gunakan tabel hanya ketika perbandingan kolom benar-benar membantu.
- Jaga tinggi baris dan jarak agar mudah disentuh.
- Hover row boleh memberi highlight lembut, tetapi jangan menjadikan hover satu-satunya cara menemukan aksi.

### 8.6 Icons

Gunakan satu keluarga ikon yang konsisten, direkomendasikan **Lucide**.

- Gunakan ikon untuk memperjelas makna, bukan sebagai dekorasi.
- Ikon navigasi harus memiliki label teks pada desktop.
- Tombol icon-only wajib memiliki accessible name/tooltip.
- Hindari mencampur outline icon dengan filled icon dari keluarga berbeda.

---

## 9. Interaction & Motion

Interaksi harus terasa responsif, halus, dan tidak mengganggu.

### 9.1 Motion principles

- Gunakan transisi singkat sekitar 120–200 ms untuk hover, focus, dan perubahan state sederhana.
- Dialog atau drawer boleh menggunakan transisi sekitar 180–240 ms.
- Hindari animasi berulang yang tidak menyampaikan informasi.
- Hormati preferensi `prefers-reduced-motion`.

### 9.2 Feedback

Setiap aksi penting perlu memberikan feedback:

- Save berhasil: konfirmasi singkat.
- Save gagal: pesan yang menjelaskan masalah dan langkah berikutnya.
- Delete: konfirmasi sebelum tindakan destruktif.
- Loading: indikator yang proporsional, bukan layar kosong.
- Empty state: menjelaskan kondisi dan menawarkan aksi berikutnya.

### 9.3 Hover, focus, active

- Hover memberi perubahan surface atau border secara halus.
- Focus keyboard harus terlihat jelas dengan focus ring yang kontras.
- Active navigation harus konsisten di semua halaman.
- Jangan membuat state interaktif hanya bergantung pada perubahan warna yang sangat tipis.

---

## 10. Light & Dark Mode Behavior

Kedua mode adalah bagian penuh dari desain, bukan mode tambahan yang sekadar membalik warna.

Checklist implementasi:

- Semua warna UI menggunakan semantic tokens, bukan hex yang tersebar di komponen.
- Komponen diuji dalam kedua mode.
- Ilustrasi, chart, grid, border, shadow, dan overlay harus disesuaikan per mode.
- Status semantic tetap dapat dikenali di kedua mode.
- Theme selector mendukung Light, Dark, dan System.
- Pilihan pengguna dipertahankan saat kembali ke aplikasi.
- Perubahan tema tidak boleh menyebabkan layout shift.
- Pastikan initial theme diterapkan sebelum UI tampil untuk menghindari flash yang mengganggu.

---

## 11. Accessibility & Responsive Quality

Target minimal adalah pengalaman yang mendekati **WCAG 2.2 AA** untuk alur utama.

- Kontras teks normal minimal 4.5:1 dan teks besar minimal 3:1.
- Jangan menyampaikan status hanya melalui warna.
- Semua fungsi utama dapat diakses menggunakan keyboard.
- Focus indicator harus terlihat.
- Input memiliki label yang terhubung secara semantik.
- Gunakan heading secara berurutan dan landmark halaman yang tepat.
- Sediakan alt text untuk gambar bermakna; gambar dekoratif diabaikan oleh screen reader.
- Komponen interaktif memiliki accessible name.
- Layout tidak membutuhkan horizontal scrolling pada lebar mobile umum.
- Ukuran target sentuh cukup besar dan memiliki jarak yang memadai.
- Pastikan zoom browser tidak merusak layout atau menghilangkan fungsi.

Kontras pasangan warna wajib diuji dalam implementasi akhir. Nilai palette dalam dokumen ini adalah token desain awal, bukan pengganti pengujian aksesibilitas.

---

## 12. Empty, Loading, Error & Success States

Setiap halaman dan komponen data harus memiliki state yang dirancang, bukan hanya tampilan ketika sudah ada data.

### Empty state

- Gunakan judul yang menjelaskan kondisi.
- Tambahkan satu kalimat singkat tentang apa yang bisa dilakukan.
- Tampilkan satu aksi utama yang relevan.
- Ilustrasi bersifat opsional dan sederhana; jangan menambah dekorasi yang tidak membantu.

Contoh:

- Belum ada semester: `Your academic year starts here.` → Create semester.
- Belum ada jadwal: `No schedule for today.` → Add schedule.
- Belum ada deadline: `Nothing due yet.` → Add deadline.
- Belum ada file: `Keep your study links in one place.` → Add a link.

### Loading state

- Gunakan skeleton yang mendekati bentuk konten asli.
- Hindari spinner besar untuk seluruh halaman jika hanya satu panel yang sedang memuat.

### Error state

- Jelaskan bagian mana yang gagal.
- Berikan aksi retry bila relevan.
- Jangan menghapus input pengguna ketika penyimpanan gagal.

### Success state

- Gunakan feedback singkat dan tidak menghalangi alur.
- Hindari modal sukses untuk aksi sederhana.

---

## 13. Content & Microcopy

Gunakan bahasa yang lugas, hangat, dan tidak terlalu formal.

- Utamakan label yang singkat dan familiar.
- Gunakan kalimat aktif untuk aksi.
- Hindari istilah teknis database atau istilah internal sistem pada UI.
- Konsisten dalam penulisan tanggal, waktu, status, dan nama kategori.
- Untuk konteks Indonesia, gunakan format waktu 24 jam dan format tanggal lokal yang mudah dibaca. Format penyimpanan tanggal tetap mengikuti standar data aplikasi.

Contoh microcopy:

| Situasi | Copy yang disarankan |
|---|---|
| Membuat data | `Add schedule`, `Add deadline`, `Add course` |
| Menyimpan | `Save changes` |
| Menghapus | `Delete item` |
| Selesai | `Completed` |
| Belum selesai | `Not completed` |
| Tenggat lewat | `Overdue` |
| Belum ada data | `Nothing here yet` |

---

## 14. Design Tokens & Implementation Guidance

### 14.1 Token strategy

Buat token berdasarkan fungsi, bukan berdasarkan nama warna. Komponen sebaiknya menggunakan `--background`, `--surface`, `--text-primary`, `--accent`, dan token semantic lainnya, bukan memakai hex secara langsung.

Contoh struktur CSS awal:

```css
:root {
  color-scheme: light;
  --background: #F4F0E8;
  --surface: #FBF8F2;
  --surface-raised: #FFFDF8;
  --surface-muted: #EAE3D8;
  --text-primary: #29251F;
  --text-secondary: #6B6258;
  --text-muted: #897F73;
  --border: #DCD3C6;
  --border-strong: #BFB3A3;
  --accent: #A6533A;
  --accent-soft: #F0DDD4;
  --accent-secondary: #C99A54;
  --highlight: #F1E2C8;
}

[data-theme="dark"] {
  color-scheme: dark;
  --background: #1E1D1A;
  --surface: #272521;
  --surface-raised: #302D27;
  --surface-muted: #343027;
  --text-primary: #F3EEE5;
  --text-secondary: #C2B8AA;
  --text-muted: #968B7B;
  --border: #403A32;
  --border-strong: #62584A;
  --accent: #D27A5C;
  --accent-soft: #493027;
  --accent-secondary: #E5B77C;
  --highlight: #4A3D2B;
}
```

Contoh di atas adalah fondasi token. Tambahkan token untuk status, overlay, focus ring, chart, dan komponen lain ketika kebutuhannya muncul.

### 14.2 Component implementation

- Bangun komponen dasar yang reusable: Button, Input, Select, Dialog/Sheet, Badge, Tooltip, EmptyState, PageHeader, dan Surface.
- Pisahkan komponen visual dari aturan domain agar komponen tidak mengandung logika bisnis yang tidak perlu.
- Gunakan semantic HTML dan komponen aksesibel.
- Jangan membuat abstraksi komponen terlalu dini. Ekstrak komponen ketika pola visual/perilakunya memang berulang.
- Pastikan komponen inti diuji di desktop, mobile, light, dan dark.

### 14.3 Chart & contribution grid

- Gunakan visualisasi khusus untuk progres kehadiran dan summary, bukan chart dekoratif di setiap halaman.
- Grid pertemuan harus dapat dibaca tanpa hover; tooltip hanya menambah detail.
- Berikan legenda dan ringkasan angka.
- Pastikan warna grid memiliki perbedaan yang cukup pada kedua tema.

---

## 15. Do & Don't

### Do

- Gunakan editorial heading untuk memberi identitas.
- Jaga komposisi grid dan alignment tetap presisi.
- Gunakan ruang kosong untuk memberi napas pada konten.
- Jadikan jadwal dan deadline mudah dipindai.
- Gunakan terracotta dan ochre secara terarah.
- Rancang light dan dark mode secara bersamaan.
- Buat contribution grid sebagai visual khas untuk progres pertemuan.

### Don't

- Jangan memenuhi semua area dengan card.
- Jangan menggunakan gradient, glow, atau glassmorphism secara berlebihan.
- Jangan memakai terlalu banyak warna status.
- Jangan mengandalkan warna tanpa label atau ikon.
- Jangan memakai font display untuk seluruh body text.
- Jangan membuat dashboard penuh statistik yang tidak membantu tindakan berikutnya.
- Jangan membuat mobile layout sekadar versi desktop yang dipersempit.

---

## 16. Definition of Done — Design

Sebuah halaman dianggap sesuai dengan design system ini bila:

- [ ] Menggunakan semantic color tokens, bukan warna hardcoded yang tersebar.
- [ ] Tersedia dalam light mode dan dark mode.
- [ ] Hirarki heading, body, dan metadata konsisten.
- [ ] Layout responsif dan nyaman di laptop maupun ponsel.
- [ ] Memiliki loading, empty, error, dan success state yang relevan.
- [ ] Interaksi memiliki hover, focus, active, disabled, dan loading state sesuai kebutuhan.
- [ ] Bisa digunakan dengan keyboard.
- [ ] Status tidak hanya dibedakan melalui warna.
- [ ] Tidak menggunakan dekorasi yang mengganggu keterbacaan.
- [ ] Pola visual konsisten dengan halaman lain.

---

## 17. Open Decisions for Implementation

Hal-hal berikut dapat diputuskan saat desain layar dan implementasi fitur dilakukan, tanpa mengubah arah visual utama:

- Detail final komposisi Dashboard dan prioritas panel setelah data nyata tersedia.
- Pilihan library kalender dan date/time picker.
- Bentuk final tampilan Schedule: calendar, weekly timeline, atau kombinasi list dan calendar.
- Detail interaksi contribution grid pada halaman Attendance.
- Ukuran final spacing, radius, dan breakpoint setelah diuji di perangkat nyata.
- Pengujian dan penyesuaian kontras akhir untuk seluruh pasangan warna.

Dokumen ini adalah **design baseline v1**. Perubahan berikutnya sebaiknya memperjelas atau menyempurnakan sistem yang sama, bukan mengganti identitas visual tanpa alasan produk yang kuat.

---

## 18. Implementation Notes (v1)

Dicatat saat Phase 1, Task 5. Tokens ada di `src/app/globals.css`.

### 18.1 Penyesuaian kontras

Pasangan warna diuji terhadap WCAG 2.2 AA (teks 4.5:1, batas komponen 3:1). Nilai berikut disesuaikan dari palette §3; hue dipertahankan, hanya kecerahan yang digeser.

| Token | Mode | Dokumen | Implementasi | Alasan |
|---|---|---|---|---|
| `--text-muted` | Light | `#897F73` | `#756C62` | 3.46:1 → 4.5:1 pada background |
| `--warning` | Light | `#98651F` | `#95631E` | 4.38:1 → 4.5:1 |
| `--text-muted` | Dark | `#968B7B` | `#9D9384` | 4.10:1 → 4.5:1 pada surface-raised |
| `--accent` | Dark | `#D27A5C` | `#D37E61` | 4.36:1 → 4.5:1 pada surface-raised |

Token baru:

- `--border-input` (light `#92887C`, dark `#7D7569`): tepi input dan select, minimal 3:1. `--border` tetap dipakai untuk garis pemisah struktural.
- `--accent-contrast`: teks di atas tombol terracotta.
- `--focus-ring`, `--overlay`.

### 18.2 Nama kelas Tailwind

| Token | Kelas |
|---|---|
| `--background`, `--surface`, `--surface-raised`, `--surface-muted` | `bg-background`, `bg-surface`, `bg-surface-raised`, `bg-surface-muted` |
| `--text-primary`, `--text-secondary`, `--text-muted` | `text-ink`, `text-ink-secondary`, `text-ink-muted` |
| `--border`, `--border-strong`, `--border-input` | `border-line`, `border-line-strong`, `border-line-input` |
| `--accent`, `--accent-soft`, `--accent-secondary`, `--highlight` | `*-accent`, `*-accent-soft`, `*-accent-secondary`, `*-highlight` |
| Semantic | `*-success`, `*-warning`, `*-danger`, `*-info` |
| Font | `font-sans` (DM Sans), `font-display` (Newsreader), `font-mono` (IBM Plex Mono) |

### 18.3 Keputusan lain

- Ikon: Lucide (`lucide-react`).
- Komponen UI dibuat sendiri dengan Tailwind, tanpa library komponen. Dasar yang tersedia: `buttonClasses()`, `PageHeader`, `EmptyState`, `Skeleton` / `PageSkeleton` di `src/components/ui/`.
- Tema disimpan di `localStorage` (`theme` = light/dark/system). Skrip inline di `<head>` memasang `data-theme` sebelum paint, dan transisi dimatikan sesaat ketika tema diganti.
- Tablet (640–1023 px) memakai pola mobile (top bar + bottom navigation). Sidebar muncul mulai 1024 px.
- Menu **More** di mobile adalah halaman `/more`, bukan sheet.
- Semester selector memakai `<select>` native agar aksesibel tanpa library tambahan.

---

## 19. Refinement Halaman (permintaan pengguna, belum dibuat)

Permintaan setelah pengguna mencoba build Phase 2 dengan data demo. Alasan umum: pengalaman terasa lebih menyenangkan jika halaman tidak hanya berisi daftar. Fitur ada di `FEATURES.md` bagian 16, status di `TASK.md` (Phase 2.5).

### 19.1 Dashboard

- Dashboard terlihat kosong. Tambahkan isi yang berguna, tetapi tata letak harus tetap bagus, unik, menarik, dan tidak biasa (bukan kumpulan kartu statistik generik).
- **Kotak kursus:** semua kursus sebagai kotak. Jika dipilih, muncul info singkat kursus dan navigasi ke Attendance, File Manager (sudah terfilter ke kursus itu), Schedule (terfilter ke kursus itu), dan lainnya.
- **Kutipan acak** (bahasa Inggris, API kutipan internasional) yang berubah tiap refresh atau halaman dibuka, disertai nama pembuat kutipan bila ada. Posisinya disesuaikan agar nyaman dilihat.
- **File terbaru diunggah** dan **file terbaru dibuka**.
- Ide tambahan yang cocok dengan layout. Catatan waktu terbaru bila fitur itu ada.

### 19.2 Schedule

- Kiri: kalender, sekitar 2/3 lebar. Kanan: daftar event, sekitar 1/3. Hanya daftar event yang bisa di-scroll, posisi kolom tetap.
- Mode kecil (switch) pada daftar: **event yang sudah lewat** (geser ke kiri) dan **event yang akan datang** (geser ke kanan). Tujuannya agar jelas mana event yang sudah dan belum selesai.
- Mobile: kolom ditumpuk, switch tetap ada. Switch harus bisa dipakai dengan keyboard dan tidak hanya lewat geser.

### 19.3 Deadlines

- Daftar deadline (Overdue, Today, Upcoming, Completed) memakai sekitar 2/3 layar. Di sebelahnya ada panel **saran pengerjaan** (sekitar 1/3) yang memperhitungkan prioritas dan batas waktu (aturan di `FEATURES.md` 16.3).
- Posisi (dikonfirmasi pengguna): daftar di kiri (2/3), panel saran di kanan (1/3). Kata "kanan" pada permintaan awal adalah salah ketik.
- Mobile: panel saran di atas daftar, ringkas.

### 19.4 Courses

- Dua tampilan yang bisa dipilih pengguna, mirip Google Drive: **daftar** (yang sekarang) dan **kartu persegi**. Kartu yang dipilih membuka info singkat dan navigasi yang sama dengan kotak kursus di dashboard. Pilihan diingat.

### 19.5 File Manager

- Tampilan seperti folder: setiap kursus adalah kotak tiruan folder yang mengarah ke halaman yang hanya memuat file kursus itu. File semua kursus tidak pernah ditampilkan bercampur.
- Filter di dalam folder berdasarkan jenis: Material, Summary, Task.

### 19.6 Attendance

- Kartu per kursus dipendekkan dan dibuat dua kursus per baris. Grid pertemuan dibuat lebih lebar ke bawah agar muat.

### 19.7 Masa depan: profil dan catatan waktu

- **Edit profil:** foto profil diunggah pengguna, ukurannya dibatasi, dan disimpan di Supabase Storage (dianggap sebagai server sendiri). Foto lama dihapus dari Storage saat pengguna mengganti atau menghapus foto. Nama, bio, dan sebagainya bisa diedit. Tidak ada username, pengenalnya adalah email.
- **Catatan waktu:** pengguna menulis catatan pada tanggal tertentu. Satu catatan terbaru tampil di dashboard, sisanya di profil.

### 19.8 Hasil pass aksesibilitas dan responsif (v1)

- axe-core: 0 pelanggaran pada 9 halaman workspace, dialog yang terbuka, dan detail kursus, di tema terang dan gelap, desktop (1280 px) dan mobile (390 px).
- Target sentuh minimal 44 px untuk semua kontrol (termasuk sidebar, toggle bulan/minggu, dan tautan aksi). Tidak ada scroll horizontal.
- Transparansi (`opacity`) tidak dipakai untuk status "selesai" karena menurunkan kontras. Gunakan warna teks sekunder, coret, dan label.
- Tombol hari di kalender memakai teks tersembunyi (`sr-only`) sebagai nama, bukan `aria-label`, agar nama cocok dengan teks yang terlihat.

### 19.9 Hasil implementasi (v1.1)

- **Dashboard:** sapaan dan tanggal, lalu jadwal hari ini (tanda Now / Next / Finished) di sebelah kartu kutipan bergaya jurnal (huruf display miring, tanda kutip besar, nama pembuat). Di bawahnya deadline terdekat (tanda "Do this first" pada yang teratas) dan "This week at a glance" (tujuh hari, titik = event, belah ketupat = deadline). Lalu kotak kursus, dan dua daftar link: baru ditambah dan baru dibuka. Kutipan dimuat sendiri sehingga halaman tidak menunggu API.
- **Schedule:** kalender kiri (2/3), panel daftar kanan (1/3) yang sticky dan hanya panel itu yang scroll. Switch Past / Upcoming memakai tab (klik, tombol panah, geser). Filter kursus di atas kalender.
- **Deadlines:** daftar kiri (2/3), panel "What to do next" kanan (1/3). Di mobile panel ada di atas.
- **Courses:** tombol List / Cards. Kartu persegi memuat kode (mono, warna aksen), nama, SKS, dan persen kehadiran.
- **File Manager:** kotak folder dengan tab kecil di kiri atas, jumlah link per jenis. Di dalam folder ada filter jenis dengan jumlah.
- **Attendance:** dua kartu per baris di layar besar, kotak pertemuan mengisi lebar kartu.
- Kartu kursus dan kotak dashboard memakai satu panel info yang sama (`CourseQuickPanel`).

### 19.10 Profil dan catatan waktu (v1.2)

- Sidebar bawah: kotak profil (foto bulat atau huruf pertama, nama, email) di atas Semesters, Settings, dan Log out. Di mobile, Profile ada di menu More.
- Halaman Profile: tiga kartu, yaitu Photo (ganti atau hapus, ada keterangan batas ukuran), About you (email, nama, bio dengan penghitung 500 karakter), dan Time notes (daftar catatan terbaru di atas, tambah dan ubah lewat dialog).
- Dashboard: kartu catatan terbaru di bawah kutipan (empat baris, tautan "All notes" ke bagian catatan di profil). Tanpa catatan, kartu mengajak menulis. Sapaan memakai nama depan.
- Foto bersifat dekoratif (`alt` kosong), nama dan email tetap ada sebagai teks.

---

## 20. Polish v1.0 (sudah dibuat)

Permintaan pengguna setelah mencoba Phase 2.5 dan profil. Rencana lengkap ada di `V1_PLAN.md`.

### 20.1 Header halaman: tanggal dan jam

- Kanan header halaman kosong. Isi dengan tanggal dan jam nyata dari perangkat pengguna, kecil dan tidak mencolok (teks sekunder, angka memakai font mono). Mengikuti bahasa yang dipilih. Di mobile pindah ke bawah judul.

### 20.2 Sapaan dan kartu ekspresi

- Sapaan dua baris: baris pertama sapaan sesuai waktu dengan nama depan (contoh "Good Night, Nao."), baris kedua kalimat ramah yang acak (contoh "How are you today?", "What do you do now?", "Let's check your track"). Berganti tiap halaman dibuka.
- Sapaan diganti menjadi kartu di bagian atas dashboard. Di kartu ada ekspresi (gaya `(>_<)`) yang bergerak dan berganti acak secara real time, sapaan di sebelahnya. Kartu di bawah sapaan bergeser ke bawah kartu ini.
- Kondisi mendesak (tugas belum selesai dan sisa waktu kurang dari 3 jam): ekspresi panik, kartu berwarna mencolok, ada keterangan tugas mana yang belum selesai dan ajakan mengerjakannya secepatnya. Warna tidak boleh menjadi satu-satunya penanda. Gerakan berhenti jika pengguna memilih `prefers-reduced-motion`.

### 20.3 Logo

- File sumber: `src/icons/logo-icon-light.svg` dan `logo-icon-dark.svg` (huruf D dengan berlian kecil di dalam kotak membulat). Pakai versi terang di tema terang dan versi gelap di tema gelap. Dipakai di sidebar, top bar mobile, halaman login, favicon, dan ikon aplikasi. Blok metadata di dalam file dibuang pada salinan yang disajikan.

### 20.4 Latar belakang

- Latar tidak polos: garis-garis halus (usulan: garis seperti buku catatan), kontras sangat rendah, warna berbeda untuk terang dan gelap, tidak boleh menurunkan kontras teks. Kartu tetap memakai warna permukaan penuh.

### 20.5 Animasi memuat

- Lingkaran seperti planet dengan garis putus-putus yang mengelilinginya secara diagonal (terlihat 3D). Geraknya cepat, lambat, cepat, lambat, berulang. Menggantikan bayangan kartu kosong. Warna dari token tema. Jika `prefers-reduced-motion`, tidak berputar. Ditampilkan setelah jeda singkat agar tidak berkedip pada halaman yang cepat. Label "Loading" untuk pembaca layar.

### 20.6 Kredit

- Teks kecil dan redup: "Your Deadlines · dibuat oleh Nnaory · 2026", di bagian bawah halaman Settings (blok About, dengan tautan ke profil GitHub) dan kecil di halaman login. Tidak di sidebar atau dashboard.

### 20.7 Dua bahasa

- Pilihan bahasa di Settings (English default, Bahasa Indonesia). Teks Indonesia lebih panjang: periksa tombol, tab, dan kotak sempit di kedua bahasa. Format tanggal dan jam mengikuti bahasa.

### 20.8 Hasil implementasi

- **Kartu ekspresi:** kartu lebar penuh di atas dashboard. Kiri: kotak wajah teks (font mono besar, latar `accent-soft`), kanan: sapaan dua baris. Wajah berganti acak tiap 1,6 sampai 4 detik (tidak pernah sama dua kali berturut-turut), tiap wajah punya gerakan singkat sendiri (memantul, membesar, melirik ke kiri atau kanan, miring, goyang). Berhenti jika tab tersembunyi atau `prefers-reduced-motion`.
- **Mode panik:** kartu merah (`bg-danger` dengan teks `accent-contrast`, kontras diuji di kedua tema), wajah panik berganti cepat dan bergetar, ada denyut cincin di sekeliling kartu, judul menyebut tugas yang belum selesai, ada sisa waktu dan ajakan menyelesaikannya, dan tombol ke halaman Tenggat. Berlaku bila ada tugas terbuka dengan sisa waktu kurang dari 3 jam atau baru lewat kurang dari 3 jam.
- **Animasi memuat:** planet dengan cincin putus-putus miring (separuh belakang lebih pudar dan di belakang planet, separuh depan di depannya), ukuran sm, md, lg. Muncul setelah 150 ms.
- **Latar:** garis tipis tiap 32 px dari token `--bg-line`.
- **Logo:** satu komponen yang memakai warna tema; favicon mengikuti skema warna sistem.
- **Impor jadwal:** dialog lebar, tiap baris punya kotak centang, jam, pengulangan, pilihan mata kuliah dan kategori. Daftar "Dilewati" bisa dibuka, lengkap dengan alasan.

---

## 21. Rencana v1.1 (belum dibuat)

Rencana lengkap ada di `V1_1_PLAN.md`. Bagian ini hanya aturan tampilan dan gerak.

### 21.1 Kartu sapaan di footer dan karakter

- Kartu kecil (sekitar 320 px) tetap di bagian bawah, condong ke kanan, di setiap halaman workspace. Lapisannya di atas konten halaman dan di bawah dialog. Di mobile kartu berada di atas bottom nav, versi ringkas. Halaman diberi padding bawah sebesar tinggi kartu supaya baris terakhir tetap terjangkau. Ada tombol kecil untuk melipat kartu menjadi tab kecil (pilihan diingat).
- Karakter anime setengah badan berdiri di garis bawah kartu dan lebih besar dari kartu: bagian bawah gambar terpotong di garis bawah kartu, kepala, leher, dan bahu naik melewati garis atas kartu. Lebar sekitar 200 sampai 240 px. Teks kartu ada di sisi kiri atau di bawah wajah, tidak menutupi wajah. Gambar dekoratif (`alt` kosong).
- Sembilan emosi: idle, blink, talking, happy, thinking, worried, sleepy, waving, blushing. Gambar ditumpuk dan dimuat lebih dulu, pergantian berupa cross-fade singkat dengan sedikit "pop". Kepala dan bahu harus di posisi sama pada semua gambar.
- Gerak hanya dengan CSS (`transform` dan `opacity`): napas pelan, goyang halus, lompat kecil saat senang, gemetar saat cemas, mengangguk saat bicara, miring saat berpikir, tangan melambai, terkulai saat mengantuk. Efek kecil: kilau (happy), hati melayang (blushing), tetes keringat (worried), "Zzz" (sleepy), tanda tanya (thinking). Paling banyak sekitar 6 efek sekaligus, dihapus setelah selesai.
- Klik mengganti emosi (tidak pernah sama dua kali berturut-turut) dan ucapan. Ucapan tampil di gelembung yang diketik huruf demi huruf, lalu hilang setelah beberapa detik. Pesan yang sama tetap ada sebagai teks di kartu untuk pembaca layar. Gelembung bukan live region.
- Kondisi mendesak (kurang dari 3 jam): kartu berwarna mencolok (`bg-danger`, teks `accent-contrast`), cincin berdenyut, karakter `worried`, nama tugas, sisa waktu, ajakan, dan tombol ke Tenggat. Warna bukan satu-satunya penanda: ada ikon dan teks. Jika kartu dilipat, lencana bahaya tetap terlihat.
- Placeholder chat: kolom ketik dan tombol kirim dinonaktifkan dengan teks "Chat is coming soon". Tidak bisa difokus dan tidak mengirim apa pun.
- `prefers-reduced-motion`: napas, goyang, denyut, efek, dan pengetikan berhenti. Wajah tetap berganti.

### 21.2 Timer Pomodoro

- Kartu di bagian paling bawah dashboard dan bagian "Other features" di bawah bio profil, keduanya menampilkan timer yang sama. Tidak ada menu di sidebar.
- Cincin kemajuan dengan waktu sisa besar (font mono), fase ditulis dengan teks dan ikon (Focus, Short break, Long break), tombol Start/Pause, Reset, Skip. Pengaturan durasi ada di bagian yang bisa dibuka di kartu. Bukan live region per detik: satu pengumuman saat fase selesai.

### 21.3 Dinding catatan waktu

- Di profil: kartu kecil "Time-notes wall" di area kosong sebelah kanan, berisi pratinjau kotak-kotak dan jumlah catatan di papan dan di penyimpanan. Dibuka dengan tombol, lalu papan membesar dari posisi kartu itu (animasi singkat, tanpa animasi saat reduced motion), memenuhi layar dengan fokus terkunci di dalamnya. Tombol tutup terlihat, Escape menutup.
- Papan bermotif kotak-kotak (token tema, kontras sangat rendah). Semua catatan berukuran sama, tampak seperti kertas (warna dan kemiringan kecil dari hash id catatan), boleh bertumpuk. Catatan yang diangkat atau baru dilepas berada paling atas.
- Folder di pojok kanan bawah papan: lepaskan catatan ke folder untuk menyimpannya (hilang dari papan tapi tetap ada). Klik folder membuka manajer: daftar catatan tersimpan, pilih satu, "Add to board". Ubah dan hapus (dengan konfirmasi) juga ada di sini.
- Alternatif tanpa drag: fokus dengan Tab, panah menggeser (Shift untuk langkah besar), tombol "Move to storage". Fokus selalu terlihat. Target sentuh minimal 44 px.
- Ringan: tanpa blur, tanpa `backdrop-filter`, satu bayangan kecil, `will-change` hanya pada catatan yang sedang diseret.

### 21.4 Hapus akun

- Kartu "Danger zone" di bagian bawah Settings, dengan batas jelas dan ikon peringatan (bukan hanya warna merah). Dialog berisi penjelasan singkat apa yang dihapus (semua data dan foto profil), bahwa ini tidak bisa dibatalkan, kolom email dan kata sandi, serta tombol hapus yang baru aktif setelah email cocok. Fokus awal pada kolom email (perilaku bawaan Dialog).

## 22. Rencana v1.2 (belum dibuat)

Rencana lengkap ada di `V1_2_PLAN.md`. Bagian ini hanya aturan tampilan dan gerak.

### 22.1 Karakter 1:1 dan emosi angry

- Gambar persegi 1000 x 1000 px, sepuluh emosi (ditambah `angry`). Aturan penempatan sama seperti 21.1: bagian bawah gambar terpotong di garis bawah kartu, kepala naik melewati garis atas kartu.
- Kondisi mendesak punya dua tingkat. Kurang dari 3 jam: kartu mencolok, karakter `worried`. Kurang dari 1 jam: kartu tetap mencolok, karakter `angry`, teks lebih tegas, efek tanda marah kecil di dekat kepala dan guncangan lebih kuat. Tingkat ditandai dengan ikon dan teks, bukan hanya warna. Lencana di kartu yang dilipat juga memakai ikon dan teks. Dengan reduced motion efek dan guncangan berhenti, wajah tetap berganti.

### 22.2 Popup detail jadwal dengan dua panel

- Klik acara (di kalender, di daftar sebelah kiri kalender, dan di "Today's schedule" dashboard) membuka kotak detail kecil: judul, tanggal dan jam, lokasi, mata kuliah, kategori, catatan, status centang. Tombol: Edit, Attendance (hanya acara `class` yang punya mata kuliah), dan tombol tutup (X, juga Escape).
- Menekan Edit atau Attendance menggeser kotak detail sedikit ke kiri, lalu panel yang dipilih (form edit atau kotak presensi) muncul di sebelah kanannya. Menekan tombol yang lain menukar panel. Setiap panel punya tombol tutup sendiri: menutup panel mengembalikan detail ke tengah, menutup detail menutup semuanya. Escape menutup panel dulu, baru detail.
- Di layar kecil tidak ada tempat untuk dua kotak: panel menggantikan detail di popup yang sama dengan tombol "Back". Dengan reduced motion geseran diganti perubahan langsung.
- Satu dialog dengan fokus terkunci. Fokus kembali ke acara yang membukanya. Geseran tidak memindahkan fokus kecuali ke judul panel yang baru.
- Pintasan: tombol ikon "Attendance" (target 44 px, label teks untuk pembaca layar) di setiap acara kelas pada daftar kiri kalender dan di jadwal dashboard. Membukanya langsung menampilkan detail yang sudah bergeser dan kotak presensi terbuka. Acara yang sudah dicentang menampilkan tanda centang dan teks "Attended" atau "Absent", bukan hanya warna. Kelas yang belum mulai: tombol nonaktif dengan alasan singkat.
- Kotak presensi: judul (acara, tanggal, mata kuliah), dua pilihan besar Present dan Absent, nomor pertemuan, "Files from this class" dengan baris "Add a link" (opsional: kategori, judul, URL), tombol Save, Remove check, dan Close.

### 22.3 Statistik

- Entri baru "Statistics" di sidebar dan di menu "More" mobile. Urutan bagian: Academic overview, Course documentation, Attendance, Deadlines, Academic activity, Semester highlights.
- Grafik dibuat sendiri dari elemen biasa dan token tema: progress bar, baris batang, dan contribution grid. Tidak ada library grafik. Setiap grafik punya angka sebagai teks. Sel grid punya label teks (tanggal dan nilai) dan tidak memakai warna saja. Data yang belum ada tampil "no data yet", bukan 0. Catatan singkat menjelaskan bahwa jumlah file tugas bukan tanda tugas selesai dan jadwal bukan bukti kehadiran.
- Kartu sorotan memakai kata netral ("needs attention" dengan alasannya), bukan nilai atau peringkat.

### 22.4 Kotak surat

- Entri "Mailbox" di sidebar dan menu "More" dengan lencana jumlah belum dibaca (angka, bukan hanya titik). Daftar pesan terbaru di atas (label jenis, judul, tanggal, tanda belum dibaca dengan teks). Tampilan pesan: judul, tulisan "Message from the developer", tanggal, isi sebagai teks biasa dengan baris baru dipertahankan, tautan tidak bisa diklik. Tombol Delete dengan konfirmasi "This cannot be undone". Tanpa banner, tanpa gambar, tanpa balasan.

### 22.5 Popup chat AI

- Pola yang sama dengan dinding catatan: popup di atas halaman (halaman di belakang digelapkan), tumbuh dari kartu sapaan (langsung tanpa animasi saat reduced motion), fokus terkunci, tombol tutup terlihat, Escape menutup. Bisa ditutup dan dibuka lagi tanpa kehilangan percakapan (selama tab terbuka). Tombol "New chat" menghapusnya.
- Isi: gambar karakter dengan emosi mengikuti keadaan (menunggu: thinking, mengetik: talking, selesai: happy atau worried), daftar pesan (pengguna dan karakter dibedakan oleh posisi dan label, bukan hanya warna), kolom ketik, tombol kirim, sisa pertanyaan hari ini ("7 of 10 questions left today"), dan satu baris "The character can be wrong". Jawaban teks biasa, area live region sopan yang diumumkan sekali per jawaban selesai.
- Keadaan: belum dinyalakan (penjelasan dan tombol menyalakan), mengirim, jawaban, galat, batas harian tercapai, kunci belum diatur.

### 22.6 Reset akun

- Kartu "Reset account" di "Danger zone" Settings, di atas "Delete account", dengan ikon peringatan. Dialog: penjelasan (semua data dihapus, email dan kata sandi tetap, harus masuk lagi), kolom email dan kata sandi, tombol aktif setelah email cocok. Gaya sama seperti 21.4.

## 23. v1.3: masuk dengan Google dan PWA

- **Tombol Google** di halaman masuk dan daftar: di bawah formulir, dipisah garis "or" (atau), gaya `secondary` selebar formulir, tinggi 44 px, logo G berwarna (dekoratif, `aria-hidden`) dan teks "Continue with Google". Galat tampil di bawah tombol (`role="alert"`).
- **Settings, "Sign-in methods":** kartu setelah "Account". Dua baris (Email and password, Google) dengan keadaan ditulis kata dan ikon (centang atau garis), bukan warna saja. Tombol "Connect Google" hanya bila Google belum terhubung. Akun tanpa kata sandi mendapat satu kalimat penjelasan, tanpa tombol membuat kata sandi.
- **Dialog hapus dan reset untuk akun tanpa kata sandi:** tidak ada kolom kata sandi, ada satu kalimat penjelasan. Bila masuk terakhir terlalu lama, galat tampil dan di bawah formulir muncul tombol "Sign in again with Google" (formulir terpisah, tidak bersarang).
- **Halaman offline** (`public/offline.html`): kartu tunggal di tengah dengan logo, judul, satu kalimat, dan tombol "Try again" (44 px). Warna dari token yang sama, mengikuti tema tersimpan atau sistem. Dua bahasa di dalam berkas.
- **Warna bilah browser** (`theme-color`): terang `#f4f0e8`, gelap `#1e1d1a`, mengikuti tema sistem.
