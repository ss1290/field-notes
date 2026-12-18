# Field Notes

An offline-first React Native visit logger for field agents. It has two focused screens: today’s visits and a quick log form. Every visit is written to AsyncStorage immediately, so closing or restarting the app does not lose it. A small fake endpoint models sync: visits show **Waiting**, **Retry**, or **Synced**.

## Run

```bash
npm install
npm start
```

Scan the QR code with Expo Go, or press `a` for an Android emulator. Tap the Online/Offline indicator in the header to simulate a network drop, save a visit, then switch back online and tap its retry affordance. Tests run with `npm test`.

## What I’d do next

I’d replace the fake endpoint with a real API using an idempotency key so retries remain safe across crashes and duplicate requests. I’d also add photo capture and native background sync.

## Notes

No secrets or external services are required.

## Screenshots

### Today’s visits

![Today’s visits](screenshots/today.png)

### Log a visit

![Log a visit](screenshots/form.png)
