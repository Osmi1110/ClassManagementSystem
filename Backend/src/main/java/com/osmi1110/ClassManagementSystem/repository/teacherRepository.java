package com.osmi1110.ClassManagementSystem.repository;


import org.springframework.data.jpa.repository.JpaRepository;
import com.osmi1110.ClassManagementSystem.entity.teacher;

public interface teacherRepository extends JpaRepository<teacher , Integer> {
    
}
