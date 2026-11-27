import re

path = 'src/mock-data/index.ts'
with open(path, 'r') as f:
    content = f.read()

# 1. Update DEMO_USERS
content = content.replace(
    "avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250',",
    "avatar: '/official/faculty/prof-hs-subramanya.jpg',"
)

content = content.replace(
    "avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=250',",
    "avatar: '/official/faculty/dr-krishna-kurthkoti.jpg',"
)

content = content.replace(
    "avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=250',",
    "avatar: '/official/faculty/dr-sushant-joshi.jpg',"
)

# 2. Update specific faculty members in MOCK_MEMBERS
faculty_replaces = [
    # Jatkar
    ("id: 'fac-jatkar-dileep',\n    name: 'Prof. Dileep Prabhakar Jatkar',\n    email: 'dileep.jatkar@chanakyauniversity.edu.in',\n    role: 'faculty',\n    school: 'School of Mathematics and Natural Sciences',\n    department: 'Physics & Natural Sciences',\n    designationOrProgram: 'Dean, School of Mathematics and Natural Sciences',\n    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250',",
     "id: 'fac-jatkar-dileep',\n    name: 'Prof. Dileep Prabhakar Jatkar',\n    email: 'dileep.jatkar@chanakyauniversity.edu.in',\n    role: 'faculty',\n    school: 'School of Mathematics and Natural Sciences',\n    department: 'Physics & Natural Sciences',\n    designationOrProgram: 'Dean, School of Mathematics and Natural Sciences',\n    avatar: '/official/faculty/prof-dileep-jatkar.jpg',"),
    
    # Shobana
    ("id: 'fac-padmanabhan-shobana',\n    name: 'Prof. Shobana Padmanabhan',\n    email: 'shobana.p@chanakyauniversity.edu.in',\n    role: 'faculty',\n    school: 'School of Engineering',\n    department: 'Computer Science & Engineering',\n    designationOrProgram: 'Director of Academics & Professor',\n    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=250',",
     "id: 'fac-padmanabhan-shobana',\n    name: 'Prof. Shobana Padmanabhan',\n    email: 'shobana.p@chanakyauniversity.edu.in',\n    role: 'faculty',\n    school: 'School of Engineering',\n    department: 'Computer Science & Engineering',\n    designationOrProgram: 'Director of Academics & Professor',\n    avatar: '/official/faculty/prof-shobana-padmanabhan.jpg',"),
    
    # Bandi
    ("id: 'fac-bandi-rajendra',\n    name: 'Prof. Rajendra Bandi',\n    email: 'rajendra.bandi@chanakyauniversity.edu.in',\n    role: 'faculty',\n    school: 'School of Management Sciences',\n    department: 'Information Systems & Management',\n    designationOrProgram: 'Dean, School of Management Sciences',\n    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=250',",
     "id: 'fac-bandi-rajendra',\n    name: 'Prof. Rajendra Bandi',\n    email: 'rajendra.bandi@chanakyauniversity.edu.in',\n    role: 'faculty',\n    school: 'School of Management Sciences',\n    department: 'Information Systems & Management',\n    designationOrProgram: 'Dean, School of Management Sciences',\n    avatar: '/official/faculty/prof-rajendra-bandi.jpg',"),
    
    # Singai
    ("id: 'fac-singai-chetan',\n    name: 'Prof. Chetan Basavaraj Singai',\n    email: 'chetan.singai@chanakyauniversity.edu.in',\n    role: 'faculty',\n    school: 'School of Law, Governance and Public Policy',\n    department: 'Public Policy & Governance',\n    designationOrProgram: 'Dean, School of Law, Governance and Public Policy',\n    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=250',",
     "id: 'fac-singai-chetan',\n    name: 'Prof. Chetan Basavaraj Singai',\n    email: 'chetan.singai@chanakyauniversity.edu.in',\n    role: 'faculty',\n    school: 'School of Law, Governance and Public Policy',\n    department: 'Public Policy & Governance',\n    designationOrProgram: 'Dean, School of Law, Governance and Public Policy',\n    avatar: '/official/faculty/prof-chetan-singai.jpg',"),
    
    # Nair
    ("id: 'fac-nair-sandeep',\n    name: 'Prof. Sandeep Nair',\n    email: 'sandeep.nair@chanakyauniversity.edu.in',\n    role: 'faculty',\n    school: 'School of Arts, Humanities and Social Sciences',\n    department: 'Humanities & Social Sciences',\n    designationOrProgram: 'Dean, School of Arts, Humanities and Social Sciences',\n    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=250',",
     "id: 'fac-nair-sandeep',\n    name: 'Prof. Sandeep Nair',\n    email: 'sandeep.nair@chanakyauniversity.edu.in',\n    role: 'faculty',\n    school: 'School of Arts, Humanities and Social Sciences',\n    department: 'Humanities & Social Sciences',\n    designationOrProgram: 'Dean, School of Arts, Humanities and Social Sciences',\n    avatar: '/official/faculty/prof-sandeep-nair.jpg',"),
    
    # Pejathaya
    ("id: 'fac-pejathaya-ramakrishna',\n    name: 'Prof. Ramakrishna Pejathaya',\n    email: 'r.pejathaya@chanakyauniversity.edu.in',\n    role: 'faculty',\n    school: 'School of Arts, Humanities and Social Sciences',\n    department: 'Indian Knowledge Systems',\n    designationOrProgram: 'Director, Centre for IKS & Professor',\n    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250',",
     "id: 'fac-pejathaya-ramakrishna',\n    name: 'Prof. Ramakrishna Pejathaya',\n    email: 'r.pejathaya@chanakyauniversity.edu.in',\n    role: 'faculty',\n    school: 'School of Arts, Humanities and Social Sciences',\n    department: 'Indian Knowledge Systems',\n    designationOrProgram: 'Director, Centre for IKS & Professor',\n    avatar: '/official/faculty/prof-ramakrishna-pejathaya.jpg',")
]

