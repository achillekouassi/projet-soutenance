package com.cie.hes.config;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

@Configuration
public class KafkaConfig {

    @Value("${kafka.topics.meter-readings}")
    private String meterReadingsTopic;

    @Value("${kafka.topics.transformer-load}")
    private String transformerLoadTopic;

    @Value("${kafka.topics.alerts}")
    private String alertsTopic;

    @Value("${kafka.topics.network-stream}")
    private String networkStreamTopic;

    @Value("${kafka.topics.events}")
    private String eventsTopic;

    @Value("${kafka.topics.transformer-registration}")  // ← AJOUTER CETTE LIGNE
    private String transformerRegistrationTopic;

    @Bean
    public NewTopic meterReadingsTopic() {
        return TopicBuilder.name(meterReadingsTopic).partitions(3).replicas(1).build();
    }

    @Bean
    public NewTopic transformerLoadTopic() {
        return TopicBuilder.name(transformerLoadTopic).partitions(3).replicas(1).build();
    }

    @Bean
    public NewTopic alertsTopic() {
        return TopicBuilder.name(alertsTopic).partitions(1).replicas(1).build();
    }

    @Bean
    public NewTopic networkStreamTopic() {
        return TopicBuilder.name(networkStreamTopic).partitions(1).replicas(1).build();
    }

    @Bean
    public NewTopic eventsTopic() {
        return TopicBuilder.name(eventsTopic).partitions(1).replicas(1).build();
    }

    @Bean
    public NewTopic transformerRegistrationTopic() {  // ← AJOUTER CE BEAN
        return TopicBuilder.name(transformerRegistrationTopic)
                .partitions(1)
                .replicas(1)
                .build();
    }
}