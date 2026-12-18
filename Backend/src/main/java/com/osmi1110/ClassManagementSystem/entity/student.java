package com.osmi1110.ClassManagementSystem.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.GenerationType;;

@Entity
public class student{

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int student_id;
    private String student_name;
    private int age;
    private int grade;
    private String phone_no;
    

    public student() {
    }


    public student(int student_id, String student_name, int age, int grade, String phone_no) {
        this.student_id = student_id;
        this.student_name = student_name;
        this.age = age;
        this.grade = grade;
        this.phone_no = phone_no;
    }


    public int getStudent_id() {
        return student_id;
    }


    public void setStudent_id(int student_id) {
        this.student_id = student_id;
    }


    public String getStudent_name() {
        return student_name;
    }


    public void setStudent_name(String student_name) {
        this.student_name = student_name;
    }


    public int getAge() {
        return age;
    }


    public void setAge(int age) {
        this.age = age;
    }


    public int getGrade() {
        return grade;
    }


    public void setGrade(int grade) {
        this.grade = grade;
    }


    public String getPhone_no() {
        return phone_no;
    }


    public void setPhone_no(String phone_no) {
        this.phone_no = phone_no;
    }

    
}