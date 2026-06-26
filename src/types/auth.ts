/**
 * 사용자 역할 타입 (학생 또는 교사)
 */
export type UserRole = "student" | "teacher";

/**
 * 데이터베이스(Firestore)에 보관될 사용자 기본 프로필 규격
 */
export interface UserProfile {
  uid: string;         // 사용자의 고유 식별 UID (Firebase Auth에서 발급)
  email: string;       // 가입 이메일
  name: string;        // 학생 또는 교사의 이름
  role: UserRole;      // 계정 역할 (학생: 'student', 교사: 'teacher')
  createdAt: Date;     // 가입 일시
}

/**
 * 회원가입 시 클라이언트 폼으로부터 입력받을 데이터 규격
 */
export interface SignUpData {
  email: string;       // 가입 이메일
  password: string;    // 비밀번호
  name: string;        // 이름
  role: UserRole;      // 역할
  teacherCode?: string; // 교사인 경우 입력을 검증할 비밀 코드 (학생 가입 시엔 선택사항)
}

/**
 * 로그인 시 입력받을 데이터 규격
 */
export interface SignInData {
  email: string;       // 로그인 이메일
  password: string;    // 비밀번호
}
