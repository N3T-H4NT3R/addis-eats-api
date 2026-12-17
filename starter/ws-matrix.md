# Live orders WebSocket matrix

The gateway is mounted at `/orders`. The browser client is `starter/public/live.html`; open it from a local HTTP origin included in `CORS_ORIGINS`, log both panes in, and watch order `6` (Dawit, owned by seeded user 2). The first pane uses the seeded customer account (user 1). To demonstrate live delivery too, change both order inputs to `1`, reconnect both panes, then PATCH the status in the second pane; the first pane receives the event immediately.

| Scenario | Expected behaviour |
| --- | --- |
| Valid access token connects | Socket is authenticated; joins `user:{id}` and, for staff with a restaurant assignment, `restaurant:{id}`. |
| No token / malformed / expired token | Server disconnects the socket; no authenticated rooms are joined. |
| Refresh token used as socket credential | Rejected and disconnected; only `type: access` is accepted. |
| Almaz watches Dawit's order 6 | Denied with the generic `Unable to watch this order`; the socket does not join `order:6`. |
| Almaz watches an order she owns (for example order 1) | Watch succeeds; only then does the socket join that order room. |
| Missing order is requested | Same generic denial as an unauthorized order; the response does not reveal whether it exists. |
| Status is PATCHed in the other pane | A `orderStatusChanged` event reaches authorized sockets already watching that order, without refreshing. |
| Socket reconnects | On each `connect`, the static client reissues `watchOrder` and fetches the latest REST representation. |

Socket authentication and room membership are not inferred from CORS. Every requested order is looked up and checked with `OrderPolicy.can('read', user, order)` before joining its room.