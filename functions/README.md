# Test-series Firebase setup

The client exposes the assessment entry on each professional course page. The callable backend is the authority for question selection, deadlines, scoring, attempt history, and certificates; clients cannot read the question bank or write attempts directly.

## Firebase project setup

1. Confirm `junior-dream` is the intended Firebase project before deploying. The project alias is recorded in the repository `.firebaserc`.
2. In Firebase Authentication, enable **Email link (passwordless sign-in)** and add the production website hostnames (for example `juniordream.com` and `www.juniordream.com`) to **Authorized domains**.
3. Ensure the project is on the Blaze plan; deploying Cloud Functions and using Firebase Admin may incur charges.
4. Install or invoke the Firebase CLI and deploy the server functions:

   ```sh
   npx firebase-tools login
   npx firebase-tools use junior-dream
   npx firebase-tools deploy --only functions
   ```

   The local `firestore.rules` file includes deny rules for the question bank, test attempts, and test profiles. It is deliberately not wired into the deployment config because the live console rules have additional admin configuration; merge these collection rules into the authoritative live rules and review the complete result before publishing. Cloud Functions use the Admin SDK and are not restricted by client rules.

## Loading the sample question bank

The JSON file contains five example Data Science & Analytics questions, which is intentionally not enough for a full assessment. Each user needs at least 6 unattempted basic, 8 intermediate, and 6 hard questions in the selected course. A 200+ bank per course is recommended for useful anti-repetition over time.

Authenticate the Firebase Admin SDK using Application Default Credentials (or set `GOOGLE_APPLICATION_CREDENTIALS` to a secured service-account file outside this repository), then run this **once**:

```sh
gcloud auth application-default login
npm --prefix functions run seed:questions
```

The seed script creates fixed document IDs and will fail rather than overwrite existing question documents. For production, import a reviewed, sufficiently large bank with unique `question_id` values, four options, valid difficulty labels, and correct answer indexes from 0 to 3. Keep correct answers server-side.

## Runtime behavior

- The course page asks for name, verified email, WhatsApp, college, and study year. Profile data is persisted by the callable function only after email-link authentication.
- One active assessment per user is allowed; every session contains 6 basic, 8 intermediate, and 6 hard questions and expires 20 minutes after server allocation.
- Answer and review-mark progress is saved to the server, so a page reload can resume the same timer and responses. After the deadline, scoring uses the last saved answers.
- A submitted or expired attempt is scored by the backend. Questions are recorded in the user's attempted-question index and are excluded from later allocations.
- A score of at least 16/20 generates a branded PDF with a unique serial. The `verifyTestCertificate` callable checks that serial against a completed passing attempt.
- The sample pool is insufficient to start a test. The backend reports a clear inventory error until the question bank meets the difficulty quotas.
