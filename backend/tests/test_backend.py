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

def _login_headers(email: str, password: str = "demo123", role: str = None) -> dict:
    payload = {"email": email, "password": password}
    if role:
        payload["role"] = role
    res = client.post("/api/v1/auth/login", json=payload)
    assert res.status_code == 200, f"Login failed for {email}: {res.text}"
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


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

        me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {data['access_token']}"})
        assert me.status_code == 200
        assert me.json()["role"] == r

    # Verify unified email-only login (no role selector specified) for pre-built institutional accounts
    prebuilt_cases = [
        ("aarav.sharma@chanakyauniversity.edu.in", "Chanakya@2026", "student"),
        ("shobana.p@chanakyauniversity.edu.in", "Chanakya@2026", "faculty"),
        ("krishna.k@chanakyauniversity.edu.in", "Chanakya@2026", "researcher"),
        ("registrar@chanakyauniversity.edu.in", "Admin@Chanakya2026", "admin"),
    ]
    for email, pw, expected_role in prebuilt_cases:
        auto_res = client.post("/api/v1/auth/login", json={"email": email, "password": pw})
        assert auto_res.status_code == 200, f"Pre-built unified login failed for {email}: {auto_res.text}"
        assert auto_res.json()["user"]["role"] == expected_role

    # Verify demo shortcuts and unauthenticated fallbacks are strictly blocked
    assert client.post("/api/v1/auth/login", json={
        "email": "student@demo.edu",
        "password": "wrong-password",
        "role": "student"
    }).status_code == 401

    assert client.post("/api/v1/auth/login", json={
        "email": "unregistered.ghost@chanakyauniversity.edu.in",
        "password": "demo123",
        "role": "student"
    }).status_code == 401

    assert client.post("/api/v1/auth/login", json={
        "email": "student@demo.edu",
        "password": "demo123",
        "role": "admin"
    }).status_code == 403

    assert client.get("/api/v1/auth/me").status_code == 401
    assert client.get("/api/v1/library").status_code == 401
    assert client.post("/api/v1/posts", json={"title": "Unauth", "content": "No token"}).status_code == 401
    assert client.get("/api/v1/recommendations/papers?limit=3").status_code == 401
    assert client.post("/api/v1/assistant/chat", json={"question": "Hello?"}).status_code == 401
    assert client.get("/api/v1/admin/analytics/overview").status_code == 401

def test_users_directory():
    res = client.get("/api/v1/users")
    assert res.status_code == 200
    users = res.json()
    assert len(users) > 0
    assert "name" in users[0]
    assert "department" in users[0]

def test_papers_and_save():
    headers = _login_headers("student@demo.edu", role="student")
    res = client.get("/api/v1/papers?limit=10")
    assert res.status_code == 200
    papers = res.json()
    assert len(papers) > 0
    paper_id = papers[0]["id"]

    # Save paper
    save_res = client.post(f"/api/v1/papers/{paper_id}/save", headers=headers)
    assert save_res.status_code == 200
    assert save_res.json()["saved"] is True

    # Check library
    lib_res = client.get("/api/v1/library", headers=headers)
    assert lib_res.status_code == 200
    assert lib_res.json()["total_saved"] >= 1

def test_community_post_and_upvote():
    headers = _login_headers("student@demo.edu", role="student")
    # Create post
    post_res = client.post("/api/v1/posts", json={
        "title": "Empirical Convergence in Graph Neural Networks",
        "content": "Investigating inductive bias in quantum graph embeddings.",
        "tags": ["Research", "Methodology"]
    }, headers=headers)
    assert post_res.status_code == 200
    post_id = post_res.json()["id"]

    # Upvote post
    vote_res = client.post(f"/api/v1/posts/{post_id}/upvote", headers=headers)
    assert vote_res.status_code == 200

    # Comment on post
    comm_res = client.post(f"/api/v1/posts/{post_id}/comments", json={
        "content": "Excellent empirical formulation. We observed similar results."
    }, headers=headers)
    assert comm_res.status_code == 200
    comm_id = comm_res.json()["id"]

    # Share post
    share_res = client.post(f"/api/v1/posts/{post_id}/share")
    assert share_res.status_code == 200
    assert share_res.json()["shares"] >= 1

    # Check profile performance summary
    me_res = client.get("/api/v1/auth/me", headers=headers)
    assert me_res.status_code == 200
    user_id = me_res.json()["id"]
    prof_res = client.get(f"/api/v1/users/{user_id}")
    assert prof_res.status_code == 200
    perf = prof_res.json()["performance"]
    assert perf["posts_count"] >= 1
    assert perf["comments_received"] >= 1
    assert perf["shares_received"] >= 1

    # Delete comment
    del_comm_res = client.delete(f"/api/v1/posts/{post_id}/comments/{comm_id}", headers=headers)
    assert del_comm_res.status_code == 200
    assert del_comm_res.json()["deleted_comment_id"] == comm_id
    assert del_comm_res.json()["comments_count"] == 0

    # Clean up test post
    del_res = client.delete(f"/api/v1/posts/{post_id}", headers=headers)
    assert del_res.status_code == 200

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
    headers = _login_headers("student@demo.edu", role="student")
    # Paper recommendations
    p_rec = client.get("/api/v1/recommendations/papers?limit=5", headers=headers)
    assert p_rec.status_code == 200
    assert len(p_rec.json()) > 0
    assert "paper" in p_rec.json()[0]
    assert "reason" in p_rec.json()[0]

    # Member recommendations
    m_rec = client.get("/api/v1/recommendations/members?limit=3", headers=headers)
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
    headers = _login_headers("student@demo.edu", role="student")
    res = client.post("/api/v1/assistant/chat", json={
        "question": "What are the key methodologies in molecular property prediction?"
    }, headers=headers)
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

