package com.osmi1110.ClassManagementSystem.controller;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import com.osmi1110.ClassManagementSystem.repository.classesRepository;
import com.osmi1110.ClassManagementSystem.entity.classes;
import java.util.List;

@RestController
public class classController {

    private final classesRepository classesRepository;

    public classController(classesRepository classesRepository) {
        this.classesRepository = classesRepository;
    }

    @PostMapping("/classes")
    public classes addClasses(@RequestBody classes classes){
        return classesRepository.save(classes);
    }
    
    @GetMapping("/classes")
    public List<classes> showClasses(){
        return classesRepository.findAll();
    }

    @PutMapping("/classes/{id}")
    public classes updateClasses(@PathVariable int id,
                             @RequestBody classes classData) {

        classes existingClass = classesRepository.findById(id)
        .orElseThrow(() -> new RuntimeException("Class not found"));

        existingClass.setClass_name(classData.getClass_name());

        return classesRepository.save(existingClass);
    }

    @DeleteMapping("/classes/{id}")
    public String deleteClasses(@PathVariable int id){
        classesRepository.deleteById(id);
        return "Class deleted successfully";
    }
}
