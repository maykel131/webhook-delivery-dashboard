# Webhook Delivery Dashboard

A **React** dashboard for [webhook-delivery-service](https://github.com/maykel131/webhook-delivery-service), my Django service that sends webhooks and retries when the receiver is down.

**[Open the live demo](https://maykel131.github.io/webhook-delivery-dashboard/)** (simulated data, no login)

You can filter deliveries by status, see every attempt, and create a delivery and watch it retry. Each dot on a line is one attempt, placed by time. The gaps grow because the service doubles the wait after each failure.

## Run it

You need Node.js 22 or newer.

**With simulated data:**

```bash
npm install
npm run dev
```

**With the real API:** start [webhook-delivery-service](https://github.com/maykel131/webhook-delivery-service) with `docker compose up --build`, then:

```bash
VITE_API_URL=http://localhost:8000 npm run dev
```

Open `http://localhost:5173`.

## Technical decisions

- **One contract, two APIs.** The components only know the `DeliveriesApi` interface. The [HTTP client](src/api/http.ts) and the [demo version](src/api/demo.ts) both follow it, so the live demo runs the same screens as the real app.
- **TanStack Query for server data.** It handles loading, errors and refreshing. An open delivery refreshes every second and stops when it is finished.
- **Polling instead of WebSockets.** It is simpler, and a delay of one or two seconds is fine here.
- **Validation in both places.** The form checks the input first, and errors from the API appear next to the right field.
- **Accessible by default.** Real buttons and labels, visible focus, text next to every color, and dark mode.

## Tests

```bash
npm test
```

## What is missing for production

- Login and permissions.
- Search, and links that open a specific delivery.
- End-to-end tests with a real browser.
