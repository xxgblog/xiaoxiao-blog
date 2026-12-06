#!/usr/bin/env python3
"""新增摄影作品：压缩图片 -> 追加到 photos.js -> 更新摄影页张数。

用法：
    python3 scripts/new-photo.py 2026 ~/Desktop/01.jpg ~/Desktop/02.jpg --caption "街头 · 2026"
    python3 scripts/new-photo.py 2026 *.jpg --caption "元之 · 2026" --alt "黑白儿童肖像"
    python3 scripts/new-photo.py selected new.jpg --caption "上海 · 2026"
    python3 scripts/new-photo.py 2027 a.jpg b.jpg --caption "街头" --dry-run

说明：
    · 每个系列的第一位参数是系列名：年份（如 2026）或 selected（来时路）
    · --caption 为图注，默认用系列名；--alt 为无障碍描述，默认同图注
    · 图片会自动压缩（长边 ≤ 2400，JPEG 质量 86）并命名成 <系列>-NN.jpg
    · 该系列在摄影页没有卡片时会自动补一张年度卡片
"""

import argparse
import datetime
import re
import shutil
import sys
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("缺少依赖：pip3 install Pillow")

ROOT = Path(__file__).resolve().parent.parent
PHOTO_DIR = ROOT / "assets" / "img" / "photography"
PHOTOS_JS = ROOT / "assets" / "js" / "photos.js"
PHOTO_PAGE = ROOT / "photography.html"


def js_escape(text):
    return text.replace("\\", "\\\\").replace('"', '\\"').replace("\n", " ")


def next_index(series):
    pattern = re.compile(rf"{re.escape(series)}-(\d+)\.jpg$")
    used = [int(m.group(1)) for p in PHOTO_DIR.glob(f"{series}-*.jpg")
            if (m := pattern.search(p.name))]
    return (max(used) + 1) if used else 1


def prepare_image(src, series, index, max_edge, quality, dry_run):
    dest = PHOTO_DIR / f"{series}-{index:02d}.jpg"
    print(f"  + {src.name} -> assets/img/photography/{dest.name}")
    if dry_run:
        return dest
    PHOTO_DIR.mkdir(parents=True, exist_ok=True)
    with Image.open(src) as im:
        im = ImageOps.exif_transpose(im)
        if im.mode in ("RGBA", "LA", "P"):
            im = im.convert("RGB")
        elif im.mode != "RGB":
            im = im.convert("RGB")
        w, h = im.size
        long_edge = max(w, h)
        if long_edge > max_edge:
            ratio = max_edge / long_edge
            im = im.resize((round(w * ratio), round(h * ratio)), Image.LANCZOS)
        im.save(dest, "JPEG", quality=quality, optimize=True, progressive=True)
    return dest


def match_bracket(text, open_index, open_char, close_char):
    depth = 0
    for i in range(open_index, len(text)):
        if text[i] == open_char:
            depth += 1
        elif text[i] == close_char:
            depth -= 1
            if depth == 0:
                return i
    return -1


def add_to_photos_js(series, entries, dry_run):
    js = PHOTOS_JS.read_text(encoding="utf-8")
    new_lines = [
        f'      {{ src: "assets/img/photography/{name}", caption: "{js_escape(caption)}", alt: "{js_escape(alt)}" }}'
        for name, caption, alt in entries
    ]

    key_match = re.search(
        r'(?:"' + re.escape(series) + r'"|\b' + re.escape(series) + r')\s*:\s*\{', js
    )

    if key_match:
        obj_start = key_match.end() - 1
        obj_end = match_bracket(js, obj_start, "{", "}") + 1
        block = js[obj_start:obj_end]
        arr = re.search(r"photos\s*:\s*\[", block)
        if not arr:
            sys.exit(f"photos.js 中「{series}」缺少 photos 数组，已中止。")
        arr_start = arr.end() - 1
        arr_end = match_bracket(block, arr_start, "[", "]")
        inner = block[arr_start + 1:arr_end]
        existing = [line.rstrip().rstrip(",") for line in inner.splitlines() if line.strip()]
        new_inner = ",\n".join(existing + new_lines)
        new_block = block[:arr_start + 1] + "\n" + new_inner + "\n    " + block[arr_end:]
        js = js[:obj_start] + new_block + js[obj_end:]
        count = len(existing) + len(new_lines)
        print(f"  系列「{series}」追加 {len(new_lines)} 张，共 {count} 张")
    else:
        block = (
            f'  "{series}": {{\n'
            f'    title: "{series} 年度影像",\n'
            f"    photos: [\n" + ",\n".join(new_lines) + "\n    ]\n  }"
        )
        tail = js.rfind("\n};")
        if tail == -1:
            sys.exit("photos.js 结构变化：找不到结尾 };，已中止。")
        head = js[:tail].rstrip()
        if not head.endswith(","):
            head += ","
        js = head + "\n" + block + js[tail:]
        count = len(new_lines)
        print(f"  新建系列「{series}」，共 {count} 张")

    if not dry_run:
        PHOTOS_JS.write_text(js, encoding="utf-8")
    return count


