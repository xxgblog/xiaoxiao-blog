#!/usr/bin/env python3
"""新增一篇文章：Markdown -> 文章页，并自动更新写作页、RSS、sitemap。

用法：
    python3 scripts/new-post.py content/2026-12-07-my-post
    python3 scripts/new-post.py content/xxx --dry-run
    python3 scripts/new-post.py content/xxx --force

content/<文件夹>/index.md 的写法：

    ---
    title: 文章标题
    date: 2026-12-07
    category: life        # reading / life / photo / work / welfare / goodthings
    tag: 生活随笔          # 可选，默认按 category 自动取
    summary: 一句话摘要，用于写作页与 RSS
    slug: my-post         # 可选，默认用文件夹名（中文名会自动回退为 post-日期）
    ---

    正文 Markdown。图片写成 ![](01.jpg)，脚本会把图片复制到
    assets/img/posts/<slug>/ 并自动改写路径。
"""

import argparse
import datetime
import html as htmlmod
import re
import shutil
import sys
from pathlib import Path

try:
    import markdown
except ImportError:
    sys.exit("缺少依赖：pip3 install markdown")

ROOT = Path(__file__).resolve().parent.parent
BASE_URL = "https://xiaoxiaoge.com"

CATEGORIES = {
    "reading": ("tag--salmon", "读书笔记"),
    "life": ("tag--gold", "生活随笔"),
    "photo": ("tag--salmon", "摄影手记"),
    "work": ("tag--sea", "职业与商业"),
    "welfare": ("tag--sea", "公益"),
    "goodthings": ("", "好物分享"),
}

DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
          "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

POST_TEMPLATE = """<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{{TITLE}} — 小小的 Blog</title>
  <meta name="description" content="{{DESC}}">
  <meta property="og:title" content="{{TITLE}} — 小小的 Blog">
  <meta property="og:description" content="{{DESC}}">
  <meta property="og:type" content="article">
  <link rel="icon" href="../assets/img/favicon.svg" type="image/svg+xml">
  <link rel="alternate" type="application/rss+xml" title="小小的 Blog" href="../feed.xml">
  <link rel="stylesheet" href="../assets/css/style.css">
</head>
<body>
  <a class="skip-link" href="#main">跳到正文</a>

  <header class="site-header">
    <div class="header-inner">
      <a class="logo" href="../index.html" aria-label="小小的 Blog 首页">
        <svg class="logo-mark" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 28V10"/><path d="M16 18c-4.6 0-7.2-2.6-7.2-7.2 4.6 0 7.2 2.6 7.2 7.2Z"/><path d="M16 14c0-4.6 2.6-7.2 7.2-7.2 0 4.6-2.6 7.2-7.2 7.2Z"/><path d="M16 24c3.7 0 5.8-1.7 5.8-4.8-3.7 0-5.8 1.7-5.8 4.8Z"/></svg>
        <span>小小</span>
      </a>
      <button class="menu-toggle" type="button" aria-label="打开菜单" aria-expanded="false" aria-controls="site-nav"><span></span></button>
<nav class="nav" id="site-nav" aria-label="主导航">
        <div class="nav-item">
          <a href="../writing.html" aria-haspopup="true" aria-current="page">随笔 <span class="chevron">▾</span></a>
          <div class="megamenu">
            <div class="megamenu-grid">
              <a href="../photography.html"><h3>摄影</h3><p>来时路与年度影像</p></a>
              <a href="../writing.html#reading"><h3>读书笔记</h3><p>纸上山河，字里春秋</p></a>
              <a href="../writing.html#life"><h3>成长随笔</h3><p>电影、哲学、生活与婚姻</p></a>
              <a href="../writing.html#goodthings"><h3>好物与公益</h3><p>愿意免费分享的东西</p></a>
            </div>
          </div>
        </div>
        <a href="../reading.html">书与乐</a>
        <a href="../projects.html">项目</a>
      </nav>
    </div>
  </header>

  <main id="main" class="container page">
    <article class="article-shell">
      <a class="back-link" href="../writing.html">← 返回写作</a>

      <header class="article-head reveal">
        <span class="eyebrow">{{TAG}} · {{DATE}}</span>
        <h1>{{TITLE}}</h1>
        <div class="article-meta"><span>小小</span><span>约 {{WORDS}} 字</span><span>{{MINUTES}} 分钟阅读</span><span>{{DATE}}</span></div>
      </header>

      <div class="article-body">
{{BODY}}
      </div>

      <footer class="article-foot">
        <p class="source">写于 {{DATE}} · 西安。</p>
      </footer>
    </article>
  </main>

  <footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-top">
        <div class="footer-brand">
          <a class="logo" href="../index.html">
            <svg class="logo-mark" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 28V10"/><path d="M16 18c-4.6 0-7.2-2.6-7.2-7.2 4.6 0 7.2 2.6 7.2 7.2Z"/><path d="M16 14c0-4.6 2.6-7.2 7.2-7.2 0 4.6-2.6 7.2-7.2 7.2Z"/><path d="M16 24c3.7 0 5.8-1.7 5.8-4.8-3.7 0-5.8 1.7-5.8 4.8Z"/></svg>
            <span>小小</span>
          </a>
          <p>阅读、生活与创造。这里是一座慢慢生长的数字花园。</p>
        </div>
        <div class="footer-links">
          <a href="../writing.html">随笔</a><a href="../reading.html">读书</a><a href="../music.html">音乐</a><a href="../photography.html">摄影</a><a href="../projects.html">项目</a><a href="../about.html">关于</a><a href="https://www.yuque.com/erudite" target="_blank" rel="noopener">语雀</a><a href="https://www.douban.com/people/xxdgs" target="_blank" rel="noopener">豆瓣</a><a href="../feed.xml">RSS</a>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© 2026 小小 · 写于西安 · 秦汉新城</span>
        <span>文字采用 CC BY-NC-SA 4.0 许可 · 微信公众号「小小的 Blog」</span>
      </div>
    </div>
  </footer>
  <script src="../assets/js/main.js"></script>
</body>
</html>
"""


