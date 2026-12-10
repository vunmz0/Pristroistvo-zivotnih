package ru.sibsiu.pet_adoption;

import jakarta.persistence.*;

@Entity
@Table(name = "pets")
public class Pet {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Integer id;

    @Column(name = "user_id", nullable = false)
    public Integer userId;

    public String name;
    public String species;
    public String gender;

    @Column(name = "age_group")
    public String ageGroup;

    @Column(name = "age_text")
    public String ageText;

    public String breed;
    public String city;

    @Column(name = "health_status")
    public String healthStatus;

    @Column(columnDefinition = "TEXT")
    public String description;

    @Column(name = "owner_phone")
    public String ownerPhone;

    @Column(name = "social_link")
    public String socialLink;

    @Column(name = "photo_url")
    public String photoUrl;

    public String status = "Ищет дом";

    @Transient
    public String owner;
}
