# HRD Executive Dashboard

Dashboard analitik HR interaktif untuk memantau headcount, turnover, gaji, dan performa karyawan, dengan **Google Sheets sebagai database** dan **Google Apps Script sebagai REST API**.

**🔗 Live demo:** https://rafisasputra1999.github.io/hrd-dashboard/
*(Demo publik berjalan di mode preview dengan data sampel. Perubahan data tersimpan di memori browser saja.)*

![Overview](screenshots/overview.png)

## Fitur

- **Overall Overview:** 4 KPI (populasi, active, terminated/turnover, rata-rata gaji & rating) dan 5 visualisasi (departemen, gaji per departemen, gender, performance rating, top departemen).
- **Slicer interaktif:** filter Departemen, Status, Gender, dan Rating (multi-pilih). Semua KPI dan grafik ikut berubah. Klik batang grafik untuk memfilter departemen.
- **Responsif:** slicer berupa sidebar sticky di layar lebar dan panel yang bisa dibuka/ditutup di HP/tablet.
- **Kelola Data (CRUD):** tambah karyawan, **update status** (Active/Terminated) dengan tanggal terminasi, hapus data, plus pencarian dan filter status.
- **Mode preview otomatis:** tanpa `API_URL`, dashboard memakai data sampel sehingga bisa langsung dicoba.

## Tech Stack

HTML, CSS (Bootstrap 5), JavaScript (vanilla), Chart.js, Google Apps Script, Google Sheets.

## Menjalankan dengan Google Sheets sendiri

1. Buat Google Sheet dengan tab bernama **`Employees`** dan impor `data/employees-sample.csv` (header baris pertama harus persis sama):
   `EmployeeID, FullName, Department, JobTitle, Email, Gender, HireDate, TerminationDate, Salary, ManagerID, PerformanceRating, Status`
2. Buka **Extensions → Apps Script**, tempel isi `apps-script/Code.gs`.
3. **Deploy → New deployment → Web app**, Execute as: *Me*, Who has access: *Anyone*. Salin URL `/exec`.
4. Di `index.html`, ganti `API_URL = "URL_WEB_APP_ANDA"` dengan URL tersebut.
5. Buka `index.html` di browser. Setelah mengubah kode Apps Script, buat **New version** di Manage deployments agar URL menjalankan kode terbaru.

> ⚠️ Karena akses Web App "Anyone" dan `API_URL` terlihat di source code, jadi data yang dipakai adalah data  dummy karyawan dan jangan commit URL pribadi ke repo publik.

## API (Apps Script)

| Method | Body | Fungsi |
|---|---|---|
| `GET` | - | Ambil semua karyawan: `{ status, total, data }` |
| `POST` | `{ action: "create", ...fields }` | Tambah karyawan (cek ID ganda) |
| `POST` | `{ action: "update", EmployeeID, Status, TerminationDate }` | Ubah status, tanggal terminasi divalidasi |
| `POST` | `{ action: "delete", EmployeeID }` | Hapus karyawan |

## Pelajaran selama membangun

- Apps Script Web App tidak menangani preflight CORS, jadi POST memakai `Content-Type: text/plain` agar tetap request sederhana.
- Perubahan kode Apps Script baru berlaku setelah membuat versi deployment baru.
- Data dari Sheets dinormalisasi (nama kolom dan nilai Status) agar dashboard tahan terhadap perbedaan penulisan.
- Validasi dilakukan di klien dan server (status, format tanggal, tanggal terminasi tidak sebelum tanggal masuk).

## Lisensi

MIT
