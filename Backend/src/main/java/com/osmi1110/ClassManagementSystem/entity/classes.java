
package com.osmi1110.ClassManagementSystem.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.Id;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Column;

import java.time.LocalTime;
import java.math.BigDecimal;

@Entity
@Table(name = "classes")
public class classes {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int class_id;

    private int subject_id;
    private int teacher_id;
    private int grade;

    private String class_name;
    private String day_of_week;
    private LocalTime start_time;
    private LocalTime end_time;

    @Column(name = "monthly_fee", precision = 10, scale = 2)
    private BigDecimal monthly_fee;

    public classes() {
    }

    public classes(int class_id, int subject_id, int teacher_id,
                   int grade, String class_name, String day_of_week,
                   LocalTime start_time, LocalTime end_time,
                   BigDecimal monthly_fee) {

        this.class_id = class_id;
        this.subject_id = subject_id;
        this.teacher_id = teacher_id;
        this.grade = grade;
        this.class_name = class_name;
        this.day_of_week = day_of_week;
        this.start_time = start_time;
        this.end_time = end_time;
        this.monthly_fee = monthly_fee;
    }

    public int getClass_id() {
        return class_id;
    }

    public void setClass_id(int class_id) {
        this.class_id = class_id;
    }

    public int getSubject_id() {
        return subject_id;
    }

    public void setSubject_id(int subject_id) {
        this.subject_id = subject_id;
    }

    public int getTeacher_id() {
        return teacher_id;
    }

    public void setTeacher_id(int teacher_id) {
        this.teacher_id = teacher_id;
    }

    public int getGrade() {
        return grade;
    }

    public void setGrade(int grade) {
        this.grade = grade;
    }

    public String getClass_name() {
        return class_name;
    }

    public void setClass_name(String class_name) {
        this.class_name = class_name;
    }

    public String getDay_of_week() {
        return day_of_week;
    }

    public void setDay_of_week(String day_of_week) {
        this.day_of_week = day_of_week;
    }

    public LocalTime getStart_time() {
        return start_time;
    }

    public void setStart_time(LocalTime start_time) {
        this.start_time = start_time;
    }

    public LocalTime getEnd_time() {
        return end_time;
    }

    public void setEnd_time(LocalTime end_time) {
        this.end_time = end_time;
    }

    public BigDecimal getMonthly_fee() {
        return monthly_fee;
    }

    public void setMonthly_fee(BigDecimal monthly_fee) {
        this.monthly_fee = monthly_fee;
    }
}
