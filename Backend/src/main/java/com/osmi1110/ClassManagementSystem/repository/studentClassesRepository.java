package com.osmi1110.ClassManagementSystem.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.osmi1110.ClassManagementSystem.entity.studentClasses;

public interface studentClassesRepository extends JpaRepository<studentClasses, Integer> {

    @Query("SELECT e FROM studentClasses e WHERE e.student_id = :studentId")
    List<studentClasses> findByStudentId(@Param("studentId") int studentId);

    @Query("SELECT e FROM studentClasses e WHERE e.class_id = :classId")
    List<studentClasses> findByClassId(@Param("classId") int classId);
}