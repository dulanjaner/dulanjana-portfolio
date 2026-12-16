import { NextRequest, NextResponse } from "next/server";
import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

export const runtime = "nodejs";

const redis = Redis.fromEnv();

const ratelimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(3, "10 m"),
    prefix: "portfolio:contact",
});

const TURNSTILE_VERIFY_URL =
    "https://challenges.cloudflare.com/turnstile/v0/siteverify";

const ALLOWED_ORIGINS = new Set([
    "https://dulanjaner.vercel.app",
    "https://dulanjana-portfolio.vercel.app",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]);

const ALLOWED_HOSTNAMES = new Set([
    "dulanjaner.vercel.app",
    "dulanjana-portfolio.vercel.app",
    "localhost",
    "127.0.0.1",
]);

function jsonError(message: string, status: number) {
    return NextResponse.json(
        { success: false, message },
        { status }
    );
}

function safeResponseBodyPreview(
    body: string,
    contentType: string | null
) {
    if (!body.trim()) {
        return "[empty response]";
    }

    if (/cloudflare|cf-chl|challenge-platform/i.test(body)) {
        return "[Cloudflare challenge response; body omitted]";
    }

    const responseType = contentType?.split(";")[0] || "unknown content type";
    return `[${responseType} response; body omitted (${body.length} characters)]`;
}

export async function POST(request: NextRequest) {
    try {
        // 1. Validate request origin
        const origin = request.headers.get("origin");

        if (!origin || !ALLOWED_ORIGINS.has(origin)) {
            return jsonError("Request origin is not allowed.", 403);
        }

        // 2. Accept JSON requests only
        if (!request.headers.get("content-type")?.includes("application/json")) {
            return jsonError("Content-Type must be application/json.", 415);
        }

        // 3. Check declared request size
        const contentLength = Number(
            request.headers.get("content-length") || 0
        );

        if (contentLength > 10_000) {
            return jsonError("Request is too large.", 413);
        }

        // 4. Read and enforce actual request size
        const rawBody = await request.text();

        if (new TextEncoder().encode(rawBody).byteLength > 10_000) {
            return jsonError("Request is too large.", 413);
        }

        // 5. Parse JSON safely
        let body: Record<string, unknown>;

        try {
            const parsed: unknown = JSON.parse(rawBody);

            if (
                typeof parsed !== "object" ||
                parsed === null ||
                Array.isArray(parsed)
            ) {
                return jsonError("Invalid request body.", 400);
            }

            body = parsed as Record<string, unknown>;
        } catch {
            return jsonError("Invalid JSON request body.", 400);
        }

        // 6. Honeypot check
        // Supports both frontend field names.
        const honeypot =
            typeof body.website === "string"
                ? body.website
                : typeof body.company_website === "string"
                    ? body.company_website
                    : "";

        if (honeypot.trim().length > 0) {
            console.log("Contact honeypot triggered.");
            return NextResponse.json({ success: true });
        }

        // 7. Validate fields
        const name =
            typeof body.name === "string" ? body.name.trim() : "";
        const email =
            typeof body.email === "string" ? body.email.trim() : "";
        const topic =
            typeof body.topic === "string" ? body.topic.trim() : "";
        const message =
            typeof body.message === "string" ? body.message.trim() : "";
        const token =
            typeof body.turnstileToken === "string"
                ? body.turnstileToken.trim()
                : "";

        if (!name || !email || !topic || !message || !token) {
            return jsonError("Please complete all required fields.", 400);
        }

        if (
            name.length > 100 ||
            email.length > 254 ||
            topic.length > 150 ||
            message.length > 5000 ||
            token.length > 2048
        ) {
            return jsonError(
                "One or more fields exceed the allowed length.",
                400
            );
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return jsonError("Please enter a valid email address.", 400);
        }

        // 8. Identify visitor IP
        const ip =
            request.headers.get("x-real-ip")?.trim() ||
            (process.env.NODE_ENV !== "production" ? "127.0.0.1" : "");

        if (!ip) {
            console.error("Visitor IP unavailable.");
            return jsonError(
                "Contact service is temporarily unavailable.",
                503
            );
        }

        // 9. Apply Redis rate limiting
        const { success: withinLimit } = await ratelimit.limit(ip);

        if (!withinLimit) {
            return jsonError(
                "Too many messages. Please try again in 10 minutes.",
                429
            );
        }

        // 10. Check required environment variables
        const secret = process.env.TURNSTILE_SECRET_KEY;

        if (!secret) {
            console.error("Missing contact service environment variables.");
            return jsonError(
                "Contact service is temporarily unavailable.",
                500
            );
        }

        // 11. Verify Turnstile token with Cloudflare
        const verificationResponse = await fetch(TURNSTILE_VERIFY_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
            },
            body: new URLSearchParams({
                secret,
                response: token,
                remoteip: ip,
            }),
            cache: "no-store",
            signal: AbortSignal.timeout(8000),
        });

        if (!verificationResponse.ok) {
            console.error("Turnstile verification service error.");
            return jsonError(
                "Unable to verify the security challenge.",
                502
            );
        }

        const verification: {
            success?: boolean;
            hostname?: string;
        } = await verificationResponse.json();

        const expectedHostname = new URL(origin).hostname;

        if (
            verification.success !== true ||
            !verification.hostname ||
            !ALLOWED_HOSTNAMES.has(verification.hostname) ||
            verification.hostname !== expectedHostname
        ) {
            return jsonError(
                "Security verification failed. Please try again.",
                403
            );
        }

        // 12. Forward verified message to FormSubmit
        const portfolioUrl =
            "https://dulanjana-portfolio.vercel.app/#contact";
        const formResponse = await fetch(
            "https://formsubmit.co/ajax/dulanjanakavinda252@gmail.com",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",

                    // FormSubmit needs the originating page URL.
                    Referer: portfolioUrl,
                },
                body: JSON.stringify({
                    name,
                    email,
                    topic,
                    message,
                    _subject: `Portfolio Contact: ${topic}`,
                    _captcha: "false",
                    _url: portfolioUrl,
                }),
                cache: "no-store",
                signal: AbortSignal.timeout(10000),
            }
        );

        const formResponseText = await formResponse.text();
        const contentType = formResponse.headers.get("content-type");
        const bodyPreview = safeResponseBodyPreview(
            formResponseText,
            contentType
        );

        let formResult: unknown;
        try {
            formResult = JSON.parse(formResponseText);
        } catch {
            console.error("FormSubmit returned a non-JSON response:", {
                httpStatus: formResponse.status,
                contentType,
                bodyPreview,
            });

            return jsonError(
                "Email service returned an unexpected response.",
                502
            );
        }

        // FormSubmit may return HTTP 200 even when submission fails.
        const accepted =
            typeof formResult === "object" &&
            formResult !== null &&
            !Array.isArray(formResult) &&
            "success" in formResult &&
            (formResult.success === true ||
                formResult.success === "true");

        if (!formResponse.ok || !accepted) {
            console.error("FormSubmit rejected the message:", {
                httpStatus: formResponse.status,
                contentType,
                bodyPreview,
            });

            return jsonError(
                "Unable to send your message. Please try again.",
                502
            );
        }

        console.log("FormSubmit accepted portfolio contact message.");

        return NextResponse.json({ success: true });

    } catch (error) {
        console.error("Contact API error:", error);

        return jsonError(
            "An unexpected error occurred. Please try again.",
            500
        );
    }
}