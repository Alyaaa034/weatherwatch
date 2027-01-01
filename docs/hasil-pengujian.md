# Hasil Pengujian

## 1. End-to-end dan simulasi kegagalan
- Tanggal: 29 Desember 2026
- Lingkungan: Windows, Docker Desktop
- Perintah: `tests/e2e.ps1` (semua request lewat API Gateway)
- Hasil: **15 PASS, 0 FAIL**

| No | Skenario | Diharapkan | Hasil |
|---|---|---|---|
| 1 | Health gateway | 200 | PASS |
| 2 | Cuaca Padang tanpa login | 200 | PASS |
| 3 | Cuaca tanpa parameter city | 400 | PASS |
| 4 | Kota tidak ada | 404 | PASS |
| 5 | Favorit tanpa token | 401 | PASS |
| 6 | Login password salah | 401 | PASS |
| 7 | Login benar | 200 + token | PASS |
| 8 | Subscribe Padang | 201 atau 409 | PASS |
| 9 | Refresh cuaca menambah notifikasi | jumlah bertambah | PASS |
| 10 | weather-service mati: cuaca | 503 | PASS |
| 11 | weather-service mati: favorit | 200 | PASS |
| 12 | weather-service dinyalakan lagi | pulih maks. 30 detik | PASS |
| 13 | subscription-service mati: refresh cuaca | 200 | PASS |
| 14 | subscription-service dinyalakan lagi | pulih maks. 30 detik | PASS |
| 15 | Event yang menunggu diproses setelah pulih | notifikasi bertambah | PASS |

## 2. Pengujian manual: external API tidak bisa diakses
Dilakukan saat pengembangan karena tidak termasuk di script.

| Langkah | Hasil |
|---|---|
| Ambil cuaca suatu kota saat internet menyala | Data tersimpan di MongoDB |
| Matikan WiFi, lalu refresh kota yang sama | Data lama tampil dengan `stale: true` dan waktu pembaruan terakhir; log `ERROR` lalu `WARN` |

Cara mengulang: ambil cuaca Padang, matikan internet, lalu klik **Refresh**.

## 3. Pengujian API dengan Insomnia
- Tanggal: 1 Januari 2027
- Semua request lewat API Gateway (`http://localhost:3000`)
- Hasil: **50 skenario, status sesuai harapan**
- Password, token, dan email pada screenshot sudah disensor

### A. Cuaca publik

| No | Skenario | Status | Hasil |
|---|---|---|---|
| 1 | Health gateway | 200 | Sesuai |
| 2 | Cuaca Padang tanpa login | 200 | Sesuai |
| 3 | Tanpa nama kota | 400 | Sesuai |
| 4 | Kota tidak ada | 404 | Sesuai |
| 5 | Refresh manual Padang | 200 | Sesuai |
| 6 | Refresh tanpa kota | 400 | Sesuai |

<details><summary>Lihat screenshot</summary>

**1. Health gateway (200)**

![1. Health gateway](screenshot/01.png)

**2. Cuaca Padang tanpa login (200)**

![2. Cuaca Padang tanpa login](screenshot/02.png)

**3. Tanpa nama kota (400)**

![3. Tanpa nama kota](screenshot/03.png)

**4. Kota tidak ada (404)**

![4. Kota tidak ada](screenshot/04.png)

**5. Refresh manual Padang (200)**

![5. Refresh manual Padang](screenshot/05.png)

**6. Refresh tanpa kota (400)**

![6. Refresh tanpa kota](screenshot/06.png)

</details>

### B. Registrasi dan login

| No | Skenario | Status | Hasil |
|---|---|---|---|
| 7 | Register data kosong | 400 | Sesuai |
| 8 | Register password pendek | 400 | Sesuai |
| 9 | Register format email salah | 400 | Sesuai |
| 10 | Register berhasil | 201 | Sesuai |
| 11 | Register email sama | 409 | Sesuai |
| 12 | Login sebelum verifikasi | 403 | Sesuai |
| 13 | Kirim ulang verifikasi | 200 | Sesuai |
| 14 | Token verifikasi salah | 400 | Sesuai |
| 15 | Login setelah klik link verifikasi | 200 | Sesuai |
| 16 | Login password salah | 401 | Sesuai |
| 17 | Kirim ulang untuk akun terverifikasi | 400 | Sesuai |
| 18 | Kirim ulang email tidak terdaftar | 404 | Sesuai |

