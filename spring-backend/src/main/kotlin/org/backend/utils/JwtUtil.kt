package org.backend.utils

import io.jsonwebtoken.Jwts
import java.util.*
import javax.crypto.SecretKey

object JwtUtil {
    private val key: SecretKey = Jwts.SIG.HS256.key().build()

    fun generateToken(username: String): String {

        return Jwts.builder()
            .subject(username)
            .issuedAt(Date())
            .expiration(Date(System.currentTimeMillis() + 864_000_00))
            .signWith(key)
            .compact()
    }

    fun validateToken(token: String): String? {

        return try {
            val claims = Jwts.parser().verifyWith(key).build().parseSignedClaims(token)
            claims.payload.subject
        } catch (e: Exception) {
            null
        }
    }

}