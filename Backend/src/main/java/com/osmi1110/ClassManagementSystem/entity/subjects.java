package com.osmi1110.ClassManagementSystem.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.GenerationType;

@Entity
public class subjects {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int subject_id;
    private String subject_name;

    
    
    public subjects() {
    }



    public subjects(int subject_id, String subject_name) {
        this.subject_id = subject_id;
        this.subject_name = subject_name;
    }



    public int getSubject_id() {
        return subject_id;
    }



    public void setSubject_id(int subject_id) {
        this.subject_id = subject_id;
    }



    public String getSubject_name() {
        return subject_name;
    }



    public void setSubject_name(String subject_name) {
        this.subject_name = subject_name;
    }

}