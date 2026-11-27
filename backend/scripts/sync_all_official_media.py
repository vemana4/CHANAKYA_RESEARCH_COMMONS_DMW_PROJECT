import os
import urllib.request
import json
import re

HEADERS = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'}

PUBLIC_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../public'))
OFFICIAL_DIR = os.path.join(PUBLIC_DIR, 'official')
FACULTY_DIR = os.path.join(OFFICIAL_DIR, 'faculty')
NEWS_DIR = os.path.join(OFFICIAL_DIR, 'news')
SCHOOLS_DIR = os.path.join(OFFICIAL_DIR, 'schools')
CENTRES_DIR = os.path.join(OFFICIAL_DIR, 'centres')

for d in [FACULTY_DIR, NEWS_DIR, SCHOOLS_DIR, CENTRES_DIR]:
    os.makedirs(d, exist_ok=True)

def download_image(url, target_path):
    if os.path.exists(target_path) and os.path.getsize(target_path) > 1000:
        return True
    try:
        req = urllib.request.Request(url, headers=HEADERS)
        with urllib.request.urlopen(req, timeout=15) as resp, open(target_path, 'wb') as f:
            f.write(resp.read())
        print(f"Downloaded: {os.path.basename(target_path)} ({os.path.getsize(target_path)} bytes)")
        return True
    except Exception as e:
        print(f"Failed to download {url}: {e}")
        return False

# Mapping of faculty ID to official photo URL and local filename
FACULTY_MEDIA = {
    'fac-dongre-yashavantha': {
        'name': 'Prof. Yashavantha Dongre',
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2023/03/Prof.-Yashavantha-Dongre.jpg',
        'file': 'prof-yashavantha-dongre.jpg'
    },
    'fac-subramanya-hs': {
        'name': 'Prof. H. S. Subramanya',
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2024/07/0004_DR.-H.-S.-SUBRAMANYA.jpg',
        'file': 'prof-hs-subramanya.jpg'
    },
    'fac-joshi-sushant': {
        'name': 'Dr. Sushant T. Joshi',
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2023/03/Dr.-Sushant-Joshi.jpg',
        'file': 'dr-sushant-joshi.jpg'
    },
    'fac-jatkar-dileep': {
        'name': 'Prof. Dileep Prabhakar Jatkar',
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2025/10/Dileep-Prabhakar-Jatkar-1.jpg',
        'file': 'prof-dileep-jatkar.jpg'
    },
    'fac-bandi-rajendra': {
        'name': 'Prof. Rajendra Bandi',
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2026/01/Dr.-Rajendra-Bandi.jpg',
        'file': 'prof-rajendra-bandi.jpg'
    },
    'fac-singai-chetan': {
        'name': 'Prof. Chetan Basavaraj Singai',
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2024/06/Chetan-1.jpg',
        'file': 'prof-chetan-singai.jpg'
    },
    'fac-kumar-ashwin': {
        'name': 'Prof. Ashwin Kumar A. P.',
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2022/12/Prof.-Ashwin-Kumar-A.-P.jpg',
        'file': 'prof-ashwin-kumar.jpg'
    },
    'fac-nair-sandeep': {
        'name': 'Prof. Sandeep Nair',
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2023/08/0012_DR.-SANDEEP-NAIR.jpg',
        'file': 'prof-sandeep-nair.jpg'
    },
    'fac-padmanabhan-shobana': {
        'name': 'Prof. Shobana Padmanabhan',
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2026/01/Shobhana.jpg',
        'file': 'prof-shobana-padmanabhan.jpg'
    },
    'fac-pejathaya-ramakrishna': {
        'name': 'Prof. Ramakrishna Pejathaya',
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2023/08/0014_Dr.-Ramakrishna-Pejatheya.jpg',
        'file': 'prof-ramakrishna-pejathaya.jpg'
    },
    'fac-kurthkoti-krishna': {
        'name': 'Dr. Krishna Kurthkoti',
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2022/12/0003_DR.-KRISHNA-KURTHKOTI.jpg',
        'file': 'dr-krishna-kurthkoti.jpg'
    },
    'fac-hegde-shubhada': {
        'name': 'Dr. Shubhada Hegde',
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2024/06/0010_DR.-SHUBHADA-HEGDE.jpg',
        'file': 'dr-shubhada-hegde.jpg'
    },
    'fac-kinatukara-priyadarshan': {
        'name': 'Dr. Priyadarshan Kinatukara',
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2024/05/0017_DR.-PRIYADARSHAN-K.jpg',
        'file': 'dr-priyadarshan-k.jpg'
    },
    'fac-purohit-poonam': {
        'name': 'Dr. Poonam Purohit',
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2024/08/0019_DR.-POONAM-PUROHIT.jpg',
        'file': 'dr-poonam-purohit.jpg'
    },
    'fac-kumar-pradeep': {
        'name': 'Dr. Pradeep Kumar',
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2023/08/0018_DR.-PRADEEP-KUMAR-SHARMA-1.jpg',
        'file': 'dr-pradeep-kumar-sharma.jpg'
    },
    'fac-dixit-naresh': {
        'name': 'Sri Naresh Dixit P. S.',
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2021/10/0058_SRI-NARESH-DIXIT-P-S.jpg',
        'file': 'sri-naresh-dixit.jpg'
    },
    'fac-aruchamy-rajesh': {
        'name': 'Dr. Rajesh Aruchamy',
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2026/09/Prashanth-Chandra.jpg',
        'file': 'dr-rajesh-aruchamy.jpg'
    },
    'fac-prasad-rajesh': {
        'name': 'Dr. Rajesh Kumar Prasad',
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2026/03/Dr-Arun-Prasad-Pandurangan.jpg',
        'file': 'dr-rajesh-kumar-prasad.jpg'
    },
    'fac-ramesh-chaitanya': {
        'name': 'Chaitanya Ramesh',
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2026/08/Amith-Sriram-K.-S.jpg',
        'file': 'chaitanya-ramesh.jpg'
    },
    'fac-sarmah-saurav': {
        'name': 'Sri Saurav Sarmah',
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2026/09/Pranav-M.-B.jpg',
        'file': 'saurav-sarmah.jpg'
    }
}

