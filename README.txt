ระบบประเมินนักศึกษาสำหรับคณะพยาบาลศาสตร์

---

ปัจจุบันใช้
- Docker Desktop
- Node.js

dependencies
npm install
npm install multer xlsx --save
npm install helmet express-rate-limit csurf cookie-parser --save

port
Student: http://localhost:3000
Admin:   http://localhost:3000/admin

Admin Account เริ่มต้น ***เปลี่ยนรหัสได้เลยค่ะ

| Username |  Password |
|----------|-----------|
| admin    | admin1234 |

---

ขั้นตอนการใช้งานที่ถูกต้อง ***หากเป็นไปได้ทำตามลำดับก็จะดจีย์นะคะ🥹

👉🏻ฝั่งอาจารย์

****สร้าง Course ให้เสร็จสมบูรณ์ก่อนให้นักศึกษาเข้าระบบ****
1. Login
2. ไปที่ Courses & Section
3. กด + เพื่อสร้าง Course ใหม่
4. กรอกข้อมูลให้ครบ:
   - Course name เขียนตาม pattern นี้ก็จะเป็นระเบียบดีนะคะ🥹 (เช่น "101xxx การดูแลผู้ป่วย")
   - Teacher name
   - แต่ละ Section: อัปโหลดรายชื่อนักศึกษา (Excel)
   - แต่ละ Activity: ใส่ชื่อ Activity กดเพิ่ม และอัปโหลด Criteria (Excel) ⚠️พยายามอย่าให้ช่อง criteria ว่าง
5. กด Create

Excel Pattern (บันทึกเป็น .xlsx)

ไฟล์รายชื่อนักศึกษา 1 ไฟล์ต่อ 1 Sec

| student_id | full_name |
|------------|-----------|
| 640610001  | ชื่อ นามสกุล |
| 640610002  | ชื่อ นามสกุล |


ไฟล์ Criteria 1 ไฟล์ต่อ 1 Act

| criteria_name | max_score |
|---------------|-----------|
| Communication | 5         |
| Teamwork      | 5         |
| Responsibility| 7         |

max_score = คะแนนสูงสุดของเกณฑ์นั้น (1 - max_score)


👉🏻ฝั่งนักศึกษา

- นักศึกษา Sign Up
    - Username = รหัสนักศึกษา (เช่น `640610001`)
    - Email ต้องเป็น `@cmu.ac.th` เท่านั้น
    - Password กำหนดเองได้
- Login
    - ใช้ Username และ Password ที่ตั้งไว้


ขั้นตอนการประเมิน

1. Sign Up
2. Login
3. เลือก Course → Section → Activity แล้วกด Confirm
4. สร้างกลุ่ม(คนแรกในกลุ่ม) หรือ ดูกลุ่ม(ถ้ามีคนสร้างแล้วเป็นสมาชิก) ⚠️แต่ละ Activity มีกลุ่มแยกกัน สมาชิกกลุ่มอาจต่างกันได้
   - ลากชื่อสมาชิกเข้ากลุ่ม
   - ตั้งชื่อกลุ่ม
   - กด Create
5. กด Next เพื่อไปประเมิน
6. กรอกคะแนน แต่ละสมาชิกในแต่ละ criteria
7. กด Confirm
8. หน้า Successful Evaluation
9. กด Evaluate more เพื่อประเมิน Activity อื่น หรือ Logout


---

กรณีต่างๆและผลลัพธ์

สร้าง Course -> เพิ่ม Course ใหม่พร้อม Section และ Activity 
Edit (กรณีลบหรือเปลี่ยน ไม่เกี่ยวกับกรณีเพิ่ม) Course หลังทำการประเมินไปแล้ว -> ลบข้อมูลการประเมินเก่าทั้งหมด นักศึกษาต้องประเมินใหม่
Delete Course -> ลบทุกอย่างที่เกี่ยวข้อง (รายชื่อ, criteria, คะแนน)
ลบรายชื่อเดียว -> ลบ account, นักศึกษา sign up ใหม่ได้
Delete All -> ลบรายชื่อทั้งหมดออกจากทุก Course ต้องอัปโหลดรายชื่อใหม่และประเมินใหม่ทั้งหมด ⚠️ถ้าไม่ได้เปลี่ยนปีการศึกษา อย่ากด Delete All เด็ดขาด


---

โครงสร้างโดยรวม

evalution/
├── app.js                    
├── config/
│   └── db.js                 # Database connection
├── controller/
│   ├── stuController.js      # Student routes logic
│   └── adminController.js    # Admin routes logic
├── database/
│   ├── schema.sql            # Database schema
│   └── seed.sql              # Initial data (admin account)
├── middleware/
│   └── upload.js             # Multer file upload config
├── model/
│   ├── userModel.js          # User (student account)
│   ├── courseModel.js        # Course, Section, Activity
│   ├── groupModel.js         # Group management
│   ├── evaluationModel.js    # Evaluation logic
│   ├── adminModel.js         # Admin account
│   ├── adminCourseModel.js   # Admin course management
│   ├── adminScoreModel.js    # Score viewing
│   └── adminStudentModel.js  # Student management
├── route/
│   ├── stuRoute.js           # Student routes ***แก้ชื่อconstได้นะคะเพื่อกันสับสน พอดีทำไปแล้วก็เลย🥹
│   └── adminRoute.js         # Admin routes
├── view/
│   ├── layouts/
│   │   ├── main.ejs          # Student layout
│   │   └── admin.ejs         # Admin layout
│   ├── student/              # Student pages
│   └── admin/                # Admin pages
├── public/
│   └── css/
│       ├── style.css        
│       └── admin.css         
├── Dockerfile
└── docker-compose.yml

---

Environment Variables

docker-compose.yml

| Variable | Default | Description |
|----------|---------|-------------|
| DB_HOST  | db      | MySQL host  |
| DB_USER  | root    | MySQL user  |
| DB_PASSWORD | password | MySQL password |
| DB_NAME  | evaluation | Database name |
| SESSION_SECRET | secret | Session secret key |
| PORT     | 3000    | App port    |


Tech Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| Node.js    | 18      | Runtime |
| Express.js | 4.x     | Web framework |
| EJS        | 3.x     | Template engine |
| MySQL      | 8.0     | Database |
| bcrypt     | 5.x     | Password hashing |
| multer     | latest  | File upload |
| xlsx       | latest  | Excel import/export |
| Docker     |  29.2.1 | Containerization |

---

รายชื่อติดต่อ ***ยังไม่ได้ใส่นะคะ