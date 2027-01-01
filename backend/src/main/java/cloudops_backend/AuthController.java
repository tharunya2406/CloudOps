
package cloudops_backend;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "http://localhost:5173")
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthController(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    // ENGINEER REGISTRATION
    @PostMapping("/register")
    public ResponseEntity<?> register(
            @Valid @RequestBody RegisterRequest request) {

        String email = request.email().trim().toLowerCase();

        if (userRepository.existsByEmail(email)) {
            return ResponseEntity
                    .status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "Email already registered"));
        }

        User user = new User();

        user.setName(request.name().trim());
        user.setEmail(email);

        // Hash the password using BCrypt
        user.setPassword(
                passwordEncoder.encode(request.password())
        );

        // Public registration creates ENGINEER accounts only
        user.setRole("ENGINEER");
        user.setEnabled(true);

        User savedUser = userRepository.save(user);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(new RegisterResponse(
                        savedUser.getId(),
                        savedUser.getName(),
                        savedUser.getEmail(),
                        savedUser.getRole(),
                        "Engineer registered successfully"
                ));
    }

    // USER LOGIN
    @PostMapping("/login")
    public ResponseEntity<?> login(
            @Valid @RequestBody LoginRequest request) {

        String email = request.email().trim().toLowerCase();

        // Find the user using email
        User user = userRepository.findByEmail(email)
                .orElse(null);

        // Reject invalid email or password
        if (user == null ||
                !passwordEncoder.matches(
                        request.password(),
                        user.getPassword())) {

            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of(
                            "message",
                            "Invalid email or password"
                    ));
        }

        // Reject disabled accounts
        if (!user.isEnabled()) {
            return ResponseEntity
                    .status(HttpStatus.FORBIDDEN)
                    .body(Map.of(
                            "message",
                            "Your account is disabled"
                    ));
        }

        // Generate JWT token
        String token = jwtService.generateToken(user);

        // Return token and safe user information
        return ResponseEntity.ok(
                new LoginResponse(
                        token,
                        "Bearer",
                        user.getId(),
                        user.getName(),
                        user.getEmail(),
                        user.getRole()
                )
        );
    }

    // REGISTRATION REQUEST
    public record RegisterRequest(

            @NotBlank(message = "Name is required")
            String name,

            @NotBlank(message = "Email is required")
            @Email(message = "Enter a valid email")
            String email,

            @NotBlank(message = "Password is required")
            @Size(min = 8, message = "Password must contain at least 8 characters")
            String password

    ) {}

    // LOGIN REQUEST
    public record LoginRequest(

            @NotBlank(message = "Email is required")
            @Email(message = "Enter a valid email")
            String email,

            @NotBlank(message = "Password is required")
            String password

    ) {}

    // REGISTRATION RESPONSE
    public record RegisterResponse(
            Long id,
            String name,
            String email,
            String role,
            String message
    ) {}

    // LOGIN RESPONSE
    public record LoginResponse(
            String token,
            String tokenType,
            Long id,
            String name,
            String email,
            String role
    ) {}
}
