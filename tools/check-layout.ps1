# Simulate map.js relabel() label collision check (ASCII only)
$pois = @(
  @{id='p01'; x=56; y=86; c=3},
  @{id='p02'; x=11; y=90; c=4},
  @{id='p03'; x=35; y=8;  c=3},
  @{id='p04'; x=33; y=40; c=5},
  @{id='p05'; x=81; y=88; c=6},
  @{id='p06'; x=42; y=24; c=4},
  @{id='p07'; x=45; y=70; c=3},
  @{id='p08'; x=9;  y=55; c=3},
  @{id='p09'; x=9;  y=38; c=3},
  @{id='p10'; x=28; y=57; c=3},
  @{id='p11'; x=9;  y=72; c=3},
  @{id='p12'; x=15; y=21; c=6},
  @{id='p13'; x=70; y=66; c=5},
  @{id='p14'; x=29; y=79; c=5},
  @{id='p15'; x=34; y=86; c=4},
  @{id='p16'; x=61; y=42; c=6}
)

$ratio = 0.8  # world aspect = 1000/1250

foreach ($worldW in @(320, 360, 390, 414, 460, 560, 638)) {
  $worldH = $worldW / $ratio
  $font = if ($worldW -le 480) { 11.5 } else { 12 }
  $padX = 18 + 3.2
  $chH = $font * 1.2 + 6 + 3.2

  $rects = @()
  foreach ($p in $pois) {
    $cw = $p.c * $font + $padX
    $cx = $p.x / 100 * $worldW; $cy = $p.y / 100 * $worldH
    $rects += [pscustomobject]@{
      id = $p.id
      l = $cx - $cw/2; r = $cx + $cw/2
      t = $cy - $chH/2; b = $cy + $chH/2
    }
  }

  $fails = @()
  for ($i = 0; $i -lt $rects.Count; $i++) {
    for ($j = $i + 1; $j -lt $rects.Count; $j++) {
      $a = $rects[$i]; $b = $rects[$j]
      $gapH = [Math]::Max($a.l - $b.r, $b.l - $a.r)
      $gapV = [Math]::Max($a.t - $b.b, $b.t - $a.b)
      if ($gapH -le 4 -and $gapV -le 2) {
        $fails += ("{0} x {1}  gapH={2:F1}px gapV={3:F1}px" -f $a.id, $b.id, $gapH, $gapV)
      }
    }
  }

  $oob = @()
  foreach ($r in $rects) {
    if ($r.l -lt 0 -or $r.r -gt $worldW -or $r.t -lt 0 -or $r.b -gt $worldH) {
      $oob += ("{0} l={1:F0} r={2:F0} t={3:F0} b={4:F0}" -f $r.id, $r.l, $r.r, $r.t, $r.b)
    }
  }

  $hdr = "W={0} H={1:F0} font={2}" -f $worldW, $worldH, $font
  if ($fails.Count -eq 0 -and $oob.Count -eq 0) {
    Write-Host "PASS  $hdr  - all 16 labels visible, none out of bounds"
  } else {
    Write-Host "FAIL  $hdr"
    $fails | ForEach-Object { Write-Host "   collide: $_" }
    $oob | ForEach-Object { Write-Host "   out-of-bounds: $_" }
  }
}
