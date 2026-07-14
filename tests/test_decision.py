from packages.agent_core.criteria import JobCriteria
from packages.agent_core.decision import decide
from packages.agent_core.evaluator import EvaluationResult


def make_criteria(**overrides) -> JobCriteria:
    defaults = dict(title="Backend Engineer", advance_threshold=80, review_threshold=30)
    defaults.update(overrides)
    return JobCriteria(**defaults)


def test_advances_high_scoring_candidate():
    criteria = make_criteria()
    evaluation = EvaluationResult(overall_score=80)
    assert decide(evaluation, criteria) == "advance"


def test_review_for_mid_scoring_candidate():
    criteria = make_criteria()
    evaluation = EvaluationResult(overall_score=60)
    assert decide(evaluation, criteria) == "review"


def test_rejects_low_scoring_candidate():
    criteria = make_criteria()
    evaluation = EvaluationResult(overall_score=20)
    assert decide(evaluation, criteria) == "rejected"


def test_unmet_hard_requirement_forces_rejection_even_with_high_score():
    criteria = make_criteria()
    evaluation = EvaluationResult(
        overall_score=95,
        unmet_hard_requirements=["Must be authorized to work in the EU"],
    )
    assert decide(evaluation, criteria) == "rejected"


def test_weights_validation():
    criteria = make_criteria(
        weight_skills=0.5, weight_experience=0.5, weight_education=0.5, weight_other=0.5
    )
    assert criteria.weights_sum_ok() is False

    ok_criteria = make_criteria(
        weight_skills=0.4, weight_experience=0.3, weight_education=0.15, weight_other=0.15
    )
    assert ok_criteria.weights_sum_ok() is True
