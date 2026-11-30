import { firebaseConfig, isFirebaseConfigured, sharedRoomId } from "./firebase-config.js";

const SDK_VERSION = "13.4.0";
const SDK_BASE = `https://www.gstatic.com/firebasejs/${SDK_VERSION}`;

export async function connectSharedScoreFeed({ onEntries, onStatus }) {
  if (!isFirebaseConfigured()) {
    onStatus("Firebase 설정 필요", "pending");
    return null;
  }

  onStatus("실시간 연결 중", "pending");
  const [appSdk, authSdk, firestoreSdk] = await Promise.all([
    import(`${SDK_BASE}/firebase-app.js`),
    import(`${SDK_BASE}/firebase-auth.js`),
    import(`${SDK_BASE}/firebase-firestore.js`),
  ]);

  const app = appSdk.initializeApp(firebaseConfig);
  const auth = authSdk.getAuth(app);
  await authSdk.signInAnonymously(auth);

  const db = firestoreSdk.getFirestore(app);
  const entriesRef = firestoreSdk.collection(
    db,
    "scoreRooms",
    sharedRoomId,
    "entries",
  );
  const feedQuery = firestoreSdk.query(
    entriesRef,
    firestoreSdk.orderBy("createdAt", "desc"),
    firestoreSdk.limit(16),
  );

  firestoreSdk.onSnapshot(
    feedQuery,
    (snapshot) => {
      const entries = snapshot.docs.map((item) => {
        const data = item.data();
        return {
          friend: Number(data.friend),
          score: Number(data.score),
          stage: data.stage,
          time: typeof data.time === "string" ? data.time : "기록",
          timestamp: Number(data.timestamp) || data.createdAt?.toMillis?.() || 0,
        };
      });
      onEntries(entries);
      onStatus("실시간 연결", "connected");
    },
    (error) => {
      console.error("친구 점수 실시간 연결 실패:", error);
      onStatus("연결 오류 · 설정 확인", "error");
    },
  );

  return {
    publish(entry) {
      return firestoreSdk.addDoc(entriesRef, {
        friend: Number(entry.friend),
        score: Number(entry.score),
        stage: entry.stage,
        time: String(entry.time || "기록").slice(0, 20),
        timestamp: Number(entry.timestamp) || Date.now(),
        createdAt: firestoreSdk.serverTimestamp(),
      });
    },
  };
}
