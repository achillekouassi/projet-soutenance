package com.cie.hes.mapper;

import com.cie.hes.dto.request.RegisterRequest;
import com.cie.hes.dto.response.UserResponse;
import com.cie.hes.entity.User;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-03-10T12:07:05+0100",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 21.0.9 (Amazon.com Inc.)"
)
@Component
public class UserMapperImpl implements UserMapper {

    @Override
    public UserResponse toResponse(User user) {
        if ( user == null ) {
            return null;
        }

        UserResponse.UserResponseBuilder userResponse = UserResponse.builder();

        userResponse.id( user.getId() );
        userResponse.username( user.getUsername() );
        userResponse.email( user.getEmail() );
        userResponse.firstName( user.getFirstName() );
        userResponse.lastName( user.getLastName() );
        userResponse.phoneNumber( user.getPhoneNumber() );
        userResponse.matricule( user.getMatricule() );
        userResponse.role( user.getRole() );
        userResponse.active( user.isActive() );
        userResponse.lastLogin( user.getLastLogin() );
        userResponse.createdAt( user.getCreatedAt() );
        userResponse.createdBy( user.getCreatedBy() );

        return userResponse.build();
    }

    @Override
    public User toEntity(RegisterRequest request) {
        if ( request == null ) {
            return null;
        }

        User.UserBuilder user = User.builder();

        user.username( request.getUsername() );
        user.email( request.getEmail() );
        user.role( request.getRole() );
        user.firstName( request.getFirstName() );
        user.lastName( request.getLastName() );
        user.phoneNumber( request.getPhoneNumber() );
        user.matricule( request.getMatricule() );

        return user.build();
    }

    @Override
    public User updateEntity(RegisterRequest request, User user) {
        if ( request == null ) {
            return user;
        }

        user.setUsername( request.getUsername() );
        user.setEmail( request.getEmail() );
        user.setRole( request.getRole() );
        user.setFirstName( request.getFirstName() );
        user.setLastName( request.getLastName() );
        user.setPhoneNumber( request.getPhoneNumber() );
        user.setMatricule( request.getMatricule() );

        return user;
    }
}
