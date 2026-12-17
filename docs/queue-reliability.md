# Queue and event-loop reliability demo

## Start the dependencies

The API and BullMQ worker use Redis. Start Redis and set `REDIS_URL` if it is
not available at `redis://127.0.0.1:6379`, then run the API in development.
BullMQ persists queued, delayed, completed, and failed jobs in Redis. The worker
is hosted by the Nest application; `enableShutdownHooks()` closes it cleanly on
SIGTERM/SIGINT, while BullMQ stalled-job recovery reclaims active work after a
hard worker/process death.

## Event-loop lag comparison

Watch for an `event_loop_lag` log every ten seconds. In development, request
`GET /api/v1/_dev/block?ms=3000` and observe the next `maxMs` / `p99Ms` sample
spike. Then request `GET /api/v1/_dev/block-worker?ms=3000`; the request still
takes about three seconds, but the event loop remains responsive and lag stays
near baseline. Both routes are disabled in production.

## Notifications and retry behavior

- Creating an order enqueues `order-confirmation` with job ID
  `order-confirmed-{orderId}`. Support-message acceptance enqueues
  `support-triage` with job ID `support-triage-{messageId}`.
- Notification jobs have five attempts and exponential backoff starting at two
  seconds (then 4, 8, and 16 seconds). A mailer exception is rethrown, so BullMQ retries it; inspect worker
  logs for each failure and the final completion/failure.
- The worker takes a Redis lock, sends with the stable mailer idempotency key,
  then writes a 90-day Redis success mark. A redelivery with that key is a no-op.
- To demonstrate recovery, enqueue a notification, stop the worker process
  while the job is delayed or active, then restart it against the same Redis
  database. Pending work remains available to the restarted worker.
- The weekly cron runs at Sunday 00:00 in `Africa/Addis_Ababa`. It only enqueues
  `sweep-orphans`; its date-derived job ID is `sweep-orphans-YYYY-MM-DD`. The
  processor performs the cleanup and logs the count.
- Every worker completion and failure is logged with the job ID, name, and
  attempt count. Run the existing unit suite to verify the retry configuration,
  failed-send retry, and duplicate-job idempotency behavior.

For a deterministic failed-mail demo, set `MAIL_OUTPUT_DIR=/dev/null/no-mail`
when starting the app. Creating a confirmation then fails while trying to
create its output directory, exercising five persisted attempts. Stop the app
and start it again with `MAIL_OUTPUT_DIR` unset **during a delayed retry, before
the fifth attempt** to let that job resume and write its confirmation under
`tmp/mail`. Once all five attempts have failed, the job is in the retained
failed set and requires an explicit retry; it will not automatically resume.