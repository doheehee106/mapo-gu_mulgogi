// Firebase Console > Project settings > Your apps > SDK setup and configuration
// Paste the web app's config values here. These values identify the project;
// Firestore security is enforced by firestore.rules, not by hiding this file.
export const firebaseConfig = {
  apiKey: "AIzaSyCrL-M8hm8uUqXW4H6Po4OOoAfcrc9qrDs",
  authDomain: "wheel-practice.firebaseapp.com",
  projectId: "wheel-practice",
  storageBucket: "wheel-practice.firebasestorage.app",
  messagingSenderId: "692233913688",
  appId: "1:692233913688:web:569637c1e02cb9e020112d",
};

export const sharedRoomId = "friends-five";

export function isFirebaseConfigured() {
  return ["apiKey", "authDomain", "projectId", "appId"].every(
    (key) => typeof firebaseConfig[key] === "string" && firebaseConfig[key].trim(),
  );
}