<details><summary>Lihat screenshot</summary>

**7. Register data kosong (400)**

![7. Register data kosong](screenshot/07.png)

**8. Register password pendek (400)**

![8. Register password pendek](screenshot/08.png)

**9. Register format email salah (400)**

![9. Register format email salah](screenshot/09.png)

**10. Register berhasil (201)**

![10. Register berhasil](screenshot/10.png)

**11. Register email sama (409)**

![11. Register email sama](screenshot/11.png)

**12. Login sebelum verifikasi (403)**

![12. Login sebelum verifikasi](screenshot/12.png)

**13. Kirim ulang verifikasi (200)**

![13. Kirim ulang verifikasi](screenshot/13.png)

**14. Token verifikasi salah (400)**

![14. Token verifikasi salah](screenshot/14.png)

**15. Login setelah klik link verifikasi (200)**

![15. Login setelah klik link verifikasi](screenshot/15.png)

**16. Login password salah (401)**

![16. Login password salah](screenshot/16.png)

**17. Kirim ulang untuk akun terverifikasi (400)**

![17. Kirim ulang untuk akun terverifikasi](screenshot/17.png)

**18. Kirim ulang email tidak terdaftar (404)**

![18. Kirim ulang email tidak terdaftar](screenshot/18.png)

</details>

### C. Keamanan

| No | Skenario | Status | Hasil |
|---|---|---|---|
| 19 | Favorit tanpa token | 401 | Sesuai |
| 20 | Token palsu | 401 | Sesuai |
| 21 | Header X-User-Id palsu | 401 | Sesuai |

<details><summary>Lihat screenshot</summary>

**19. Favorit tanpa token (401)**

![19. Favorit tanpa token](screenshot/19.png)

**20. Token palsu (401)**

![20. Token palsu](screenshot/20.png)

**21. Header X-User-Id palsu (401)**

![21. Header X-User-Id palsu](screenshot/21.png)

</details>

### D. Favorit

| No | Skenario | Status | Hasil |
|---|---|---|---|
| 22 | Tambah favorit Bandung | 201 | Sesuai |
| 23 | Tambah favorit yang sama | 409 | Sesuai |
| 24 | Favorit kota tidak ada | 404 | Sesuai |
| 25 | Favorit tanpa kota | 400 | Sesuai |
| 26 | Daftar favorit | 200 | Sesuai |

<details><summary>Lihat screenshot</summary>

**22. Tambah favorit Bandung (201)**

![22. Tambah favorit Bandung](screenshot/22.png)

**23. Tambah favorit yang sama (409)**

![23. Tambah favorit yang sama](screenshot/23.png)

**24. Favorit kota tidak ada (404)**

![24. Favorit kota tidak ada](screenshot/24.png)

**25. Favorit tanpa kota (400)**

![25. Favorit tanpa kota](screenshot/25.png)

**26. Daftar favorit (200)**

![26. Daftar favorit](screenshot/26.png)

</details>

### E. Langganan

| No | Skenario | Status | Hasil |
|---|---|---|---|
| 27 | Tambah langganan Bandung | 201 | Sesuai |
| 28 | Tambah langganan yang sama | 409 | Sesuai |
| 29 | Langganan kota tidak ada | 404 | Sesuai |
| 30 | Langganan tanpa kota | 400 | Sesuai |
| 31 | Daftar langganan | 200 | Sesuai |

<details><summary>Lihat screenshot</summary>

**27. Tambah langganan Bandung (201)**

![27. Tambah langganan Bandung](screenshot/27.png)

**28. Tambah langganan yang sama (409)**

![28. Tambah langganan yang sama](screenshot/28.png)

**29. Langganan kota tidak ada (404)**

![29. Langganan kota tidak ada](screenshot/29.png)

**30. Langganan tanpa kota (400)**

![30. Langganan tanpa kota](screenshot/30.png)