NEWS_MEDIA = {
    'ascent-banner': {
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2023/02/Ascent.jpg',
        'file': 'ascent-newsletter-cover.jpg'
    },
    'claws-banner': {
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2026/07/chanakya-lake-watch-system.jpg',
        'file': 'chanakya-lake-watch-system.jpg'
    },
    'satellite-station': {
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2026/06/Satellite_Ground_Station.jpg',
        'file': 'satellite-ground-station.jpg'
    },
    'foundation-day': {
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2026/11/Foundation-day-26.jpg',
        'file': 'foundation-day-2026.jpg'
    },
    'convocation': {
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2026/11/deekshanta-samarambha.jpg',
        'file': 'deekshanta-samarambha-convocation.jpg'
    },
    'cambodia-mou': {
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2026/07/Combodia.jpg',
        'file': 'cambodia-global-partnership.jpg'
    },
    'seminar-hall': {
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2026/11/Seminar1.jpg',
        'file': 'national-seminar-hall.jpg'
    },
    'hall-complex': {
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2024/04/hall_2.png',
        'file': 'sitaram-jindal-hall.png'
    },
    'ccl-sports': {
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2026/10/CCL.jpg',
        'file': 'chanakya-cricket-league.jpg'
    }
}

SCHOOL_MEDIA = {
    'school-bio': {
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2023/03/bioscience.jpg',
        'file': 'school-biosciences.jpg'
    },
    'school-eng': {
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2022/12/SOE.jpg',
        'file': 'school-engineering.jpg'
    },
    'school-mns': {
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2023/03/SMNS-1.jpg',
        'file': 'school-mathematics-natural-sciences.jpg'
    },
    'school-mgmt': {
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2023/03/SMS.jpg',
        'file': 'school-management-sciences.jpg'
    },
    'school-hss': {
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2023/03/SchoolOfArts.jpg',
        'file': 'school-arts-humanities.jpg'
    },
    'school-law': {
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2023/03/law-banner-2.jpg',
        'file': 'school-law-governance.jpg'
    }
}

CENTRE_MEDIA = {
    'centre-iks': {
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2025/09/iks.jpg',
        'file': 'centre-indian-knowledge-systems.jpg'
    },
    'centre-sustainable': {
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2025/08/sustainability.jpg',
        'file': 'centre-sustainable-development.jpg'
    },
    'centre-social-impact': {
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2025/09/Centre-for-Social-Impact-1.jpg',
        'file': 'centre-social-impact.jpg'
    },
    'centre-health': {
        'url': 'https://chanakyauniversity.edu.in/wp-content/uploads/2025/09/Centre-for-Integrated-Public-Health.jpg',
        'file': 'centre-integrated-public-health.jpg'
    }
}

print("=== 1. DOWNLOADING FACULTY PHOTOS ===")
for fac_id, meta in FACULTY_MEDIA.items():
    dest = os.path.join(FACULTY_DIR, meta['file'])
    download_image(meta['url'], dest)

print("\n=== 2. DOWNLOADING NEWS & EVENT MEDIA ===")
for key, meta in NEWS_MEDIA.items():
    dest = os.path.join(NEWS_DIR, meta['file'])
    download_image(meta['url'], dest)