for target, repl in faculty_replaces:
    if target in content:
        content = content.replace(target, repl)
        print("Replaced faculty in MOCK_MEMBERS")
    else:
        print("Target not found for faculty member!")

# 3. Update OFFICIAL_FACULTY_PROFILES photos
photo_map = {
    'fac-subramanya-hs': '/official/faculty/prof-hs-subramanya.jpg',
    'fac-dongre-yashavantha': '/official/faculty/prof-yashavantha-dongre.jpg',
    'fac-jatkar-dileep': '/official/faculty/prof-dileep-jatkar.jpg',
    'fac-padmanabhan-shobana': '/official/faculty/prof-shobana-padmanabhan.jpg',
    'fac-bandi-rajendra': '/official/faculty/prof-rajendra-bandi.jpg',
    'fac-singai-chetan': '/official/faculty/prof-chetan-singai.jpg',
    'fac-nair-sandeep': '/official/faculty/prof-sandeep-nair.jpg',
    'fac-pejathaya-ramakrishna': '/official/faculty/prof-ramakrishna-pejathaya.jpg',
    'fac-kurthkoti-krishna': '/official/faculty/dr-krishna-kurthkoti.jpg',
    'fac-hegde-shubhada': '/official/faculty/dr-shubhada-hegde.jpg',
    'fac-kumar-pradeep': '/official/faculty/dr-pradeep-kumar-sharma.jpg',
    'fac-purohit-poonam': '/official/faculty/dr-poonam-purohit.jpg',
    'fac-prasad-rajesh': '/official/faculty/dr-rajesh-kumar-prasad.jpg',
    'fac-kinatukara-priyadarshan': '/official/faculty/dr-priyadarshan-k.jpg'
}

for fid, local_photo in photo_map.items():
    # Replace the photoUrl: '...' after fid
    pattern = re.compile(rf"(id:\s*'{fid}'.*?photoUrl:\s*')[^']+(\')", re.DOTALL)
    if pattern.search(content):
        content = pattern.sub(rf"\g<1>{local_photo}\g<2>", content)
        print(f"Updated photoUrl for {fid}")

# 4. Update OFFICIAL_ANNOUNCEMENTS
content = content.replace(
    "cover_image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&q=80&w=1000',",
    "cover_image: '/official/news/national-seminar-hall.jpg',"
)

content = content.replace(
    "cover_image: 'https://images.unsplash.com/photo-1478737270239-2f02b77fc618?auto=format&fit=crop&q=80&w=1000',",
    "cover_image: '/official/news/ascent-newsletter-cover.jpg',"
)

with open(path, 'w') as f:
    f.write(content)

print("Finished updating src/mock-data/index.ts")
