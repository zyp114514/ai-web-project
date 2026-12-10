# ComfyUI 出图记录

用本机 ComfyUI 生成的一张 M 系列主视觉，已接入站点（`src/assets/pictures/m__hero.png`）。

## 环境

- ComfyUI 0.47.0，RTX 5070 Laptop（8 GB 显存）
- 扩散模型：`qwen_image_2.1_int8_convrot.safetensors`（Qwen-Image 2.1，int8）
- 文本编码器：`qwen3vl_8b_bf16.safetensors`，`CLIPLoader` 的 `type` 选 `qwen_image`
- VAE：`qwen_image_2.1_vae_bf16.safetensors`

## 工作流

最小可用的文生图链路（API 格式）：

```
UNETLoader ──────────────┐
CLIPLoader ─ CLIPTextEncode(正) ─┤
           └ CLIPTextEncode(负) ─┤
VAELoader ───────────────────────┤
EmptySD3LatentImage ─────────────┴─ KSampler ─ VAEDecode ─ SaveImage
```

> Qwen-Image 的 latent 是 16 通道，所以要用 `EmptySD3LatentImage` 而不是 `EmptyLatentImage`。

## 正向提示词

```
professional automotive photograph of a modern German luxury sports sedan,
twin-kidney grille, slim LED headlights, dynamic three-quarter front view,
deep midnight blue metallic paint with crisp specular highlights,
carbon fiber roof and front splitter, quad exhaust tips, 20-inch forged alloy wheels,
low camera angle, dark seamless studio backdrop,
dramatic rim lighting in cool cyan and warm amber,
wet glossy floor with soft reflection, subtle volumetric haze,
razor sharp focus, ultra detailed, commercial car advertisement, cinematic lighting
```

## 负向提示词

```
logo, brand badge, emblem, hood ornament, watermark, text, letters, signature, license plate,
vertical slat grille, mercedes grille,
distorted wheels, extra wheels, melted body panels, warped windshield, broken headlights,
low resolution, blurry, jpeg artifacts, oversaturated, cartoon, flat illustration, anime,
deformed, poorly drawn, cropped, out of frame, duplicate car
```

## 采样参数

| 参数 | 值 |
| --- | --- |
| 采样器 / 调度器 | `euler` / `simple` |
| 步数 | 30 |
| CFG | 3.5 |
| 尺寸 | 1024 × 576（16:9） |
| seed | 20261210 |
| denoise | 1.0 |

单张约 50 秒。

## 迭代记录

**第一版**（seed 886688，26 步）出来的车头是**竖条纹大格栅**，像奔驰的家族脸，而且前杠下沿多了几个说不清的进气口。
所以第二版做了两件事：

1. 正向里明确写 `twin-kidney grille`（双肾格栅）和 `slim LED headlights`；
2. 负向里显式排除 `vertical slat grille, mercedes grille, hood ornament`。

结果车头变成清晰的双肾造型，腰线与霍氏弯角也出来了。

**仍然存在的小问题**：左右两个“肾”的宽度略有偏差；引擎盖上的小圆标为模型自行生成，并非真实徽标；前保险杠下沿结构偏复杂。作为网页主视觉尚可接受，若需车头特写，建议多生成若干版本后择优。

## 复现

```powershell
& scripts\comfy-gen.ps1 -Seed 20261210 -Steps 30 -OutFile m__hero.png
```

生成的图在 `comfy-output/`，复制到 `src/assets/pictures/` 并按 `<系列id>__<车型key>.png` 命名即可被站点自动使用。
