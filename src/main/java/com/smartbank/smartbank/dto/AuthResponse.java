
package com.smartbank.smartbank.dto;

public record AuthResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        String role,
        String message
) {
}
