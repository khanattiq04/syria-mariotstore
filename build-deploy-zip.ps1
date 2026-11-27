param(
  [Parameter(Mandatory=$true)][string]$Source,
  [Parameter(Mandatory=$true)][string]$Destination,
  [string[]]$Include = @(),
  [string[]]$ExcludeDirs = @(),
  [string[]]$ExcludeFilePatterns = @()
)

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

if (Test-Path $Destination) { Remove-Item $Destination -Force }

# Unix permissions: dir 0755, file 0644
# ZIP ExternalAttributes: high 16 bits = Unix mode (S_IFDIR=0o040000, S_IFREG=0o100000)
$dirMode = [int]([Convert]::ToInt32("040755", 8))   # 16877 (0x41ED)
$fileMode = [int]([Convert]::ToInt32("100644", 8))  # 33188 (0x81A4)
$dirAttr = ($dirMode -shl 16) -bor 0x10             # also set DOS dir flag
$fileAttr = ($fileMode -shl 16)

# Collect files
$root = (Resolve-Path $Source).Path
$selectedRoots = @()
if ($Include.Count -gt 0) {
  foreach ($i in $Include) {
    $p = Join-Path $root $i
    if (Test-Path $p) { $selectedRoots += (Get-Item $p) }
  }
} else {
  $selectedRoots = Get-ChildItem $root -Force
}

$shouldExcludeFile = {
  param($name)
  foreach ($pat in $ExcludeFilePatterns) { if ($name -like $pat) { return $true } }
  return $false
}

$shouldExcludeDir = {
  param($relPath)
  $parts = $relPath -split '[\\/]'
  foreach ($p in $parts) { if ($ExcludeDirs -contains $p) { return $true } }
  return $false
}

$fileCount = 0
$dirCount = 0
$zipStream = [System.IO.File]::Create($Destination)
try {
  $zip = New-Object System.IO.Compression.ZipArchive($zipStream, [System.IO.Compression.ZipArchiveMode]::Create)
  try {
    foreach ($entry in $selectedRoots) {
      if ($entry.PSIsContainer) {
        $allItems = Get-ChildItem $entry.FullName -Recurse -Force
        # Add the top folder itself
        $topRel = $entry.Name + '/'
        $de = $zip.CreateEntry($topRel)
        $de.ExternalAttributes = $dirAttr
        $dirCount++

        foreach ($item in $allItems) {
          $rel = $item.FullName.Substring($root.Length).TrimStart('\','/').Replace('\','/')
          if (& $shouldExcludeDir $rel) { continue }
          if ($item.PSIsContainer) {
            $relDir = $rel + '/'
            $de2 = $zip.CreateEntry($relDir)
            $de2.ExternalAttributes = $dirAttr
            $dirCount++
          } else {
            if (& $shouldExcludeFile $item.Name) { continue }
            $fe = $zip.CreateEntry($rel, [System.IO.Compression.CompressionLevel]::Optimal)
            $fe.ExternalAttributes = $fileAttr
            $es = $fe.Open()
            try {
              $fs = [System.IO.File]::OpenRead($item.FullName)
              try { $fs.CopyTo($es) } finally { $fs.Dispose() }
            } finally { $es.Dispose() }
            $fileCount++
          }
        }
      } else {
        if (& $shouldExcludeFile $entry.Name) { continue }
        $rel = $entry.Name
        $fe = $zip.CreateEntry($rel, [System.IO.Compression.CompressionLevel]::Optimal)
        $fe.ExternalAttributes = $fileAttr
        $es = $fe.Open()
        try {
          $fs = [System.IO.File]::OpenRead($entry.FullName)
          try { $fs.CopyTo($es) } finally { $fs.Dispose() }
        } finally { $es.Dispose() }
        $fileCount++
      }
    }
  } finally { $zip.Dispose() }
} finally { $zipStream.Dispose() }

$sz = (Get-Item $Destination).Length
Write-Output "Created $Destination"
Write-Output "  Files: $fileCount, Dirs: $dirCount, Size: $([math]::Round($sz/1MB,2)) MB"
Write-Output "  Permissions: dirs=0755, files=0644 (Unix-compatible)"
