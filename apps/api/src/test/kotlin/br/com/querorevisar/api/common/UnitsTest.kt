package br.com.querorevisar.api.common

import br.com.querorevisar.api.billing.QrPng
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.slf4j.LoggerFactory
import org.springframework.boot.SpringApplication
import org.springframework.core.env.StandardEnvironment
import org.springframework.core.env.SystemEnvironmentPropertySource
import org.springframework.mock.env.MockEnvironment
import java.util.Base64

class UnitsTest {
    @Test
    fun `DATABASE_URL becomes JDBC settings`() {
        val local = ApiEnvironmentPostProcessor.toJdbc("postgresql://postgres:postgres@127.0.0.1:54322/postgres")!!
        assertEquals("jdbc:postgresql://127.0.0.1:54322/postgres", local.url)
        assertEquals("postgres", local.user)
        assertEquals("postgres", local.password)
        val pooler = ApiEnvironmentPostProcessor.toJdbc("postgres://postgres.abc:p%40ss@aws-0-sa-east-1.pooler.supabase.com:6543/postgres?sslmode=require")!!
        assertEquals("jdbc:postgresql://aws-0-sa-east-1.pooler.supabase.com:6543/postgres?sslmode=require&prepareThreshold=0", pooler.url)
        assertEquals("p@ss", pooler.password)
        assertEquals("jdbc:postgresql://x/y", ApiEnvironmentPostProcessor.toJdbc("jdbc:postgresql://x/y")!!.url)
        assertNull(ApiEnvironmentPostProcessor.toJdbc("<SEM_TOKEN>"))
    }

    @Test
    fun `placeholders are not secrets`() {
        assertFalse(Secrets.isSet("<SEM_TOKEN>"))
        assertFalse(Secrets.isSet("mailto:<PREENCHER>"))
        assertFalse(Secrets.isSet(""))
        assertTrue(Secrets.isSet("TEST-123"))
    }

    @Test
    fun `a placeholder SENTRY_DSN in the environment leaves Sentry off`() {
        val env = StandardEnvironment()
        env.setActiveProfiles("dev")
        env.propertySources.replace(
            StandardEnvironment.SYSTEM_ENVIRONMENT_PROPERTY_SOURCE_NAME,
            SystemEnvironmentPropertySource(
                StandardEnvironment.SYSTEM_ENVIRONMENT_PROPERTY_SOURCE_NAME,
                mapOf("SENTRY_DSN" to "<SEM_TOKEN>"),
            ),
        )
        ApiEnvironmentPostProcessor().postProcessEnvironment(env, SpringApplication())
        assertEquals("", env.getProperty("sentry.dsn"))
    }

    @Test
    fun `alert e-mails carry the unsubscribe headers and other e-mails do not`() {
        val service = br.com.querorevisar.api.mail.MailService(AppProperties(), java.time.Clock.systemUTC())
        val token = java.util.UUID.randomUUID()
        val alert = br.com.querorevisar.api.mail.MailTemplates.dueAlert("a@b.c", "Onix", listOf(br.com.querorevisar.api.mail.AlertLine("Óleo", "Vencido", "Passou 1.000 km", true)), "https://app", "https://api", token)
        assertEquals(
            mapOf("List-Unsubscribe" to "<https://api/email-alerts/$token?on=false>", "List-Unsubscribe-Post" to "List-Unsubscribe=One-Click"),
            service.payload(alert)["headers"],
        )
        val premium = br.com.querorevisar.api.mail.MailTemplates.premiumActivated("a@b.c", null, 0, "https://app")
        assertNull(service.payload(premium)["headers"])
        assertFalse(premium.html.contains("crédito"), "no credits while lookups are off")
    }

    @Test
    fun `AUTH_MODE=dev only with the local profile`() {
        val env = MockEnvironment().withProperty("app.auth.mode", "dev")
        env.setActiveProfiles("dev")
        assertThrows(IllegalStateException::class.java) { StartupGuard.check(env) }
        env.setActiveProfiles("local")
        StartupGuard.check(env)
        val none = MockEnvironment()
        assertThrows(IllegalStateException::class.java) { StartupGuard.check(none) }
    }

    private fun prodEnv(vararg overrides: Pair<String, String?>): MockEnvironment {
        val base = mapOf(
            "app.push.mode" to "live",
            "app.email.mode" to "live",
            "app.payments.access-token" to "APP_USR-real",
            "app.payments.webhook-secret" to "whsec",
            "DATABASE_DIRECT_URL" to "postgresql://u:p@h:5432/postgres",
            "app.internal.audience" to "https://qr-api.run.app",
            "app.internal.service-account" to "qr-scheduler@p.iam.gserviceaccount.com",
            "app.internal.token" to "<SEM_TOKEN>",
            "app.app-url" to "https://app.querorevisar.com.br",
            "app.api-url" to "https://qr-api.run.app",
            "app.web-origins" to "https://app.querorevisar.com.br",
        ) + overrides.toMap()
        val env = MockEnvironment()
        base.forEach { (k, v) -> if (v != null) env.setProperty(k, v) }
        env.setActiveProfiles("prod")
        return env
    }

    @Test
    fun `prod starts with a complete configuration`() {
        StartupGuard.check(prodEnv())
    }

    @Test
    fun `prod refuses to start and lists everything that is missing`() {
        val env = MockEnvironment()
        env.setActiveProfiles("prod")
        val ex = assertThrows(IllegalStateException::class.java) { StartupGuard.check(env) }
        val msg = ex.message!!
        listOf(
            "PUSH_MODE", "EMAIL_MODE", "MP_ACCESS_TOKEN", "MP_WEBHOOK_SECRET", "DATABASE_DIRECT_URL",
            "INTERNAL_JOBS_AUDIENCE", "INTERNAL_JOBS_SERVICE_ACCOUNT", "APP_URL", "API_URL", "WEB_ORIGINS",
        ).forEach { assertTrue(msg.contains(it), "missing $it in: $msg") }
    }

