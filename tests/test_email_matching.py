from apps.worker.tasks.process_cv import find_matching_criteria
from apps.api.models.orm import JobCriteriaORM

# Helper to construct JobCriteriaORM instances for testing
def make_criteria(title: str, is_active: bool = True) -> JobCriteriaORM:
    return JobCriteriaORM(title=title, is_active=is_active, config={"title": title})

def test_find_matching_criteria_fallback_to_all():
    criteria_list = [
        make_criteria("Backend Engineer"),
        make_criteria("Frontend Engineer"),
    ]
    # Under fallback_to_all=True, no match returns all criteria
    results = find_matching_criteria("Data Scientist", criteria_list, fallback_to_all=True)
    assert len(results) == 2
    assert results[0].title == "Backend Engineer"
    assert results[1].title == "Frontend Engineer"

def test_find_matching_criteria_no_fallback():
    criteria_list = [
        make_criteria("Backend Engineer"),
        make_criteria("Frontend Engineer"),
    ]
    # Under fallback_to_all=False, no match returns empty list
    results = find_matching_criteria("Data Scientist", criteria_list, fallback_to_all=False)
    assert len(results) == 0

def test_find_matching_criteria_substring_match():
    criteria_list = [
        make_criteria("Backend Engineer"),
        make_criteria("Frontend Engineer"),
    ]
    # Exact and substring matching
    results = find_matching_criteria("Backend Engineer", criteria_list, fallback_to_all=False)
    assert len(results) == 1
    assert results[0].title == "Backend Engineer"

    results = find_matching_criteria("Senior Frontend Engineer", criteria_list, fallback_to_all=False)
    assert len(results) == 1
    assert results[0].title == "Frontend Engineer"

def test_find_matching_criteria_keyword_match():
    criteria_list = [
        make_criteria("Backend Developer"),
        make_criteria("Frontend Developer"),
    ]
    results = find_matching_criteria("Backend Specialist", criteria_list, fallback_to_all=False)
    assert len(results) == 1
    assert results[0].title == "Backend Developer"

def test_subject_parsing_logic():
    # Simulate the startswith and parsing logic inside fetch_emails
    prefix = "application for the position "
    subject_ok = "Application for the position Python Developer"
    
    assert subject_ok.lower().startswith(prefix)
    job_title = subject_ok[len(prefix):].strip()
    assert job_title == "Python Developer"

    subject_bad = "Re: CV Review - Dinuka"
    assert not subject_bad.lower().startswith(prefix)
