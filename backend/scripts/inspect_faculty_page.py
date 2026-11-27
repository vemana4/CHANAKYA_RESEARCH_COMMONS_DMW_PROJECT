import urllib.request
import re

headers = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'}

def fetch(url):
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=15) as resp:
        return resp.read().decode('utf-8', errors='ignore')

html = fetch('https://chanakyauniversity.edu.in/faculty/')
print("Faculty length:", len(html))
# Let's search for image urls or links or faculty names
print("\nLinks in faculty page:")
links = re.findall(r'href=["\']([^"\']+)["\']', html)
faculty_links = [l for l in set(links) if 'faculty/' in l or 'school' in l or 'profile' in l]
for l in faculty_links[:20]:
    print("Faculty sub-link:", l)

# Let's search for image urls in general
all_imgs = re.findall(r'https?://[^\s"\'<>]+\.(?:jpg|jpeg|png|webp)', html)
print("\nAll image URLs in faculty HTML:", len(all_imgs))
for img in set(all_imgs):
    print("Image URL:", img)
