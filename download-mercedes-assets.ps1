$ErrorActionPreference = "Stop"

$root = Get-Location
$images = Join-Path $root "public\assets\images"
$icons = Join-Path $root "public\assets\icons"
$fonts = Join-Path $root "public\assets\fonts"

New-Item -ItemType Directory -Force -Path $images, $icons, $fonts | Out-Null

function Download-Asset {
    param(
        [string]$Url,
        [string]$Destination
    )

    Write-Host "Downloading: $Destination" -ForegroundColor Cyan
    Invoke-WebRequest -Uri $Url -OutFile $Destination
    Write-Host "Saved: $Destination" -ForegroundColor Green
}

# Mercedes-Benz logo
try {
    $logoPath = Join-Path $images "mercedes-logo.svg"
    Download-Asset `
        -Url "https://commons.wikimedia.org/wiki/Special:Redirect/file/Mercedes-Benz_logo.svg" `
        -Destination $logoPath

    if (-not (Select-String -Path $logoPath -Pattern "<svg" -Quiet)) {
        throw "Downloaded file does not appear to be an SVG."
    }
}
catch {
    Write-Warning "Logo download failed: $($_.Exception.Message)"
}

# Official Mercedes-Benz Vehicle Images API (requires an API key and VIN)
$apiKey = Read-Host "Enter your Mercedes-Benz Vehicle Images API key (press Enter to skip)"
if (-not [string]::IsNullOrWhiteSpace($apiKey)) {
    $vin = Read-Host "Enter the vehicle VIN"

    if (-not [string]::IsNullOrWhiteSpace($vin)) {
        $headers = @{
            "x-api-key" = $apiKey
            "Accept"    = "application/json"
        }

        try {
            $uri = "https://api.mercedes-benz.com/vehicle_images/v2/vehicles/$vin?background=true&night=false&cropped=false&fileFormat=jpeg"
            $response = Invoke-RestMethod -Uri $uri -Headers $headers -Method Get

            foreach ($property in $response.PSObject.Properties) {
                $imageId = [string]$property.Value
                if ([string]::IsNullOrWhiteSpace($imageId)) { continue }

                $name = [string]$property.Name
                $type = if ($name -like "INT*") { "interior" } else { "exterior" }
                $safeName = $name -replace '[^a-zA-Z0-9_-]', '-'
                $fileName = "mercedes-$type-$safeName.jpg"
                $destination = Join-Path $images $fileName
                $imageUrl = "https://api.mercedes-benz.com/vehicle_images/v2/images/$imageId"

                try {
                    Write-Host "Downloading $fileName ..."
                    Invoke-WebRequest -Uri $imageUrl -Headers @{
                        "x-api-key" = $apiKey
                        "Accept"    = "*/*"
                    } -OutFile $destination

                    Write-Host "Saved $fileName" -ForegroundColor Green
                    Start-Sleep -Milliseconds 500
                }
                catch {
                    Write-Warning "Could not download $fileName : $($_.Exception.Message)"
                }
            }
        }
        catch {
            Write-Warning "Vehicle image API request failed: $($_.Exception.Message)"
            Write-Host "Check that your API key, subscription and VIN are valid." -ForegroundColor Yellow
        }
    }
}
else {
    Write-Host "Skipped official vehicle photos because no API key was supplied." -ForegroundColor Yellow
}

@"
Mercedes-Benz frontend assets
=============================

Images folder: public/assets/images
Logo: mercedes-logo.svg

Official vehicle photos require an eligible Mercedes-Benz Vehicle Images API
subscription, an API key and a valid vehicle identifier.

To use a downloaded photo as the login background, copy your preferred image
to this folder and name it:

mercedes-login-bg.jpg

Review the applicable image and trademark permissions before publishing.
"@ | Set-Content -Path (Join-Path $root "ASSET-README.txt") -Encoding UTF8

Write-Host ""
Write-Host "Asset download process finished." -ForegroundColor Green
Get-ChildItem $images
