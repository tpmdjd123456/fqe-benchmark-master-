package org.backend.controller

import org.backend.services.UserService
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController


@RestController
@RequestMapping("/auth")            //http://localhost:8080/auth
class AuthController(private val userService: UserService) {

    @PostMapping("/register")     //http://localhost:8080/auth/register
    fun register(@RequestBody request: RegisterRequest): ResponseEntity<String> {
        return try {
            userService.register(request.username, request.password)
            ResponseEntity.ok("User registered successfully")
        } catch (e: IllegalArgumentException) {
            ResponseEntity.badRequest().body(e.message)
        }
    }

    @PostMapping("/login")
    fun login(@RequestBody request: LoginRequest): ResponseEntity<String> {
        val token = userService.login(request.username, request.password)
            ?: return ResponseEntity.status(401).body("Invalid credentials")
        return ResponseEntity.ok(token)
    }

}

data class LoginRequest(val username: String, val password: String)
data class RegisterRequest(val username: String, val password: String)