package com.osmi1110.ClassManagementSystem.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import com.osmi1110.ClassManagementSystem.repository.subjectsRepository;
import com.osmi1110.ClassManagementSystem.entity.subjects;
import java.util.List;

@RestController
public class subjectController {
    
    private final subjectsRepository subjectsRepository;

    public subjectController(subjectsRepository subjectsRepository){
        this.subjectsRepository = subjectsRepository;
    }

    @PostMapping("/subject")
    public subjects addSubject(@RequestBody subjects subject){
        return subjectsRepository.save(subject);
    }

    @GetMapping("/subject")
    public List<subjects> showSubjects(){
        return subjectsRepository.findAll();
    }
}
