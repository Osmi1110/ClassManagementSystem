package com.osmi1110.ClassManagementSystem.controller;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import com.osmi1110.ClassManagementSystem.repository.teacherRepository;
import com.osmi1110.ClassManagementSystem.entity.teacher;
import java.util.List;

@RestController
public class teacherController {
    
    private final teacherRepository teacherRepository;

    public teacherController(teacherRepository teacherRepository) {
        this.teacherRepository = teacherRepository;
    }

    @PostMapping("/teachers")
    public teacher addteacher(@RequestBody teacher teacher){
        return teacherRepository.save(teacher);
    }

    @GetMapping("/teachers")
    public List<teacher> showTeacher(){
        return teacherRepository.findAll();
    }

    @PutMapping("/teachers/{id}")
    public teacher updateStudent(@PathVariable int id,
                             @RequestBody teacher teacher) {

    teacher existingTeacher = teacherRepository.findById(id)
    .orElseThrow(()-> new RuntimeException("Teacher not found!"));

    existingTeacher.setTeacher_name(teacher.getTeacher_name());
    existingTeacher.setPhone_on(teacher.getPhone_on());

    return teacherRepository.save(existingTeacher);

    }

    @DeleteMapping("/teachers/{id}")
    public String deleteTeacher(@PathVariable int id){

        teacherRepository.deleteById(id);

        return "Deleted Successfully";
    }

}
