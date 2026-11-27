import urllib.request
import re
import json

headers = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'}

def fetch_url(url):
    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=15) as resp:
            return resp.read().decode('utf-8', errors='ignore')
    except Exception as e:
        print(f"Error fetching {url}: {e}")
        return ""

print("--- FETCHING FACULTY PAGE ---")
faculty_html = fetch_url('https://chanakyauniversity.edu.in/faculty/')

# Extract image tags
img_tags = re.findall(r'<img[^>]+>', faculty_html, re.IGNORECASE)
print(f"Total img tags: {len(img_tags)}")
for tag in img_tags:
    src_match = re.search(r'src=["\']([^"\']+)["\']', tag)
    alt_match = re.search(r'alt=["\']([^"\']*)["\']', tag)
    src = src_match.group(1) if src_match else ""
    alt = alt_match.group(1) if alt_match else ""
    if ('wp-content' in src or 'upload' in src) and not any(x in src.lower() for x in ['logo', 'icon', 'arrow', 'loader']):
        print(f"FACULTY -> ALT: {alt} | SRC: {src}")

print("\n--- FETCHING HAPPENINGS / NEWS ---")
news_html = fetch_url('https://chanakyauniversity.edu.in/happenings-at-chanakya-university/')
news_tags = re.findall(r'<img[^>]+>', news_html, re.IGNORECASE)
print(f"Total img tags in news: {len(news_tags)}")
for tag in news_tags:
    src_match = re.search(r'src=["\']([^"\']+)["\']', tag)
    alt_match = re.search(r'alt=["\']([^"\']*)["\']', tag)
    src = src_match.group(1) if src_match else ""
    alt = alt_match.group(1) if alt_match else ""
    if ('wp-content' in src or 'upload' in src) and not any(x in src.lower() for x in ['logo', 'icon', 'arrow', 'loader']):
        print(f"NEWS -> ALT: {alt} | SRC: {src}")
