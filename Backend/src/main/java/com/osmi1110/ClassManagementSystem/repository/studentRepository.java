package com.osmi1110.ClassManagementSystem.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.osmi1110.ClassManagementSystem.entity.student;

public interface studentRepository extends JpaRepository<student, Integer> {

}