def read_front_matter(path):
    text = path.read_text(encoding="utf-8")
    meta, body = {}, text
    if text.startswith("---"):
        parts = text.split("---", 2)
        if len(parts) == 3:
            body = parts[2]
            for line in parts[1].splitlines():
                line = line.strip()
                if not line or line.startswith("#") or ":" not in line:
                    continue
                key, value = line.split(":", 1)
                meta[key.strip()] = value.strip().strip('"').strip("'")
    return meta, body.lstrip("\n")


def shift_headings(md_html):
    """把文章最外层标题统一成 h2，保持站内既有层级。"""
    levels = [int(x) for x in re.findall(r"<h([1-6])[ >]", md_html)]
    if not levels:
        return md_html
    delta = 2 - min(levels)
    if delta <= 0:
        return md_html

    def bump(match):
        level = min(6, int(match.group(1)) + delta)
        return f"<h{level}{match.group(2)}"

    md_html = re.sub(r"<h([1-6])([ >])", bump, md_html)
    md_html = re.sub(r"</h([1-6])>",
                     lambda m: f"</h{min(6, int(m.group(1)) + delta)}>",
                     md_html)
    return md_html


def localize_images(md_html, content_dir, slug, dry_run):
    dest_dir = ROOT / "assets" / "img" / "posts" / slug

    def repl(match):
        tag, src = match.group(0), match.group(2)
        if re.match(r"^(https?:)?//|^data:", src):
            return tag
        if src.startswith("../assets/"):
            return tag
        src_path = (content_dir / src).resolve()
        if not src_path.exists():
            print(f"  ! 找不到图片，保持原样: {src}")
            return tag
        dest_path = dest_dir / src
        if not dry_run:
            dest_path.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src_path, dest_path)
        new_src = f"../assets/img/posts/{slug}/{src}"
        print(f"  + 图片 {src} -> assets/img/posts/{slug}/{src}")
        return tag.replace(f'src="{src}"', f'src="{new_src}"')

    return re.sub(r'<img([^>]*?)\ssrc="([^"]+)"([^>]*)>', repl, md_html)


def plain_text(md_html):
    text = re.sub(r"<[^>]+>", " ", md_html)
    return htmlmod.unescape(text)


def count_words(text):
    cjk = len(re.findall(r"[\u4e00-\u9fff]", text))
    words = len(re.findall(r"[A-Za-z0-9]+", text))
    return cjk + words


