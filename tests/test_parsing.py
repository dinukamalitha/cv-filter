import pytest

from packages.agent_core.parsing import UnsupportedFileType, extract_text, truncate_for_llm


def test_unsupported_file_type_raises():
    with pytest.raises(UnsupportedFileType):
        extract_text(b"not a real file", "resume.txt")


def test_truncate_for_llm_leaves_short_text_untouched():
    text = "short cv text"
    assert truncate_for_llm(text) == text


def test_truncate_for_llm_truncates_long_text():
    text = "a" * 30_000
    result = truncate_for_llm(text, max_chars=100)
    assert len(result) <= 130
    assert result.endswith("[...truncated...]")
