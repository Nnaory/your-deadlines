# Builds the signed Android app (docs/V1_3_PLAN.md section 4). Run it yourself in a terminal:
#   cd twa
#   .\build.ps1
# Bubblewrap asks for the keystore password and the key password. Type them there. They are never put in a file, a
# command line, or a log by this script. (Do not set BUBBLEWRAP_KEYSTORE_PASSWORD in a shared or logged session.)
# The keystore itself is read from the path in twa-manifest.json, outside the repository.
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

$bubblewrap = Join-Path $env:USERPROFILE ".bubblewrap"
$jdk = Get-ChildItem (Join-Path $bubblewrap "jdk") -Directory | Select-Object -First 1
if (-not $jdk) { throw "JDK not found in $bubblewrap\jdk. See twa/README.md (One-time setup)." }
$env:JAVA_HOME = $jdk.FullName
$env:PATH = "$($jdk.FullName)\bin;$PSScriptRoot;$env:PATH"   # Bubblewrap runs gradlew.bat from this folder
Remove-Item Env:\NoDefaultCurrentDirectoryInExePath -ErrorAction SilentlyContinue

$keystore = (Get-Content .\twa-manifest.json -Raw | ConvertFrom-Json).signingKey.path
if (-not (Test-Path $keystore)) { throw "Keystore not found: $keystore" }

# Creates the Android project from the manifest. --skipVersionUpgrade keeps appVersionCode as written in the manifest.
npx --yes @bubblewrap/cli update --manifest=twa-manifest.json --skipVersionUpgrade
if ($LASTEXITCODE -ne 0) { throw "bubblewrap update failed" }

# Builds app-release-signed.apk. --skipPwaValidation: the site is checked by Chrome and by scripts, not by this step.
npx --yes @bubblewrap/cli build --skipPwaValidation
if ($LASTEXITCODE -ne 0) { throw "bubblewrap build failed" }

# Show what was built: the signer's SHA-256 must equal the fingerprint in public/.well-known/assetlinks.json.
$tools = Join-Path $bubblewrap "android_sdk\build-tools"
$apksigner = Get-ChildItem $tools -Recurse -Filter apksigner.bat | Select-Object -First 1
if ($apksigner) { & $apksigner.FullName verify --print-certs .\app-release-signed.apk | Select-String "SHA-256|Verifies" }
"APK SHA-256: " + (Get-FileHash .\app-release-signed.apk -Algorithm SHA256).Hash
