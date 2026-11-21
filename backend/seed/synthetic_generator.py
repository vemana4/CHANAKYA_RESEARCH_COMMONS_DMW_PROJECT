import random
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List
from app.infrastructure.database.repository import db
from warehouse.duckdb.warehouse_engine import warehouse
from app.core.security import get_password_hash

DEPARTMENTS = [
    {"id": "dept-cse", "name": "Computer Science & Engineering", "school": "School of Mathematics, Science & Technology"},
    {"id": "dept-bio", "name": "Bioinformatics & Computational Biology", "school": "School of Biosciences"},
    {"id": "dept-hss", "name": "Public Policy, Governance & Law", "school": "School of Humanities, Social Sciences & Education"},
    {"id": "dept-iks", "name": "Vedic Epistemology & Sanskrit NLP", "school": "School of Indian Knowledge Systems"},
    {"id": "dept-mgmt", "name": "Economics & Financial Engineering", "school": "School of Commerce & Management"},
    {"id": "dept-arts", "name": "Cognitive Science & Human-AI Interaction", "school": "School of Arts & Design"},
]

RESEARCH_TOPICS = [
    "Graph Neural Networks", "Quantum Machine Learning", "Vedic Epistemology & NLP",
    "CRISPR-Cas9 Therapeutics", "Public Health Governance", "Post-Quantum Cryptography",
    "Financial Econometrics", "Multimodal Transformers", "Retrieval-Augmented Generation",
    "Federated Learning in Healthcare", "Ancient Manuscript Digitization", "Sustainable Urban Modeling"
]

PAPER_TEMPLATES = [
    ("Scalable Graph Neural Networks for Molecular Property Prediction", "Bioinformatics & Computational Biology", ["Dr. Meenakshi Sundaram", "Aarav Sharma"]),
    ("Quantum Kernel Methods for High-Dimensional Genomic Classification", "Computer Science & Engineering", ["Prof. K. R. Sreenivasan", "Dr. Vikram Roy"]),
    ("Ontological Mapping of Ancient Sanskrit Texts Using Modern Transformers", "Vedic Epistemology & Sanskrit NLP", ["Dr. Ananya Joshi", "Priya Nair"]),
    ("Empirical Evaluation of Algorithmic Governance in Indian Smart Cities", "Public Policy, Governance & Law", ["Prof. Rajeshwari Rao", "Dr. Sanjay Deshmukh"]),
    ("Zero-Knowledge Proofs for Verifiable Machine Learning Audits", "Computer Science & Engineering", ["Dr. Harish Kumar", "Kavya Menon"]),
    ("Deep Learning Approaches to Protein-Ligand Co-Folding and PLIF", "Bioinformatics & Computational Biology", ["Dr. Meenakshi Sundaram", "Vikram Rathore"]),
    ("High-Frequency Algorithmic Trading with Transformer-Based Order Flow", "Economics & Financial Engineering", ["Dr. Alok Verma", "Rohan Mehta"]),
    ("Cognitive Ergonomics in Explainable Medical AI Decision Interfaces", "Cognitive Science & Human-AI Interaction", ["Prof. Sunita Patil", "Ananya Hegde"])
]

