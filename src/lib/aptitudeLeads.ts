import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { FirestoreCollections } from "@/lib/firestoreSchema";

export interface AptitudeLeadInput {
  fullName: string;
  whatsappNumber: string;
  collegeName: string;
  yearOfStudy: string;
}

export async function saveAptitudeLead(input: AptitudeLeadInput) {
  const lead = await addDoc(collection(db, FirestoreCollections.APTITUDE_TEST_LEADS), {
    ...input,
    sourcePage: "aptitude-test",
    status: "new",
    consentGiven: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return lead.id;
}
