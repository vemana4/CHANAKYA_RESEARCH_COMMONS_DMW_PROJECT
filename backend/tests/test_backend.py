import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.infrastructure.database.repository import db

client = TestClient(app)

def test_health_and_root():
    res = client.get("/")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "OPERATIONAL"
    assert "Chanakya" in data["system"]

    health_res = client.get("/health")
    assert health_res.status_code == 200
    health_data = health_res.json()
    assert health_data["status"] == "HEALTHY"
    assert "warehouse_duckdb" in health_data

def test_auth_all_four_roles():
    roles = ["student", "faculty", "researcher", "admin"]
    for r in roles:
        res = client.post("/api/v1/auth/login", json={
            "email": f"{r}@demo.edu",
            "password": "demo123",
            "role": r
        })
        assert res.status_code == 200, f"Failed login for role {r}"
        data = res.json()
        assert "access_token" in data
        assert data["user"]["role"] == r

def test_users_directory():
    res = client.get("/api/v1/users")
    assert res.status_code == 200
    users = res.json()
    assert len(users) > 0
    assert "name" in users[0]
    assert "department" in users[0]

def test_papers_and_save():
    res = client.get("/api/v1/papers?limit=10")
    assert res.status_code == 200
    papers = res.json()
    assert len(papers) > 0
    paper_id = papers[0]["id"]

    # Save paper
    save_res = client.post(f"/api/v1/papers/{paper_id}/save")
    assert save_res.status_code == 200
    assert save_res.json()["saved"] is True

    # Check library
    lib_res = client.get("/api/v1/library")
    assert lib_res.status_code == 200
    assert lib_res.json()["total_saved"] >= 1

def test_community_post_and_upvote():
    # Create post
    post_res = client.post("/api/v1/posts", json={
        "title": "Empirical Convergence in Graph Neural Networks",
        "content": "Investigating inductive bias in quantum graph embeddings.",
        "tags": ["Research", "Methodology"]
    })
    assert post_res.status_code == 200
    post_id = post_res.json()["id"]

    # Upvote post
    vote_res = client.post(f"/api/v1/posts/{post_id}/upvote")
    assert vote_res.status_code == 200

    # Comment on post
    comm_res = client.post(f"/api/v1/posts/{post_id}/comments", json={
        "content": "Excellent empirical formulation. We observed similar results."
    })
    assert comm_res.status_code == 200

def test_f5_unified_search_four_panels():
    res = client.post("/api/v1/search", json={
        "query": "Quantum",
        "mode": "hybrid"
    })
    assert res.status_code == 200
    data = res.json()
    assert "results" in data
    results = data["results"]
    assert "external_papers" in results
    assert "university_library" in results
    assert "members" in results
    assert "posts" in results

def test_f6_recommendations():
    # Paper recommendations
    p_rec = client.get("/api/v1/recommendations/papers?limit=5")
    assert p_rec.status_code == 200
    assert len(p_rec.json()) > 0
    assert "paper" in p_rec.json()[0]
    assert "reason" in p_rec.json()[0]

    # Member recommendations
    m_rec = client.get("/api/v1/recommendations/members?limit=3")
    assert m_rec.status_code == 200
    assert len(m_rec.json()) > 0

def test_f7_trends_and_spikes():
    res = client.get("/api/v1/trends?limit=5")
    assert res.status_code == 200
    trends = res.json()
    assert len(trends) > 0
    assert "growth_percentage" in trends[0]
    assert "z_score" in trends[0]

def test_f8_research_assistant_rag():
    res = client.post("/api/v1/assistant/chat", json={
        "question": "What are the key methodologies in molecular property prediction?"
    })
    assert res.status_code == 200
    data = res.json()
    assert "answer" in data
    assert "citations" in data
    assert len(data["citations"]) > 0
    assert "retrieved_passages" in data
    assert len(data["retrieved_passages"]) > 0
    assert "section" in data["retrieved_passages"][0]

def test_f9_warehouse_analytics_and_csv_export():
    # Login as Admin to get authorization token
    admin_login = client.post("/api/v1/auth/login", json={
        "email": "admin@demo.edu",
        "password": "demo123",
        "role": "admin"
    })
    assert admin_login.status_code == 200
    token = admin_login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Overview
    ov_res = client.get("/api/v1/admin/analytics/overview", headers=headers)
    assert ov_res.status_code == 200
    assert ov_res.json()["warehouse_status"] == "ONLINE (DuckDB Star Schema)"

    # Department rankings from DuckDB
    dept_res = client.get("/api/v1/admin/analytics/departments", headers=headers)
    assert dept_res.status_code == 200
    assert isinstance(dept_res.json(), list)

    # Export CSV
    csv_res = client.get("/api/v1/admin/analytics/export", headers=headers)
    assert csv_res.status_code == 200
    assert "department_id,event_type" in csv_res.text
