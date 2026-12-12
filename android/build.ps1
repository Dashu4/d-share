$ErrorActionPreference = "Stop"
$proj = $PSScriptRoot
$build = "$proj\build"

if (-not $env:JAVA_HOME) {
    $env:JAVA_HOME = (Get-ChildItem "C:\Program Files\Eclipse Adoptium" -Directory | Select-Object -First 1).FullName
}
$jdk = "$env:JAVA_HOME\bin"
$sdk = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { "$env:LOCALAPPDATA\Android\Sdk" }
$bt = "$sdk\build-tools\35.0.0"
$androidJar = "$sdk\platforms\android-35\android.jar"

Remove-Item -Recurse -Force $build -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force -Path "$build\gen", "$build\classes", "$build\dex" | Out-Null

& "$bt\aapt2.exe" compile --dir "$proj\res" -o "$build\res.zip"
& "$bt\aapt2.exe" link -o "$build\unsigned.apk" -I $androidJar --manifest "$proj\AndroidManifest.xml" --java "$build\gen" -A "$proj\assets" "$build\res.zip" --auto-add-overlay

$javaFiles = Get-ChildItem -Path "$proj\src", "$build\gen" -Recurse -Filter "*.java" | Select-Object -ExpandProperty FullName
& "$jdk\javac.exe" --release 8 -cp $androidJar -d "$build\classes" $javaFiles

$classFiles = Get-ChildItem -Path "$build\classes" -Recurse -Filter "*.class" | Select-Object -ExpandProperty FullName
& "$bt\d8.bat" --min-api 23 --lib $androidJar --output "$build\dex" $classFiles

Push-Location "$build\dex"
& "$jdk\jar.exe" uf "$build\unsigned.apk" "classes.dex"
Pop-Location

& "$bt\zipalign.exe" -f 4 "$build\unsigned.apk" "$build\aligned.apk"

$ks = "$build\dshare-debug.jks"
& "$jdk\keytool.exe" -genkeypair -keystore $ks -storepass dshare123 -keypass dshare123 -alias dshare -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=D share, O=D share, C=US" | Out-Null

$finalApk = "$proj\D-share.apk"
& "$bt\apksigner.bat" sign --ks $ks --ks-pass pass:dshare123 --key-pass pass:dshare123 --out $finalApk "$build\aligned.apk"
& "$bt\apksigner.bat" verify --verbose $finalApk
Write-Host "Built $finalApk"
