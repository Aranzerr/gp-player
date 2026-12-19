$zip = 'tmp_ipa_check2.zip'
Copy-Item 'artifacts/GPPlayer-unsigned.ipa' $zip -Force
Expand-Archive -Path $zip -DestinationPath 'tmp_ipa_check2' -Force
$plist = Get-ChildItem -Path 'tmp_ipa_check2' -Recurse -Filter 'Info.plist' | Select-Object -First 1
Write-Output ('plist_path: ' + $plist.FullName)
$b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($plist.FullName))
Write-Output 'PLIST_B64_START'
Write-Output $b64
Write-Output 'PLIST_B64_END'