def test_post_image_upload_and_delete_cleanup():
    import io
    from PIL import Image

    # Create dummy in-memory PNG
    img = Image.new("RGB", (320, 240), color="blue")
    img_bytes = io.BytesIO()
    img.save(img_bytes, format="PNG")
    img_bytes.seek(0)

    # Login as faculty
    login_res = client.post("/api/v1/auth/login", json={
        "email": "faculty@demo.edu",
        "password": "demo123",
        "role": "faculty"
    })
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Upload image
    files = {"file": ("test_diagram.png", img_bytes, "image/png")}
    data = {"caption": "Test Architecture Diagram"}
    upload_res = client.post("/api/v1/posts/upload-image", files=files, data=data, headers=headers)
    assert upload_res.status_code == 200
    img_meta = upload_res.json()
    assert "url" in img_meta
    assert "thumbnail_url" in img_meta
    assert img_meta["width"] == 320
    assert img_meta["height"] == 240
    assert img_meta["caption"] == "Test Architecture Diagram"

    # Create post with this image
    create_res = client.post("/api/v1/posts", json={
        "title": "Quantum Transformer Convergence Proof",
        "content": "Refer to the attached experimental visualization in Figure 1.",
        "tags": ["Quantum", "Transformers"],
        "images": [img_meta]
    }, headers=headers)
    assert create_res.status_code == 200
    post_data = create_res.json()
    post_id = post_data["id"]
    assert len(post_data["images"]) == 1

    # Delete post and verify cleanup
    del_res = client.delete(f"/api/v1/posts/{post_id}", headers=headers)
    assert del_res.status_code == 200
    assert del_res.json()["status"] == "success"
    assert del_res.json()["cleaned_images"] >= 1

def test_user_profile_avatar_upload_and_patch():
    import io
    from PIL import Image

    # Login as researcher
    login_res = client.post("/api/v1/auth/login", json={
        "email": "researcher@demo.edu",
        "password": "demo123",
        "role": "researcher"
    })
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    user_id = login_res.json()["user"]["id"]
    headers = {"Authorization": f"Bearer {token}"}

    # Create dummy in-memory JPEG avatar
    img = Image.new("RGB", (200, 200), color="green")
    img_bytes = io.BytesIO()
    img.save(img_bytes, format="JPEG")
    img_bytes.seek(0)

    # 1. Upload Avatar
    files = {"file": ("avatar_headshot.jpg", img_bytes, "image/jpeg")}
    upload_res = client.post("/api/v1/users/me/avatar", files=files, headers=headers)
    assert upload_res.status_code == 200
    data = upload_res.json()
    assert data["status"] == "success"
    assert "avatar_url" in data
    uploaded_url = data["avatar_url"]

    # 2. Check profile returns avatar
    prof_res = client.get(f"/api/v1/users/{user_id}")
    assert prof_res.status_code == 200
    assert prof_res.json()["avatar"] == uploaded_url

    # 3. Patch profile with custom preset avatar
    preset_url = "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=300"
    patch_res = client.patch("/api/v1/users/me", json={"avatar": preset_url}, headers=headers)
    assert patch_res.status_code == 200
    assert patch_res.json()["profile"]["avatar"] == preset_url

def test_official_chanakya_university_endpoints():
    # 1. University Info
    info_res = client.get("/api/v1/university/info")
    assert info_res.status_code == 200
    info = info_res.json()
    assert "Chanakya University" in info["name"]
    assert info["city"] == "Bengaluru"
    assert "8550 8550 92" in info["phone"]
    assert info["chancellor"] == "Dr. S. Somanath"
    assert info["vice_chancellor"] == "Prof. Yashavantha Dongre"
    assert info["pro_vice_chancellor"] == "Prof. H. S. Subramanya"

    # 2. Constituent Schools
    schools_res = client.get("/api/v1/university/schools")
    assert schools_res.status_code == 200
    schools = schools_res.json()
    assert len(schools) == 6
    school_names = [s["name"] for s in schools]
    assert "School of Mathematics and Natural Sciences" in school_names
    assert "School of Biosciences" in school_names
    assert "School of Engineering" in school_names
    assert "School of Management Sciences" in school_names
    assert "School of Law, Governance and Public Policy" in school_names
    assert "School of Arts, Humanities and Social Sciences" in school_names

    # 3. Departments & Programmes
    depts_res = client.get("/api/v1/university/departments")
    assert depts_res.status_code == 200
    assert len(depts_res.json()) >= 18

    progs_res = client.get("/api/v1/university/programmes")
    assert progs_res.status_code == 200
    assert len(progs_res.json()) >= 20

    # 4. Research Centres & Chairs
    centres_res = client.get("/api/v1/university/centres")
    assert centres_res.status_code == 200
    assert len(centres_res.json()) >= 8

    # 5. Verified Faculty Directory
    faculty_res = client.get("/api/v1/university/faculty-directory")
    assert faculty_res.status_code == 200
    faculty = faculty_res.json()
    assert len(faculty) >= 150
    joined_names = " | ".join(f["full_name"] for f in faculty)
    assert "Subramanya" in joined_names
    assert "Dileep Prabhakar Jatkar" in joined_names
    assert "Shobana Padmanabhan" in joined_names
    assert "Rajendra Bandi" in joined_names
    assert "Chetan Basavaraj Singai" in joined_names
    assert "Sandeep Nair" in joined_names

    # 6. Search Faculty
    search_res = client.get("/api/v1/university/faculty-directory?search=Structural")
    assert search_res.status_code == 200
    assert len(search_res.json()) >= 1
    assert any("Structural" in str(f["research_areas"]) for f in search_res.json())

