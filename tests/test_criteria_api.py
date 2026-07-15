from fastapi.testclient import TestClient
from apps.api.main import app
from apps.api.db import get_db
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from apps.api.db import Base

# Setup a clean memory sqlite database for API tests
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture()
def db_session():
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)

@pytest.fixture()
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass
    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    app.dependency_overrides.clear()

def test_create_and_update_criteria(client):
    # 1. Create a criteria
    payload = {
        "config": {
            "title": "Backend Dev",
            "required_skills": ["Python"],
            "preferred_skills": [],
            "min_years_experience": 2,
            "required_education_level": None,
            "hard_requirements": [],
            "weight_skills": 0.4,
            "weight_experience": 0.3,
            "weight_education": 0.15,
            "weight_other": 0.15,
            "advance_threshold": 80,
            "review_threshold": 30
        }
    }
    res = client.post("/criteria/", json=payload)
    assert res.status_code == 200
    data = res.json()
    criteria_id = data["id"]
    assert data["title"] == "Backend Dev"
    
    # 2. Update the criteria
    update_payload = {
        "config": {
            "title": "Senior Backend Dev",
            "required_skills": ["Python", "Django"],
            "preferred_skills": ["Docker"],
            "min_years_experience": 5,
            "required_education_level": "BSc",
            "hard_requirements": [],
            "weight_skills": 0.5,
            "weight_experience": 0.2,
            "weight_education": 0.15,
            "weight_other": 0.15,
            "advance_threshold": 85,
            "review_threshold": 40
        }
    }
    res_update = client.put(f"/criteria/{criteria_id}", json=update_payload)
    assert res_update.status_code == 200
    updated_data = res_update.json()
    assert updated_data["id"] == criteria_id
    assert updated_data["title"] == "Senior Backend Dev"
    assert updated_data["config"]["required_skills"] == ["Python", "Django"]
    assert updated_data["config"]["min_years_experience"] == 5
    assert updated_data["config"]["advance_threshold"] == 85
    
    # 3. Update with invalid weights (sum not 1.0)
    invalid_payload = {
        "config": {
            "title": "Senior Backend Dev",
            "required_skills": ["Python"],
            "preferred_skills": [],
            "min_years_experience": 5,
            "required_education_level": None,
            "hard_requirements": [],
            "weight_skills": 0.8,
            "weight_experience": 0.5,
            "weight_education": 0.1,
            "weight_other": 0.1,
            "advance_threshold": 85,
            "review_threshold": 40
        }
    }
    res_invalid = client.put(f"/criteria/{criteria_id}", json=invalid_payload)
    assert res_invalid.status_code == 400
