#Requires -Version 7.0
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$dist = Join-Path $root 'dist'
$release = Join-Path $root 'release'
[IO.Directory]::CreateDirectory($release) | Out-Null
$archive = Join-Path $release 'pneuma-visualtools.zip'
$temporary = Join-Path $release ([IO.Path]::GetRandomFileName())

try {
    [IO.Compression.ZipFile]::CreateFromDirectory($dist, $temporary)
    $zip = [IO.Compression.ZipFile]::OpenRead($temporary)
    try {
        $expected = [Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
        foreach ($file in Get-ChildItem -LiteralPath $dist -Force -File) {
            $null = $expected.Add($file.Name)
        }
        if (!$expected.Contains('module.json')) { throw 'Missing root module.json.' }
        foreach ($entry in $zip.Entries) {
            if (!$expected.Remove($entry.FullName)) { throw "Unexpected ZIP entry: $($entry.FullName)" }
            $stream = $entry.Open()
            try { $actual = (Get-FileHash -InputStream $stream -Algorithm SHA256).Hash }
            finally { $stream.Dispose() }
            $original = (Get-FileHash -LiteralPath (Join-Path $dist $entry.FullName) -Algorithm SHA256).Hash
            if ($actual -ne $original) { throw "ZIP content differs from dist: $($entry.FullName)" }
        }
        if ($expected.Count) { throw "Missing ZIP entries: $($expected -join ', ')" }
        $count = $zip.Entries.Count
    } finally { $zip.Dispose() }
    Copy-Item -LiteralPath (Join-Path $dist 'module.json') -Destination (Join-Path $release 'module.json') -Force
    [IO.File]::Move($temporary, $archive, $true)
    Write-Output "Verified all $count files in $archive."
} finally {
    if (Test-Path -LiteralPath $temporary) { Remove-Item -LiteralPath $temporary }
}