def test_admin_user_deletion_and_controls():
    # 1. Login as Admin
    admin_login = client.post("/api/v1/auth/login", json={
        "email": "admin@chanakyauniversity.edu.in",
        "password": "demo123",
        "role": "admin"
    })
    assert admin_login.status_code == 200
    admin_token = admin_login.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    # 2. Login as Student
    student_login = client.post("/api/v1/auth/login", json={
        "email": "student@chanakyauniversity.edu.in",
        "password": "demo123",
        "role": "student"
    })
    assert student_login.status_code == 200
    student_token = student_login.json()["access_token"]
    student_headers = {"Authorization": f"Bearer {student_token}"}

    # 3. Create a test disposable user
    from app.core.security import get_password_hash
    test_uid = "usr-test-candidate-01"
    db.users[test_uid] = {
        "id": test_uid,
        "email": "candidate@chanakyauniversity.edu.in",
        "password_hash": get_password_hash("demo123"),
        "role": "student",
        "status": "active"
    }
    db.profiles[test_uid] = {
        "name": "Candidate Scholar",
        "role": "student",
        "department": "Computer Science & Engineering",
        "school": "School of Engineering"
    }
    db.save()

    # 4. Student tries to delete user -> 403 Forbidden
    unauthorized_del = client.delete(f"/api/v1/admin/users/{test_uid}", headers=student_headers)
    assert unauthorized_del.status_code == 403

    # 5. Admin updates role to researcher -> 200
    role_res = client.patch(f"/api/v1/admin/users/{test_uid}/role", json={"role": "researcher"}, headers=admin_headers)
    assert role_res.status_code == 200
    assert role_res.json()["new_role"] == "researcher"
    assert db.profiles[test_uid]["role"] == "researcher"

    # 6. Admin suspends user -> 200
    suspend_res = client.patch(f"/api/v1/admin/users/{test_uid}/status", json={"status": "suspended"}, headers=admin_headers)
    assert suspend_res.status_code == 200
    assert suspend_res.json()["account_status"] == "suspended"
    assert db.users[test_uid]["status"] == "suspended"

    # 7. Suspended user cannot login -> 401
    blocked_login = client.post("/api/v1/auth/login", json={
        "email": "candidate@chanakyauniversity.edu.in",
        "password": "demo123",
        "role": "researcher"
    })
    assert blocked_login.status_code == 401

    # 8. Admin reactivates user
    activate_res = client.patch(f"/api/v1/admin/users/{test_uid}/status", json={"status": "active"}, headers=admin_headers)
    assert activate_res.status_code == 200
    assert activate_res.json()["account_status"] == "active"

    # 9. Admin resets password
    reset_res = client.post(f"/api/v1/admin/users/{test_uid}/reset-password", headers=admin_headers)
    assert reset_res.status_code == 200
    assert "temporary_password" in reset_res.json()

    # 10. Admin deletes user
    del_res = client.delete(f"/api/v1/admin/users/{test_uid}", headers=admin_headers)
    assert del_res.status_code == 200
    assert del_res.json()["status"] == "success"
    assert test_uid not in db.users
    assert test_uid not in db.profiles

def test_admin_news_and_announcements_lifecycle():
    # 1. Login as Admin
    admin_login = client.post("/api/v1/auth/login", json={
        "email": "admin@chanakyauniversity.edu.in",
        "password": "demo123",
        "role": "admin"
    })
    assert admin_login.status_code == 200
    admin_token = admin_login.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    # 2. Login as Student
    student_login = client.post("/api/v1/auth/login", json={
        "email": "student@chanakyauniversity.edu.in",
        "password": "demo123",
        "role": "student"
    })
    assert student_login.status_code == 200
    student_token = student_login.json()["access_token"]
    student_headers = {"Authorization": f"Bearer {student_token}"}

    # 3. Public GET announcements
    ann_list = client.get("/api/v1/university/announcements")
    assert ann_list.status_code == 200
    assert len(ann_list.json()) >= 4
    first_item = ann_list.json()[0]
    assert "cover_image" in first_item
    assert "published_date" in first_item

    # 4. Student tries to post announcement -> 403 Forbidden
    student_post = client.post("/api/v1/university/announcements", json={
        "title": "Unauthorized Student News",
        "category": "Campus Milestone",
        "content": "Should be rejected."
    }, headers=student_headers)
    assert student_post.status_code == 403

    # 5. Admin posts announcement with photos -> 200 OK
    admin_post = client.post("/api/v1/university/announcements", json={
        "title": "Chanakya University Launches Advanced Center for Planetary Health & Biosciences",
        "category": "Research Milestone",
        "content": "Chanakya University has officially established the Center for Planetary Health, uniting molecular biologists and computational researchers.",
        "cover_image": "/chanakya-college.png",
        "images": [
            {"url": "/chanakya-college.png", "caption": "Launch event at Chanakya Global Campus"}
        ],
        "is_featured": True
    }, headers=admin_headers)
    assert admin_post.status_code == 200
    created = admin_post.json()
    new_id = created["id"]
    assert created["title"] == "Chanakya University Launches Advanced Center for Planetary Health & Biosciences"
    assert created["cover_image"] == "/chanakya-college.png"
    assert len(created["images"]) == 1

    # 6. Public can read the new announcement
    get_res = client.get(f"/api/v1/university/announcements/{new_id}")
    assert get_res.status_code == 200
    assert get_res.json()["title"] == created["title"]

    # 7. Admin updates announcement
    update_res = client.put(f"/api/v1/university/announcements/{new_id}", json={
        "title": "Chanakya University Launches Advanced Center for Planetary Health (Updated)",
        "is_featured": False
    }, headers=admin_headers)
    assert update_res.status_code == 200
    assert update_res.json()["title"] == "Chanakya University Launches Advanced Center for Planetary Health (Updated)"
    assert update_res.json()["is_featured"] is False

    # 8. Admin deletes announcement
    delete_res = client.delete(f"/api/v1/university/announcements/{new_id}", headers=admin_headers)
    assert delete_res.status_code == 200
    assert delete_res.json()["status"] == "success"

    # 9. Verify gone
    assert client.get(f"/api/v1/university/announcements/{new_id}").status_code == 404


