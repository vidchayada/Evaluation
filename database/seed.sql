-- ตัวอย่าง seed (optional)
INSERT INTO users (username, email, password) VALUES
('admin', 'admin@cmu.ac.th', '$2b$10$examplehashedpassword');

INSERT INTO courses (code, name) VALUES
('101xxx', 'Fundamental English'),
('202xxx', 'Nursing Fundamentals'),
('303xxx', 'Clinical Practice');

INSERT INTO sections (course_id, number) VALUES
(1, 1),(1, 2),(1, 3),
(2, 1),(2, 2),
(3, 1),(3, 2),(3, 3),(3, 4);

INSERT INTO activities (name) VALUES
('roleplay'),
('presentation'),
('case study'),
('simulation');