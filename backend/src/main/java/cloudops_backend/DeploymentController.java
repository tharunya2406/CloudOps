
package cloudops_backend;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/deployments")
@CrossOrigin(origins = "http://localhost:5173")
public class DeploymentController {

    private final DeploymentRepository deploymentRepository;

    public DeploymentController(
            DeploymentRepository deploymentRepository) {
        this.deploymentRepository = deploymentRepository;
    }

    // Admin and Engineer can view all deployments.
    @PreAuthorize("hasAnyRole('ADMIN', 'ENGINEER')")
    @GetMapping
    public List<Deployment> getAllDeployments() {
        return deploymentRepository.findAll();
    }

    // Admin and Engineer can view one deployment.
    @PreAuthorize("hasAnyRole('ADMIN', 'ENGINEER')")
    @GetMapping("/{id}")
    public ResponseEntity<Deployment> getDeploymentById(
            @PathVariable Long id) {

        return deploymentRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Only Admin can create deployments.
    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping
    public Deployment addDeployment(
            @RequestBody Deployment deployment,
            @AuthenticationPrincipal User user) {

        deployment.setId(null);

        deployment.setDeveloper(user.getEmail());

        if (deployment.getDate() == null ||
                deployment.getDate().isBlank()) {
            deployment.setDate(LocalDateTime.now().toString());
        }

        return deploymentRepository.save(deployment);
    }

    // Only Admin can update deployments.
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<Deployment> updateDeployment(
            @PathVariable Long id,
            @RequestBody Deployment updatedDeployment) {

        return deploymentRepository.findById(id)
                .map(existing -> {

                    existing.setVersion(updatedDeployment.getVersion());
                    existing.setApplication(updatedDeployment.getApplication());
                    existing.setEnvironment(updatedDeployment.getEnvironment());
                    existing.setStatus(updatedDeployment.getStatus());
                    existing.setDuration(updatedDeployment.getDuration());
                    existing.setImage(updatedDeployment.getImage());
                    existing.setBuildNumber(updatedDeployment.getBuildNumber());
                    existing.setBuildUrl(updatedDeployment.getBuildUrl());

                    Deployment saved =
                            deploymentRepository.save(existing);

                    return ResponseEntity.ok(saved);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // Only Admin can delete deployments.
    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDeployment(
            @PathVariable Long id) {

        if (!deploymentRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }

        deploymentRepository.deleteById(id);

        return ResponseEntity.noContent().build();
    }
}
