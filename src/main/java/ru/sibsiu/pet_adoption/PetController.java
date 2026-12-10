package ru.sibsiu.pet_adoption;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.nio.file.*;
import java.util.*;

@RestController
@RequestMapping("/api")
public class PetController {

    @Autowired private UserRepo userRepo;
    @Autowired private PetRepo petRepo;
    @Autowired private FavoriteRepo favRepo;

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Map<String, String> body) {
        if (userRepo.findByEmail(body.get("email")).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Пользователь с таким Email уже существует"));
        }
        User u = new User();
        u.fullName = body.get("name");
        u.email = body.get("email");
        u.passwordHash = body.get("password");
        userRepo.save(u);
        return ResponseEntity.ok(Map.of("id", u.id, "full_name", u.fullName, "email", u.email, "role", u.role));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        Optional<User> opt = userRepo.findByEmail(body.get("email"));
        if (opt.isEmpty() || !opt.get().passwordHash.equals(body.get("password"))) {
            return ResponseEntity.badRequest().body(Map.of("error", "Неверный Email или пароль"));
        }
        User u = opt.get();
        return ResponseEntity.ok(Map.of("id", u.id, "full_name", u.fullName, "email", u.email, "role", u.role));
    }

    @GetMapping("/pets")
    public List<Pet> getPets() {
        List<Pet> list = petRepo.findAll();
        for (Pet p : list) {
            userRepo.findById(p.userId).ifPresent(u -> p.owner = u.fullName);
        }
        Collections.reverse(list);
        return list;
    }

    @PostMapping("/pets")
    public Map<String, String> addPet(
            @RequestParam Integer user_id, @RequestParam String name, @RequestParam String type,
            @RequestParam String gender, @RequestParam String ageGroup, @RequestParam String ageText,
            @RequestParam String breed, @RequestParam String city, @RequestParam String health,
            @RequestParam String desc, @RequestParam String phone, @RequestParam String social,
            @RequestParam(required = false) MultipartFile photo) throws Exception {

        String photoUrl = "https://unsplash.com";
        if (photo != null && !photo.isEmpty()) {
            Path uploadDir = Paths.get("src/main/resources/static/uploads");
            Files.createDirectories(uploadDir);
            String fileName = System.currentTimeMillis() + "_" + photo.getOriginalFilename();
            Files.write(uploadDir.resolve(fileName), photo.getBytes());
            photoUrl = "/uploads/" + fileName;
        }

        Pet p = new Pet();
        p.userId = user_id; p.name = name; p.species = type; p.gender = gender;
        p.ageGroup = ageGroup; p.ageText = ageText; p.breed = breed; p.city = city;
        p.healthStatus = health; p.description = desc; p.ownerPhone = phone;
        p.socialLink = social; p.photoUrl = photoUrl;
        petRepo.save(p);
        return Map.of("status", "ok");
    }

    @PostMapping("/pets/{id}/status")
    public void toggleStatus(@PathVariable Integer id) {
        petRepo.findById(id).ifPresent(p -> {
            p.status = "Ищет дом".equals(p.status) ? "Пристроен" : "Ищет дом";
            petRepo.save(p);
        });
    }

    @DeleteMapping("/pets/{id}")
    public void deletePet(@PathVariable Integer id) {
        petRepo.deleteById(id);
    }

    @GetMapping("/favorites/{userId}")
    public List<Integer> getFavorites(@PathVariable Integer userId) {
        return favRepo.findByUserId(userId).stream().map(f -> f.petId).toList();
    }

    @PostMapping("/favorites/toggle")
    public List<Integer> toggleFavorite(@RequestBody Map<String, Integer> body) {
        Integer userId = body.get("userId");
        Integer petId = body.get("petId");
        Optional<Favorite> existing = favRepo.findByUserIdAndPetId(userId, petId);
        if (existing.isPresent()) {
            favRepo.delete(existing.get());
        } else {
            Favorite f = new Favorite();
            f.userId = userId;
            f.petId = petId;
            favRepo.save(f);
        }
        return getFavorites(userId);
    }
}
