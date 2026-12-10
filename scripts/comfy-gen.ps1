param(
  [string]$Positive = '',
  [string]$Negative = '',
  [int]$Seed = 20261210,
  [int]$Steps = 30,
  [double]$Cfg = 3.5,
  [int]$Width = 1024,
  [int]$Height = 576,
  [string]$OutFile = 'bmw-concept.png',
  [string]$Prefix = 'bmw_comfy',
  [string]$Server = 'http://127.0.0.1:8188'
)

# 用本地 ComfyUI 生成车轮图片。
# 依赖：ComfyUI 已启动，且装有 Qwen-Image 2.1 扩散模型 + Qwen3-VL 文本编码器 + 对应 VAE。
# 用法示例：
#   & scripts\comfy-gen.ps1
#   & scripts\comfy-gen.ps1 -Seed 12345 -Steps 32 -OutFile hero.png
#   & scripts\comfy-gen.ps1 -Width 1024 -Height 1024 -OutFile square.png
#
# 注意：在沙箱环境里必须用 `& <脚本路径>` 在当前会话执行，
# 直接 `pwsh -File xxx.ps1` 会因为无法创建子进程而被拒绝。

$ErrorActionPreference = 'Stop'
$outDir = Join-Path $PSScriptRoot '..\comfy-output'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$outDir = (Resolve-Path $outDir).Path

if (-not $Positive) {
  $Positive = 'professional automotive photograph of a modern German luxury sports sedan, twin-kidney grille, slim LED headlights, dynamic three-quarter front view, deep midnight blue metallic paint with crisp specular highlights, carbon fiber roof and front splitter, quad exhaust tips, 20-inch forged alloy wheels, low camera angle, dark seamless studio backdrop, dramatic rim lighting in cool cyan and warm amber, wet glossy floor with soft reflection, subtle volumetric haze, razor sharp focus, ultra detailed, commercial car advertisement, cinematic lighting'
}
if (-not $Negative) {
  $Negative = 'logo, brand badge, emblem, hood ornament, watermark, text, letters, signature, license plate, vertical slat grille, mercedes grille, distorted wheels, extra wheels, melted body panels, warped windshield, broken headlights, low resolution, blurry, jpeg artifacts, oversaturated, cartoon, flat illustration, anime, deformed, poorly drawn, cropped, out of frame, duplicate car'
}

$wf = @{
  '1' = @{ class_type = 'UNETLoader'; inputs = @{ unet_name = 'qwen_image_2.1_int8_convrot.safetensors'; weight_dtype = 'default' } }
  '2' = @{ class_type = 'CLIPLoader'; inputs = @{ clip_name = 'qwen3vl_8b_bf16.safetensors'; type = 'qwen_image' } }
  '3' = @{ class_type = 'VAELoader'; inputs = @{ vae_name = 'qwen_image_2.1_vae_bf16.safetensors' } }
  '4' = @{ class_type = 'CLIPTextEncode'; inputs = @{ clip = @('2', 0); text = $Positive.Trim() } }
  '5' = @{ class_type = 'CLIPTextEncode'; inputs = @{ clip = @('2', 0); text = $Negative.Trim() } }
  '6' = @{ class_type = 'EmptySD3LatentImage'; inputs = @{ width = $Width; height = $Height; batch_size = 1 } }
  '7' = @{ class_type = 'KSampler'; inputs = @{
      model = @('1', 0); positive = @('4', 0); negative = @('5', 0); latent_image = @('6', 0)
      seed = $Seed; steps = $Steps; cfg = $Cfg; sampler_name = 'euler'; scheduler = 'simple'; denoise = 1.0 } }
  '8' = @{ class_type = 'VAEDecode'; inputs = @{ samples = @('7', 0); vae = @('3', 0) } }
  '9' = @{ class_type = 'SaveImage'; inputs = @{ images = @('8', 0); filename_prefix = $Prefix } }
}

$payload = @{ prompt = $wf; client_id = [guid]::NewGuid().ToString() } | ConvertTo-Json -Depth 20 -Compress

Write-Host ("提交任务 seed={0} steps={1} cfg={2} {3}x{4}" -f $Seed, $Steps, $Cfg, $Width, $Height)
try {
  $resp = Invoke-RestMethod -Uri "$Server/prompt" -Method Post -ContentType 'application/json; charset=utf-8' -Body ([Text.Encoding]::UTF8.GetBytes($payload))
} catch {
  $r = $_.Exception.Response
  if ($r) {
    $sr = New-Object IO.StreamReader($r.GetResponseStream())
    Write-Host ('请求失败：' + $sr.ReadToEnd())
  } else { Write-Host ('请求失败：' + $_.Exception.Message) }
  Write-Host '请确认 ComfyUI 已启动，且模型文件名与脚本中一致。'
  exit 1
}

$promptId = $resp.prompt_id
$deadline = (Get-Date).AddMinutes(15)
$entry = $null
while ((Get-Date) -lt $deadline) {
  Start-Sleep -Seconds 3
  try { $hist = Invoke-RestMethod -Uri "$Server/history/$promptId" } catch { continue }
  if ($hist.PSObject.Properties.Name -contains $promptId) { $entry = $hist.$promptId; break }
}

if (-not $entry) { Write-Host '超时：15 分钟内未完成'; exit 1 }
if (-not $entry.status.completed) {
  Write-Host '执行未完成：'
  $entry.status.messages | ConvertTo-Json -Depth 8 | Write-Host
  exit 1
}

$img = $entry.outputs.'9'.images[0]
$url = "$Server/view?filename=$([uri]::EscapeDataString($img.filename))&subfolder=$([uri]::EscapeDataString($img.subfolder))&type=$($img.type)"
$file = Join-Path $outDir $OutFile
Invoke-WebRequest -Uri $url -OutFile $file | Out-Null

$info = Get-Item $file
Write-Host ("已保存: {0} ({1} KB)" -f $info.FullName, [math]::Round($info.Length / 1KB, 0))
Write-Host "把它复制到 src/assets/pictures/ 并按 <系列id>__<车型key>.png 命名即可被站点使用。"