    @Test
    fun `prod rejects each incomplete setting`() {
        val cases = mapOf(
            "PUSH_MODE" to prodEnv("app.push.mode" to "log"),
            "EMAIL_MODE" to prodEnv("app.email.mode" to "log"),
            "MP_ACCESS_TOKEN" to prodEnv("app.payments.access-token" to "<SEM_TOKEN>"),
            "MP_WEBHOOK_SECRET" to prodEnv("app.payments.webhook-secret" to ""),
            "DATABASE_DIRECT_URL" to prodEnv("DATABASE_DIRECT_URL" to null),
            "INTERNAL_JOBS_AUDIENCE" to prodEnv("app.internal.audience" to "<PREENCHER>"),
            "INTERNAL_JOBS_SERVICE_ACCOUNT" to prodEnv("app.internal.service-account" to ""),
            "INTERNAL_TOKEN" to prodEnv("app.internal.token" to "a-very-long-token-value"),
            "APP_URL" to prodEnv("app.app-url" to "http://localhost:5173"),
            "API_URL" to prodEnv("app.api-url" to "http://qr-api.run.app"),
            "WEB_ORIGINS" to prodEnv("app.web-origins" to "https://app.querorevisar.com.br,http://localhost:5173"),
        )
        cases.forEach { (name, env) ->
            val ex = assertThrows(IllegalStateException::class.java, { StartupGuard.check(env) }, name)
            assertTrue(ex.message!!.contains(name), "$name not in: ${ex.message}")
            assertEquals(1, StartupGuard.productionProblems(env).size, name)
        }
    }

    @Test
    fun `local and dev start without tokens`() {
        for (profile in listOf("local", "dev")) {
            val env = MockEnvironment()
            env.setActiveProfiles(profile)
            StartupGuard.check(env)
        }
    }

    @Test
    fun `prod never uses the mock vehicle data`() {
        val props = AppProperties()
        val prod = MockEnvironment().also { it.setActiveProfiles("prod") }
        val provider = br.com.querorevisar.api.lookups.LookupConfig().vehicleDataProvider(props, prod)
        val q = br.com.querorevisar.api.lookups.PlateQuery("ABC1D23", false, null, java.time.Instant.now())
        assertThrows(br.com.querorevisar.api.lookups.ProviderUnavailableException::class.java) { provider.basic(q) }
        val flags = br.com.querorevisar.api.account.FlagsService(props, provider).flags(java.util.UUID.randomUUID(), br.com.querorevisar.api.account.Plan.free)
        assertFalse(flags.vehicleLookups, "the app hides lookups and credits")
        val credits = br.com.querorevisar.api.credits.CreditService(
            mock(), mock(), mock(), mock(), mock(), props, java.time.Clock.systemUTC(), mock(), provider,
        )
        val buyer = br.com.querorevisar.api.auth.CurrentUser(java.util.UUID.randomUUID(), false, "a@b.c", null)
        val sale = br.com.querorevisar.api.credits.CreditPurchaseCreate("p1", br.com.querorevisar.api.credits.PaymentMethod.pix)
        val refused = assertThrows(ApiException::class.java) { credits.create(buyer, sale) }
        assertEquals(ProblemCode.PROVIDER_UNAVAILABLE, refused.code)
        val local = MockEnvironment().also { it.setActiveProfiles("local") }
        assertEquals("mock", br.com.querorevisar.api.lookups.LookupConfig().vehicleDataProvider(props, local).name)
    }

    @Test
    fun `logs never carry e-mails, plates or tokens`() {
        val text = Redact.text("user joao@exemplo.com.br plate ABC1D23 token Bearer abc.def eyJhbGciOi.eyJzdWIi.c2ln")!!
        assertFalse(text.contains("joao@"))
        assertFalse(text.contains("ABC1D23"))
        assertTrue(text.contains("ABC1***"))
        assertFalse(text.contains("eyJhbGciOi"))
        assertFalse(text.contains("abc.def"))
    }

    @Test
    fun `logged exceptions keep their causes, redacted, without throwing`() {
        val ex = IllegalStateException(
            "outer joao@exemplo.com.br",
            RuntimeException("middle", IllegalArgumentException("inner Bearer abc.def")),
        )
        val safe = Redact.redacted(ex)
        assertFalse(safe.message!!.contains("joao@"))
        assertTrue(safe.cause!!.message!!.endsWith("RuntimeException: middle"))
        assertFalse(safe.cause!!.cause!!.message!!.contains("abc.def"))
        assertEquals(ex.stackTrace.toList(), safe.stackTrace.toList())
        Redact.error(LoggerFactory.getLogger(javaClass), "test", ex)
    }

    @Test
    fun `mock Pix QR is a PNG of a BR Code with CRC`() {
        val payload = QrPng.fakePixPayload("0b4b5c8a-1111-2222-3333-444455556666", 4790)
        assertTrue(payload.startsWith("000201"))
        assertTrue(payload.contains("br.gov.bcb.pix"))
        assertTrue(payload.contains("540547.90"))
        assertTrue(Regex("6304[0-9A-F]{4}$").containsMatchIn(payload))
        val png = Base64.getDecoder().decode(QrPng.base64(payload))
        assertEquals(listOf(0x89, 0x50, 0x4E, 0x47), png.take(4).map { it.toInt() and 0xFF })
    }

    private inline fun <reified T : Any> mock(): T = org.mockito.Mockito.mock(T::class.java)
}
