# Arma un candidato del torneo y corre sus pruebas. Uso: powershell -File tools/probar_candidato.ps1 c1-js|c2-ts|c3-wasm [-Brl]
# Imprime una linea VERDE/ROJO por prueba y sale con 0 si todas estan verdes.
param([Parameter(Mandatory = $true)][string]$Candidato, [switch]$Brl)
$ErrorActionPreference = 'Continue'
$cargo = "$env:USERPROFILE\.cargo\bin"
$env:Path += ";$cargo"
$dir = "torneo/$Candidato"
$puerto = @{ 'c1-js' = 4181; 'c2-ts' = 4182; 'c3-wasm' = 4183 }[$Candidato]
$rojas = 0
function Resultado($nombre, $codigo, $detalle) {
  if ($codigo -eq 0) { Write-Output "VERDE  $nombre" } else { Write-Output "ROJO   $nombre`n$detalle"; $script:rojas++ }
}

# 1) construir
switch ($Candidato) {
  'c1-js' { node "$dir/armar.mjs" | Out-Null; node tools/precarga.mjs "$dir/dist" | Out-Null }
  'c2-ts' { npx.cmd vite build $dir 2>&1 | Out-Null; node tools/precarga.mjs "$dir/dist" | Out-Null }
  'c3-wasm' {
    Push-Location "$dir/rust"; cargo build --release --target wasm32-unknown-unknown 2>&1 | Out-Null; Pop-Location
    Copy-Item "$dir/rust/target/wasm32-unknown-unknown/release/ruta_nucleo.wasm" "$dir/src/nucleo/nucleo.wasm" -Force
    npx.cmd vite build $dir 2>&1 | Out-Null; node tools/precarga.mjs "$dir/dist" | Out-Null
  }
}

# 2) exactitud contra el oraculo (2000 casos + cifras de control)
$extra = @(); if ($Brl) { $extra = @('--brl') }
$o = node tools/comparar.mjs privado/datos-reales --harness "$dir/harness.mjs" --n 2000 @extra 2>&1 | Select-Object -Last 4 | Out-String
Resultado 'oraculo (exactitud y cifras de control)' $LASTEXITCODE $o

# 3) tipos (solo candidatos con TypeScript)
if ($Candidato -ne 'c1-js') { $t = npx.cmd tsc -p torneo/c2-ts --noEmit 2>&1 | Select-Object -First 8 | Out-String; Resultado 'tsc (tipos)' $LASTEXITCODE $t }

# 4) pantalla: sin red, monedas, enlace de Reservar
$srv = Start-Process -PassThru -WindowStyle Hidden node -ArgumentList 'tools/servir.mjs', "$dir/dist", $puerto
Start-Sleep 2
$pa = @('--url', "http://127.0.0.1:$puerto/"); if ($Brl) { $pa += '--brl' }
$s = python -X utf8 tests/vivo/sin_red.py @pa 2>&1 | Select-Object -Last 12 | Out-String
Resultado 'pantalla (sin red, monedas, enlace de Reservar)' $LASTEXITCODE $s
Stop-Process -Id $srv.Id -Force
exit $rojas
