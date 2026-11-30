
## REMEMBER THIS SOMEWHERE (ways to compare folders for changed/missing files)

Compare-Object -ReferenceObject (Get-ChildItem -Path "C:\Users\Tiamo\Documents\Programming\Websites\Pandaqi\Pandaqi Studio\pandaqi-studio\themes\pandaqi\assets\lib\pq-games") -DifferenceObject (Get-ChildItem -Path "C:\Users\Tiamo\Documents\Programming\Websites\Shared\pq-games\src")

$filesA = Get-ChildItem "C:\Users\Tiamo\Documents\Programming\Websites\Pandaqi\Pandaqi Studio\pandaqi-studio\themes\pandaqi\assets\lib\pq-games" -Recurse | Get-FileHash
$filesB = Get-ChildItem "C:\Users\Tiamo\Documents\Programming\Websites\Shared\pq-games\src" -Recurse | Get-FileHash
Compare-Object -ReferenceObject $filesA -DifferenceObject $filesB -Property Hash, Path


$Source = "C:\Users\Tiamo\Documents\Programming\Websites\Pandaqi\Pandaqi Studio\pandaqi-studio\themes\pandaqi\assets\lib\pq-games"
$Target = "C:\Users\Tiamo\Documents\Programming\Websites\Shared\pq-games\src"

# Get all files recursively in the Source folder
$SourceFiles = Get-ChildItem -Path $Source -Recurse -File

foreach ($File in $SourceFiles) {
    # Get the relative path of the file to map it to the target folder
    $RelativePath = $File.FullName.Substring($Source.Length)
    $TargetFilePath = Join-Path -Path $Target -ChildPath $RelativePath

    # Check if the file exists in the Target folder
    if (Test-Path -Path $TargetFilePath) {
        $TargetFile = Get-Item -Path $TargetFilePath

        # Compare LastWriteTime timestamps
        if ($File.LastWriteTime -gt $TargetFile.LastWriteTime) {
            [PSCustomObject]@{
                RelativePath = $RelativePath
                SourceTime   = $File.LastWriteTime
                TargetTime   = $TargetFile.LastWriteTime
                Status       = "Newer in Source"
            }
        }
    }
}



Compare-Object -ReferenceObject (Get-ChildItem -Path "C:\Users\Tiamo\Documents\Programming\Websites\Pandaqi\Pandaqi Studio\pandaqi-studio\themes\pandaqi\assets\lib\pq-rulebook") -DifferenceObject (Get-ChildItem -Path "C:\Users\Tiamo\Documents\Programming\Websites\Shared\pq-rulebook\src")

$Source = "C:\Users\Tiamo\Documents\Programming\Websites\Pandaqi\Pandaqi Studio\pandaqi-studio\themes\pandaqi\assets\lib\pq-rulebook"
$Target = "C:\Users\Tiamo\Documents\Programming\Websites\Shared\pq-rulebook\src"

# Get all files recursively in the Source folder
$SourceFiles = Get-ChildItem -Path $Source -Recurse -File

foreach ($File in $SourceFiles) {
    # Get the relative path of the file to map it to the target folder
    $RelativePath = $File.FullName.Substring($Source.Length)
    $TargetFilePath = Join-Path -Path $Target -ChildPath $RelativePath

    # Check if the file exists in the Target folder
    if (Test-Path -Path $TargetFilePath) {
        $TargetFile = Get-Item -Path $TargetFilePath

        # Compare LastWriteTime timestamps
        if ($File.LastWriteTime -gt $TargetFile.LastWriteTime) {
            [PSCustomObject]@{
                RelativePath = $RelativePath
                SourceTime   = $File.LastWriteTime
                TargetTime   = $TargetFile.LastWriteTime
                Status       = "Newer in Source"
            }
        }
    }
}
