package com.osmi1110.ClassManagementSystem.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.GenerationType;
import java.time.LocalTime;

@Entity
public class classes{
   
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    
    private int class_id;
    private String class_name;
    private String day_of_week;
    private LocalTime start_time;
    private LocalTime end_time;

    public classes() {
    }

    public classes(int class_id, String class_name, String day_of_week, LocalTime start_time, LocalTime end_time) {
        this.class_id = class_id;
        this.class_name = class_name;
        this.day_of_week = day_of_week;
        this.start_time = start_time;
        this.end_time = end_time;
    }

    public int getClass_id() {
        return class_id;
    }

    public void setClass_id(int class_id) {
        this.class_id = class_id;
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
    

}