def test_cloudflare_r2_storage_endpoints_and_s3_flow():
    from unittest.mock import MagicMock, patch
    from app.infrastructure.storage.r2_storage import r2_storage

    # 1. Public storage status check
    st = client.get("/api/v1/storage/status")
    assert st.status_code == 200
    assert st.json()["provider"] in ("cloudflare_r2", "local_fallback")
    assert "bucket_name" in st.json()

    # 2. Authenticate as faculty
    login_res = client.post("/api/v1/auth/login", json={
        "email": "faculty@demo.edu",
        "password": "demo123",
        "role": "faculty"
    })
    assert login_res.status_code == 200
    headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

    # 3. Upload PDF document through /api/v1/storage/upload and stream it back
    pdf_payload = b"%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n"
    up_res = client.post(
        "/api/v1/storage/upload",
        files={"file": ("unit_test_manuscript.pdf", pdf_payload, "application/pdf")},
        data={"folder": "papers"},
        headers=headers,
    )
    assert up_res.status_code == 200
    up_data = up_res.json()
    obj_key = up_data["object_key"]
    assert up_data["size"] == len(pdf_payload)

    stream_res = client.get(f"/api/v1/storage/objects/{obj_key}")
    assert stream_res.status_code == 200
    assert stream_res.content == pdf_payload

    # Cleanup
    r2_storage.delete_file(obj_key)
    assert client.get(f"/api/v1/storage/objects/{obj_key}").status_code == 404

    # 4. Verify Cloudflare R2 S3v4 mocked client path (put_object, head_bucket, presigned PUT, public URL, delete)
    mock_s3 = MagicMock()
    mock_s3.generate_presigned_url.return_value = "https://mock.r2.cloudflarestorage.com/presigned-put"
    mock_s3.get_object.return_value = {
        "Body": MagicMock(read=lambda: pdf_payload),
        "ContentType": "application/pdf",
    }

    orig_cfg = (r2_storage.is_configured, r2_storage.public_url, r2_storage.endpoint_url, r2_storage.bucket_name)
    try:
        r2_storage.is_configured = True
        r2_storage.endpoint_url = "https://acct123.r2.cloudflarestorage.com"
        r2_storage.bucket_name = "chanakya-research-papers"
        r2_storage.public_url = "https://pub-demo.r2.dev"

        with patch.object(r2_storage, "_get_s3_client", return_value=mock_s3):
            status_live = client.get("/api/v1/storage/status?verify=true")
            assert status_live.status_code == 200
            assert status_live.json()["provider"] == "cloudflare_r2"
            assert status_live.json()["remote_reachable"] is True

            presign = client.post(
                "/api/v1/storage/presign-upload",
                json={"filename": "dataset.pdf", "content_type": "application/pdf", "folder": "papers"},
                headers=headers,
            )
            assert presign.status_code == 200
            pdata = presign.json()
            assert pdata["supported"] is True
            assert pdata["method"] == "PUT"
            assert pdata["public_url"].startswith("https://pub-demo.r2.dev/papers/")

            uploaded_url = r2_storage.upload_file(pdf_payload, "papers/mock_test.pdf", "application/pdf")
            assert uploaded_url == "https://pub-demo.r2.dev/papers/mock_test.pdf"
            mock_s3.put_object.assert_called_once()

            r2_storage.delete_file(uploaded_url)
            mock_s3.delete_object.assert_called_with(Bucket="chanakya-research-papers", Key="papers/mock_test.pdf")
    finally:
        r2_storage.is_configured, r2_storage.public_url, r2_storage.endpoint_url, r2_storage.bucket_name = orig_cfg


def test_paper_pdf_upload_and_admin_lakehouse_sync():
    from app.infrastructure.storage.r2_storage import r2_storage
    from warehouse.duckdb.warehouse_engine import WarehouseEngine

    admin_login = client.post("/api/v1/auth/login", json={
        "email": "admin@demo.edu",
        "password": "demo123",
        "role": "admin"
    })
    assert admin_login.status_code == 200
    headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

    # 1. Attach PDF manuscript to an existing paper and restore original metadata
    first_paper_id = next(iter(db.papers.keys()))
    orig_pdf_url = db.papers[first_paper_id].get("pdf_url")
    orig_obj_key = db.papers[first_paper_id].get("object_key")

    pdf_bytes = b"%PDF-1.4\n%Chanakya Manuscript Test\n%%EOF\n"
    try:
        up_pdf = client.post(
            f"/api/v1/papers/{first_paper_id}/upload-pdf",
            files={"file": ("manuscript.pdf", pdf_bytes, "application/pdf")},
            headers=headers,
        )
        assert up_pdf.status_code == 200
        pdf_meta = up_pdf.json()
        assert pdf_meta["status"] == "success"
        assert pdf_meta["object_key"].startswith(f"papers/{first_paper_id}/")
        r2_storage.delete_file(pdf_meta["object_key"])
    finally:
        if orig_pdf_url is not None:
            db.papers[first_paper_id]["pdf_url"] = orig_pdf_url
        if orig_obj_key is None:
            db.papers[first_paper_id].pop("object_key", None)
        else:
            db.papers[first_paper_id]["object_key"] = orig_obj_key
        db.save()

    # 2. Admin list + sync Gold Parquet & backup snapshot to storage
    sync_res = client.post("/api/v1/storage/sync-lakehouse", headers=headers)
    assert sync_res.status_code == 200
    sdata = sync_res.json()
    assert sdata["status"] == "SUCCESS"
    assert len(sdata["gold_parquet_objects"]) >= 4

    list_res = client.get("/api/v1/storage/list?prefix=lakehouse/gold", headers=headers)
    assert list_res.status_code == 200
    assert list_res.json()["count"] >= 4

    # Cleanup test fallback sync files so fallback dir stays tidy
    for item in sdata["gold_parquet_objects"]:
        r2_storage.delete_file(item["key"])
    r2_storage.delete_file("backups/operational_store.json")

    # 3. Verify fresh empty WarehouseEngine auto-hydrates cleanly without pandas
    mem_wh = WarehouseEngine(db_path=":memory:")
    mem_wh.ensure_populated(db)
    assert len(mem_wh.get_department_rankings()) == 6
    assert "department_id,event_type" in mem_wh.export_analytics_csv()


def test_vercel_serverless_entrypoint_import():
    import os
    import sys

    repo_root = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
    if repo_root not in sys.path:
        sys.path.insert(0, repo_root)
    from api.index import app as vercel_app

    v_client = TestClient(vercel_app)
    assert v_client.get("/health").status_code == 200
    assert v_client.get("/api/v1/storage/status").status_code == 200
    assert "/api/v1/storage/status" in vercel_app.openapi()["paths"]


