"""Generate Android mipmap launcher icons from tutor-avatar.png."""

from pathlib import Path
from PIL import Image, ImageDraw

DENSITY_LAUNCHER_SIZES: dict[str, int] = {
    "mdpi": 48,
    "hdpi": 72,
    "xhdpi": 96,
    "xxhdpi": 144,
    "xxxhdpi": 192,
}

DENSITY_FOREGROUND_SIZES: dict[str, int] = {
    "mdpi": 108,
    "hdpi": 162,
    "xhdpi": 216,
    "xxhdpi": 324,
    "xxxhdpi": 432,
}

IVORY_BG: tuple[int, int, int, int] = (250, 247, 242, 255)


def make_square_icon(source: Image.Image, size: int, rounded: bool = False) -> Image.Image:
    """Resize source image cleanly into a square or circular launcher icon."""
    canvas = Image.new("RGBA", (size, size), IVORY_BG)
    resized = source.resize((size, size), Image.Resampling.LANCZOS)
    canvas.paste(resized, (0, 0), resized)

    if not rounded:
        return canvas

    mask = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse((0, 0, size - 1, size - 1), fill=255)
    round_icon = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    round_icon.paste(canvas, (0, 0), mask)
    return round_icon


def make_adaptive_foreground(source: Image.Image, size: int) -> Image.Image:
    """Place artwork within the 66% safe zone of an Android adaptive icon layer."""
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    safe_size = round(size * 0.66)
    resized = source.resize((safe_size, safe_size), Image.Resampling.LANCZOS)
    offset = (size - safe_size) // 2
    canvas.paste(resized, (offset, offset), resized)
    return canvas


def generate_icons(source_path: Path, res_dir: Path) -> list[Path]:
    """Generate all mipmap density launcher and adaptive foreground PNGs."""
    if not source_path.exists():
        raise FileNotFoundError(f"Source icon not found: {source_path}")

    written_paths: list[Path] = []
    with Image.open(source_path) as raw:
        source = raw.convert("RGBA")
        for density, launcher_size in DENSITY_LAUNCHER_SIZES.items():
            mipmap_dir = res_dir / f"mipmap-{density}"
            mipmap_dir.mkdir(parents=True, exist_ok=True)

            launcher_path = mipmap_dir / "ic_launcher.png"
            make_square_icon(source, launcher_size, rounded=False).save(
                launcher_path, format="PNG"
            )
            written_paths.append(launcher_path)

            round_path = mipmap_dir / "ic_launcher_round.png"
            make_square_icon(source, launcher_size, rounded=True).save(
                round_path, format="PNG"
            )
            written_paths.append(round_path)

            fg_size = DENSITY_FOREGROUND_SIZES[density]
            fg_path = mipmap_dir / "ic_launcher_foreground.png"
            make_adaptive_foreground(source, fg_size).save(fg_path, format="PNG")
            written_paths.append(fg_path)

    return written_paths


def main() -> None:
    """Entry point for Android launcher icon generation."""
    web_root = Path(__file__).resolve().parent.parent
    source_path = web_root / "assets-src" / "illustrations" / "tutor-avatar.png"
    res_dir = web_root / "android" / "app" / "src" / "main" / "res"
    written = generate_icons(source_path, res_dir)
    print(f"Generated {len(written)} Android launcher icon files in {res_dir}")


if __name__ == "__main__":
    main()
