-- INSERT INTO courses (code, name, teacher_name) VALUES
-- ('101xxx', 'Fundamental English', 'Kulwadee'),
-- ('202xxx', 'Nursing Fundamentals', 'Somchai'),
-- ('303xxx', 'Clinical Practice',   'Malee');

-- INSERT INTO sections (course_id, number) VALUES
-- (1,1),(1,2),(1,3),
-- (2,1),(2,2),
-- (3,1),(3,2),(3,3),(3,4);

-- INSERT INTO activities (name) VALUES
-- ('roleplay'),('presentation'),('case study'),('simulation');

-- INSERT INTO students (student_id, full_name, section_id) VALUES
-- ('640610001','Hamumu',1),('640610002','Tsraitsrai',1),
-- ('640610003','Muji',1),('640610004','Aeae',1),
-- ('640610005','Cheche',1),('640610006','Nhunim',1),
-- ('640610007','Namapo',1),('640610008','Namotassa',1),
-- ('640610009','Pakkawatto',1),('640610010','Arahato',1);

-- INSERT INTO criteria (name, max_score, activity_id) VALUES
-- ('Participation',5,1),('Communication',5,1),
-- ('Teamwork',5,1),('Creativity',5,1),
-- ('Participation',5,2),('Communication',5,2),
-- ('Teamwork',5,2),('Creativity',5,2),
-- ('Participation',5,3),('Communication',5,3),
-- ('Teamwork',5,3),('Creativity',5,3),
-- ('Participation',5,4),('Communication',5,4),
-- ('Teamwork',5,4),('Creativity',5,4);

-- INSERT INTO score_levels (label, value, activity_id) VALUES
-- ('1',1,1),('2',2,1),('3',3,1),('4',4,1),('5',5,1),
-- ('1',1,2),('2',2,2),('3',3,2),('4',4,2),('5',5,2),
-- ('1',1,3),('2',2,3),('3',3,3),('4',4,3),('5',5,3),
-- ('1',1,4),('2',2,4),('3',3,4),('4',4,4),('5',5,4);

INSERT INTO admins (username, password) VALUES
('admin', '$2b$10$W4iJu2q0HNE/SMNl.LrdmupDOddW8j2OFB4Q6kO0WCKNdjxgtwoDS');