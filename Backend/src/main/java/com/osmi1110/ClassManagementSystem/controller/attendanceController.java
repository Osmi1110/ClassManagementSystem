
package com.osmi1110.ClassManagementSystem.controller;

import java.util.List;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.osmi1110.ClassManagementSystem.entity.attendance;
import com.osmi1110.ClassManagementSystem.repository.attendanceRepository;

@RestController
public class attendanceController {

    private final attendanceRepository attendanceRepository;

    public attendanceController(attendanceRepository attendanceRepository) {
        this.attendanceRepository = attendanceRepository;
    }

    // Add Attendance
    @PostMapping("/attendance")
    public attendance addAttendance(@RequestBody attendance attendance) {
        return attendanceRepository.save(attendance);
    }

    // View All Attendance
    @GetMapping("/attendance")
    public List<attendance> showAttendance() {
        return attendanceRepository.findAll();
    }

    // Update Attendance
    @PutMapping("/attendance/{id}")
    public attendance updateAttendance(@PathVariable int id,
                                       @RequestBody attendance attendance) {

        attendance existingAttendance = attendanceRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Attendance not found"));

        existingAttendance.setStudent_id(attendance.getStudent_id());
        existingAttendance.setClass_id(attendance.getClass_id());
        existingAttendance.setAttendance_date(attendance.getAttendance_date());
        existingAttendance.setStatus(attendance.getStatus());

        return attendanceRepository.save(existingAttendance);
    }

    // Delete Attendance
    @DeleteMapping("/attendance/{id}")
    public String deleteAttendance(@PathVariable int id) {

        attendanceRepository.deleteById(id);

        return "Attendance deleted successfully";
    }
}
