CREATE TABLE import_pages (
  job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  page INTEGER NOT NULL,
  total INTEGER NOT NULL,
  summaries TEXT NOT NULL CHECK(json_valid(summaries)),
  PRIMARY KEY(job_id, page)
);