def test_real_mail_otp_login_register_and_password_reset():
    import uuid
    from unittest.mock import MagicMock, patch
    from app.config import settings
    from app.infrastructure.cache.upstash_cache import cache
    from app.services.email_otp_service import email_otp_service

    # 1. Provider status check
    st = client.get("/api/v1/auth/otp/status")
    assert st.status_code == 200
    assert "provider" in st.json()
    assert "otp_enabled" in st.json()

    orig_smtp = (
        settings.OTP_PROVIDER,
        settings.SMTP_HOST,
        settings.SMTP_USER,
        settings.SMTP_PASSWORD,
        settings.RESEND_API_KEY,
        settings.SUPABASE_URL,
        settings.SUPABASE_ANON_KEY,
    )
    sent_messages = []
    created_uid = None
    reg_email = f"otp.scholar.{uuid.uuid4().hex[:6]}@chanakyauniversity.edu.in"

    def fake_smtp_send(recipient: str, otp: str, purpose: str):
        sent_messages.append({"recipient": recipient, "otp": otp, "purpose": purpose})

    try:
        settings.OTP_PROVIDER = "smtp"
        settings.SMTP_HOST = "smtp.gmail.com"
        settings.SMTP_USER = "noreply@chanakyauniversity.edu.in"
        settings.SMTP_PASSWORD = "app-password-test"
        settings.RESEND_API_KEY = ""

        # Clear any lingering OTP/cooldown state for faculty@demo.edu
        cache.delete(email_otp_service._cooldown_key("faculty@demo.edu", "login"))
        cache.delete(email_otp_service._otp_key("faculty@demo.edu", "login"))

        with patch.object(email_otp_service, "_send_via_smtp", side_effect=fake_smtp_send):
            assert client.get("/api/v1/auth/otp/status").json()["provider"] == "smtp"

            # Unknown email cannot log in via OTP -> 404
            assert client.post("/api/v1/auth/otp/request", json={
                "email": "ghost.user@chanakyauniversity.edu.in",
                "purpose": "login",
                "role": "faculty",
            }).status_code == 404

            # Role portal mismatch -> 403
            assert client.post("/api/v1/auth/otp/request", json={
                "email": "faculty@demo.edu",
                "purpose": "login",
                "role": "admin",
            }).status_code == 403

            # Valid Mail OTP login request
            req_res = client.post("/api/v1/auth/otp/request", json={
                "email": "faculty@demo.edu",
                "purpose": "login",
                "role": "faculty",
            })
            assert req_res.status_code == 200
            req_data = req_res.json()
            assert req_data["status"] == "sent"
            assert req_data["provider"] == "smtp"
            login_otp = sent_messages[-1]["otp"]
            assert len(login_otp) == 6 and login_otp.isdigit()
            assert login_otp not in req_res.text  # Never leak OTP in HTTP payload

            # Immediate resend respects cooldown -> 429
            assert client.post("/api/v1/auth/otp/request", json={
                "email": "faculty@demo.edu",
                "purpose": "login",
                "role": "faculty",
            }).status_code == 429

            # Wrong OTP fails -> 401 and decrements attempts
            bad_otp = "000000" if login_otp != "000000" else "999999"
            wrong_res = client.post("/api/v1/auth/otp/verify", json={
                "email": "faculty@demo.edu",
                "otp": bad_otp,
                "purpose": "login",
                "role": "faculty",
            })
            assert wrong_res.status_code == 401
            assert "4 attempt(s) remaining" in wrong_res.json()["detail"]

            # Valid OTP issues real JWT session & consumes OTP
            ver_res = client.post("/api/v1/auth/otp/verify", json={
                "email": "faculty@demo.edu",
                "otp": login_otp,
                "purpose": "login",
                "role": "faculty",
            })
            assert ver_res.status_code == 200
            ver_data = ver_res.json()
            assert "access_token" in ver_data
            assert ver_data["user"]["role"] == "faculty"

            # Replaying consumed OTP is rejected
            replay_res = client.post("/api/v1/auth/otp/verify", json={
                "email": "faculty@demo.edu",
                "otp": login_otp,
                "purpose": "login",
                "role": "faculty",
            })
            assert replay_res.status_code == 400

            # 2-Step Registration: admin blocked
            assert client.post("/api/v1/auth/otp/request", json={
                "email": reg_email,
                "purpose": "register",
                "role": "admin",
            }).status_code == 403

            # Request & verify registration OTP
            reg_req = client.post("/api/v1/auth/otp/request", json={
                "email": reg_email,
                "purpose": "register",
                "role": "faculty",
            })
            assert reg_req.status_code == 200
            reg_otp = sent_messages[-1]["otp"]

            reg_ver = client.post("/api/v1/auth/otp/verify", json={
                "email": reg_email,
                "otp": reg_otp,
                "purpose": "register",
                "role": "faculty",
            })
            assert reg_ver.status_code == 200
            verification_token = reg_ver.json()["verification_token"]

            # Block admin registration even with valid verification token
            assert client.post("/api/v1/auth/register", json={
                "name": "Evil Admin",
                "email": reg_email,
                "password": "StrongPassword!1",
                "role": "admin",
                "department": "CSE",
                "verification_token": verification_token,
            }).status_code == 403

            # Reject weak password < 8 chars
            assert client.post("/api/v1/auth/register", json={
                "name": "Dr. OTP Scholar",
                "email": reg_email,
                "password": "short",
                "role": "faculty",
                "department": "Computer Science & Engineering",
                "verification_token": verification_token,
            }).status_code == 400

            # Complete real faculty registration
            reg_done = client.post("/api/v1/auth/register", json={
                "name": "Dr. OTP Scholar",
                "email": reg_email,
                "password": "StrongPassword!1",
                "role": "faculty",
                "department": "Computer Science & Engineering",
                "verification_token": verification_token,
            })
            assert reg_done.status_code == 200
            created_uid = reg_done.json()["user"]["id"]
            assert reg_done.json()["user"]["email_verified"] is True

            # Password login works for newly registered scholar
            assert client.post("/api/v1/auth/login", json={
                "email": reg_email,
                "password": "StrongPassword!1",
                "role": "faculty",
            }).status_code == 200

            # Mail OTP Forgot / Reset Password flow
            rp_req = client.post("/api/v1/auth/otp/request", json={
                "email": reg_email,
                "purpose": "reset_password",
            })
            assert rp_req.status_code == 200
            rp_otp = sent_messages[-1]["otp"]

            rp_ver = client.post("/api/v1/auth/otp/verify", json={
                "email": reg_email,
                "otp": rp_otp,
                "purpose": "reset_password",
            })
            assert rp_ver.status_code == 200
            reset_token = rp_ver.json()["reset_token"]

            rp_done = client.post("/api/v1/auth/password/reset", json={
                "reset_token": reset_token,
                "new_password": "ResetPassword!2026",
            })
            assert rp_done.status_code == 200

            # Old password rejected, new password accepted
            assert client.post("/api/v1/auth/login", json={
                "email": reg_email,
                "password": "StrongPassword!1",
            }).status_code == 401
            login_after_reset = client.post("/api/v1/auth/login", json={
                "email": reg_email,
                "password": "ResetPassword!2026",
            })
            assert login_after_reset.status_code == 200
            user_headers = {"Authorization": f"Bearer {login_after_reset.json()['access_token']}"}

            # Authenticated Change Password validation
            assert client.post("/api/v1/auth/password/change", json={
                "current_password": "wrong-current-password",
                "new_password": "FinalPassword!99",
            }, headers=user_headers).status_code == 401

            chg_res = client.post("/api/v1/auth/password/change", json={
                "current_password": "ResetPassword!2026",
                "new_password": "FinalPassword!99",
            }, headers=user_headers)
            assert chg_res.status_code == 200

            assert client.post("/api/v1/auth/login", json={
                "email": reg_email,
                "password": "FinalPassword!99",
            }).status_code == 200

        # 3. Verify Supabase Auth Email OTP primary path (including 6-8 digit OTP & callback exchange)
        settings.OTP_PROVIDER = "supabase_auth"
        settings.SMTP_HOST = ""
        settings.SMTP_USER = ""
        settings.SMTP_PASSWORD = ""
        settings.RESEND_API_KEY = ""
        settings.SUPABASE_URL = "https://mock.supabase.co"
        settings.SUPABASE_ANON_KEY = "sb_mock_anon_key"
        cache.delete(email_otp_service._cooldown_key("researcher@demo.edu", "login"))
        cache.delete(email_otp_service._otp_key("researcher@demo.edu", "login"))

        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.text = "{}"
        mock_resp.json.return_value = {"user": {"email": "researcher@demo.edu"}}
        with patch("app.services.email_otp_service.httpx.post", return_value=mock_resp) as mock_post:
            status_payload = client.get("/api/v1/auth/otp/status").json()
            assert status_payload["provider"] == "supabase_auth"
            assert status_payload["supabase_auth"] is True
            sb_req = client.post("/api/v1/auth/otp/request", json={
                "email": "researcher@demo.edu",
                "purpose": "login",
                "role": "researcher",
                "redirect_to": "https://chanakya.example/auth/callback",
            })
            assert sb_req.status_code == 200
            assert sb_req.json()["provider"] == "supabase_auth"

            sb_ver = client.post("/api/v1/auth/otp/verify", json={
                "email": "researcher@demo.edu",
                "otp": "65432198",
                "purpose": "login",
                "role": "researcher",
            })
            assert sb_ver.status_code == 200
            assert sb_ver.json()["user"]["role"] == "researcher"
            assert mock_post.call_count >= 2

        # 4. Verify Supabase Magic Link callback exchange (/auth/supabase/exchange)
        mock_user_resp = MagicMock()
        mock_user_resp.status_code = 200
        mock_user_resp.json.return_value = {"id": "sb-u-1", "email": "researcher@demo.edu"}
        with patch("app.services.email_otp_service.httpx.get", return_value=mock_user_resp):
            ex_login = client.post("/api/v1/auth/supabase/exchange", json={
                "access_token": "sb-access-token-sample",
                "purpose": "login",
                "role": "researcher",
            })
            assert ex_login.status_code == 200
            assert "access_token" in ex_login.json()
            assert ex_login.json()["user"]["role"] == "researcher"

        mock_new_resp = MagicMock()
        mock_new_resp.status_code = 200
        mock_new_resp.json.return_value = {"id": "sb-u-2", "email": "brandnew.scholar@chanakyauniversity.edu.in"}
        with patch("app.services.email_otp_service.httpx.get", return_value=mock_new_resp):
            ex_reg = client.post("/api/v1/auth/supabase/exchange", json={
                "access_token": "sb-new-token",
                "purpose": "register",
                "role": "student",
            })
            assert ex_reg.status_code == 200
            assert ex_reg.json()["status"] == "needs_registration"
            assert "verification_token" in ex_reg.json()
    finally:
        (
            settings.OTP_PROVIDER,
            settings.SMTP_HOST,
            settings.SMTP_USER,
            settings.SMTP_PASSWORD,
            settings.RESEND_API_KEY,
            settings.SUPABASE_URL,
            settings.SUPABASE_ANON_KEY,
        ) = orig_smtp
        if created_uid:
            db.delete_user(created_uid, "usr-admin-001")
        for p in ("login", "register", "reset_password"):
            cache.delete(email_otp_service._cooldown_key(reg_email, p))
            cache.delete(email_otp_service._otp_key(reg_email, p))
        cache.delete(email_otp_service._cooldown_key("faculty@demo.edu", "login"))
        cache.delete(email_otp_service._otp_key("faculty@demo.edu", "login"))
        cache.delete(email_otp_service._cooldown_key("researcher@demo.edu", "login"))
        cache.delete(email_otp_service._otp_key("researcher@demo.edu", "login"))


