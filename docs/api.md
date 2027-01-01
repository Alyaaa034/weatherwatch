# Dokumentasi API

Base URL: `http://localhost:3000` (API Gateway). Body dan respons berformat JSON.

- Endpoint bertanda 🔒 wajib header `Authorization: Bearer <token>`.
- Header `X-Request-ID` opsional, dipakai untuk menelusuri log.
- Format error Subscription Service dan Gateway: `{"message": "...", "errors": {"field": "..."}}` (`errors` tidak selalu ada). Weather Service: `{"error": "..."}`.
- Semua 🔒 membalas `401` jika token tidak ada atau tidak valid. Semua endpoint membalas `503` jika service tujuan tidak bisa dihubungi.

## Cuaca (publik)
| Method | Path | Body / Query | Sukses | Error |
|---|---|---|---|---|
| GET | `/health` | - | 200 | - |
| GET | `/api/weather` | `?city=Padang` | 200 | 400, 404, 503 |
| POST | `/api/weather/refresh` | `{"city":"Padang"}` | 200 | 400, 404, 503 |

`GET` memakai cache jika umurnya di bawah 15 menit. `refresh` selalu mengambil data baru.

Contoh respons (dipersingkat):
```json
{
  "location": {"name": "Padang", "country": "Indonesia"},
  "current": {"temperature": 29.1, "humidity": 80, "weather_code": 3},
  "hourly": [{"time": "2026-12-29T18:00", "temperature": 28.4, "rain_chance": 60}],
  "daily": [{"date": "2026-12-29", "temp_max": 31.0, "temp_min": 23.5}],
  "updated_at": "2026-12-29T11:00:00+00:00",
  "stale": false
}
```

## Akun
| Method | Path | Body / Query | Sukses | Error |
|---|---|---|---|---|
| POST | `/api/auth/register` | `name`, `email`, `password` (min. 8) | 201 | 400, 409 email dipakai, 500 |
| GET | `/api/auth/verify` | `?token=...` | 200 (HTML) | 400, 500 (HTML) |
| POST | `/api/auth/resend` | `email` | 200 | 400, 404, 500 |
| POST | `/api/auth/login` | `email`, `password` | 200 | 400, 401, 403 belum verifikasi |

Respons login:
```json
{"message": "Login berhasil", "token": "<jwt>", "user": {"id": 1, "name": "Nama", "email": "nama@contoh.com"}}
```

## Favorit 🔒
| Method | Path | Body | Sukses | Error |
|---|---|---|---|---|
| GET | `/api/favorites` | - | 200 | 500 |
| POST | `/api/favorites` | `{"city":"Padang"}` | 201 | 400, 404 kota, 409 sudah ada, 503 |
| DELETE | `/api/favorites/:id` | - | 200 | 404 |

## Langganan 🔒
| Method | Path | Body | Sukses | Error |
|---|---|---|---|---|
| GET | `/api/subscriptions` | - | 200 | 500 |
| POST | `/api/subscriptions` | `{"city":"Padang"}` | 201 | 400, 404 kota, 409 sudah ada, 503 |
| DELETE | `/api/subscriptions/:id` | - | 200 | 404 |

## Notifikasi 🔒
| Method | Path | Sukses |
|---|---|---|
| GET | `/api/notifications` | 200 |

```json
{"message": "Data notifikasi berhasil dimuat", "data": [{"id": 1, "city": "Padang", "message": "Waspada hujan di Padang (60%). Bawa payung.", "created_at": "2026-12-29T11:00:00.000Z"}]}
```

## Profil 🔒
| Method | Path | Body | Sukses | Error |
|---|---|---|---|---|
| GET | `/api/profile` | - | 200 | 404 |
| PUT | `/api/profile` | `name` | 200 | 400, 500 |
| PUT | `/api/profile/password` | `current_password`, `new_password`, `confirm_password` | 200 | 400, 404, 500 |
