package com.osmi1110.ClassManagementSystem.entity;

import jakarta.persistence.Id;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;;

@Entity
public class admin {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int admin_id;
    private String username;
    private String password;

public admin(){

}

public admin(int admin_id, String username, String password) {
    this.admin_id = admin_id;
    this.username = username;
    this.password = password;
}

public int getAdmin_id() {
    return admin_id;
}

public void setAdmin_id(int admin_id) {
    this.admin_id = admin_id;
}

public String getUsername() {
    return username;
}

public void setUsername(String username) {
    this.username = username;
}

public String getPassword() {
    return password;
}

public void setPassword(String password) {
    this.password = password;
}


}
