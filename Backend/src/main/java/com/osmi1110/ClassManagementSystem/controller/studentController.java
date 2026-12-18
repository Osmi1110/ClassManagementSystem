package com.osmi1110.ClassManagementSystem.controller;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import com.osmi1110.ClassManagementSystem.repository.studentRepository;
import com.osmi1110.ClassManagementSystem.entity.student;

import java.util.List;

@RestController
public class studentController {

    private final studentRepository studentRepository;

    public studentController(studentRepository studentRepository) {
        this.studentRepository = studentRepository;
    }

    @PostMapping("/student")
    public student addStudent(@RequestBody student student) {
        return studentRepository.save(student);
    }

    @GetMapping("/student")
    public List<student> showStudent() {
        return studentRepository.findAll();
    }

    @PutMapping("/student/{id}")
    public student updateStudent(@PathVariable int id,
                             @RequestBody student student) {

        student existingStudent = studentRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Student not found"));

        existingStudent.setStudent_name(student.getStudent_name());
        existingStudent.setAge(student.getAge());
        existingStudent.setGrade(student.getGrade());
        existingStudent.setPhone_no(student.getPhone_no());

        return studentRepository.save(existingStudent);
    }
    
    @DeleteMapping("/student/{id}")
    public String deleteStudent(@PathVariable int id) {

        studentRepository.deleteById(id);

        return "Student deleted successfully";
    }
}