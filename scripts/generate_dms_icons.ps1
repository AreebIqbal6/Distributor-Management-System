Add-Type -AssemblyName System.Drawing

$srcPath = 'C:\Users\ESHOP\Downloads\DMS LOGO.png'
$baseDir = 'C:\Users\ESHOP\.gemini\antigravity\scratch\Shaheen-Traders-POS'
$src = [System.Drawing.Image]::FromFile($srcPath)

function Resize-Image($w, $h, $destPath) {
    $parent = [System.IO.Path]::GetDirectoryName($destPath)
    if (-not (Test-Path $parent)) {
        New-Item -ItemType Directory -Path $parent -Force | Out-Null
    }
    $bmp = New-Object System.Drawing.Bitmap $w, $h
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.Clear([System.Drawing.Color]::Transparent)
    $g.DrawImage($src, 0, 0, $w, $h)
    $bmp.Save($destPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose()
    $bmp.Dispose()
    Write-Host "Generated: $destPath ($w x $h)"
}

# 1. Web PWA Icons
Resize-Image 192 192 "$baseDir\public\pwa-192x192.png"
Resize-Image 512 512 "$baseDir\public\pwa-512x512.png"
Resize-Image 180 180 "$baseDir\public\apple-touch-icon.png"
Resize-Image 32 32 "$baseDir\public\favicon-32x32.png"
Resize-Image 16 16 "$baseDir\public\favicon-16x16.png"

# 2. Desktop Tauri Icons
Resize-Image 512 512 "$baseDir\src-tauri\icons\icon.png"
Resize-Image 256 256 "$baseDir\src-tauri\icons\128x128@2x.png"
Resize-Image 128 128 "$baseDir\src-tauri\icons\128x128.png"
Resize-Image 64 64 "$baseDir\src-tauri\icons\64x64.png"
Resize-Image 32 32 "$baseDir\src-tauri\icons\32x32.png"

Resize-Image 30 30 "$baseDir\src-tauri\icons\Square30x30Logo.png"
Resize-Image 44 44 "$baseDir\src-tauri\icons\Square44x44Logo.png"
Resize-Image 71 71 "$baseDir\src-tauri\icons\Square71x71Logo.png"
Resize-Image 89 89 "$baseDir\src-tauri\icons\Square89x89Logo.png"
Resize-Image 107 107 "$baseDir\src-tauri\icons\Square107x107Logo.png"
Resize-Image 142 142 "$baseDir\src-tauri\icons\Square142x142Logo.png"
Resize-Image 150 150 "$baseDir\src-tauri\icons\Square150x150Logo.png"
Resize-Image 284 284 "$baseDir\src-tauri\icons\Square284x284Logo.png"
Resize-Image 310 310 "$baseDir\src-tauri\icons\Square310x310Logo.png"
Resize-Image 50 50 "$baseDir\src-tauri\icons\StoreLogo.png"

# 3. Android Mipmap Icons
$androidSizes = @(
    @{ folder = 'mipmap-mdpi'; launcher = 48; round = 48; fg = 108 },
    @{ folder = 'mipmap-hdpi'; launcher = 72; round = 72; fg = 162 },
    @{ folder = 'mipmap-xhdpi'; launcher = 96; round = 96; fg = 216 },
    @{ folder = 'mipmap-xxhdpi'; launcher = 144; round = 144; fg = 324 },
    @{ folder = 'mipmap-xxxhdpi'; launcher = 192; round = 192; fg = 432 }
)

foreach ($a in $androidSizes) {
    $dir = "$baseDir\src-tauri\icons\android\$($a.folder)"
    Resize-Image $a.launcher $a.launcher "$dir\ic_launcher.png"
    Resize-Image $a.round $a.round "$dir\ic_launcher_round.png"
    Resize-Image $a.fg $a.fg "$dir\ic_launcher_foreground.png"
}

# 4. iOS App Icons
$iosIcons = @(
    @{ name = 'AppIcon-20x20@1x.png'; size = 20 },
    @{ name = 'AppIcon-20x20@2x.png'; size = 40 },
    @{ name = 'AppIcon-20x20@2x-1.png'; size = 40 },
    @{ name = 'AppIcon-20x20@3x.png'; size = 60 },
    @{ name = 'AppIcon-29x29@1x.png'; size = 29 },
    @{ name = 'AppIcon-29x29@2x.png'; size = 58 },
    @{ name = 'AppIcon-29x29@2x-1.png'; size = 58 },
    @{ name = 'AppIcon-29x29@3x.png'; size = 87 },
    @{ name = 'AppIcon-40x40@1x.png'; size = 40 },
    @{ name = 'AppIcon-40x40@2x.png'; size = 80 },
    @{ name = 'AppIcon-40x40@2x-1.png'; size = 80 },
    @{ name = 'AppIcon-40x40@3x.png'; size = 120 },
    @{ name = 'AppIcon-60x60@2x.png'; size = 120 },
    @{ name = 'AppIcon-60x60@3x.png'; size = 180 },
    @{ name = 'AppIcon-76x76@1x.png'; size = 76 },
    @{ name = 'AppIcon-76x76@2x.png'; size = 152 },
    @{ name = 'AppIcon-83.5x83.5@2x.png'; size = 167 },
    @{ name = 'AppIcon-512@2x.png'; size = 1024 }
)

foreach ($ios in $iosIcons) {
    Resize-Image $ios.size $ios.size "$baseDir\src-tauri\icons\ios\$($ios.name)"
}

# 5. Generate Windows .ico
# Create 256x256 bitmap, convert to icon
$icoBmp = New-Object System.Drawing.Bitmap 256, 256
$gIco = [System.Drawing.Graphics]::FromImage($icoBmp)
$gIco.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$gIco.DrawImage($src, 0, 0, 256, 256)
$hIcon = $icoBmp.GetHicon()
$icon = [System.Drawing.Icon]::FromHandle($hIcon)
$fs = New-Object System.IO.FileStream "$baseDir\src-tauri\icons\icon.ico", ([System.IO.FileMode]::Create)
$icon.Save($fs)
$fs.Close()
$icon.Dispose()
$icoBmp.Dispose()
$gIco.Dispose()

# Also save to public/favicon.ico
Copy-Item "$baseDir\src-tauri\icons\icon.ico" "$baseDir\public\favicon.ico" -Force

$src.Dispose()
Write-Host "ALL ICONS GENERATED SUCCESSFULLY!"
