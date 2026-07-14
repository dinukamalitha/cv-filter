from apps.worker.tasks.process_cv import process_cv

with open("cv/Dinuka_Malitha_SE.pdf", "rb") as f:
    file_bytes = f.read()

candidate_id = process_cv(
    file_bytes_hex=file_bytes.hex(),
    filename="sample_cv.pdf",
    sender="test@example.com",
    source_email_id="manual-test-001",
)
print("Candidate ID:", candidate_id)