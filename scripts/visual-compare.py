#!/usr/bin/env python3
"""RNCWEB | OrigamiSite — comparação do panorama com o golden externo."""

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops


VIEWPORT = (1536, 864)
REGIONS = {
    "cabecalho": (0, 0, 1536, 65),
    "titulo": (235, 82, 565, 335),
    "telefone": (650, 61, 980, 338),
    "arvore": (56, 81, 246, 382),
    "passaro": (952, 62, 1173, 213),
    "fita": (577, 139, 1026, 325),
    "montanhas": (185, 230, 1395, 393),
    "beneficios": (1175, 80, 1470, 322),
    "servicos": (55, 378, 1475, 489),
    "processo": (97, 482, 1429, 579),
    "loja": (79, 574, 606, 733),
    "fachada": (784, 575, 993, 721),
    "avaliacoes": (1001, 578, 1238, 722),
    "contato": (1246, 573, 1468, 719),
    "transformacao": (53, 738, 1468, 864),
}
RGB_TO_XYZ = np.array(
    [
        [0.4124564, 0.3575761, 0.1804375],
        [0.2126729, 0.7151522, 0.0721750],
        [0.0193339, 0.1191920, 0.9503041],
    ],
)


def gauss_blur(array):
    points = np.arange(-5, 6)
    weights = np.exp(-(points**2) / (2 * 1.5**2))
    weights /= weights.sum()

    vertical = np.pad(array, ((5, 5), (0, 0)), mode="reflect")
    smooth = sum(weight * vertical[i : i + array.shape[0]] for i, weight in enumerate(weights))
    horizontal = np.pad(smooth, ((0, 0), (5, 5)), mode="reflect")
    return sum(weight * horizontal[:, i : i + array.shape[1]] for i, weight in enumerate(weights))


def structural_similarity(reference, capture):
    """SSIM de luminância com janela gaussiana 11 × 11 e sigma 1,5."""
    reference_luma = reference @ [0.2126, 0.7152, 0.0722]
    capture_luma = capture @ [0.2126, 0.7152, 0.0722]
    reference_mean = gauss_blur(reference_luma)
    capture_mean = gauss_blur(capture_luma)
    reference_var = gauss_blur(reference_luma**2) - reference_mean**2
    capture_var = gauss_blur(capture_luma**2) - capture_mean**2
    covariance = gauss_blur(reference_luma * capture_luma) - reference_mean * capture_mean
    c1 = (0.01 * 255) ** 2
    c2 = (0.03 * 255) ** 2
    values = ((2 * reference_mean * capture_mean + c1) * (2 * covariance + c2)) / (
        (reference_mean**2 + capture_mean**2 + c1) * (reference_var + capture_var + c2)
    )
    return float(values[5:-5, 5:-5].mean())


def to_lab(rgb):
    srgb = rgb / 255
    linear = np.where(srgb <= 0.04045, srgb / 12.92, ((srgb + 0.055) / 1.055) ** 2.4)
    xyz = (linear @ RGB_TO_XYZ.T) / [0.95047, 1, 1.08883]
    threshold = (6 / 29) ** 3
    x, y, z = np.moveaxis(
        np.where(xyz > threshold, np.cbrt(xyz), xyz / (3 * (6 / 29) ** 2) + 4 / 29),
        -1,
        0,
    )
    return 116 * y - 16, 500 * (x - y), 200 * (y - z)


