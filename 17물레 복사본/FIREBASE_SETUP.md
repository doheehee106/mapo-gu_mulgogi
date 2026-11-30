# 친구 기록 실시간 공유 설정

앱은 Firebase Authentication 익명 로그인과 Cloud Firestore 실시간 구독을 사용합니다. 공개 앱 링크를 연 누구나 친구 점수 기록을 보고 새 기록을 남길 수 있습니다. 공유되는 항목은 친구 이름(앱의 친구 번호), 점수, 연습 단계, 기록 시각뿐이며 카메라 영상과 저장한 흙 이미지는 Firebase로 전송하지 않습니다.

## 현재 적용 상태

- Firebase 프로젝트 `wheel-practice`: Spark 무료 요금제
- 웹 앱 `wheel-practice-web`: `firebase-config.js` 연결 완료
- Firestore Standard 데이터베이스: 서울 `asia-northeast3`, 프로덕션 모드
- 익명 로그인: 사용 설정
- 승인된 공개 도메인: `doheehee106.github.io`
- Firestore 규칙: `firestore.rules` 적용 완료
- 실시간 공유 로직: `shared-feed.js`

## 공유 범위와 데이터

링크를 아는 방문자는 자동 익명 로그인으로 점수 피드를 읽고 새 기록을 추가할 수 있습니다. 각 기록은 친구 번호 0–4, 점수 0–100, 단계 `centering` 또는 `cylinder`, 기록 시각만 허용합니다. 기존 기록 변경과 삭제는 차단되어 있습니다. 누구나 접근할 수 있으므로 기록 도배를 완전히 막는 사용자별 제한은 없습니다.

카메라 영상과 흙 사진은 서버에 전송하지 않습니다. 브라우저에 포함된 Firebase 웹 설정은 앱 프로젝트 식별용이며, 데이터 접근은 Firestore 보안 규칙이 제한합니다.

## 요금

프로젝트는 Spark 무료 요금제입니다. 무료 한도를 넘으면 요청이 제한될 수 있습니다. Blaze 요금제로 업그레이드하거나 유료 백업을 켜지 않았습니다.
