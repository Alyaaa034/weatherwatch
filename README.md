# WeatherWatch

Tugas UAS Microservices Architecture (RPL-MSA01), Group C: **Weather Monitoring & Subscription System**.

## Studi Kasus
Sistem mengambil data cuaca dari external API (Open-Meteo) berdasarkan lokasi. Pengunjung bisa melihat dan mencari cuaca tanpa login. Login hanya diperlukan untuk menyimpan lokasi favorit dan berlangganan notifikasi di dalam aplikasi.

## Fitur
**Tanpa login**
- Landing page langsung menampilkan cuaca (lokasi awal: Jakarta)
- Pencarian lokasi: suhu, kelembapan, kondisi, dan prakiraan
- Refresh data cuaca secara manual

**Dengan login**
- Registrasi dengan verifikasi email (password minimal 8 karakter: huruf besar, kecil, angka, dan simbol), login, ubah nama dan password
- Simpan dan hapus lokasi favorit
- Berlangganan dan berhenti berlangganan notifikasi kota
- Notifikasi di dalam aplikasi saat data cuaca kota langganan diperbarui
- Data yang lebih lengkap (grafik 24 jam, peluang hujan, indeks aktivitas)

**Keandalan**
- Jika Open-Meteo gagal, data terakhir tetap ditampilkan beserta waktu pembaruannya
- Kota langganan diperbarui otomatis tiap `REFRESH_INTERVAL_MINUTES` menit (tambahan, di luar kebutuhan wajib)

## Technology Stack
| Bagian | Teknologi | Alasan |
|---|---|---|
| Frontend | React, Vite, Tailwind CSS, Recharts | Ringan, cepat dikembangkan, mudah dibuat responsif |
| API Gateway | Node.js, Express | Satu pintu masuk dan tempat verifikasi JWT |
| Weather Service | Python, Flask | Sintaks ringkas untuk mengambil dan mengolah data API |
| Database cuaca | MongoDB | Data cuaca berbentuk JSON, cocok disimpan sebagai dokumen |
| Subscription Service | Node.js, Express | Cocok untuk REST API dan consumer RabbitMQ |
| Database pengguna | MySQL | User, favorit, langganan, dan notifikasi saling berelasi |
| Message broker | RabbitMQ | Event `weather.updated` secara asynchronous |
| Email | Nodemailer (Gmail SMTP atau Mailpit) | Verifikasi akun |
| Deployment | Docker Compose | Semua komponen jalan dengan satu perintah |

## Arsitektur
![Diagram arsitektur](docs/arsitektur.png)
Penjelasan lengkap: [docs/arsitektur.md](docs/arsitektur.md)

## Resilience Pattern
| Pattern | Penerapan |
|---|---|
| Timeout | Weather Service ke Open-Meteo 5 detik; Gateway ke service 20 detik |
| Retry | Panggilan Open-Meteo dicoba maksimal 3 kali, jeda 1 detik |
| Fallback | Data terakhir di MongoDB ditampilkan dengan tanda `stale` |

Tambahan: queue RabbitMQ durable dan pesan persistent, sehingga event yang sudah masuk antrean tetap tersimpan saat Subscription Service mati.

## Struktur Folder
```
frontend/              aplikasi web React
gateway/               API Gateway
weather-service/       service cuaca (Flask + MongoDB)
subscription-service/  akun, favorit, langganan, notifikasi (Express + MySQL)
docs/                  arsitektur, dokumentasi API, hasil pengujian
tests/e2e.ps1          tes end-to-end dan simulasi kegagalan
docker-compose.yml
.env.example
```

## Konfigurasi
Salin contoh konfigurasi, lalu ganti nilainya.

```powershell
Copy-Item .env.example .env   # Windows
```
```bash
cp .env.example .env          # Linux / macOS
```

| Variabel | Fungsi |
|---|---|
| `MONGO_USER`, `MONGO_PASSWORD`, `MONGO_DB` | Database Weather Service |
| `MYSQL_ROOT_PASSWORD`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DB` | Database Subscription Service |
| `RABBITMQ_USER`, `RABBITMQ_PASSWORD` | Akun RabbitMQ |
| `JWT_SECRET` | Kunci tanda tangan token, isi dengan teks acak yang panjang |
| `GATEWAY_PORT`, `FRONTEND_PORT` | Port di komputer. Biarkan 3000 dan 5173, karena alamat ini juga dipakai untuk CORS dan link verifikasi |
| `SMTP_USER`, `SMTP_PASS` | Opsional. Gmail dan App Password. Jika kosong, email masuk ke Mailpit |
| `REFRESH_INTERVAL_MINUTES` | Jeda pembaruan otomatis (default 15) |

File `.env` tidak ikut di-commit.

## Cara Menjalankan
Kebutuhan: Docker Desktop dan koneksi internet.

```bash
docker compose up -d --build
docker compose ps
```

Tunggu sampai MySQL berstatus *healthy*, lalu buka:

| Layanan | Alamat |
|---|---|
| Aplikasi | http://localhost:5173 |
| API Gateway | http://localhost:3000/health |
| Mailpit (email lokal) | http://localhost:8025 |
| RabbitMQ Management | http://localhost:15672 |

**Membuat akun:** daftar di aplikasi, lalu klik link verifikasi. Jika `SMTP_USER` kosong, buka email tersebut di Mailpit (http://localhost:8025). Link verifikasi harus dibuka di komputer yang menjalankan aplikasi.

Menghentikan: `docker compose down`. Tambahkan `-v` untuk ikut menghapus semua data.

## Cara Menguji
Jalankan dari folder proyek dengan akun yang sudah diverifikasi (Windows PowerShell):

```powershell
powershell -ExecutionPolicy Bypass -File .\tests\e2e.ps1 -Email "email-akun" -Password "password-akun"
```

Script ini menguji alur utama dan mematikan `weather-service` serta `subscription-service` secara bergantian, lalu menyalakannya lagi. Hasilnya ada di [docs/hasil-pengujian.md](docs/hasil-pengujian.md).

## Menelusuri Log
Semua service menulis log JSON dengan `request_id` yang diteruskan lewat header `X-Request-ID` dan isi event RabbitMQ.

```powershell
curl.exe -X POST http://localhost:3000/api/weather/refresh -H "X-Request-ID: demo-1" -H "Content-Type: application/json" -d '{\"city\":\"Padang\"}'
docker compose logs gateway weather-service subscription-service | Select-String "demo-1"
```

## Dokumentasi Lain
- [Arsitektur](docs/arsitektur.md)
- [Dokumentasi API](docs/api.md)
- [Hasil Pengujian](docs/hasil-pengujian.md)