def test_gemini_agent_rag_integration():
    from unittest.mock import MagicMock, patch
    from app.config import settings
    from rag.research_assistant import ResearchAssistantRAG

    # 1. Verify assistant status endpoint & extraction of Interactions + generateContent payloads
    st = client.get("/api/v1/assistant/status")
    assert st.status_code == 200
    assert "provider" in st.json()
    assert "gemini_connected" in st.json()
    assert st.json()["free_tier_connected"] is True
    assert len(st.json()["available_providers"]) == 4

    interactions_sample = {
        "steps": [
            {"type": "thought", "signature": "sig"},
            {"type": "model_output", "content": [{"type": "text", "text": "Grounded insight [1]."}]},
        ]
    }
    assert ResearchAssistantRAG._extract_gemini_text(interactions_sample) == "Grounded insight [1]."

    gen_sample = {
        "candidates": [{"content": {"parts": [{"text": "Candidate synthesis [1]."}]}}]
    }
    assert ResearchAssistantRAG._extract_gemini_text(gen_sample) == "Candidate synthesis [1]."

    # 2. Verify authenticated /assistant/chat uses Gemini Interactions response cleanly when mocked
    headers = _login_headers("student@demo.edu", role="student")
    orig_key = settings.GEMINI_API_KEY
    orig_model = settings.GEMINI_MODEL
    try:
        settings.GEMINI_API_KEY = "mock-gemini-key"
        settings.GEMINI_MODEL = "gemini-3.6-flash"
        mock_gem_resp = MagicMock()
        mock_gem_resp.status_code = 200
        mock_gem_resp.json.return_value = interactions_sample

        with patch("rag.research_assistant.httpx.post", return_value=mock_gem_resp) as mock_gem_post:
            chat_res = client.post("/api/v1/assistant/chat", json={
                "question": "How are helicases analyzed in structural biology?"
            }, headers=headers)
            assert chat_res.status_code == 200
            data = chat_res.json()
            assert data["provider"] == "google_gemini"
            assert data["model"] == "gemini-3.6-flash"
            assert "Grounded insight [1]." in data["answer"]
            assert len(data["citations"]) > 0
            assert "paper_id" in data["retrieved_passages"][0]
            assert mock_gem_post.call_count >= 1

        # 3. Verify zero-key free-tier Pollinations provider works when preferred or when Gemini key is absent
        settings.GEMINI_API_KEY = ""
        mock_poll_resp = MagicMock()
        mock_poll_resp.status_code = 200
        mock_poll_resp.json.return_value = {
            "model": "openai-fast",
            "choices": [{"message": {"content": "Zero-key free synthesis [1]."}}],
        }
        with patch("rag.research_assistant.httpx.post", return_value=mock_poll_resp):
            free_res = client.post("/api/v1/assistant/chat", json={
                "question": "Summarize recent Graph Neural Networks work",
                "preferred_provider": "pollinations_free",
            }, headers=headers)
            assert free_res.status_code == 200
            fdata = free_res.json()
            assert fdata["provider"] == "pollinations_free"
            assert fdata["model"] == "openai-fast"
            assert "Zero-key free synthesis [1]." in fdata["answer"]

        # 4. Verify casual greeting ("hi") does NOT inject random paper citations
        hi_mock_resp = MagicMock()
        hi_mock_resp.status_code = 200
        hi_mock_resp.json.return_value = {
            "model": "openai-fast",
            "choices": [{"message": {"content": "Hi there! How can I help with your research today?"}}],
        }
        with patch("rag.research_assistant.httpx.post", return_value=hi_mock_resp):
            hi_res = client.post("/api/v1/assistant/chat", json={
                "question": "hi",
                "preferred_provider": "pollinations_free",
            }, headers=headers)
            assert hi_res.status_code == 200
            hdata = hi_res.json()
            assert hdata["citations"] == []
            assert hdata["retrieved_passages"] == []
            assert "Hi there!" in hdata["answer"]
    finally:
        settings.GEMINI_API_KEY = orig_key
        settings.GEMINI_MODEL = orig_model


