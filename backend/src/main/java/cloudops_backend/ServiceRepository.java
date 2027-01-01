
package cloudops_backend;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ServiceRepository extends JpaRepository<Service, Long> {

    boolean existsByEndpoint(String endpoint);

    boolean existsByEndpointAndIdNot(String endpoint, Long id);
}
