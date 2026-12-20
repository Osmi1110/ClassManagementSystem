
package com.osmi1110.ClassManagementSystem.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.Id;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Column;

import java.time.LocalDate;

@Entity
@Table(name = "student_classes")
public class studentClasses {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int enrollment_id;

    @Column(name = "student_id", nullable = false)
    private int student_id;

    @Column(name = "class_id", nullable = false)
    private int class_id;

    @Column(name = "enrollment_date", nullable = false)
    private LocalDate enrollment_date;

    public studentClasses() {
    }

    public studentClasses(int enrollment_id, int student_id,
                          int class_id, LocalDate enrollment_date) {
        this.enrollment_id = enrollment_id;
        this.student_id = student_id;
        this.class_id = class_id;
        this.enrollment_date = enrollment_date;
    }

    public int getEnrollment_id() {
        return enrollment_id;
    }

    public void setEnrollment_id(int enrollment_id) {
        this.enrollment_id = enrollment_id;
    }

    public int getStudent_id() {
        return student_id;
    }

    public void setStudent_id(int student_id) {
        this.student_id = student_id;
    }

    public int getClass_id() {
        return class_id;
    }

    public void setClass_id(int class_id) {
        this.class_id = class_id;
    }

    public LocalDate getEnrollment_date() {
        return enrollment_date;
    }

    public void setEnrollment_date(LocalDate enrollment_date) {
        this.enrollment_date = enrollment_date;
    }
}