def test_v2_warehouse_star_join_and_olap_drilldown():
    headers = _login_headers("admin@demo.edu", role="admin")

    # Star Join department rankings must resolve dim_department labels (not raw keys)
    dept_res = client.get("/api/v1/admin/analytics/departments", headers=headers)
    assert dept_res.status_code == 200
    depts = dept_res.json()
    assert len(depts) >= 4
    cse = next((d for d in depts if d.get("department_id") == "dept-cse"), None)
    assert cse is not None
    assert cse["department_name"] == "Computer Science & Engineering"
    assert cse["total_events"] > 0
    assert cse["saves_count"] > 0

    # Level 1 Drilldown -> Departments
    l1 = client.get("/api/v1/admin/analytics/drilldown", headers=headers)
    assert l1.status_code == 200
    assert l1.json()["level"] == "department"
    assert len(l1.json()["items"]) >= 4

    # Level 2 Drilldown -> Topics in dept-cse
    l2 = client.get("/api/v1/admin/analytics/drilldown?department_id=dept-cse", headers=headers)
    assert l2.status_code == 200
    assert l2.json()["level"] == "topic"
    assert len(l2.json()["items"]) > 0
    first_topic = l2.json()["items"][0]["topic_name"]

    # Level 3 Drilldown -> Members for topic
    l3 = client.get(
        f"/api/v1/admin/analytics/drilldown?department_id=dept-cse&topic_name={first_topic}",
        headers=headers,
    )
    assert l3.status_code == 200
    assert l3.json()["level"] == "member"
    assert len(l3.json()["items"]) > 0