def delta_e_2000(reference, capture):
    light_a, a1, b1 = to_lab(reference)
    light_b, a2, b2 = to_lab(capture)
    mean_chroma = (np.hypot(a1, b1) + np.hypot(a2, b2)) / 2
    adjustment = 0.5 * (1 - np.sqrt(mean_chroma**7 / (mean_chroma**7 + 25**7)))
    a1 = a1 * (1 + adjustment)
    a2 = a2 * (1 + adjustment)
    chroma_a, chroma_b = np.hypot(a1, b1), np.hypot(a2, b2)
    hue_a = np.degrees(np.arctan2(b1, a1)) % 360
    hue_b = np.degrees(np.arctan2(b2, a2)) % 360
    delta_hue = hue_b - hue_a
    delta_hue = np.where(delta_hue > 180, delta_hue - 360, delta_hue)
    delta_hue = np.where(delta_hue < -180, delta_hue + 360, delta_hue)
    chroma_product = chroma_a * chroma_b
    delta_hue = np.where(chroma_product == 0, 0, delta_hue)

    light_delta = light_b - light_a
    chroma_delta = chroma_b - chroma_a
    hue_delta = 2 * np.sqrt(chroma_product) * np.sin(np.radians(delta_hue / 2))
    mean_light = (light_a + light_b) / 2
    mean_chroma = (chroma_a + chroma_b) / 2
    hue_sum = hue_a + hue_b
    mean_hue = np.where(
        chroma_product == 0,
        hue_sum,
        np.where(np.abs(hue_a - hue_b) <= 180, hue_sum / 2, ((hue_sum + 360) / 2) % 360),
    )

    weight_hue = (
        1
        - 0.17 * np.cos(np.radians(mean_hue - 30))
        + 0.24 * np.cos(np.radians(2 * mean_hue))
        + 0.32 * np.cos(np.radians(3 * mean_hue + 6))
        - 0.20 * np.cos(np.radians(4 * mean_hue - 63))
    )
    scale_light = 1 + 0.015 * (mean_light - 50) ** 2 / np.sqrt(20 + (mean_light - 50) ** 2)
    scale_chroma = 1 + 0.045 * mean_chroma
    scale_hue = 1 + 0.015 * mean_chroma * weight_hue
    rotation = -2 * np.sqrt(mean_chroma**7 / (mean_chroma**7 + 25**7)) * np.sin(
        np.radians(60 * np.exp(-((mean_hue - 275) / 25) ** 2)),
    )
    normalized_chroma = chroma_delta / scale_chroma
    normalized_hue = hue_delta / scale_hue
    return np.sqrt(
        (light_delta / scale_light) ** 2
        + normalized_chroma**2
        + normalized_hue**2
        + rotation * normalized_chroma * normalized_hue,
    )


def metrics(reference, capture):
    difference = np.abs(reference - capture)
    delta_e = delta_e_2000(reference, capture)
    return {
        "ssim": round(structural_similarity(reference, capture), 5),
        "pixel_mae_255": round(float(difference.mean()), 3),
        "pixels_rgb_diferentes_pct": round(float(np.any(difference > 0, axis=2).mean() * 100), 3),
        "delta_e_2000_mediana": round(float(np.median(delta_e)), 3),
        "delta_e_2000_p95": round(float(np.percentile(delta_e, 95)), 3),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("referencia", type=Path)
    parser.add_argument("captura", type=Path)
    parser.add_argument("saida", type=Path)
    args = parser.parse_args()
    with Image.open(args.referencia) as source:
        reference = source.convert("RGB")
    with Image.open(args.captura) as source:
        capture = source.convert("RGB")
    if reference.size != VIEWPORT or capture.size != VIEWPORT:
        parser.error("a referência e a captura devem ter 1536 × 864 píxeis")

    output = args.saida
    output.mkdir(parents=True, exist_ok=True)
    overlay = Image.blend(reference, capture, 0.5)
    difference = ImageChops.difference(reference, capture)
    overlay.save(output / "overlay-50.png")
    difference.save(output / "diff-rgb.png")

    reference_pixels = np.asarray(reference, dtype=np.float64)
    capture_pixels = np.asarray(capture, dtype=np.float64)
    report = {"viewport": VIEWPORT, "geral": metrics(reference_pixels, capture_pixels), "regioes": {}}
    for name, box in REGIONS.items():
        x0, y0, x1, y1 = box
        report["regioes"][name] = metrics(
            reference_pixels[y0:y1, x0:x1],
            capture_pixels[y0:y1, x0:x1],
        )
        size = ((x1 - x0) * 2, (y1 - y0) * 2)
        for label, image in {"referencia": reference, "captura": capture, "overlay": overlay}.items():
            crop = image.crop(box)
            crop.save(output / f"{name}-{label}-100.png")
            crop.resize(size, Image.Resampling.NEAREST).save(output / f"{name}-{label}-200.png")
    (output / "metricas.json").write_text(json.dumps(report, ensure_ascii=False, indent=4) + "\n")
    print(json.dumps(report["geral"], ensure_ascii=False))


if __name__ == "__main__":
    main()
