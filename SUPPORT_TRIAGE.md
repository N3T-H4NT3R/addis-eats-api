# Support triage

`POST /api/v1/support-messages` accepts a message and responds with `201` and a `PENDING` id without waiting for classification. Use `GET /api/v1/support-messages/:id` with that UUID to poll the result. The lookup response omits message text and personal data; the UUID acts as a capability token.

The system prompt is loaded at application startup from `prompts/triage.system.md`. `AI_SERVICE` is the injection token: when `AI_API_KEY` is absent, the local deterministic `FakeAiService` is selected and makes no network calls. With a key, `ProviderAiService` makes an OpenAI-compatible chat-completions request, with an 8-second abort timeout and `max_tokens: 120`. Configure the optional `AI_MODEL` and `AI_API_URL` values shown in `.env.example`.

`customerName` and `phone` are optional accepted fields for redaction only. Their values and recognizable phone-number patterns are removed from the message before it is stored or sent to the classifier. The stored record contains only the sanitized message.

## Safe fallback

Both failure paths return and store `{ "category": "OTHER", "confidence": 0 }` with status `FALLBACK`, never an HTTP 500:

1. Provider/network failure or timeout.
2. Invalid model output, including non-JSON, invented categories, invalid confidence, or unexpected fields.

Each completed triage emits one log line with latency, `promptTokens`, and `completionTokens`; provider failures without usage data report zero token counts. Message text, names, phone numbers, prompt contents, and provider error details are not logged.

## Local score

Run `npm run test:triage`. The Jest runner prints its measured score over all 20 cases, including five Amharic examples, and checks that it exceeds 80%. The service tests also verify both fallback paths, PII removal, and the six supplied injection attempts against the stored result.