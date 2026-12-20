package com.osmi1110.ClassManagementSystem.entity;


import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.GenerationType;;

@Entity
public class teacher {
@Id
@GeneratedValue(strategy = GenerationType.IDENTITY)

private int teacher_id;
private String teacher_name;
@jakarta.persistence.Column(name = "phone_no")
private String phone_on;

public teacher() {
}

public teacher(int teacher_id, String teacher_name, String phone_on) {
    this.teacher_id = teacher_id;
    this.teacher_name = teacher_name;
    this.phone_on = phone_on;
}

public int getTeacher_id() {
    return teacher_id;
}

public void setTeacher_id(int teacher_id) {
    this.teacher_id = teacher_id;
}

public String getTeacher_name() {
    return teacher_name;
}

public void setTeacher_name(String teacher_name) {
    this.teacher_name = teacher_name;
}

public String getPhone_on() {
    return phone_on;
}

public void setPhone_on(String phone_on) {
    this.phone_on = phone_on;
}

}