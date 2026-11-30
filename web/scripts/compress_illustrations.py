"""Compress PNG illustrations into WebP assets for the Piano 1:1 Tutor web app."""

from __future__ import annotations

import argparse
from pathlib import Path
from PIL import Image

DEFAULT_MAX_WIDTH = 1024
DEFAULT_QUALITY = 78
DEFAULT_MAX_BYTES = 150 * 1024
MIN_QUALITY = 45
QUALITY_STEP = 6


def resolve_source_dir(web_root: Path, explicit_src: str | None) -> Path:
    """Resolve the source PNG directory inside or adjacent to web_root."""
    if explicit_src:
        return Path(explicit_src).resolve()
    local_src = web_root / "assets-src" / "illustrations"
    if local_src.exists():
        return local_src
    parent_src = web_root.parent / "assets-src" / "illustrations"
    if parent_src.exists():
        return parent_src
    return local_src


def resize_preserving_aspect(image: Image.Image, max_width: int) -> Image.Image:
    """Resize an image down to max_width while preserving aspect ratio."""
    width, height = image.size
    if width <= max_width or max_width <= 0:
        return image
    scale = max_width / float(width)
    target_height = max(1, round(height * scale))
    return image.resize((max_width, target_height), Image.Resampling.LANCZOS)


def prepare_image_mode(image: Image.Image) -> Image.Image:
    """Convert palette or grayscale images to RGB/RGBA suitable for WebP."""
    if image.mode in ("RGB", "RGBA"):
        return image
    if "A" in image.getbands():
        return image.convert("RGBA")
    return image.convert("RGB")


def save_webp_under_budget(
    image: Image.Image,
    dest_path: Path,
    initial_quality: int,
    max_bytes: int,
) -> tuple[int, int]:
    """Save an image as WebP, stepping quality down until within max_bytes."""
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    quality = initial_quality

    while True:
        image.save(
            dest_path,
            format="WEBP",
            quality=quality,
            method=6,
        )
        file_size = dest_path.stat().st_size
        if file_size <= max_bytes or quality <= MIN_QUALITY:
            return file_size, quality
        quality = max(MIN_QUALITY, quality - QUALITY_STEP)


def compress_directory(
    src_dir: Path,
    dest_dir: Path,
    max_width: int = DEFAULT_MAX_WIDTH,
    quality: int = DEFAULT_QUALITY,
    max_bytes: int = DEFAULT_MAX_BYTES,
) -> int:
    """Convert all PNG files in src_dir to compressed WebP files in dest_dir."""
    if not src_dir.exists():
        print(f"Source directory not found: {src_dir}")
        return 0

    png_files = sorted(src_dir.glob("*.png"))
    if not png_files:
        print(f"No PNG files found in {src_dir}")
        return 0

    converted_count = 0
    for png_path in png_files:
        dest_path = dest_dir / f"{png_path.stem}.webp"
        with Image.open(png_path) as raw_img:
            normalized = prepare_image_mode(raw_img)
            resized = resize_preserving_aspect(normalized, max_width)
            final_bytes, final_quality = save_webp_under_budget(
                resized,
                dest_path,
                initial_quality=quality,
                max_bytes=max_bytes,
            )
            src_kb = png_path.stat().st_size / 1024.0
            dest_kb = final_bytes / 1024.0
            print(
                f"{png_path.name} -> {dest_path.name}: "
                f"{resized.width}x{resized.height}, "
                f"{src_kb:.1f} KB -> {dest_kb:.1f} KB (q={final_quality})"
            )
            converted_count += 1

    return converted_count


def main() -> int:
    """CLI entry point for compressing PNG illustrations into WebP."""
    web_root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(
        description="Resize and compress PNG illustrations to WebP.",
    )
    parser.add_argument("--src", type=str, default=None, help="Source PNG folder")
    parser.add_argument(
        "--dest",
        type=str,
        default=str(web_root / "src" / "assets" / "illustrations"),
        help="Destination WebP folder",
    )
    parser.add_argument("--max-width", type=int, default=DEFAULT_MAX_WIDTH)
    parser.add_argument("--quality", type=int, default=DEFAULT_QUALITY)
    parser.add_argument("--max-kb", type=int, default=DEFAULT_MAX_BYTES // 1024)
    args = parser.parse_args()

    src_dir = resolve_source_dir(web_root, args.src)
    dest_dir = Path(args.dest).resolve()
    count = compress_directory(
        src_dir=src_dir,
        dest_dir=dest_dir,
        max_width=args.max_width,
        quality=args.quality,
        max_bytes=args.max_kb * 1024,
    )
    print(f"Compressed {count} illustration(s) into {dest_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
