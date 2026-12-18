package com.osmi1110.ClassManagementSystem.controller;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import com.osmi1110.ClassManagementSystem.repository.adminRepository;
import com.osmi1110.ClassManagementSystem.entity.admin;

@RestController
public class adminController {
    

    private final adminRepository adminRepository;

    public adminController(adminRepository adminRepository){
    this.adminRepository = adminRepository;
    }
    @PostMapping("/admin")
    public admin addAdmin(@RequestBody admin admin){
        return adminRepository.save(admin);
    }

}
