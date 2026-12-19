"""Runs INSIDE a Daytona Evidence Lab sandbox. Opens a scammer's link safely, captures evidence.
Usage: python3 detonate.py <url> <outdir>. Prints one JSON line with the findings."""
import hashlib, json, os, re, sys, time

url, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
BRANDS = ["DBS", "POSB", "OCBC", "UOB", "Singpass", "PayNow", "SPF", "Police", "MAS", "CPF"]
UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36"
f = {"url": url, "engine": None, "redirects": [], "final_url": url, "title": "", "has_password": False,
     "has_otp": False, "form_actions": [], "brands": [], "files": {}, "error": None, "captured_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}

def sha(path):
    with open(path, "rb") as fh:
        return hashlib.sha256(fh.read()).hexdigest()

def analyse(html):
    low = html.lower()
    f["has_password"] = 'type="password"' in low or "type='password'" in low or "type=password" in low
    f["has_otp"] = bool(re.search(r"\botp\b|one[- ]time|verification code|6[- ]digit", low))
    f["form_actions"] = re.findall(r"<form[^>]*action=[\"']?([^\"' >]+)", html, re.I)[:5]
    f["brands"] = [b for b in BRANDS if re.search(r"\b" + re.escape(b) + r"\b", html, re.I)]
    m = re.search(r"<title[^>]*>(.*?)</title>", html, re.I | re.S)
    if m and not f["title"]:
        f["title"] = m.group(1).strip()[:120]

try:
    from playwright.sync_api import sync_playwright
    f["engine"] = "chromium (playwright)"
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"])
        page = b.new_page(user_agent=UA, viewport={"width": 412, "height": 860})
        page.on("response", lambda r: f["redirects"].append({"status": r.status, "url": r.url}) if 300 <= r.status < 400 else None)
        page.goto(url, timeout=15000, wait_until="load")
        page.wait_for_timeout(800)
        f["final_url"], f["title"] = page.url, page.title()
        html = page.content()
        page.screenshot(path=os.path.join(out, "screenshot.png"), full_page=False)
        b.close()
except ImportError:
    import urllib.request
    f["engine"] = "urllib (no browser in this sandbox)"
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=15) as r:
            f["final_url"] = r.geturl()
            html = r.read(2_000_000).decode("utf-8", "replace")
    except Exception as e:
        html, f["error"] = "", str(e)[:200]
except Exception as e:
    html, f["error"] = "", str(e)[:200]

if html:
    analyse(html)
    with open(os.path.join(out, "page.html"), "w") as fh:
        fh.write(html)
for name in ("screenshot.png", "page.html"):
    path = os.path.join(out, name)
    if os.path.exists(path):
        f["files"][name] = sha(path)
with open(os.path.join(out, "findings.json"), "w") as fh:
    json.dump(f, fh)
print(json.dumps(f))
