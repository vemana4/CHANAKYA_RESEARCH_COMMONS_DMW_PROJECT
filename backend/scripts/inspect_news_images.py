import urllib.request
import re

headers = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'}

def fetch(url):
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=15) as resp:
        return resp.read().decode('utf-8', errors='ignore')

for page in ['https://chanakyauniversity.edu.in/', 'https://chanakyauniversity.edu.in/happenings-at-chanakya-university/']:
    html = fetch(page)
    print(f"\n=== PAGE: {page} ===")
    all_imgs = re.findall(r'https?://[^\s"\'<>]+\.(?:jpg|jpeg|png|webp)', html)
    print(f"Total images found: {len(all_imgs)}")
    filtered = [img for img in set(all_imgs) if 'wp-content' in img and not any(x in img.lower() for x in ['logo', 'icon', 'arrow', 'favicon'])]
    for img in sorted(filtered):
        print("NEWS/HERO IMG:", img)
