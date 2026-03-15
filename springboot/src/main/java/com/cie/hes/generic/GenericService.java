package com.cie.hes.generic;

import org.springframework.data.domain.Pageable;

import java.util.List;

public interface GenericService<RESPONSE, REQUEST, ID> {

    RESPONSE findById(ID id);

    PageResponse<RESPONSE> findAll(Pageable pageable);

    List<RESPONSE> findAll();

    RESPONSE save(REQUEST request);

    RESPONSE update(ID id, REQUEST request);

    void delete(ID id);
}
