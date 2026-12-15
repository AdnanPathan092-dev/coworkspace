$sourceDir = "c:\project\project of the cowork\CoWorkSpace"
$destFile = "c:\project\project of the cowork\CoWorkSpace_Final.zip"

Get-ChildItem -Path $sourceDir -Recurse | Where-Object { 
    $_.FullName -notmatch 'node_modules' -and 
    $_.FullName -notmatch '\.next' -and 
    $_.FullName -notmatch '\.git'
} | Compress-Archive -DestinationPath $destFile -Force
