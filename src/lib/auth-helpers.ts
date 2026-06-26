import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut as firebaseSignOut 
} from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "./firebase";
import { SignUpData, SignInData, UserProfile } from "@/types/auth";

/**
 * 1. 회원가입 함수 (Sign Up)
 * 
 * @param data - 이메일, 비밀번호, 이름, 역할(student/teacher), 교사코드(교사인 경우 필수)
 * @returns 가입된 사용자의 Firestore 프로필 정보
 */
export async function signUpUser(data: SignUpData): Promise<UserProfile> {
  const { email, password, name, role, teacherCode } = data;

  // 교사(teacher) 권한 가입을 요청한 경우, 설정된 교사 비밀 코드가 맞는지 검증합니다.
  if (role === "teacher") {
    const correctCode = process.env.NEXT_PUBLIC_TEACHER_CODE;
    if (!teacherCode || teacherCode !== correctCode) {
      throw new Error("유효하지 않은 교사 인증 코드입니다. 가입이 불가능합니다.");
    }
  }

  // 1. Firebase Authentication에 사용자를 계정을 생성합니다.
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const user = userCredential.user;

  // 2. 가입 완료 시 Firestore의 'users' 컬렉션에 저장할 프로필 문서 데이터를 구성합니다.
  const userProfile: UserProfile = {
    uid: user.uid,
    email: email,
    name: name,
    role: role,
    createdAt: new Date(), // 로컬 시간 표시용 (서버 저장은 serverTimestamp를 권장하지만 타입 일치를 위해 Date 사용)
  };

  // 3. Firestore 데이터베이스에 사용자 고유 UID를 문서명으로 하여 프로필을 저장합니다.
  // doc(db, 'users', UID) -> 'users' 서랍장의 UID 칸에 문서를 기록
  await setDoc(doc(db, "users", user.uid), {
    ...userProfile,
    createdAt: serverTimestamp(), // 서버 기준의 정확한 생성 시각 기록
  });

  return userProfile;
}

/**
 * 2. 로그인 함수 (Sign In)
 * 
 * @param data - 이메일, 비밀번호
 * @returns 로그인된 사용자의 Firestore 프로필 정보
 */
export async function signInUser(data: SignInData): Promise<UserProfile> {
  const { email, password } = data;

  // 1. 이메일과 비밀번호로 신원 인증을 거칩니다.
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  const user = userCredential.user;

  // 2. 인증 완료 후, Firestore의 'users' 컬렉션에서 해당 사용자의 상세 프로필(역할 정보 포함)을 가져옵니다.
  const docRef = doc(db, "users", user.uid);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) {
    throw new Error("사용자 프로필을 찾을 수 없습니다. 데이터베이스 오류입니다.");
  }

  // 데이터베이스에 담겨 있는 사용자 프로필 정보를 반환합니다.
  return docSnap.data() as UserProfile;
}

/**
 * 3. 로그아웃 함수 (Sign Out)
 */
export async function signOutUser(): Promise<void> {
  // Firebase Authentication 세션을 완전히 끊어냅니다.
  await firebaseSignOut(auth);
}
