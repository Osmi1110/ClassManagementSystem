package com.osmi1110.ClassManagementSystem.repository;

mport org.springframework.data.jpa.repository.JpaRepository;
import com.osmi1110.ClassManagementSystem.entity.subjects;

public interface subjectsRepository extends JpaRepository<teacher , Integer> {
    
}
