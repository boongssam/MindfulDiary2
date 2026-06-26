import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

/**
 * Firebase 클라이언트 SDK 환경 설정 객체
 * .env.local 파일에 적어둔 환경 변수에서 설정값들을 안전하게 불러옵니다.
 */
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

/**
 * 싱글톤(Singleton) 패턴을 사용한 Firebase 앱 초기화 로직
 * 
 * Next.js는 웹페이지를 그릴 때 서버 측에서 한 번, 브라우저 측에서 한 번 코드를 실행(SSR)합니다.
 * 이 과정에서 Firebase 앱이 여러 번 중복 초기화되면 충돌 에러가 발생하므로,
 * 이미 생성된 인스턴스가 있다면 그것을 재사용(getApp)하고, 없을 때만 새로 초기화(initializeApp)합니다.
 */
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

/**
 * 다른 화면(페이지, 컴포넌트)에서 편리하게 가져다 쓸 수 있도록 인증 및 DB 객체를 내보냅니다.
 * - auth: 로그인, 회원가입, 사용자 인증 등을 처리하는 문지기 객체
 * - db: 데이터(일기 목록, 댓글 등)를 안전하게 저장하고 불러오는 서랍장(Firestore) 객체
 */
export const auth = getAuth(app);
export const db = getFirestore(app);
