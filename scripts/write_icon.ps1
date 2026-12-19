Add-Type -AssemblyName System.Drawing
$src = 'D:/download/08ccf22043201bec493b7c9f80ec2f80.jpeg'
$img = [System.Drawing.Image]::FromFile($src)
$bmp = New-Object System.Drawing.Bitmap 1024,1024,([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g.DrawImage($img, 0, 0, 1024, 1024)
$g.Dispose()
$img.Dispose()
$tmp = 'Sources/GPPlayer/Assets.xcassets/AppIcon.appiconset/icon-1024-new.png'
$target = 'Sources/GPPlayer/Assets.xcassets/AppIcon.appiconset/icon-1024.png'
$bmp.Save($tmp, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
Move-Item -Force -Path $tmp -Destination $target
Get-Item $target | Select-Object Name, Length
