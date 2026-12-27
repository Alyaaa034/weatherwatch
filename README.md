# WeatherWatch

Proyek ini adalah tugas UAS mata kuliah Microservices Architecture (studi kasus Group C: Weather Monitoring & Subscription System). Aplikasi ini dibuat dari awal untuk memantau cuaca berdasarkan lokasi dan mengirim notifikasi di dalam aplikasi saat data cuaca diperbarui.

## Rencana Fitur

Semua fitur berikut masih berupa rencana dan belum diimplementasikan:

- Halaman utama yang langsung menampilkan cuaca suatu lokasi tanpa perlu login.
- Pencarian lokasi untuk melihat suhu, kelembapan, kondisi, dan prakiraan cuaca dari Open-Meteo.
- Penyimpanan data cuaca terakhir sebagai cadangan jika API Open-Meteo gagal diakses.
- Login dan registrasi pengguna dengan JWT untuk menyimpan lokasi favorit dan berlangganan notifikasi.
- Notifikasi di dalam aplikasi setiap kali data cuaca lokasi langganan diperbarui lewat event `weather.updated`.

## Pilihan Teknologi

- **React (Vite)**: dipakai untuk frontend karena ringan, cepat saat pengembangan, dan mudah dibuat responsif.
- **Express.js (API Gateway)**: dipakai sebagai satu-satunya pintu masuk dari frontend sekaligus tempat verifikasi token JWT.
- **Python Flask (Weather Service)**: dipakai untuk mengambil data dari Open-Meteo karena sintaks Python ringkas dan mudah dibaca.
- **MongoDB**: dipakai oleh Weather Service karena data cuaca dari API berbentuk JSON sehingga cocok disimpan sebagai dokumen.
- **MySQL**: dipakai oleh Subscription Service karena data user, lokasi favorit, langganan, dan notifikasi saling berelasi.
- **RabbitMQ**: dipakai sebagai message broker untuk mengirim event `weather.updated` secara asynchronous antar-service.
- **Docker Compose**: dipakai supaya semua database dan service bisa dijalankan bersamaan dengan satu perintah.

## Rencana Arsitektur

Seluruh permintaan dari `frontend` nantinya masuk lewat `gateway`. Data cuaca diurus oleh `weather-service` (MongoDB), sedangkan data akun, favorit, langganan, dan notifikasi diurus oleh `subscription-service` (MySQL). Keduanya terhubung lewat RabbitMQ untuk pertukaran event `weather.updated`.

Diagram arsitektur dan dokumentasi API akan ditaruh di folder `docs/` pada tahap berikutnya.

## Struktur Folder

- `frontend/` - aplikasi web React 
- `gateway/` - API Gateway Express 
- `weather-service/` - service cuaca Flask + MongoDB 
- `subscription-service/` - service user dan notifikasi Express + MySQL
- `docs/` - tempat diagram arsitektur dan catatan pengujian
- `docker-compose.yml` - konfigurasi container Docker
- `.env.example` - contoh environment variable

## Konfigurasi Awal

Salin file `.env.example` menjadi `.env`, lalu isi nilainya sesuai kebutuhan lokal:

```bash
cp .env.example .env
```

Port default yang dipakai untuk tiap layanan:
- `FRONTEND_PORT=5173`
- `GATEWAY_PORT=3000`
- `WEATHER_SERVICE_PORT=3001`
- `SUBSCRIPTION_SERVICE_PORT=3002`

File `.env` tidak ikut di-commit ke Git supaya password tetap aman.

## Cara Menjalankan (Tahap 1)

Saat ini `docker-compose.yml` baru menjalankan database dan message broker saja:

```bash
docker compose up -d
```

Setelah dijalankan, layanan yang aktif:
- MongoDB di port `27017`
- MySQL di port `3306`
- RabbitMQ di port `5672` dan tampilan webnya di `http://localhost:15672`

Langkah menjalankan service aplikasi dan pengujian akan ditambahkan setelah kodenya selesai dibuat.
