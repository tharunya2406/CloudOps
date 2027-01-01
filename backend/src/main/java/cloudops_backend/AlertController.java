
package cloudops_backend;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;

@RestController
@RequestMapping("/api/alerts")
@CrossOrigin(origins = "http://localhost:5173")
public class AlertController {

    private final AlertRepository alertRepository;

    public AlertController(AlertRepository alertRepository) {
        this.alertRepository = alertRepository;
    }

    // Get all alerts - Admin and Engineer
    @PreAuthorize("hasAnyRole('ADMIN', 'ENGINEER')")
    @GetMapping
    public List<Alert> getAllAlerts() {
        return alertRepository.findAll();
    }

    // Get one alert by ID - Admin and Engineer
    @PreAuthorize("hasAnyRole('ADMIN', 'ENGINEER')")
    @GetMapping("/{id}")
    public ResponseEntity<Alert> getAlertById(@PathVariable Long id) {
        return alertRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Add a new alert - Admin only
    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping
    public Alert addAlert(@RequestBody Alert alert) {
        return alertRepository.save(alert);
    }

    // Update an existing alert - Admin only
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<Alert> updateAlert(
            @PathVariable Long id,
            @RequestBody Alert updatedAlert) {

        return alertRepository.findById(id).map(existingAlert -> {

            existingAlert.setName(updatedAlert.getName());
            existingAlert.setDescription(updatedAlert.getDescription());
            existingAlert.setSource(updatedAlert.getSource());
            existingAlert.setServer(updatedAlert.getServer());
            existingAlert.setService(updatedAlert.getService());
            existingAlert.setMetric(updatedAlert.getMetric());
            existingAlert.setMetricValue(updatedAlert.getMetricValue());
            existingAlert.setThreshold(updatedAlert.getThreshold());
            existingAlert.setUnit(updatedAlert.getUnit());
            existingAlert.setSeverity(updatedAlert.getSeverity());
            existingAlert.setStatus(updatedAlert.getStatus());
            existingAlert.setTriggeredAt(updatedAlert.getTriggeredAt());
            existingAlert.setAcknowledgedBy(updatedAlert.getAcknowledgedBy());
            existingAlert.setIncidentCreated(updatedAlert.isIncidentCreated());

            Alert savedAlert = alertRepository.save(existingAlert);

            return ResponseEntity.ok(savedAlert);

        }).orElse(ResponseEntity.notFound().build());
    }

    // Delete an alert - Admin only
    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAlert(@PathVariable Long id) {

        if (!alertRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }

        alertRepository.deleteById(id);

        return ResponseEntity.noContent().build();
    }
}
