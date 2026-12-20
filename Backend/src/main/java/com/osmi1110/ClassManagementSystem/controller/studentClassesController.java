
package com.osmi1110.ClassManagementSystem.controller;

import org.springframework.web.bind.annotation.*;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import com.osmi1110.ClassManagementSystem.entity.studentClasses;
import com.osmi1110.ClassManagementSystem.repository.studentClassesRepository;

import java.time.LocalDate;
import java.util.List;

@RestController
@CrossOrigin(origins = "*")
public class studentClassesController {

    private final studentClassesRepository studentClassesRepository;

    public studentClassesController(
            studentClassesRepository studentClassesRepository) {

        this.studentClassesRepository = studentClassesRepository;
    }

    // Enroll a student in a class
    @PostMapping("/enrollments")
    public studentClasses addEnrollment(
            @RequestBody studentClasses enrollment) {

        if (enrollment.getEnrollment_date() == null) {
            enrollment.setEnrollment_date(LocalDate.now());
        }

        return studentClassesRepository.save(enrollment);
    }

    // View all enrollments
    @GetMapping("/enrollments")
    public List<studentClasses> getAllEnrollments() {

        return studentClassesRepository.findAll();
    }

    // View classes enrolled by a student
    @GetMapping("/enrollments/student/{studentId}")
    public List<studentClasses> getStudentEnrollments(
            @PathVariable int studentId) {

        return studentClassesRepository.findByStudentId(studentId);
    }

    // View students enrolled in a class
    @GetMapping("/enrollments/class/{classId}")
    public List<studentClasses> getClassEnrollments(
            @PathVariable int classId) {

        return studentClassesRepository.findByClassId(classId);
    }

    // Remove an enrollment
    @DeleteMapping("/enrollments/{id}")
    public String deleteEnrollment(@PathVariable int id) {

        if (!studentClassesRepository.existsById(id)) {
            return "Enrollment not found";
        }

        studentClassesRepository.deleteById(id);

        return "Enrollment deleted successfully";
    }
}
