package com.cie.hes.exception;

public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String resource, String id) {
        super(String.format("%s introuvable avec l'identifiant: %s", resource, id));
    }
}