**31. Daftar langganan (200)**

![31. Daftar langganan](screenshot/31.png)

</details>

### F. Notifikasi

| No | Skenario | Status | Hasil |
|---|---|---|---|
| 32 | Refresh Bandung memicu event | 200 | Sesuai |
| 33 | Daftar notifikasi | 200 | Sesuai |

<details><summary>Lihat screenshot</summary>

**32. Refresh Bandung memicu event (200)**

![32. Refresh Bandung memicu event](screenshot/32.png)

**33. Daftar notifikasi (200)**

![33. Daftar notifikasi](screenshot/33.png)

</details>

### G. Hapus data

| No | Skenario | Status | Hasil |
|---|---|---|---|
| 34 | Hapus favorit | 200 | Sesuai |
| 35 | Hapus favorit yang tidak ada | 404 | Sesuai |
| 36 | Hapus langganan | 200 | Sesuai |
| 37 | Hapus langganan yang tidak ada | 404 | Sesuai |

<details><summary>Lihat screenshot</summary>

**34. Hapus favorit (200)**

![34. Hapus favorit](screenshot/34.png)

**35. Hapus favorit yang tidak ada (404)**

![35. Hapus favorit yang tidak ada](screenshot/35.png)

**36. Hapus langganan (200)**

![36. Hapus langganan](screenshot/36.png)

**37. Hapus langganan yang tidak ada (404)**

![37. Hapus langganan yang tidak ada](screenshot/37.png)

</details>

### H. Profil

| No | Skenario | Status | Hasil |
|---|---|---|---|
| 38 | Lihat profil | 200 | Sesuai |
| 39 | Ubah nama | 200 | Sesuai |
| 40 | Nama kosong | 400 | Sesuai |
| 41 | Password lama salah | 400 | Sesuai |
| 42 | Konfirmasi password tidak cocok | 400 | Sesuai |
| 43 | Ganti password | 200 | Sesuai |
| 44 | Login password baru | 200 | Sesuai |

<details><summary>Lihat screenshot</summary>

**38. Lihat profil (200)**

![38. Lihat profil](screenshot/38.png)

**39. Ubah nama (200)**

![39. Ubah nama](screenshot/39.png)

**40. Nama kosong (400)**

![40. Nama kosong](screenshot/40.png)

**41. Password lama salah (400)**

![41. Password lama salah](screenshot/41.png)

**42. Konfirmasi password tidak cocok (400)**

![42. Konfirmasi password tidak cocok](screenshot/42.png)

**43. Ganti password (200)**

![43. Ganti password](screenshot/43.png)

**44. Login password baru (200)**

![44. Login password baru](screenshot/44.png)

</details>

### I. Simulasi kegagalan: weather-service mati

`docker compose stop weather-service`

![Stop weather-service](screenshot/stop-weather.png)

| No | Skenario | Status | Hasil |
|---|---|---|---|
| 45 | Cuaca | 503 | Sesuai |
| 46 | Tambah favorit | 503 | Sesuai |
| 47 | Daftar favorit tetap jalan | 200 | Sesuai |

<details><summary>Lihat screenshot</summary>

**45. Cuaca (503)**

![45. Cuaca](screenshot/45.png)

**46. Tambah favorit (503)**

![46. Tambah favorit](screenshot/46.png)

**47. Daftar favorit tetap jalan (200)**

![47. Daftar favorit tetap jalan](screenshot/47.png)

</details>

### J. Simulasi kegagalan: subscription-service mati

`docker compose stop subscription-service`

![Stop subscription-service](screenshot/stop-subscription.png)

| No | Skenario | Status | Hasil |
|---|---|---|---|
| 48 | Login | 503 | Sesuai |
| 49 | Cuaca tetap jalan | 200 | Sesuai |
| 50 | Refresh Padang | 200 | Sesuai |

<details><summary>Lihat screenshot</summary>

**48. Login (503)**

![48. Login](screenshot/48.png)

**49. Cuaca tetap jalan (200)**

![49. Cuaca tetap jalan](screenshot/49.png)

**50. Refresh Padang (200)**

![50. Refresh Padang](screenshot/50.png)

</details>
