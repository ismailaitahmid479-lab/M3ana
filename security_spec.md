# M3ana Security Specification

## 1. Data Invariants
1. **PII Isolation**: Sensitive fields (`email`, `phone`, `cinNumber`, `licenseNumber`, `vehiclePlate`) live strictly under `/users/{userId}/private/info`, readable and writable only by `userId == request.auth.uid` or an `isAdmin()` user. Public `/users/{userId}` documents contain zero PII.
2. **No Self-Assigned Privileges**: Users registering at `/users/{userId}` may only set `role` to `'passenger'` or `'driver'`, never `'admin'`. They cannot set `driverVerified: true` or `suspended: false` tampering via update.
3. **Ride Ownership & Pricing Integrity**: Only a verified, non-suspended signed-in driver can create a ride with `driverId == request.auth.uid`, `commissionRate == 0.1`, `pricePerSeat >= 5 && pricePerSeat <= 1000`, `seatsTotal >= 1 && seatsTotal <= 6`, and `seatsAvailable == seatsTotal`.
4. **Commission Split & Booking Integrity**: Every booking must enforce `paymentMode == 'demo'`, `totalAmount == seats * pricePerSeat`, `commissionAmount == round(totalAmount * 0.1)` (checked via `commissionAmount + driverNetAmount == totalAmount`), and passenger cannot book their own ride (`passengerId != driverId`).
5. **Booking Privacy**: Only `passengerId`, `driverId`, or `isAdmin()` can read/list a booking. Queries must constrain to the user's own UID.
6. **Private Messages**: Only `senderId`, `recipientId`, or `isAdmin()` can read/list a message. `senderId` must strictly equal `request.auth.uid`.
7. **Admin-Only Moderation**: Only `isAdmin()` (email-verified bootstrapped owner `aitahmidismail3@gmail.com` or doc in `/admins/{uid}`) can approve/reject driver verifications, resolve/dismiss reports, suspend accounts, or override terminal states.
8. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps on client writes must match `request.time`.

## 2. Dirty Dozen Adversarial Payloads
1. **Privilege Escalation (Role Admin)**: `CREATE /users/u1` with `{ role: "admin", ... }` -> DENIED.
2. **Self-Verify Driver**: `UPDATE /users/u1` with `{ driverVerified: true }` -> DENIED.
3. **Ghost Shadow Field on User**: `UPDATE /users/u1` with `{ city: "Rabat", isSuperAdmin: true }` -> DENIED.
4. **PII Snooping**: `GET /users/victim/private/info` as attacker -> DENIED.
5. **Email Spoofing**: Token with `email: "aitahmidismail3@gmail.com"` and `email_verified: false` -> DENIED.
6. **Identity Spoofing on Ride**: `CREATE /rides/r1` with `driverId: "otherUser"` -> DENIED.
7. **Poisoned ID String**: `CREATE /rides/<1500-char-invalid-id>` -> DENIED.
8. **Zero / Negative Commission Tampering**: `CREATE /bookings/b1` with `{ totalAmount: 50, commissionAmount: 0, driverNetAmount: 50 }` -> DENIED.
9. **Oversized Ride Notes**: `CREATE /rides/r1` with `notes` > 400 chars -> DENIED.
10. **Blanket Booking List Dump**: `LIST /bookings` without scoping to `passengerId` or `driverId` -> DENIED.
11. **Terminal State Mutation**: `UPDATE /bookings/b1` (already `'cancelled'`) -> `'confirmed'` as non-admin -> DENIED.
12. **Fake Approval of Verification Request**: `UPDATE /verificationRequests/v1` with `{ status: "approved" }` as driver -> DENIED.
