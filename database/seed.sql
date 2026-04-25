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



-- ตัวอย่างนักศึกษา ลบออกตอนใช้จริง



INSERT INTO students (student_id, full_name, section_id) VALUES
('640610001', 'Hamumu',     1),
('640610002', 'Tsraitsrai', 1),
('640610003', 'Muji',       1),
('640610004', 'Aeae',       1),
('640610005', 'Cheche',     1),
('640610006', 'Nhunim',     1),
('640610007', 'Namapo',     1),
('640610008', 'Namotassa',  1),
('640610009', 'Pakkawatto', 1),
('640610010', 'Arahato',    1);