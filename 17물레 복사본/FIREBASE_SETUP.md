# 친구 기록 실시간 공유 설정

앱은 Firebase Authentication 익명 로그인과 Cloud Firestore 실시간 구독을 사용합니다. 공개 앱 링크를 연 누구나 친구 점수 기록을 보고 새 기록을 남길 수 있습니다. 공유되는 항목은 친구 이름(앱의 친구 번호), 점수, 연습 단계, 기록 시각뿐이며 카메라 영상과 저장한 흙 이미지는 Firebase로 전송하지 않습니다.

## 현재 구성

- Firebase 프로젝트: `wheel-practice` (Spark 무료 요금제)
- 웹 앱: `wheel-practice-web`
- Firestore: Standard, 서울 리전 `asia-northeast3`, 프로덕션 잠금 모드로 생성
- 웹 앱 설정값: `firebase-config.js`
- 접근 규칙: `firestore.rules`
- 실시간 구독/기록 전송: `shared-feed.js`

## 공개 공유 설정 마무리

Firebase Console의 `wheel-practice` 프로젝트에서 다음을 적용해야 합니다.

1. **Authentication → 로그인 방법**에서 익명(Anonymous)을 사용 설정합니다.
2. Authentication 설정의 승인된 도메인에 `doheehee106.github.io`가 있는지 확인하고, 없으면 추가합니다.
3. **Firestore Database → 규칙**에서 이 폴더의 `firestore.rules`를 게시합니다. 이 규칙은 로그인된 익명 방문자의 친구 기록 읽기와 새 기록 만들기만 허용하며, 기존 기록 변경/삭제는 차단합니다.

규칙을 적용하면 공개 링크를 아는 방문자는 점수 피드를 열람하고 기록을 추가할 수 있습니다. 각 기록은 친구 번호 0–4, 점수 0–100, 단계 `centering` 또는 `cylinder` 값만 허용합니다. 친구 계정만으로 제한하려면 별도 인증/허용 목록이 필요합니다.

## 요금 및 개인정보

프로젝트는 Spark 무료 요금제 상태입니다. 사용량이 무료 한도를 넘으면 요청이 제한될 수 있습니다. Blaze 요금제로 업그레이드하거나 백업을 활성화하지 않습니다. Firebase 웹 설정의 식별값은 브라우저 앱에 포함되지만, 실제 데이터 접근은 Firestore 규칙으로 제한됩니다.
