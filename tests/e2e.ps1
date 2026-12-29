param(
  [Parameter(Mandatory = $true)][string]$Email,
  [Parameter(Mandatory = $true)][string]$Password
)

$BaseUrl = "http://localhost:3000"
$script:PassCount = 0
$script:FailCount = 0

function Invoke-Api {
  param(
    [string]$Method = "GET",
    [string]$Path,
    [hashtable]$Headers = @{},
    [string]$Body = $null
  )
  $params = @{
    Method          = $Method
    Uri             = "$BaseUrl$Path"
    Headers         = $Headers
    UseBasicParsing = $true
  }
  if ($Body) {
    $params.ContentType = "application/json"
    $params.Body = $Body
  }
  try {
    $res = Invoke-WebRequest @params
    $json = $null
    try { $json = $res.Content | ConvertFrom-Json } catch {}
    return @{ Status = [int]$res.StatusCode; Json = $json; Body = $res.Content }
  } catch {
    $resp = $_.Exception.Response
    if ($resp) {
      $status = [int]$resp.StatusCode
      $reader = New-Object System.IO.StreamReader($resp.GetResponseStream())
      $text = $reader.ReadToEnd()
      $json = $null
      try { $json = $text | ConvertFrom-Json } catch {}
      return @{ Status = $status; Json = $json; Body = $text }
    }
    return @{ Status = 0; Json = $null; Body = $_.Exception.Message }
  }
}

function Assert-Test {
  param([string]$Name, [bool]$Ok, [string]$Detail = "")
  if ($Ok) {
    $script:PassCount++
    Write-Host "[PASS] $Name" -ForegroundColor Green
  } else {
    $script:FailCount++
    Write-Host "[FAIL] $Name ($Detail)" -ForegroundColor Red
  }
}

function Wait-GatewayOk {
  param([string]$Path, [hashtable]$Headers = @{}, [int]$MaxSec = 30)
  for ($i = 0; $i -lt $MaxSec; $i++) {
    $r = Invoke-Api -Path $Path -Headers $Headers
    if ($r.Status -eq 200) { return $true }
    Start-Sleep -Seconds 1
  }
  return $false
}

# 1. Tes fungsional via Gateway
$r = Invoke-Api -Path "/health"
Assert-Test "GET /health -> 200" ($r.Status -eq 200) "status=$($r.Status)"

$r = Invoke-Api -Path "/api/weather?city=Padang"
Assert-Test "GET /api/weather?city=Padang -> 200" ($r.Status -eq 200) "status=$($r.Status)"

$r = Invoke-Api -Path "/api/weather"
Assert-Test "GET /api/weather tanpa city -> 400" ($r.Status -eq 400) "status=$($r.Status)"

$r = Invoke-Api -Path "/api/weather?city=KotaNgawurXYZ123"
Assert-Test "GET /api/weather kota ngawur -> 404" ($r.Status -eq 404) "status=$($r.Status)"

$r = Invoke-Api -Path "/api/favorites"
Assert-Test "GET /api/favorites tanpa token -> 401" ($r.Status -eq 401) "status=$($r.Status)"

$badBody = (@{ email = $Email; password = "password-pasti-salah" } | ConvertTo-Json)
$r = Invoke-Api -Method "POST" -Path "/api/auth/login" -Body $badBody
Assert-Test "POST /api/auth/login salah -> 401" ($r.Status -eq 401) "status=$($r.Status)"

$goodBody = (@{ email = $Email; password = $Password } | ConvertTo-Json)
$login = Invoke-Api -Method "POST" -Path "/api/auth/login" -Body $goodBody
Assert-Test "POST /api/auth/login benar -> 200" ($login.Status -eq 200 -and $login.Json.token) "status=$($login.Status)"

$authHdr = @{ Authorization = "Bearer $($login.Json.token)" }

$subBody = '{"city":"Padang"}'
$sub = Invoke-Api -Method "POST" -Path "/api/subscriptions" -Headers $authHdr -Body $subBody
Assert-Test "POST /api/subscriptions Padang -> 201 atau 409" ($sub.Status -eq 201 -or $sub.Status -eq 409) "status=$($sub.Status)"

Start-Sleep -Seconds 2
$nBefore = (Invoke-Api -Path "/api/notifications" -Headers $authHdr).Json.data.Count
$ref = Invoke-Api -Method "POST" -Path "/api/weather/refresh" -Headers $authHdr -Body '{"city":"Padang"}'
Start-Sleep -Seconds 2
$nAfter = (Invoke-Api -Path "/api/notifications" -Headers $authHdr).Json.data.Count
Assert-Test "Refresh Padang menambah notifikasi" ($ref.Status -eq 200 -and $nAfter -gt $nBefore) "before=$nBefore after=$nAfter"

# 2. Simulasi gagal 1: weather-service mati
try {
  docker compose stop weather-service | Out-Null
  $rw = Invoke-Api -Path "/api/weather?city=Padang"
  Assert-Test "Simulasi gagal 1: weather-service mati -> /api/weather 503" ($rw.Status -eq 503) "status=$($rw.Status)"

  $rf = Invoke-Api -Path "/api/favorites" -Headers $authHdr
  Assert-Test "Simulasi gagal 1: GET /api/favorites tetap 200" ($rf.Status -eq 200) "status=$($rf.Status)"
} finally {
  docker compose start weather-service | Out-Null
  $readyW = Wait-GatewayOk -Path "/api/weather?city=Padang"
  Assert-Test "weather-service pulih setelah start" $readyW "timeout 30s"
}

# 3. Simulasi gagal 2: subscription-service mati
try {
  $nBefore2 = (Invoke-Api -Path "/api/notifications" -Headers $authHdr).Json.data.Count
  docker compose stop subscription-service | Out-Null

  $ref2 = Invoke-Api -Method "POST" -Path "/api/weather/refresh" -Headers $authHdr -Body '{"city":"Padang"}'
  Assert-Test "Simulasi gagal 2: subscription-service mati -> refresh cuaca tetap 200" ($ref2.Status -eq 200) "status=$($ref2.Status)"
} finally {
  docker compose start subscription-service | Out-Null
  $readyS = Wait-GatewayOk -Path "/api/notifications" -Headers $authHdr
  Assert-Test "subscription-service pulih setelah start" $readyS "timeout 30s"
}

Start-Sleep -Seconds 2
$nAfter2 = (Invoke-Api -Path "/api/notifications" -Headers $authHdr).Json.data.Count
Assert-Test "Simulasi gagal 2: notifikasi bertambah setelah pulih" ($nAfter2 -gt $nBefore2) "before=$nBefore2 after=$nAfter2"

Write-Host ""
Write-Host "Ringkasan: PASS=$($script:PassCount), FAIL=$($script:FailCount)"
if ($script:FailCount -gt 0) { exit 1 }
