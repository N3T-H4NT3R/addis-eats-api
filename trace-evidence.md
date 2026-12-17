# Live order trace evidence

Trace ID: `final-local-trace-001`

Five locally captured log lines contained the trace ID:

1. `order created`
2. `Order notification queued`
3. `request completed` (handler)
4. `request completed` (response)
5. `Job completed`

The captured run was 201 through order creation and the notification job completed successfully. Authorization and host/remote-address fields were redacted in the capture. This is machine evidence, not a substitute for the silent classmate run or timed rehearsals.
