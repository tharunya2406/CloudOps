
package cloudops_backend;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import java.util.List;

@RestController
@RequestMapping("/api/services")
@CrossOrigin(origins = "http://localhost:5173")
public class ServiceController {

    private final ServiceRepository serviceRepository;

    public ServiceController(ServiceRepository serviceRepository) {
        this.serviceRepository = serviceRepository;
    }

    // Get all services
    @GetMapping
    public List<Service> getAllServices() {
        return serviceRepository.findAll();
    }

    // Get service by ID
    @GetMapping("/{id}")
    public ResponseEntity<Service> getServiceById(
            @PathVariable Long id) {

        return serviceRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Add new service
    @PostMapping
    public ResponseEntity<?> addService(
            @RequestBody Service service) {

        if (service.getName() == null ||
                service.getName().trim().isEmpty() ||
                service.getEndpoint() == null ||
                service.getEndpoint().trim().isEmpty()) {

            return ResponseEntity.badRequest()
                    .body("Service name and endpoint are required.");
        }

        String endpoint = service.getEndpoint().trim();

        if (serviceRepository.existsByEndpoint(endpoint)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body("A service with this endpoint already exists.");
        }

        service.setName(service.getName().trim());
        service.setEndpoint(endpoint);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(serviceRepository.save(service));
    }

    // Update service
    @PutMapping("/{id}")
    public ResponseEntity<?> updateService(
            @PathVariable Long id,
            @RequestBody Service updatedService) {

        return serviceRepository.findById(id)
                .map(service -> {

                    if (updatedService.getName() == null ||
                            updatedService.getName().trim().isEmpty() ||
                            updatedService.getEndpoint() == null ||
                            updatedService.getEndpoint().trim().isEmpty()) {

                        return ResponseEntity.badRequest()
                                .body("Service name and endpoint are required.");
                    }

                    String newEndpoint =
                            updatedService.getEndpoint().trim();

                    if (serviceRepository.existsByEndpointAndIdNot(
                            newEndpoint, id)) {

                        return ResponseEntity.status(HttpStatus.CONFLICT)
                                .body("Another service already uses this endpoint.");
                    }

                    service.setName(updatedService.getName().trim());
                    service.setEndpoint(newEndpoint);
                    service.setEnvironment(updatedService.getEnvironment());
                    service.setStatus(updatedService.getStatus());
                    service.setResponseTime(updatedService.getResponseTime());
                    service.setUptime(updatedService.getUptime());
                    service.setLastChecked(updatedService.getLastChecked());

                    return ResponseEntity.ok(
                            serviceRepository.save(service)
                    );
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // Delete service
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteService(
            @PathVariable Long id) {

        if (!serviceRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }

        serviceRepository.deleteById(id);

        return ResponseEntity.noContent().build();
    }
}