def make_slug(meta, folder_name, date):
    raw = meta.get("slug") or folder_name
    if re.search(r"[\u4e00-\u9fff]", raw) or not re.fullmatch(r"[A-Za-z0-9._-]+", raw):
        raw = f"post-{date:%Y%m%d}"
    slug = re.sub(r"[^A-Za-z0-9-]+", "-", raw).strip("-").lower()
    return slug or f"post-{date:%Y%m%d}"


def ensure_unique_slug(slug, dry_run):
    candidate, index = slug, 2
    while (ROOT / "posts" / f"{candidate}.html").exists():
        candidate = f"{slug}-{index}"
        index += 1
    return candidate


def xml_escape(text):
    return (text.replace("&", "&amp;").replace("<", "&lt;")
            .replace(">", "&gt;").replace('"', "&quot;"))


def update_writing(meta, slug, date, summary, dry_run):
    path = ROOT / "writing.html"
    html = path.read_text(encoding="utf-8")
    tag_class, default_tag = CATEGORIES[meta.get("category", "life")]
    tag_name = meta.get("tag") or default_tag
    tag_html = f'<span class="tag {tag_class}">' if tag_class else '<span class="tag">'
    tag_html += f"{tag_name}</span>"

    changed = []

    if f'href="posts/{slug}.html"' not in html:
        row = (
            f'      <a class="archive-row" data-category="{meta.get("category", "life")}" href="posts/{slug}.html">\n'
            f'        <span class="archive-date">{date:%Y.%m.%d}</span>\n'
            f'        <div class="archive-main"><h2>{htmlmod.escape(meta["title"])}</h2><p>{htmlmod.escape(summary)}</p></div>\n'
            f'        <div class="archive-side">{tag_html}<span>阅读 →</span></div>\n'
            f'      </a>\n\n'
        )
        pattern = re.compile(r'(<section class="archive[^"]*"[^>]*>)(\s*\n)')
        if not pattern.search(html):
            sys.exit("写作页结构变化：找不到文章列表容器，已中止。")
        html, n = pattern.subn(lambda m: m.group(1) + "\n" + row + m.group(2)[1:], html, count=1)
        if n:
            changed.append("写作页新增一行")

    total = len(re.findall(r'class="archive-row"', html))
    html = re.sub(r"\d+\s*篇文章", f"{total} 篇文章", html, count=1)
    html = re.sub(r"本站收录\s*\d+\s*篇", f"本站收录 {total} 篇", html)
    html = re.sub(r"更新至\s*\d{4}\.\d{2}", f"更新至 {date:%Y.%m}", html)

    if not dry_run:
        path.write_text(html, encoding="utf-8")
    if total:
        changed.append(f"写作页计数更新为 {total} 篇")
    return changed


def update_feed(meta, slug, date, summary, dry_run):
    path = ROOT / "feed.xml"
    xml = path.read_text(encoding="utf-8")
    url = f"{BASE_URL}/posts/{slug}.html"
    if url in xml:
        return []

    stamp = f"{DAYS[date.weekday()]}, {date.day:02d} {MONTHS[date.month - 1]} {date.year} 00:00:00 +0800"
    item = (
        "    <item>\n"
        f"      <title>{xml_escape(meta['title'])}</title>\n"
        f"      <link>{url}</link>\n"
        f"      <guid>{url}</guid>\n"
        f"      <pubDate>{stamp}</pubDate>\n"
        f"      <description>{xml_escape(summary)}</description>\n"
        "    </item>\n"
    )
    pattern = re.compile(r"(<atom:link[^>]*/>)")
    xml, n = pattern.subn(lambda m: m.group(1) + "\n\n" + item.rstrip("\n"), xml, count=1)
    if not n:
        sys.exit("feed.xml 结构变化：找不到 atom:link，已中止。")
    xml = re.sub(r"<lastBuildDate>.*?</lastBuildDate>",
                 f"<lastBuildDate>{stamp}</lastBuildDate>", xml)
    if not dry_run:
        path.write_text(xml, encoding="utf-8")
    return ["RSS 新增一条"]


