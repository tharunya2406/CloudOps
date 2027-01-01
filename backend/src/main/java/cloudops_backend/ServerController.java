
package cloudops_backend;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;

@RestController
@RequestMapping("/api/servers")
@CrossOrigin(origins = "http://localhost:5173")
public class ServerController {

    private final ServerRepository serverRepository;

    public ServerController(ServerRepository serverRepository) {
        this.serverRepository = serverRepository;
    }

    // All authenticated users can view servers
    @GetMapping
    public List<Server> getAllServers() {
        return serverRepository.findAll();
    }

    // View one server
    @GetMapping("/{id}")
    public ResponseEntity<Server> getServerById(@PathVariable Long id) {
        return serverRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Only ADMIN can add servers
    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping
    public ResponseEntity<?> addServer(@RequestBody Server server) {

        if (server.getName() == null || server.getName().isBlank()
                || server.getIpAddress() == null || server.getIpAddress().isBlank()
                || server.getEnvironment() == null || server.getEnvironment().isBlank()) {

            return ResponseEntity.badRequest()
                    .body("Server name, IP address and environment are required.");
        }

        server.setName(server.getName().trim());
        server.setIpAddress(server.getIpAddress().trim());
        server.setEnvironment(server.getEnvironment().trim());

        // Prevent duplicate IP addresses
        if (serverRepository.existsByIpAddress(server.getIpAddress())) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body("A server with this IP address already exists.");
        }

        if (server.getStatus() == null || server.getStatus().isBlank()) {
            server.setStatus("Pending");
        }

        Server savedServer = serverRepository.save(server);

        return ResponseEntity.status(HttpStatus.CREATED).body(savedServer);
    }

    // Only ADMIN can update servers
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<?> updateServer(
            @PathVariable Long id,
            @RequestBody Server updatedServer) {

        return serverRepository.findById(id)
                .map(server -> {

                    if (updatedServer.getName() == null
                            || updatedServer.getName().isBlank()
                            || updatedServer.getIpAddress() == null
                            || updatedServer.getIpAddress().isBlank()
                            || updatedServer.getEnvironment() == null
                            || updatedServer.getEnvironment().isBlank()) {

                        return ResponseEntity.badRequest()
                                .body("Server name, IP address and environment are required.");
                    }

                    String newIp = updatedServer.getIpAddress().trim();

                    // Exclude the current server from duplicate checking
                    if (serverRepository.existsByIpAddressAndIdNot(
                            newIp, id)) {

                        return ResponseEntity.status(HttpStatus.CONFLICT)
                                .body("Another server already uses this IP address.");
                    }

                    server.setName(updatedServer.getName().trim());
                    server.setIpAddress(newIp);
                    server.setEnvironment(updatedServer.getEnvironment().trim());

                    if (updatedServer.getStatus() != null
                            && !updatedServer.getStatus().isBlank()) {
                        server.setStatus(updatedServer.getStatus());
                    }

                    return ResponseEntity.ok(serverRepository.save(server));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // Only ADMIN can delete servers
    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteServer(@PathVariable Long id) {

        if (!serverRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }

        serverRepository.deleteById(id);

        return ResponseEntity.noContent().build();
    }
}
