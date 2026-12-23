# SkillSwap Firestore Security Specification

## 1. Data Invariants
1. A private `users/{userId}` document (which contains `email`) is readable, creatable, and updatable ONLY by its owner (`request.auth.uid == userId`). Blanket listing of `/users` is strictly denied.
2. Every subcollection under `/users/{userId}` (`enrollments`, `transactions`, `swapRequests`, `aiInsights`) requires `request.auth.uid == userId`, `ownerId == request.auth.uid`, and an existing parent `/users/{userId}` document.
3. Wallet transactions (`/users/{userId}/transactions/{txId}`) are append-only immutable records: updates and deletes are denied.
4. Peer courses (`/courses/{courseId}`) contain zero private PII (no email, phone, or address) and are readable by any authenticated user (`isSignedIn()`). Only the creating owner (`ownerId == request.auth.uid`) may update or delete a course.
5. All IDs must match `^[a-zA-Z0-9_\-]+$` and stay within 128 characters.
6. All arrays are strictly bounded (`teachingSkills <= 6`, `learningGoals <= 6`, `streakCompletedDays <= 7`, `savedCourseIds <= 50`, `modules <= 12`, `completedModuleIds <= 12`).
7. All `createdAt` and `updatedAt` timestamps must match `request.time`.

## 2. Adversarial ("Dirty Dozen") Payloads
1. **Cross-user profile read**: User B attempts `get /users/userA` → DENIED.
2. **User directory scraping**: User B attempts `list /users` → DENIED.
3. **Owner spoofing on course create**: User A creates `/courses/c1` with `ownerId: "userB"` → DENIED.
4. **Shadow field injection on profile update**: User A updates `/users/userA` adding `isAdmin: true` → DENIED.
5. **Unbounded array injection**: User A updates `/users/userA` with `teachingSkills` of length 20 → DENIED.
6. **Negative wallet poisoning**: User A updates `/users/userA` setting `walletBalance: -999` → DENIED.
7. **Immutable ledger tampering**: User A attempts `update /users/userA/transactions/t1` → DENIED.
8. **Cross-user enrollment hijack**: User B attempts `create /users/userA/enrollments/crs-1` → DENIED.
9. **ID poisoning attack**: User A creates `/courses/<200-char-invalid-id$!>` → DENIED.
10. **Client-forged timestamp**: User A creates `/courses/c2` with `createdAt: "2020-01-01"` → DENIED.
11. **Unverified email write**: Unverified account attempts `create /courses/c3` → DENIED.
12. **Cross-user course deletion**: User B attempts `delete /courses/c1` owned by User A → DENIED.
