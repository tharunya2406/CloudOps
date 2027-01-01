
package cloudops_backend;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ServerRepository extends JpaRepository<Server, Long> {

    // Check whether an IP address already exists
    boolean existsByIpAddress(String ipAddress);

    // Check whether another server has this IP address
    boolean existsByIpAddressAndIdNot(String ipAddress, Long id);
}