def test_v2_library_notes_topics_and_personalized_feed():
    headers = _login_headers("student@demo.edu", role="student")
    sample_pid = next(iter(db.papers.keys()))
    uid = "usr-student-001"
    save_key = f"{uid}_{sample_pid}"
    prev_save = dict(db.saves.get(save_key)) if save_key in db.saves else None

    try:
        # Persist private notes via /library/papers/{paper_id}/notes
        note_res = client.patch(
            f"/api/v1/library/papers/{sample_pid}/notes",
            json={"notes": "Methodology verification note for integration test."},
            headers=headers,
        )
        assert note_res.status_code == 200
        assert note_res.json()["notes"] == "Methodology verification note for integration test."

        # Collection item add & remove workflow
        col_res = client.post(
            "/api/v1/library/collections",
            json={"name": "Pytest Temp Collection", "description": "Temp validation collection"},
            headers=headers,
        )
        assert col_res.status_code == 200
        col_id = col_res.json()["id"]

        add_col = client.post(
            f"/api/v1/library/collections/{col_id}/papers",
            json={"paper_id": sample_pid},
            headers=headers,
        )
        assert add_col.status_code == 200
        assert sample_pid in add_col.json()["collection"]["papers"]

        rem_col = client.delete(
            f"/api/v1/library/collections/{col_id}/papers/{sample_pid}",
            headers=headers,
        )
        assert rem_col.status_code == 200
        db.collections.pop(col_id, None)

        # Followed topic add/remove + personalized feed
        t_add = client.post("/api/v1/users/me/topics", json={"topic": "Graph Neural Networks"}, headers=headers)
        assert t_add.status_code == 200
        assert "Graph Neural Networks" in t_add.json()["followed_topics"]

        feed_res = client.get("/api/v1/posts?feed=personalized", headers=headers)
        assert feed_res.status_code == 200
        assert isinstance(feed_res.json(), list)
        assert len(feed_res.json()) > 0

        t_del = client.delete("/api/v1/users/me/topics/Graph Neural Networks", headers=headers)
        assert t_del.status_code == 200
    finally:
        if prev_save is None:
            db.saves.pop(save_key, None)
        else:
            db.saves[save_key] = prev_save
        db.save()


def test_v2_search_minhash_dedup_and_association_rules():
    import uuid
    headers = _login_headers("student@demo.edu", role="student")
    s_res = client.post("/api/v1/search", json={"query": "Quantum Kernel Genomic", "mode": "hybrid"}, headers=headers)
    assert s_res.status_code == 200
    body = s_res.json()
    meta = body["metadata"]
    assert meta["index_version"] == "v2.0-minhash-pagerank-tfidf"
    assert meta["deduplicated_clusters_merged"] >= 1
    assert "Redis" in body.get("cached_by", "")

    # Verify authenticated search populates & hits Redis cache
    fresh_q = f"Quantum Graph {uuid.uuid4().hex[:6]}"
    first = client.post("/api/v1/search", json={"query": fresh_q, "mode": "hybrid"}, headers=headers)
    assert first.status_code == 200
    assert "saved to Upstash Redis" in first.json().get("cached_by", "")
    second = client.post("/api/v1/search", json={"query": fresh_q, "mode": "hybrid"}, headers=headers)
    assert second.status_code == 200
    assert second.json().get("cached_by") == "Upstash Serverless Redis"

    # Check university_library contains Faculty DOI papers
    lib_res = client.post("/api/v1/search", json={"query": "DExH DNA helicase", "mode": "hybrid"}, headers=headers)
    assert lib_res.status_code == 200
    lib_ids = [p["id"] for p in lib_res.json()["results"]["university_library"]]
    assert "pub-subramanya-nature-1996" in lib_ids

    # Check non-empty Association Rules with lift & confidence
    from collections import Counter
    top_pid = Counter(s["paper_id"] for s in db.saves.values() if s.get("paper_id")).most_common(1)[0][0]
    assoc_res = client.get(f"/api/v1/recommendations/papers/{top_pid}/also-saved?limit=5", headers=headers)
    assert assoc_res.status_code == 200
    rules = assoc_res.json()
    assert len(rules) > 0
    assert "lift_score" in rules[0]
    assert "confidence_score" in rules[0]


def test_v2_silver_parquet_lakehouse_integrity():
    import os
    import duckdb
    from app.config import settings

    silver_path = os.path.join(settings.SILVER_DIR, "papers_silver.parquet")
    assert os.path.exists(silver_path), "Silver Parquet artifact must exist"
    row_count = duckdb.connect(":memory:").execute(
        f"SELECT COUNT(*) FROM read_parquet('{silver_path}')"
    ).fetchone()[0]
    assert row_count >= 500
    assert len(db.users) >= 50
    assert len(db.posts) + len(db.comments) >= 2000
    assert all(not pid.startswith("paper-synth-") for pid in db.papers.keys())


def test_trends_analytics_endpoint():
    res = client.get("/api/v1/trends/analytics?window_days=30&school=All")
    assert res.status_code == 200
    data = res.json()
    assert "summary" in data
    assert data["summary"]["warehouse_total_events"] >= 10000
    assert len(data["timeline"]) >= 1
    assert len(data["activity_mix"]) == 4
    assert len(data["department_rankings"]) >= 1
    assert "publication_years" in data
    assert "top_contributors" in data

    school_res = client.get(
        "/api/v1/trends/analytics?window_days=180&school=School%20of%20Engineering"
    )
    assert school_res.status_code == 200
    assert school_res.json()["summary"]["school"] == "School of Engineering"


def test_admin_governance_controls_and_audit():
    headers = _login_headers("admin@demo.edu", role="admin")

    # 1. System Health
    health = client.get("/api/v1/admin/analytics/system-health", headers=headers)
    assert health.status_code == 200
    assert health.json()["warehouse"]["fact_research_activity"] >= 10000

    # 2. Provision user + bulk verify + delete cleanup
    test_email = "test.provisioned@chanakyauniversity.edu.in"
    created = client.post(
        "/api/v1/admin/users",
        json={
            "name": "Test Provisioned Fellow",
            "email": test_email,
            "role": "researcher",
            "school": "School of Engineering",
            "department": "Computer Science & Engineering",
        },
        headers=headers,
    )
    assert created.status_code == 200
    uid = created.json()["member"]["id"]
    try:
        bulk = client.post(
            "/api/v1/admin/users/bulk-action",
            json={"user_ids": [uid], "action": "suspend"},
            headers=headers,
        )
        assert bulk.status_code == 200
        assert bulk.json()["updated_count"] == 1
    finally:
        client.delete(f"/api/v1/admin/users/{uid}", headers=headers)

    # 3. Audit logs
    logs = client.get("/api/v1/admin/analytics/audit-logs?limit=20&action=ADMIN", headers=headers)
    assert logs.status_code == 200
    assert len(logs.json()) >= 1
    assert any("ADMIN_" in e["action"] for e in logs.json())







