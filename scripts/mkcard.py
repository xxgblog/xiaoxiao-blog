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


def pick_image(path):
    """优先取正文第一张图，其次 og:image；返回绝对路径或 None"""
    s = open(path).read()
    d = os.path.dirname(path)
    body = s[s.find('<div class="article-body">'):]
    for m in re.finditer(r'<img[^>]+src="([^"]+)"', body):
        src = m.group(1)
        if src.startswith("http") or "wechat-qr" in src:
            continue
        p = os.path.normpath(os.path.join(d, src))
        if os.path.exists(p):
            return p
    og = re.search(r'<meta property="og:image" content="https://xxdblog\.com/([^"]+)"', s)
    if og and os.path.exists(og.group(1)):
        return og.group(1)
    return None


def fit_image(img, w, h):
    ratio_t, ratio_i = w / h, img.width / img.height
    if img.width < w * 0.6:
        return None
    img = img.convert("RGB")
    if ratio_i > ratio_t:
        nh = h
        nw = int(img.width * h / img.height)
    else:
        nw = w
        nh = int(img.height * w / img.width)
    img = img.resize((nw, nh), Image.LANCZOS)
    left = (nw - w) // 2
    top = int((nh - h) * 0.42) if img.height > img.width else (nh - h) // 2
    return img.crop((left, top, left + w, top + h))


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


def balance(draw, text, font, maxw, n):
    total = text
    per = max(1, round(len(total) / n))
    lines, i = [], 0
    while i < len(total) and len(lines) < n:
        if len(lines) == n - 1:
            lines.append(total[i:]); break
        cut = min(len(total), i + per)
        # 避免行首标点
        while cut < len(total) and total[cut] in "，。、；：？！）》」』”’…":
            cut += 1
        lines.append(total[i:cut]); i = cut
    return [l for l in lines if l]


def choose_title(draw, title, maxw, sizes, maxlines):
    for size in sizes:
        font = f_serif(size, 1)
        lines = wrap(draw, title, font, maxw)
        if len(lines) <= maxlines and (len(lines) == 1 or len(lines[-1]) >= 3):
            return font, lines, size
    size = sizes[-1]
    font = f_serif(size, 1)
    lines = wrap(draw, title, font, maxw)
    if len(lines) > maxlines:
        lines = lines[:maxlines]
        lines[-1] = lines[-1][:-1] + "…"
    if len(lines) > 1 and len(lines[-1]) <= 2:
        bal = balance(draw, title, font, maxw, len(lines))
        if all(draw.textlength(l, font=font) <= maxw for l in bal):
            lines = bal
    return font, lines, size


def build(path, out, slug):
    title, cat, date, desc = parse(path)
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)

    d.rectangle([56, 56, W - 56, H - 56], outline=LINE, width=1)

    # 页眉
    top = 110
    d.text((PAD, top), "小小的 Blog", font=f_serif(26, 4), fill=INK_FAINT)
    if date:
        dw = d.textlength(date, font=f_mono(20))
        d.text((W - PAD - dw, top + 5), date, font=f_mono(20), fill=INK_FAINT)
        cw = d.textlength(cat, font=f_serif(25, 4))
        d.text((W - PAD - dw - 20 - cw, top + 1), cat, font=f_serif(25, 4), fill=INK_FAINT)
    else:
        cw = d.textlength(cat, font=f_serif(25, 4))
        d.text((W - PAD - cw, top + 1), cat, font=f_serif(25, 4), fill=INK_FAINT)

    maxw = W - 2 * PAD

    # 先按有配图的情况定标题字号与行数
    font, lines, size = choose_title(d, title, maxw, (60, 56, 52, 48), 3)

    # 配图：行数少时给图更高的空间
    pic = pick_image(path)
    has_pic = False
    img_h = 500 - max(0, len(lines) - 2) * 70
    img_h = max(340, min(500, img_h))
    if pic:
        try:
            box = fit_image(Image.open(pic), maxw, img_h)
            if box:
                img.paste(box, (PAD, 178))
                has_pic = True
        except Exception:
            has_pic = False

    if not has_pic:
        font, lines, size = choose_title(d, title, maxw, (78, 70, 64, 58), 4)
    if has_pic:
        ty = 178 + img_h + 36
    else:
        dfont0 = f_serif(25, 3)
        dl0 = ellipsize(d, desc, dfont0, maxw, 6) if desc else []
        bh = int(size * 1.45) * len(lines) + ((18 + 2 + 26 + 38 * len(dl0)) if dl0 else 0)
        ty = 200 + max(0, (860 - bh) // 2)
    lh = int(size * 1.45)
    for ln in lines:
        d.text((PAD, ty), ln, font=font, fill=INK)
        ty += lh

    # 摘要
    dl = []
    if desc:
        dfont = f_serif(25, 3)
        dl = ellipsize(d, desc, dfont, maxw, 4 if has_pic else 6)
    if dl:
        dy = ty + 18
        d.line([PAD, dy, PAD + 48, dy], fill=GOLD, width=2)
        yy = dy + 26
        for ln in dl:
            d.text((PAD, yy), ln, font=dfont, fill=INK_SOFT)
            yy += 38

    # 底部分隔线与二维码
    by = 1090
    d.line([PAD, by, W - PAD, by], fill=LINE, width=1)
    url = f"https://xxdblog.com/posts/{slug}"
    qr = qrcode.QRCode(border=0, box_size=10, error_correction=qrcode.constants.ERROR_CORRECT_M)
    qr.add_data(url); qr.make(fit=True)
    qi = qr.make_image(fill_color=INK, back_color=PAPER).convert("RGB").resize((144, 144), Image.LANCZOS)
    img.paste(qi, (PAD, by + 36))
    tx = PAD + 144 + 32
    d.text((tx, by + 42), "扫码读全文", font=f_serif(29, 4), fill=INK)
    d.text((tx, by + 94), "xxdblog.com", font=f_mono(21), fill=INK_FAINT)

    img.save(out, "JPEG", quality=87, optimize=True, progressive=True)
    return title


if __name__ == "__main__":
    if sys.argv[1] == "sample":
        build(sys.argv[2], sys.argv[3], sys.argv[4])
        print("ok")