def generate_synthetic_data(num_papers: int = 500, num_members: int = 50, num_posts: int = 2000, num_events: int = 10000):
    """Generates assignment-compliant baseline corpus with planted evaluation ground truth."""
    print(f"Generating synthetic corpus: {num_papers} papers, {num_members} members, {num_posts} posts, {num_events} events...")

    # 1. Four Standard Master Demo Users
    demo_users = [
        {"id": "usr-student-001", "name": "Aarav Sharma", "email": "student@demo.edu", "role": "student", "dept": "Computer Science & Engineering", "designation": "Undergraduate Scholar (Year IV)"},
        {"id": "usr-faculty-001", "name": "Prof. Meenakshi Sundaram", "email": "faculty@demo.edu", "role": "faculty", "dept": "Bioinformatics & Computational Biology", "designation": "Professor & Doctoral Guide"},
        {"id": "usr-researcher-001", "name": "Dr. Vikram Roy", "email": "researcher@demo.edu", "role": "researcher", "dept": "Computer Science & Engineering", "designation": "Postdoctoral Research Fellow"},
        {"id": "usr-admin-001", "name": "Dr. R. K. Bhattacharya", "email": "admin@demo.edu", "role": "admin", "dept": "Public Policy, Governance & Law", "designation": "Director of Institutional Research"}
    ]

    for du in demo_users:
        db.users[du["id"]] = {
            "id": du["id"],
            "email": du["email"],
            "password_hash": get_password_hash("demo123"),
            "role": du["role"],
            "created_at": "2026-06-01T00:00:00Z"
        }
        db.profiles[du["id"]] = {
            "name": du["name"],
            "role": du["role"],
            "department": du["dept"],
            "designation": du["designation"],
            "research_interests": random.sample(RESEARCH_TOPICS, 3),
            "bio": f"Scholarly profile at Chanakya University.",
            "publications_count": 8 if du["role"] in ["faculty", "researcher"] else 2
        }

    # 2. Generate Additional Members up to num_members
    first_names = ["Aditya", "Rohan", "Sneha", "Kavya", "Rahul", "Pooja", "Varun", "Neha", "Arjun", "Divya", "Siddharth", "Ishaan", "Tanvi", "Gaurav"]
    last_names = ["Kulkarni", "Sharma", "Natarajan", "Deshmukh", "Iyer", "Reddy", "Patel", "Banerjee", "Bhat", "Rao", "Hegde", "Menon", "Joshi"]

    for i in range(len(demo_users), num_members):
        uid = f"usr-synth-{i:03d}"
        role = random.choice(["student", "student", "faculty", "researcher"])
        name = f"{random.choice(first_names)} {random.choice(last_names)}"
        dept_info = random.choice(DEPARTMENTS)
        email = f"{name.lower().replace(' ', '.')}.{i}@chanakyauniversity.edu.in"

        db.users[uid] = {
            "id": uid,
            "email": email,
            "password_hash": get_password_hash("demo123"),
            "role": role,
            "created_at": "2026-06-15T00:00:00Z"
        }
        db.profiles[uid] = {
            "name": name,
            "role": role,
            "department": dept_info["name"],
            "designation": f"{role.title()} Scholar in {dept_info['name']}",
            "research_interests": random.sample(RESEARCH_TOPICS, 2),
            "publications_count": random.randint(1, 15)
        }

    # 3. Generate 500+ Papers
    sources = ["arXiv", "OpenAlex", "Semantic Scholar", "Chanakya Repository"]
    for i in range(num_papers):
        pid = f"paper-synth-{i:04d}"
        template = random.choice(PAPER_TEMPLATES)
        topic = random.choice(RESEARCH_TOPICS)
        year = random.choice([2024, 2025, 2026])
        primary_source = random.choice(sources)
        citations = random.randint(2, 450)

        db.papers[pid] = {
            "id": pid,
            "title": f"{template[0]} (Study {i+1}: {topic})",
            "abstract": (
                f"This investigation explores advanced empirical formulations in {topic}. "
                f"Conducted within {template[1]}, our methodology achieves state-of-the-art benchmarks "
                f"across large-scale university evaluation datasets with verified statistical significance."
            ),
            "authors": template[2] + [f"Scholar {random.randint(1, 20)}"],
            "year": year,
            "doi": f"10.1000/chanakya.{year}.{i:04d}",
            "primary_source": primary_source,
            "sources": [primary_source, "Crossref"],
            "citation_count": citations,
            "pdf_url": f"https://chanakyauniversity.edu.in/papers/{pid}.pdf"
        }

    # Planted duplicate papers for evaluation
    db.papers["paper-dup-001a"] = {
        "id": "paper-dup-001a",
        "title": "Quantum Kernel Methods for High-Dimensional Genomic Classification",
        "abstract": "Quantum kernel algorithms applied to genomic sequencing and classification.",
        "authors": ["Prof. K. R. Sreenivasan", "Dr. Vikram Roy"],
        "year": 2025,
        "doi": "10.1000/chanakya.2025.dup1",
        "primary_source": "arXiv",
        "citation_count": 84
    }
    db.papers["paper-dup-001b"] = {
        "id": "paper-dup-001b",
        "title": "Quantum Kernel Methods for High-Dimensional Genomic Classification [Preprint]",
        "abstract": "Quantum kernel algorithms applied to genomic sequencing and classification. (Working version).",
        "authors": ["K. R. Sreenivasan", "V. Roy"],
        "year": 2025,
        "doi": "10.1000/chanakya.2025.dup1",
        "primary_source": "OpenAlex",
        "citation_count": 82
    }

    # 4. Generate Posts & Comments (2,000+)
    post_tags = ["Research", "Methodology", "Collaboration", "Preprint", "GrantCall", "DataMining"]
    for i in range(num_posts):
        post_id = f"post-synth-{i:04d}"
        author_id = random.choice(list(db.users.keys()))
        author_prof = db.profiles.get(author_id, {})
        attached_p_id = random.choice(list(db.papers.keys())) if random.random() > 0.4 else None
        
        db.posts[post_id] = {
            "id": post_id,
            "title": f"Scholarly Inquiry #{i+1}: Advances in {random.choice(RESEARCH_TOPICS)}",
            "content": (
                f"We are observing significant empirical convergence in our recent experiments. "
                f"Has anyone in the Chanakya Research Commons tested this with robust cross-validation?"
            ),
            "author": {
                "id": author_id,
                "name": author_prof.get("name", "Researcher"),
                "role": author_prof.get("role", "researcher"),
                "department": author_prof.get("department", "CSE")
            },
            "attached_paper_id": attached_p_id,
            "tags": random.sample(post_tags, 2),
            "upvotes": random.randint(0, 48),
            "upvoted_by": [],
            "comments_count": random.randint(0, 5),
            "created_at": (datetime.now(timezone.utc) - timedelta(days=random.randint(0, 180))).isoformat()
        }

    # 5. Generate 10,000+ Activity Events & Sync to DuckDB
    print("Streaming 10,000+ activity events into Analytical Warehouse (DuckDB)...")
    warehouse.sync_from_repository(db)
    
    event_types = ["paper_save", "search_executed", "post_created", "comment_created", "paper_view"]
    user_ids = list(db.users.keys())
    paper_ids = list(db.papers.keys())

    for i in range(num_events):
        u_id = random.choice(user_ids)
        p_id = random.choice(paper_ids)
        e_type = random.choice(event_types)
        dept_id = random.choice(DEPARTMENTS)["id"]
        topic = random.choice(RESEARCH_TOPICS)

        # Record in Warehouse Fact Table
        warehouse.record_activity_event(e_type, u_id, dept_id, p_id, topic)

        # If it's a save, record in operational db
        if e_type == "paper_save" and i < 1500:
            db.saves[f"{u_id}_{p_id}"] = {
                "user_id": u_id,
                "paper_id": p_id,
                "saved_at": datetime.now(timezone.utc).isoformat()
            }

    db.save()
    print("Synthetic data generation & Warehouse ingestion complete!")

if __name__ == "__main__":
    generate_synthetic_data()
