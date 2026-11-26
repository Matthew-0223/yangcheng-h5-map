# ============================================================
# tts_gen.ps1 (v2, SAPI/COM) - Generate narration audio
# Usage:  powershell -NoProfile -ExecutionPolicy Bypass -File tools\tts_gen.ps1
# Slots:  zh: huihui(F) / yaoyao(F) / kangkang(M) - whatever SAPI zh voices exist
#         yue: needs a zh-HK (0xc04) voice    en: needs an en-US (0x409) voice
# If en/yue voices are missing: Settings > Time & Language > Language & region
#   > Add a language (tick "Speech") then re-run this script.
# ============================================================
param([string]$FFmpeg = "")
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $PSScriptRoot
$data = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'narration.json'), [System.Text.Encoding]::UTF8) | ConvertFrom-Json

# ---- locate ffmpeg ----
if (-not $FFmpeg -or -not (Test-Path -LiteralPath $FFmpeg)) {
  $found = $null
  $g = Get-ChildItem "$env:TEMP\ffdl_gyan" -Recurse -Filter 'ffmpeg.exe' -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($g) { $found = $g.FullName }
  if (-not $found) { $c = Get-Command ffmpeg -ErrorAction SilentlyContinue; if ($c) { $found = $c.Source } }
  $FFmpeg = $found
}
if (-not $FFmpeg) { Write-Output "FATAL: ffmpeg not found (pass -FFmpeg <path>)"; exit 1 }
Write-Output "ffmpeg: $FFmpeg"

# ---- SAPI voices ----
$v = New-Object -ComObject SAPI.SpVoice
$tokens = @($v.GetVoices())
$tokens | ForEach-Object { Write-Output ("sapi voice: " + $_.GetDescription() + " | lang=" + $_.GetAttribute('Language')) }
$zhAll = @($tokens | Where-Object { $_.GetAttribute('Language') -like '804*' })
$yueV  = @($tokens | Where-Object { $_.GetAttribute('Language') -like 'c04*' -or $_.GetAttribute('Language') -like '0c04*' })
$enV   = @($tokens | Where-Object { $_.GetAttribute('Language') -like '409*' -or $_.GetAttribute('Language') -like '809*' })

$zhF = @($zhAll | Where-Object { $_.GetAttribute('Gender') -eq 'Female' })
$zhM = @($zhAll | Where-Object { $_.GetAttribute('Gender') -eq 'Male' })
$slots = @()
if ($zhF.Count -ge 1) { $slots += ,@('huihui', $zhF[0]) }
if ($zhF.Count -ge 2) { $slots += ,@('yaoyao', $zhF[1]) }
if ($zhM.Count -ge 1) { $slots += ,@('kangkang', $zhM[0]) }
if ($slots.Count -eq 0 -and $zhAll.Count -ge 1) { $slots += ,@('huihui', $zhAll[0]) }
Write-Output ("zh slots: " + $slots.Count + " | yue voices: " + $yueV.Count + " | en voices: " + $enV.Count)

$wavDir = Join-Path $env:TEMP ('tts_wav_' + (Get-Random))
New-Item -ItemType Directory -Force $wavDir | Out-Null

function Synth($voiceToken, $txt, $wavPath) {
  try {
    $fs = New-Object -ComObject SAPI.SpFileStream
    $fs.Format.Type = 34          # SAFT22kHz16BitMono
    $fs.Open($wavPath, 3, $false) # SSFMCreateForWrite
    $v.AudioOutputStream = $fs
    $v.Rate = -1
    if ($voiceToken) { $v.Voice = $voiceToken }
    [void]$v.Speak($txt)
    $fs.Close()
    $v.AudioOutputStream = $null
    return (Test-Path -LiteralPath $wavPath)
  } catch {
    Write-Output ("  synth error: " + $_.Exception.Message)
    return $false
  }
}

function ToMp3($wav, $mp3) {
  & $FFmpeg -y -v error -i $wav -ac 1 -ar 24000 -b:a 48k $mp3
  if ((Test-Path -LiteralPath $mp3) -and $LASTEXITCODE -eq 0) { return $true }
  Write-Output ("  ffmpeg fail (" + $LASTEXITCODE + "): " + $mp3)
  return $false
}

$zhDir  = Join-Path $root 'assets\audio\zh'
$yueDir = Join-Path $root 'assets\audio\yue'
$enDir  = Join-Path $root 'assets\audio\en'
New-Item -ItemType Directory -Force $zhDir, $yueDir, $enDir | Out-Null

$ok = 0; $fail = 0
foreach ($poi in $data) {
  foreach ($slot in $slots) {
    $wav = Join-Path $wavDir ($poi.id + '-' + $slot[0] + '.wav')
    $mp3 = Join-Path $zhDir ($poi.id + '-' + $slot[0] + '.mp3')
    if ((Synth $slot[1] $poi.zh $wav) -and (ToMp3 $wav $mp3)) { $ok++ } else { $fail++ }
  }
  if ($yueV.Count -ge 1) {
    $wav = Join-Path $wavDir ($poi.id + '-yue.wav')
    $mp3 = Join-Path $yueDir ($poi.id + '-yue.mp3')
    if ((Synth $yueV[0] $poi.zh $wav) -and (ToMp3 $wav $mp3)) { $ok++ } else { $fail++ }
  }
  if ($enV.Count -ge 1) {
    $wav = Join-Path $wavDir ($poi.id + '-en.wav')
    $mp3 = Join-Path $enDir ($poi.id + '-en.mp3')
    if ((Synth $enV[0] $poi.en $wav) -and (ToMp3 $wav $mp3)) { $ok++ } else { $fail++ }
  }
  Write-Output ("done " + $poi.id)
}
Write-Output ("RESULT ok=" + $ok + " fail=" + $fail)
if ($yueV.Count -eq 0) { Write-Output "NOTE: no Cantonese voice -> yue skipped (install zh-HK speech pack and re-run)" }
if ($enV.Count -eq 0)  { Write-Output "NOTE: no English voice -> en skipped (install en-US speech pack and re-run)" }
