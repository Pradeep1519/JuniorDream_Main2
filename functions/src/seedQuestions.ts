import { applicationDefault, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import sampleQuestions from "../sample-questions.data.json";

initializeApp({ credential: applicationDefault() });

async function seedQuestions() {
  const db = getFirestore();
  const batch = db.batch();
  for (const question of sampleQuestions) {
    batch.create(db.collection("questions").doc(question.question_id), question);
  }
  await batch.commit();
  console.log(`Seeded ${sampleQuestions.length} sample questions.`);
}

seedQuestions().catch((error: unknown) => {
  console.error("Unable to seed sample questions.", error);
  process.exitCode = 1;
});