def update_photo_page(series, count, entries, dry_run):
    page = PHOTO_PAGE.read_text(encoding="utf-8")
    changed = []

    if series == "selected":
        pattern = re.compile(r"(<span class=\"photo-cover-overlay\"><span>进入观看 · )\d+( 张</span>)")
        page, n = pattern.subn(rf"\g<1>{count}\g<2>", page)
        if n:
            changed.append(f"「来时路」封面张数更新为 {count}")
    else:
        card_pattern = re.compile(
            rf'<a class="annual-card[^"]*" href="photography-viewer\.html\?series={re.escape(series)}">[\s\S]*?</a>'
        )
        cover, caption, _ = entries[0]
        card = (
            f'<a class="annual-card" href="photography-viewer.html?series={series}">\n'
            f'          <div class="annual-cover">\n'
            f'            <img src="assets/img/photography/{cover}" alt="{caption} · 封面" loading="lazy">\n'
            f'          </div>\n'
            f'          <div class="annual-meta"><span class="annual-year">{series}</span>'
            f'<span class="annual-count">{count} 张 · 进入观看 →</span></div>\n'
            f'        </a>'
        )
        existing = card_pattern.search(page)
        if existing:
            old = existing.group(0)
            if "annual-card--empty" in old:
                page = page[:existing.start()] + card + page[existing.end():]
                changed.append(f"{series} 年度卡片已替换为正式卡片（{count} 张）")
            else:
                page = page[:existing.start()] + re.sub(
                    r'(<span class="annual-count">)[^<]*(</span>)',
                    rf"\g<1>{count} 张 · 进入观看 →\g<2>",
                    old,
                ) + page[existing.end():]
                changed.append(f"{series} 年度卡片张数更新为 {count}")
        else:
            grid = re.compile(r'(<div class="annual-grid reveal">)(\s*\n)')
            if not grid.search(page):
                sys.exit("摄影页结构变化：找不到年度影像网格，已中止。")
            page = grid.sub(lambda m: m.group(1) + "\n\n        " + card + "\n\n" + m.group(2)[1:], page, count=1)
            changed.append(f"摄影页新增 {series} 年度卡片（{count} 张）")

    if not dry_run:
        PHOTO_PAGE.write_text(page, encoding="utf-8")
    return changed


def main():
    parser = argparse.ArgumentParser(description="新增摄影作品到站内")
    parser.add_argument("series", help="系列：年份（2026）或 selected（来时路）")
    parser.add_argument("images", nargs="+", help="要添加的图片路径")
    parser.add_argument("--caption", default=None, help="图注，例如「街头 · 2026」")
    parser.add_argument("--alt", default=None, help="无障碍描述，默认同图注")
    parser.add_argument("--max", type=int, default=2400, help="图片长边上限，默认 2400")
    parser.add_argument("--quality", type=int, default=86, help="JPEG 质量，默认 86")
    parser.add_argument("--dry-run", action="store_true", help="只演示，不写入任何文件")
    args = parser.parse_args()

    series = args.series.strip()
    caption = args.caption or (series if series != "selected" else "来时路")
    alt = args.alt or caption
    images = [Path(p) for p in args.images]
    missing = [str(p) for p in images if not p.exists()]
    if missing:
        sys.exit("找不到图片：" + "、".join(missing))

    print(f"系列：{series} · 图注：{caption}")
    index = next_index(series)
    entries = []
    for src in images:
        dest = prepare_image(src, series, index, args.max, args.quality, args.dry_run)
        entries.append((dest.name, caption, alt))
        index += 1

    count = add_to_photos_js(series, entries, args.dry_run)
    changes = update_photo_page(series, count, entries, args.dry_run)

    print("\n完成：" if not args.dry_run else "\n预演（未写入）：")
    for line in changes:
        print(f"  · {line}")
    if args.dry_run:
        print("\n去掉 --dry-run 即可真正发布。")
    else:
        print("\n预览： python3 -m http.server 8000 然后打开 "
              f"http://localhost:8000/photography-viewer.html?series={series}")


if __name__ == "__main__":
    main()
