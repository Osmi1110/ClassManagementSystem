# Class Management System

A web-based Class Management System developed to simplify and manage the daily activities of an educational institute.

The system allows administrators to manage students, teachers, subjects, classes, payments, and attendance through a centralized platform.

## Project Links

- **GitHub Repository:** [Class Management System](https://github.com/Osmi1110/ClassManagementSystem)
- **Clone Repository:**
  ```bash
  git clone https://github.com/Osmi1110/ClassManagementSystem.git
  ```
- **Live Demo:** Coming Soon

## Features

### Student Management
- Add new students.
- View student details.
- Update student information.
- Delete student records.
- Search students by Student ID.

### Teacher Management
- Add, view, update, and delete teacher records.

### Subject Management
- Add, view, update, and delete subjects.

### Class Management
- Create and manage classes.
- Assign subjects, teachers, and grades.
- Set class schedules and monthly fees.

### Student Enrollment
- Enroll students in multiple classes.
- View student enrollment details.
- Remove student enrollments.

### Payment Management
- Record student payments.
- View payment history.
- Calculate monthly payments and outstanding balances.

### Attendance Management
- Record student attendance.
- View attendance records.
- Restrict attendance marking according to class schedules.

### Dashboard
- Display total students and teachers.
- View class schedules in a calendar.
- Monitor monthly income.


## Project Screenshots

### Dashboard

![Dashboard](dashboard.png)

### Dashboard View

![Dashboard View](dashboard1.png)



## Technologies Used

**Backend**
- Java
- Spring Boot
- Spring Data JPA
- Maven

**Frontend**
- HTML
- CSS
- JavaScript

**Database**
- MySQL

**Development Tools**
- Visual Studio Code
- MySQL Workbench
- Git & GitHub

## Project Structure

```text
ClassManagementSystem/
│
├── Backend/
│   ├── src/main/java/
│   │   └── com/osmi1110/ClassManagementSystem/
│   │       ├── controller/
│   │       ├── entity/
│   │       └── repository/
│   │
│   ├── src/main/resources/
│   └── pom.xml
│
├── Frontend/
│   ├── index.html
│   ├── style.css
│   └── javaScript.js
│
├── database/
│   └── class_management_db.sql
│
└── README.md
```

## Database

The application uses MySQL as its database.

**Database Name:** `class_management_db`

**Main Tables:**
- admin
- student
- teacher
- subjects
- classes
- student_classes
- payments
- attendance

## Project Purpose

This project was developed as a practical software development project to apply knowledge of Java, Spring Boot, REST APIs, database management, and frontend development.

## Authors

**1. Osmi Thennakoon**

GitHub: [@Osmi1110](https://github.com/Osmi1110)

**2. Hiruni Nimeshika**

GitHub: [@hNimeshika](https://github.com/hNimeshika)

**BSc in Information Technology Undergraduates**
