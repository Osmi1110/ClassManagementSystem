
package com.osmi1110.ClassManagementSystem.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.Id;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Column;

import java.time.LocalDate;
import java.math.BigDecimal;

@Entity
@Table(name = "payments")
public class payments {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int payment_id;

    private int student_id;

    private int class_id;

    private LocalDate payment_month;

    @Column(precision = 10, scale = 2)
    private BigDecimal amount_paid;

    private LocalDate payment_date;

    private String status;


    // No-argument constructor
    public payments() {
    }


    // Parameterized constructor
    public payments(int payment_id, int student_id, int class_id,
                    LocalDate payment_month, BigDecimal amount_paid,
                    LocalDate payment_date, String status) {

        this.payment_id = payment_id;
        this.student_id = student_id;
        this.class_id = class_id;
        this.payment_month = payment_month;
        this.amount_paid = amount_paid;
        this.payment_date = payment_date;
        this.status = status;
    }


    // Getters and Setters

    public int getPayment_id() {
        return payment_id;
    }

    public void setPayment_id(int payment_id) {
        this.payment_id = payment_id;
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

    public LocalDate getPayment_month() {
        return payment_month;
    }

    public void setPayment_month(LocalDate payment_month) {
        this.payment_month = payment_month;
    }

    public BigDecimal getAmount_paid() {
        return amount_paid;
    }

    public void setAmount_paid(BigDecimal amount_paid) {
        this.amount_paid = amount_paid;
    }

    public LocalDate getPayment_date() {
        return payment_date;
    }

    public void setPayment_date(LocalDate payment_date) {
        this.payment_date = payment_date;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
