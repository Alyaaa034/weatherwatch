# Arsitektur Sistem

![Diagram arsitektur](arsitektur.png)

## Tanggung Jawab Komponen
| Komponen | Tugas | Database |
|---|---|---|
| Frontend | Tampilan; hanya memanggil API Gateway | - |
| API Gateway | Single entry point, verifikasi JWT, CORS, request ID, log | - |
| Weather Service | Ambil data Open-Meteo, cache 15 menit, fallback, publish event | MongoDB |
| Subscription Service | Akun, favorit, langganan, notifikasi, consume event, penjadwal | MySQL |

Setiap service hanya mengakses database miliknya sendiri. Subscription Service meminta data cuaca lewat REST, bukan membaca MongoDB.

## Keamanan
- Token JWT berlaku 24 jam, password disimpan sebagai hash bcrypt.
- Gateway memverifikasi JWT untuk favorit, langganan, notifikasi, dan profil.
- Gateway menghapus header `X-User-Id` kiriman client, lalu mengisinya dari token.
- Weather Service dan Subscription Service tidak membuka port ke komputer host.
- Data favorit dan langganan selalu disaring berdasarkan `user_id`.

## Alur Notifikasi (asynchronous)
```mermaid
sequenceDiagram
  participant FE as Frontend
  participant GW as Gateway
  participant WS as Weather Service
  participant MQ as RabbitMQ
  participant SS as Subscription Service
  FE->>GW: POST /api/weather/refresh
  GW->>WS: POST /weather/refresh
  WS->>WS: ambil Open-Meteo, simpan ke MongoDB
  WS->>MQ: publish weather.updated
  WS-->>GW: data cuaca
  GW-->>FE: data cuaca
  MQ->>SS: kirim event
  SS->>SS: buat notifikasi untuk tiap pelanggan kota
  FE->>GW: GET /api/notifications (tiap 15 detik)
  GW->>SS: GET /notifications
  SS-->>FE: daftar notifikasi (lewat gateway)
```

Event juga terbit saat pencarian cuaca mengambil data baru (cache kosong atau lebih dari 15 menit) dan saat penjadwal berjalan.

Contoh isi event:
```json
{"city": "Padang", "updated_at": "2026-12-29T11:00:00+00:00", "temperature": 29.1, "rain_chance": 60, "request_id": "demo-1"}
```

Isi notifikasi: peringatan hujan jika peluang hujan 50% atau lebih, peringatan panas jika suhu 32°C atau lebih, selain itu info cuaca diperbarui.

## Penanganan Kegagalan
| Kondisi | Perilaku |
|---|---|
| Open-Meteo gagal | Retry, lalu data terakhir dengan `stale: true`. Jika belum ada data: 503 |
| Weather Service mati | Gateway membalas 503; favorit dan notifikasi tetap bisa dibaca |
| Subscription Service mati | Cuaca tetap bisa dilihat; event menunggu di antrean |
| RabbitMQ mati saat publish | Data cuaca tetap dikembalikan, event tersebut tidak terkirim dan dicatat di log |
| Koneksi consumer terputus | Disambungkan ulang tiap 3 detik |
