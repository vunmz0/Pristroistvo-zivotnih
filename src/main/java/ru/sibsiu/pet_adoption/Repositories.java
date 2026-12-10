package ru.sibsiu.pet_adoption;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;

interface UserRepo extends JpaRepository<User, Integer> {
    Optional<User> findByEmail(String email);
}

interface PetRepo extends JpaRepository<Pet, Integer> {}

interface FavoriteRepo extends JpaRepository<Favorite, Integer> {
    List<Favorite> findByUserId(Integer userId);
    Optional<Favorite> findByUserIdAndPetId(Integer userId, Integer petId);
}
