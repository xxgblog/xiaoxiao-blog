# SEO 检查清单

> 新增或更新文章后，按顺序过一遍。核心原则：**规范地址统一无扩展名、日期两套（创建/更新）、sitemap 与 RSS 同步**。

## 一、文章页（posts/*.html）

- [ ] `<title>` 与 `<meta name="description">` 都有且只写一份，描述 60–90 字，不要复用站点口号。
- [ ] `canonical` 指向**无扩展名**地址：`https://xxdblog.com/posts/<slug>`（不是 `.html`，线上 `.html` 会 307）。
- [ ] `og:url` 与 canonical 一致；`og:image`、`twitter:image` 必须是**绝对地址**，图片要真实存在。
- [ ] `og:image` 建议用正文第一张图，没有则用 `https://xxdblog.com/assets/img/xiaocheng-night.jpg`。
- [ ] JSON-LD 的 `datePublished` / `dateModified` 与页面 meta 的「创建 / 更新」完全一致。
- [ ] 页头 `.article-meta` 同时包含 `创建 YYYY.MM.DD` 与 `更新 YYYY.MM.DD`（不能写在正文末尾）。
- [ ] 正文图片 `src` 用相对路径 `../assets/img/posts/<slug>/xx.jpg`，并带 `alt`、`loading="lazy"`。
- [ ] 正文不要留「相关阅读 / 往期文章 / 最近日记」等外站链接块。

最省事的做法：复制 `posts/consultant-7-years.html` 的 `<head>`，替换 title、description、canonical、og:url、图片与两处日期。

## 二、列表页

- [ ] `writing.html` 对应行：`data-date` 填创建日；改过就加 `data-updated="YYYY.MM.DD"`，行会自动置顶并显示「更新」徽标。
- [ ] 首页或 `reading.html` 的「读书笔记」行：同样填 `data-date` / `data-updated`，**显示文本填更新日期**。
- [ ] 列表顺序由 `data-updated || data-date` 倒序决定，HTML 里也手动按倒序排好（防 JS 未执行）。

## 三、sitemap.xml 与 feed.xml

- [ ] `sitemap.xml` 新增一条：`https://xxdblog.com/posts/<slug>`，`lastmod` 用文章「更新」日期。
- [ ] 更新过的文章，把已有那条的 `lastmod` 改成新的更新日期。
- [ ] `feed.xml` 把最新一篇放到第一条，保持 20 条左右，`link`/`guid` 用无扩展名地址。
- [ ] `robots.txt` 里的 `Sitemap` 地址保持 `https://xxdblog.com/sitemap.xml`。

## 四、发布前自检（终端）

```bash
# 1. canonical / OG 是否存在且为绝对地址
grep -o '<link rel="canonical"[^>]*>' posts/<slug>.html
grep -o 'property="og:image" content="[^"]*"' posts/<slug>.html

# 2. 结构化数据能否解析（0 报错为通过）
python3 - <<'PY'
import json,re,glob
bad=[]
for f in ["posts/<slug>.html"]:
    h=open(f,encoding="utf-8").read()
    for m in re.findall(r'<script type="application/ld\+json">(.*?)</script>',h,re.S):
        try: json.loads(m)
        except Exception as e: bad.append((f,str(e)[:60]))
print("解析失败:",bad)
PY

# 3. 上线后核对线上文件
curl -s https://xxdblog.com/sitemap.xml | head -5
curl -s -o /dev/null -w "%{http_code}\n" https://xxdblog.com/posts/<slug>
```

## 五、发布后（Google / Bing）

- [ ] Push 后等 **3–5 分钟**（Cloudflare 连接 GitHub 自动构建），再确认线上页面可访问（`200`）；不要过早判定部署失败。
- [ ] Google Search Console → 网址检查 → 粘贴 `https://xxdblog.com/posts/<slug>` → **请求编入索引**（每资源每天约 10 条额度）。
- [ ] Bing Webmaster 会自动跟随 sitemap，无需每次手动提交。
- [ ] 站点地图状态可在 GSC「索引 → 站点地图」查看，新 URL 一般几天内被发现。

## 六、Cloudflare 与收录排查

- [ ] **SSL/TLS → Edge Certificates**：开启 **Always Use HTTPS**（否则 `http://` 也会直接 200，多一个协议副本）与 **HSTS**。
- [ ] **Rules → Redirect Rules**：`www.xxdblog.com` → `https://xxdblog.com` 301，且条件用 `http.host eq "www.xxdblog.com"`，不能用「所有请求」。
- [ ] 不要开启会拦爬虫的强拦截（Bot Fight Mode / Block AI bots 的激进模式）；Googlebot、Bingbot 必须能拿到 `200`。
- [ ] 新域名普遍需要 **1–4 周**才进入索引，期间不要反复改架构、改 canonical、改 sitemap。
- [ ] 加速收录靠**外链**：语雀主页、豆瓣、GitHub bio 放 `https://xxdblog.com`，比等 sitemap 快得多。
- [ ] 判断是否被收录：搜索引擎搜 `site:xxdblog.com`，有结果即已收录。

### 一键体检

```bash
# 1. 模拟 Googlebot 抓取（应为 200 且体积正常）
curl -s -o /dev/null -A "Mozilla/5.0 (compatible; Googlebot/2.1)" \
  -w "%{http_code} %{size_download}\n" https://xxdblog.com/

# 2. 全量校验 sitemap：每条都要 200，且 canonical 指向自身
python3 - <<'PY'
import re, urllib.request, concurrent.futures
UA = "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36"
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA}), timeout=25)
urls = re.findall(r"<loc>([^<]+)</loc>", get("https://xxdblog.com/sitemap.xml").read().decode())
def hit(u):
    try:
        b = get(u).read(6000).decode("utf-8", "ignore")
        c = re.search(r'<link rel="canonical" href="([^"]+)"', b)
        return (u, 200, c.group(1) if c else "NO-CANONICAL")
    except Exception as e:
        return (u, getattr(e, "code", "ERR"), str(e)[:40])
bad = [r for r in concurrent.futures.ThreadPoolExecutor(10).map(hit, urls)
       if r[1] != 200 or (r[2] != "NO-CANONICAL" and r[2].rstrip("/") != r[0].rstrip("/"))]
print("共", len(urls), "条，异常", len(bad)); [print(x) for x in bad[:10]]
PY

# 3. 协议与跳转
curl -s -o /dev/null -w "http: %{http_code} -> %{redirect_url}\n" http://xxdblog.com/
curl -sI https://www.xxdblog.com/ | grep -iE "^HTTP|^location"
```

## 七、几条硬规则

- 规范域名只用 `https://xxdblog.com`（不带 www）；`www` 由 Cloudflare 301 跳主域。
- 站内链接可以继续写 `.html`（线上会 307），但 canonical / og:url / sitemap / feed 一律写无扩展名。
- 图片放进 `assets/img/posts/<slug>/`，不要引用外站图片（微信、语雀的图会失效）。
- 新增文章优先用 `python3 scripts/new-post.py content/<文件夹>`：模板已带 canonical、og:url、绝对地址封面、Twitter 卡片、BlogPosting 结构化数据与「创建/更新」双日期，并自动更新写作页、RSS（只保留 20 条）和 sitemap（无扩展名地址）；生成后只需核对描述长度与封面图是否为正文首图。
