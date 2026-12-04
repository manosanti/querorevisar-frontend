package br.com.querorevisar.api.alerts

import io.swagger.v3.oas.annotations.Hidden
import org.springframework.http.ResponseEntity
import org.springframework.jdbc.core.simple.JdbcClient
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

/** Turns the alert e-mails off and on from the link they carry. No login: the token identifies the profile. */
@Hidden
@RestController
class EmailAlertsController(private val jdbc: JdbcClient) {
    /** Mail clients call it too (List-Unsubscribe one-click, RFC 8058). A GET would be triggered by link scanners. */
    @PostMapping("/email-alerts/{token}")
    fun set(@PathVariable token: UUID, @RequestParam on: Boolean): ResponseEntity<Void> {
        val found = jdbc.sql("update profiles set email_alerts = :on where unsubscribe_token = :t")
            .param("on", on).param("t", token).update() == 1
        return if (found) ResponseEntity.noContent().build() else ResponseEntity.notFound().build()
    }
}
