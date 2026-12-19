package com.osmi1110.ClassManagementSystem.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.osmi1110.ClassManagementSystem.entity.attendance;

public interface attendanceRepository extends JpaRepository<attendance, Integer> {
}