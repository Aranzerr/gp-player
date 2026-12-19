$plist = Get-ChildItem -Path 'tmp_ipa_check2' -Recurse -Filter 'Info.plist' | Select-Object -First 1
Write-Output ('plist_path: ' + $plist.FullName)
$bytes = [IO.File]::ReadAllBytes($plist.FullName)
$b64 = [Convert]::ToBase64String($bytes, [System.Base64FormattingOptions]::InsertLineBreaks)
Write-Output 'PLIST_B64_START'
Write-Output $b64
Write-Output 'PLIST_B64_END'
