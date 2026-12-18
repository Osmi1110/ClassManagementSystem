package com.osmi1110.ClassManagementSystem.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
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
}