def update_sitemap(slug, date, dry_run):
    path = ROOT / "sitemap.xml"
    xml = path.read_text(encoding="utf-8")
    url = f"{BASE_URL}/posts/{slug}.html"
    if url in xml:
        return []
    entry = (f'  <url><loc>{url}</loc><lastmod>{date:%Y-%m-%d}</lastmod>'
             f"<changefreq>yearly</changefreq><priority>0.6</priority></url>\n")
    xml = xml.replace("</urlset>", entry + "</urlset>")
    if not dry_run:
        path.write_text(xml, encoding="utf-8")
    return ["sitemap 新增一条"]


def main():
    parser = argparse.ArgumentParser(description="发布一篇 Markdown 文章到站内")
    parser.add_argument("folder", help="内容文件夹，例如 content/2026-12-07-my-post")
    parser.add_argument("--dry-run", action="store_true", help="只演示，不写入任何文件")
    parser.add_argument("--force", action="store_true", help="覆盖已存在的文章页")
    args = parser.parse_args()

    content_dir = Path(args.folder)
    if not content_dir.is_absolute():
        content_dir = (Path.cwd() / content_dir).resolve()
    md_file = content_dir / "index.md"
    if not md_file.exists():
        sys.exit(f"找不到 {md_file}")

    meta, body = read_front_matter(md_file)
    if "title" not in meta:
        sys.exit("index.md 缺少 title")

    date = datetime.date.today()
    if meta.get("date"):
        try:
            date = datetime.datetime.strptime(meta["date"], "%Y-%m-%d").date()
        except ValueError:
            sys.exit("date 格式应为 YYYY-MM-DD")

    category = meta.get("category", "life")
    if category not in CATEGORIES:
        sys.exit(f"category 只能是：{'、'.join(CATEGORIES)}")

    slug = ensure_unique_slug(make_slug(meta, content_dir.name, date), args.dry_run)
    post_path = ROOT / "posts" / f"{slug}.html"
    if post_path.exists() and not args.force:
        sys.exit(f"文章已存在：posts/{slug}.html（如需覆盖加 --force）")

    md_html = markdown.Markdown(extensions=["extra", "sane_lists"]).convert(body)
    md_html = shift_headings(md_html)
    print("解析图片：")
    md_html = localize_images(md_html, content_dir, slug, args.dry_run)

    text = plain_text(md_html)
    words = count_words(text)
    minutes = max(1, round(words / 300))
    summary = meta.get("summary") or re.sub(r"\s+", " ", text).strip()[:100]
    if len(re.sub(r"\s+", " ", text).strip()) > 100 and not meta.get("summary"):
        summary += "…"

    head = POST_TEMPLATE
    for key, value in {
        "TITLE": htmlmod.escape(meta["title"]),
        "DESC": htmlmod.escape(summary),
        "TAG": htmlmod.escape(meta.get("tag") or CATEGORIES[category][1]),
        "DATE": f"{date:%Y.%m.%d}",
        "WORDS": str(words),
        "MINUTES": str(minutes),
        "BODY": md_html.rstrip(),
    }.items():
        head = head.replace("{{" + key + "}}", value)

    print(f"\n文章：{meta['title']}")
    print(f"  slug: {slug}")
    print(f"  {words} 字 / 约 {minutes} 分钟")
    print(f"  分类: {category}（{meta.get('tag') or CATEGORIES[category][1]}）")

    if not args.dry_run:
        post_path.parent.mkdir(parents=True, exist_ok=True)
        post_path.write_text(head, encoding="utf-8")

    changes = [f"生成 posts/{slug}.html"]
    changes += update_writing(meta, slug, date, summary, args.dry_run)
    changes += update_feed(meta, slug, date, summary, args.dry_run)
    changes += update_sitemap(slug, date, args.dry_run)

    print("\n完成：" if not args.dry_run else "\n预演（未写入）：")
    for line in changes:
        print(f"  · {line}")
    if args.dry_run:
        print("\n去掉 --dry-run 即可真正发布。")
    else:
        print("\n预览： python3 -m http.server 8000 然后打开 http://localhost:8000/posts/"
              f"{slug}.html")
        print("提示：如需上首页「近期」卡片，请手动替换 index.html 中的一张卡片。")


if __name__ == "__main__":
    main()
