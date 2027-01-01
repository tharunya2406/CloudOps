
package cloudops_backend;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/incidents")
@CrossOrigin(origins = "http://localhost:5173")
public class IncidentController {

    private final IncidentRepository incidentRepository;

    public IncidentController(IncidentRepository incidentRepository) {
        this.incidentRepository = incidentRepository;
    }

    private boolean isAdmin(User user) {
        return user.getRole() != null &&
                user.getRole().toUpperCase().replace("ROLE_", "").equals("ADMIN");
    }

    // Admin can view all incidents.
    // Engineer can view only their assigned incidents.
    @PreAuthorize("hasAnyRole('ADMIN', 'ENGINEER')")
    @GetMapping
    public List<Incident> getAllIncidents(
            @AuthenticationPrincipal User user) {

        List<Incident> incidents = incidentRepository.findAll();

        if (isAdmin(user)) {
            return incidents;
        }

        return incidents.stream()
                .filter(incident ->
                        user.getEmail().equalsIgnoreCase(
                                incident.getAssignedToEmail() == null
                                        ? ""
                                        : incident.getAssignedToEmail()))
                .toList();
    }

    // Admin can view any incident.
    // Engineer can view only their assigned incident.
    @PreAuthorize("hasAnyRole('ADMIN', 'ENGINEER')")
    @GetMapping("/{id}")
    public ResponseEntity<Incident> getIncidentById(
            @PathVariable String id,
            @AuthenticationPrincipal User user) {

        return incidentRepository.findById(id)
                .filter(incident ->
                        isAdmin(user) ||
                        (incident.getAssignedToEmail() != null &&
                         user.getEmail().equalsIgnoreCase(
                                 incident.getAssignedToEmail())))
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Only Admin can create incidents.
    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping
    public Incident addIncident(@RequestBody Incident incident) {

        if (incident.getId() == null || incident.getId().isBlank()) {
            incident.setId("INC-" + System.currentTimeMillis());
        }

        if (incident.getCreatedAt() == null ||
                incident.getCreatedAt().isBlank()) {
            incident.setCreatedAt(LocalDate.now().toString());
        }

        return incidentRepository.save(incident);
    }

    // Only Admin can edit incident details and assignments.
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<Incident> updateIncident(
            @PathVariable String id,
            @RequestBody Incident updatedIncident) {

        return incidentRepository.findById(id).map(existingIncident -> {

            existingIncident.setTitle(updatedIncident.getTitle());
            existingIncident.setDescription(updatedIncident.getDescription());
            existingIncident.setService(updatedIncident.getService());
            existingIncident.setPriority(updatedIncident.getPriority());
            existingIncident.setStatus(updatedIncident.getStatus());
            existingIncident.setAssignedTo(updatedIncident.getAssignedTo());
            existingIncident.setAssignedToEmail(
                    updatedIncident.getAssignedToEmail());

            Incident savedIncident =
                    incidentRepository.save(existingIncident);

            return ResponseEntity.ok(savedIncident);

        }).orElse(ResponseEntity.notFound().build());
    }

    // Only the assigned Engineer can update their work status and notes.
    @PreAuthorize("hasRole('ENGINEER')")
    @PatchMapping("/{id}/work")
    public ResponseEntity<?> updateEngineerWork(
            @PathVariable String id,
            @RequestBody Map<String, String> request,
            @AuthenticationPrincipal User user) {

        var optionalIncident = incidentRepository.findById(id);

        if (optionalIncident.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Incident incident = optionalIncident.get();

        // Verify that this incident belongs to the logged-in engineer.
        if (incident.getAssignedToEmail() == null ||
                !user.getEmail().equalsIgnoreCase(
                        incident.getAssignedToEmail())) {

            return ResponseEntity.status(403)
                    .body("You are not assigned to this incident.");
        }

        String newStatus = request.get("status");
        String note = request.get("note");

        // Engineers can only move an incident to these statuses.
        if (newStatus == null ||
                !(newStatus.equalsIgnoreCase("Investigating") ||
                  newStatus.equalsIgnoreCase("Resolved"))) {

            return ResponseEntity.badRequest()
                    .body("Allowed statuses: Investigating or Resolved.");
        }

        incident.setStatus(
                newStatus.equalsIgnoreCase("Resolved")
                        ? "Resolved"
                        : "Investigating"
        );

        // Append the new note without deleting previous notes.
        if (note != null && !note.isBlank()) {

            String existingNotes = incident.getWorkNotes();

            String newEntry =
                    "[" + LocalDateTime.now() + "] " +
                    user.getEmail() + ": " + note.trim();

            if (existingNotes == null || existingNotes.isBlank()) {
                incident.setWorkNotes(newEntry);
            } else {
                incident.setWorkNotes(
                        existingNotes + "\n" + newEntry
                );
            }
        }

        Incident savedIncident = incidentRepository.save(incident);

        return ResponseEntity.ok(savedIncident);
    }

    // Only Admin can delete incidents.
    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteIncident(@PathVariable String id) {

        if (!incidentRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }

        incidentRepository.deleteById(id);

        return ResponseEntity.noContent().build();
    }
}
