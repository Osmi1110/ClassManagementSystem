
package com.osmi1110.ClassManagementSystem.controller;

import java.util.List;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.osmi1110.ClassManagementSystem.entity.payments;
import com.osmi1110.ClassManagementSystem.repository.paymentsRepository;

@RestController
public class paymentsController {

    private final paymentsRepository paymentsRepository;

    public paymentsController(paymentsRepository paymentsRepository) {
        this.paymentsRepository = paymentsRepository;
    }

    // Add Payment
    @PostMapping("/payments")
    public payments addPayment(@RequestBody payments payments) {
        return paymentsRepository.save(payments);
    }

    // View All Payments
    @GetMapping("/payments")
    public List<payments> showPayments() {
        return paymentsRepository.findAll();
    }

    // Update Payment
    @PutMapping("/payments/{id}")
    public payments updatePayment(@PathVariable int id,
                                  @RequestBody payments payments) {

        payments existingPayment = paymentsRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Payment not found"));

        existingPayment.setStudent_id(payments.getStudent_id());
        existingPayment.setClass_id(payments.getClass_id());
        existingPayment.setPayment_month(payments.getPayment_month());
        existingPayment.setAmount_paid(payments.getAmount_paid());
        existingPayment.setPayment_date(payments.getPayment_date());
        existingPayment.setStatus(payments.getStatus());

        return paymentsRepository.save(existingPayment);
    }

    // Delete Payment
    @DeleteMapping("/payments/{id}")
    public String deletePayment(@PathVariable int id) {

        paymentsRepository.deleteById(id);

        return "Payment deleted successfully";
    }
}
