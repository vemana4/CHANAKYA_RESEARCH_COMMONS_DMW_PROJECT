import urllib.request
import re

headers = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'}

def fetch(url):
    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=15) as resp:
            return resp.read().decode('utf-8', errors='ignore')
    except Exception as e:
        return ""

pages = [
    'https://chanakyauniversity.edu.in/faculty/',
    'https://chanakyauniversity.edu.in/about-us/',
    'https://chanakyauniversity.edu.in/leadership/',
    'https://chanakyauniversity.edu.in/governance/',
    'https://chanakyauniversity.edu.in/schools/school-of-biosciences/',
    'https://chanakyauniversity.edu.in/schools/school-of-engineering/',
    'https://chanakyauniversity.edu.in/schools/school-of-mathematics-and-natural-sciences/',
    'https://chanakyauniversity.edu.in/schools/school-of-management-sciences/',
    'https://chanakyauniversity.edu.in/schools/school-of-arts-humanities-and-social-sciences/',
    'https://chanakyauniversity.edu.in/schools/school-of-law-governance-and-public-policy/'
]

all_images = set()
for url in pages:
    html = fetch(url)
    imgs = re.findall(r'https?://chanakyauniversity\.edu\.in/wp-content/uploads/[^\s"\'<>]+\.(?:jpg|jpeg|png|webp)', html)
    print(f"{url} -> {len(imgs)} uploads found")
    all_images.update(imgs)

print(f"\nTotal unique uploads collected: {len(all_images)}")
# Filter faculty/leadership portrait images
faculty_matches = []
for img in sorted(all_images):
    # filter out logos, banners if obvious
    basename = img.split('/')[-1]
    if not any(x in basename.lower() for x in ['logo', 'banner', 'footer', 'header', 'icon', 'bg']):
        faculty_matches.append(img)

print(f"Candidate portrait / content images: {len(faculty_matches)}")
for img in faculty_matches:
    print(img)
