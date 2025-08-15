package org.backend.services

import org.backend.repository.User
import org.backend.repository.UserRepository
import org.backend.utils.JwtUtil
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder
import org.springframework.stereotype.Service

@Service
class UserService(private val userRepository: UserRepository) {
    private val passwordEncoder = BCryptPasswordEncoder()

    fun register(username: String, password: String): User {
        if (userRepository.findByUsername(username) != null) {
            throw IllegalArgumentException("Username already exists")
        }
        val encryptedPassword = passwordEncoder.encode(password)
        return userRepository.save(User(username = username, password = encryptedPassword))
    }

    fun login(username: String, password: String): String? {
        val user = userRepository.findByUsername(username) ?: return null
        return if (passwordEncoder.matches(password, user.password)) {
            JwtUtil.generateToken(username)
        } else {
            null
        }
    }
}