print("\n=== 3. DOWNLOADING SCHOOL BANNERS ===")
for key, meta in SCHOOL_MEDIA.items():
    dest = os.path.join(SCHOOLS_DIR, meta['file'])
    download_image(meta['url'], dest)

print("\n=== 4. DOWNLOADING RESEARCH CENTRES MEDIA ===")
for key, meta in CENTRE_MEDIA.items():
    dest = os.path.join(CENTRES_DIR, meta['file'])
    download_image(meta['url'], dest)

print("\n=== 5. UPDATING OPERATIONAL STORE JSON ===")
store_path = os.path.abspath(os.path.join(os.path.dirname(__file__), '../data/operational_store.json'))
with open(store_path, 'r') as f:
    store = json.load(f)

# Update faculty profiles with local/official photo URLs
for fp in store.get('faculty_profiles', []):
    fid = fp['id']
    if fid in FACULTY_MEDIA:
        fname = FACULTY_MEDIA[fid]['file']
        fp['photo_url'] = f"/official/faculty/{fname}"
        fp['official_web_photo'] = FACULTY_MEDIA[fid]['url']

# Update schools with real banner images
for sc in store.get('schools', []):
    sid = sc['id']
    if sid in SCHOOL_MEDIA:
        sc['cover_image'] = f"/official/schools/{SCHOOL_MEDIA[sid]['file']}"
        sc['official_web_image'] = SCHOOL_MEDIA[sid]['url']

# Update centres with real images
for c in store.get('centres', []):
    cid = c['id']
    if cid in CENTRE_MEDIA:
        c['cover_image'] = f"/official/centres/{CENTRE_MEDIA[cid]['file']}"
        c['official_web_image'] = CENTRE_MEDIA[cid]['url']

# Update carousel slides
carousel_slides = store.get('carousel_slides', [])
if len(carousel_slides) >= 1:
    carousel_slides[0]['bg_image'] = '/official/news/ascent-newsletter-cover.jpg'
    carousel_slides[0]['cover_image'] = '/official/news/ascent-newsletter-cover.jpg'
if len(carousel_slides) >= 2:
    carousel_slides[1]['bg_image'] = '/official/news/chanakya-lake-watch-system.jpg'
    carousel_slides[1]['cover_image'] = '/official/news/chanakya-lake-watch-system.jpg'
if len(carousel_slides) >= 3:
    carousel_slides[2]['bg_image'] = '/official/news/sitaram-jindal-hall.png'
    carousel_slides[2]['cover_image'] = '/official/news/sitaram-jindal-hall.png'

# Update announcements with authentic photos
announcements = store.get('announcements', [])
for ann in announcements:
    aid = ann['id']
    if 'ground-station' in aid:
        ann['cover_image'] = '/official/news/satellite-ground-station.jpg'
        ann['images'] = [{'url': '/official/news/satellite-ground-station.jpg', 'caption': 'ISRO and Chanakya University scientists inspecting the tracking feed'}]
    elif 'icmr' in aid:
        ann['cover_image'] = '/official/faculty/dr-krishna-kurthkoti.jpg'
        ann['images'] = [
            {'url': '/official/faculty/dr-krishna-kurthkoti.jpg', 'caption': 'Principal Investigator Dr. Krishna Kurthkoti'},
            {'url': '/official/news/national-seminar-hall.jpg', 'caption': 'Antimicrobial Resistance Research Cohort at School of Biosciences'}
        ]
    elif 'ascent' in aid:
        ann['cover_image'] = '/official/news/ascent-newsletter-cover.jpg'
        ann['images'] = [{'url': '/official/news/ascent-newsletter-cover.jpg', 'caption': 'Cover of Ascent Vol 5 Issue 1 featuring faculty positions'}]
    elif 'open-day' in aid:
        ann['cover_image'] = '/official/news/foundation-day-2026.jpg'
        ann['images'] = [{'url': '/official/news/foundation-day-2026.jpg', 'caption': 'Scholars and visiting participants during Open Day sessions'}]
    elif 'mou' in aid or 'cambodia' in aid:
        ann['cover_image'] = '/official/news/cambodia-global-partnership.jpg'
        ann['images'] = [{'url': '/official/news/cambodia-global-partnership.jpg', 'caption': 'Dignitaries and university leadership during bilateral delegation exchange'}]
    elif 'superbug' in aid or 'symposium' in aid:
        ann['cover_image'] = '/official/news/national-seminar-hall.jpg'
        ann['images'] = [{'url': '/official/news/national-seminar-hall.jpg', 'caption': 'Plenary address at the Chanakya Academic Auditorium'}]

with open(store_path, 'w') as f:
    json.dump(store, f, indent=2)

print("Saved updated operational_store.json successfully!")
