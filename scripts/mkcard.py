import sys, os, re, glob
import qrcode
from PIL import Image, ImageDraw, ImageFont

SERIF = "/System/Library/Fonts/Supplemental/Songti.ttc"
MONO = "/System/Library/Fonts/Menlo.ttc"

PAPER = (246, 245, 241)
INK = (53, 53, 52)
INK_SOFT = (107, 104, 100)
INK_FAINT = (117, 114, 110)
LINE = (221, 217, 210)
GOLD = (168, 121, 31)

W, H = 1080, 1350
PAD = 100


def f_serif(size, idx=1):
    return ImageFont.truetype(SERIF, size, index=idx)


def f_mono(size):
    for i in range(3):
        try:
            f = ImageFont.truetype(MONO, size, index=i)
            if "Menlo" in f.getname()[0]:
                return f
        except Exception:
            pass
    return ImageFont.truetype(MONO, size, index=0)


def wrap(draw, text, font, maxw):
    lines, cur = [], ""
    for ch in text:
        if ch == "\n":
            lines.append(cur); cur = ""; continue
        t = cur + ch
        if draw.textlength(t, font=font) <= maxw or not cur:
            cur = t
        else:
            # 避免行首标点
            if ch in "，。、；：？！）》」』”’…":
                cur = t
                lines.append(cur); cur = ""
            else:
                lines.append(cur); cur = ch
    if cur:
        lines.append(cur)
    return lines


def ellipsize(draw, text, font, maxw, maxlines=2):
    lines = wrap(draw, text, font, maxw)
    if len(lines) <= maxlines:
        return lines
    lines = lines[:maxlines]
    last = lines[-1]
    while draw.textlength(last + "…", font=font) > maxw and last:
        last = last[:-1]
    lines[-1] = last + "…"
    return lines


def parse(path):
    s = open(path).read()
    title = re.search(r"<title>(.*?)(?: — 小小的 Blog)?</title>", s, re.S).group(1).strip()
    eyebrow = re.search(r'<span class="eyebrow">(.*?)</span>', s)
    cat = eyebrow.group(1).split("·")[0].strip() if eyebrow else "随笔"
    date = re.search(r"创建\s*([0-9.]{8,10})", s)
    date = date.group(1) if date else ""
    desc = re.search(r'<meta property="og:description" content="([^"]*)"', s)
    desc = desc.group(1).strip() if desc else ""
    desc = re.sub(r"https?://\S+", "", desc)
    desc = re.sub(r"[，、；：]?\s*(原文地址|文章地址|原文链接|链接地址|链接|地址)\s*$", "", desc).strip(" ，、；：。·-—")
    if len(desc) < 6:
        desc = ""
    return title, cat.replace(" ", ""), date, desc


def build(path, out, slug):
    title, cat, date, desc = parse(path)
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)

    d.rectangle([56, 56, W - 56, H - 56], outline=LINE, width=1)

    # 页眉
    top = 118
    d.text((PAD, top), "小小的 Blog", font=f_serif(27, 4), fill=INK_FAINT)
    if date:
        dw = d.textlength(date, font=f_mono(21))
        d.text((W - PAD - dw, top + 5), date, font=f_mono(21), fill=INK_FAINT)
        cw = d.textlength(cat, font=f_serif(26, 4))
        d.text((W - PAD - dw - 22 - cw, top + 1), cat, font=f_serif(26, 4), fill=INK_FAINT)
    else:
        cw = d.textlength(cat, font=f_serif(26, 4))
        d.text((W - PAD - cw, top + 1), cat, font=f_serif(26, 4), fill=INK_FAINT)

    # 标题：自适应字号
    maxw = W - 2 * PAD
    chosen = None
    for size in (96, 88, 80, 72, 66, 60):
        font = f_serif(size, 1)
        lines = wrap(d, title, font, maxw)
        if len(lines) <= 4:
            chosen = (font, lines, size)
            break
    if not chosen:
        font = f_serif(56, 1)
        chosen = (font, wrap(d, title, font, maxw)[:5], 56)
    font, lines, size = chosen
    lh = int(size * 1.5)
    dfont = f_serif(30, 3)
    dl = ellipsize(d, desc, dfont, maxw, 2) if desc else []
    block_h = lh * len(lines) + ((26 + 2 + 30 + 50 * len(dl)) if dl else 0)
    y = max(230, 210 + (880 - block_h) // 2)
    for ln in lines:
        d.text((PAD, y), ln, font=font, fill=INK)
        y += lh

    # 摘要
    if dl:
        dy = y + 26
        d.line([PAD, dy, PAD + 48, dy], fill=GOLD, width=2)
        yy = dy + 30
        for ln in dl:
            d.text((PAD, yy), ln, font=dfont, fill=INK_SOFT)
            yy += 50

    # 底部分隔线
    by = 1090
    d.line([PAD, by, W - PAD, by], fill=LINE, width=1)

    # 二维码
    url = f"https://xxdblog.com/posts/{slug}"
    qr = qrcode.QRCode(border=0, box_size=10, error_correction=qrcode.constants.ERROR_CORRECT_M)
    qr.add_data(url); qr.make(fit=True)
    qi = qr.make_image(fill_color=INK, back_color=PAPER).convert("RGB")
    qsize = 144
    qi = qi.resize((qsize, qsize), Image.LANCZOS)
    img.paste(qi, (PAD, by + 36))

    tx = PAD + qsize + 32
    d.text((tx, by + 42), "扫码读全文", font=f_serif(30, 4), fill=INK)
    d.text((tx, by + 94), "xxdblog.com", font=f_mono(22), fill=INK_FAINT)

    img.save(out, "JPEG", quality=88, optimize=True, progressive=True)
    return title


if __name__ == "__main__":
    if sys.argv[1] == "sample":
        build(sys.argv[2], sys.argv[3], sys.argv[4])
        print("ok")
