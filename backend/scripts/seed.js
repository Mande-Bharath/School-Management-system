const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
require('dotenv').config({ path: __dirname + '/../.env' });

const Admin = require('../models/adminSchema');
const Sclass = require('../models/sclassSchema');
const Student = require('../models/studentSchema');
const Subject = require('../models/subjectSchema');
const Teacher = require('../models/teacherSchema');

async function seed() {
  const MONGO = process.env.MONGO_URL;
  if (!MONGO) {
    console.error('MONGO_URL missing in backend/.env');
    process.exit(1);
  }

  await mongoose.connect(MONGO, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log('Connected to MongoDB for seeding');

  // Admin (school)
  const adminEmail = 'yogendra@12';
  let admin = await Admin.findOne({ email: adminEmail });
  if (!admin) {
    admin = new Admin({ name: 'Yogendra', email: adminEmail, password: 'zxc', schoolName: 'Demo School' });
    await admin.save();
    console.log('Created admin:', admin._id.toString());
  } else {
    console.log('Found existing admin:', admin._id.toString());
  }

  // Class
  const className = 'Class 1';
  let sclass = await Sclass.findOne({ sclassName: className, school: admin._id });
  if (!sclass) {
    sclass = new Sclass({ sclassName: className, school: admin._id });
    await sclass.save();
    console.log('Created class:', sclass._id.toString());
  } else {
    console.log('Found existing class:', sclass._id.toString());
  }

  // Students: create or update roll numbers 1..30 with random names and password 'zxc'
  const names = [
    'Aarav Kumar','Vivaan Singh','Aditya Sharma','Arjun Patel','Kabir Joshi',
    'Isha Verma','Ananya Gupta','Saanvi Mehta','Diya Reddy','Riya Nair',
    'Karan Malhotra','Rahul Jain','Neha Kapoor','Aditi Desai','Simran Kaur',
    'Priya Shah','Manish Rao','Siddharth Iyer','Nikhil Bhatt','Shreya Rao',
    'Varun Chakraborty','Kavya Menon','Anika Bose','Rishabh Sethi','Tanya Pillai',
    'Devansh Yadav','Mihir Sood','Ishaan Kapoor','Meera Nair','Pooja Joshi'
  ];

  const createdStudents = [];
  // pre-hash the demo password once
  const saltGlobal = await bcrypt.genSalt(10);
  const hashedGlobal = await bcrypt.hash('zxc', saltGlobal);

  for (let i = 1; i <= 30; i++) {
    const roll = i;
    const name = names[i - 1] || `Student ${i}`;
    // find by roll and school to avoid duplicate roll numbers
    let stud = await Student.findOne({ rollNum: roll, school: admin._id });
    if (!stud) {
      stud = new Student({ name, rollNum: roll, password: hashedGlobal, sclassName: sclass._id, school: admin._id });
      await stud.save();
      console.log('Created student:', stud._id.toString(), '(', roll, name, ')');
    } else {
      // update name and reset password to demo value
      stud.name = name;
      stud.password = hashedGlobal;
      await stud.save();
      console.log('Updated existing student:', stud._id.toString(), '(', roll, name, ')');
    }
    createdStudents.push({ rollNum: roll, name, password: 'zxc', id: stud._id.toString() });
  }

    // Subject
    const subjectName = 'Mathematics';
    const subjectCode = 'MATH101';
    let subject = await Subject.findOne({ subName: subjectName, school: admin._id });
    if (!subject) {
      subject = new Subject({ subName: subjectName, subCode: subjectCode, sessions: '30', sclassName: sclass._id, school: admin._id });
      await subject.save();
      console.log('Created subject:', subject._id.toString());
    } else {
      console.log('Found existing subject:', subject._id.toString());
    }

    // Teacher: attach subject to existing teacher or create demo teacher
    let teacher = await Teacher.findOne({ school: admin._id });
    if (teacher) {
      if (!teacher.teachSubject || teacher.teachSubject.toString() !== subject._id.toString()) {
        teacher.teachSubject = subject._id;
        teacher.teachSclass = sclass._id;
        await teacher.save();
        console.log('Updated teacher with subject:', teacher._id.toString());
      } else {
        console.log('Teacher already assigned subject:', teacher._id.toString());
      }
    } else {
      const saltT = await bcrypt.genSalt(10);
      const hashedT = await bcrypt.hash('zxc', saltT);
      teacher = new Teacher({ name: 'Demo Teacher', email: 'teacher@demo', password: hashedT, role: 'Teacher', school: admin._id, teachSubject: subject._id, teachSclass: sclass._id });
      await teacher.save();
      console.log('Created teacher:', teacher._id.toString());
      console.log('Teacher credentials: email: teacher@demo password: zxc');
    }

    // Create additional demo teachers (teacher1@demo ... teacher10@demo)
    const demoTeacherNames = [
      'Aaron Blake','Bella Turner','Carlos Mendez','Daniela Ruiz','Ethan Cole',
      'Fiona Chen','George Li','Hannah Scott','Ian Murphy','Julia Park'
    ];
    // pre-hash password for teachers (reuse hashedGlobal if available)
    const saltTeachers = await bcrypt.genSalt(10);
    const hashedTeacherPass = await bcrypt.hash('zxc', saltTeachers);

    for (let i = 1; i <= 10; i++) {
      const email = `teacher${i}@demo`;
      const name = demoTeacherNames[i - 1] || `Teacher ${i}`;
      let t = await Teacher.findOne({ email });
      if (!t) {
        t = new Teacher({ name, email, password: hashedTeacherPass, role: 'Teacher', school: admin._id, teachSclass: sclass._id });
        // assign subject to first teacher only to avoid duplicate subject->teacher links
        if (i === 1 && subject && subject._id) t.teachSubject = subject._id;
        await t.save();
        console.log('Created demo teacher:', email, t._id.toString());
      } else {
        // update teacher to ensure class and password
        t.name = name;
        t.school = admin._id;
        t.teachSclass = sclass._id;
        t.password = hashedTeacherPass;
        await t.save();
        console.log('Updated existing demo teacher:', email, t._id.toString());
      }
    }

  console.log('\nGuest credentials:');
  console.log('Admin -> email: yogendra@12 password: zxc');
  console.log('Student -> rollNum: 1 name: Student 1 password: zxc');
  console.log('\nIDs:');
  console.log('adminId:', admin._id.toString());
  console.log('sclassId:', sclass._id.toString());
  if (createdStudents.length > 0) {
    console.log('example studentId (roll 1):', createdStudents[0].id);
  }

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
