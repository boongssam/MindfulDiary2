"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { UserProfile } from "@/types/auth";

// 인증 컨텍스트가 하위 컴포넌트에 넘겨줄 데이터의 타입 규격 정의
interface AuthContextType {
  user: UserProfile | null;  // 로그인된 사용자의 상세 프로필 (비로그인 시 null)
  loading: boolean;          // 프로필 정보 로드 완료 여부
}

// 1. 빈 보관소(Context)를 생성합니다.
const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
});

/**
 * 2. 인증 제공자(Provider) 컴포넌트
 * 
 * 웹앱의 최상단(레이아웃)을 감싸서 하위의 모든 페이지들이
 * 실시간으로 사용자의 로그인 상태 및 프로필 정보를 참조할 수 있게 공급합니다.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    // Firebase Authentication의 인증 상태 변화(로그인, 로그아웃 등)를 구독합니다.
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      try {
        if (firebaseUser) {
          // A. 로그인이 확인된 경우: Firestore의 'users' 컬렉션에서 해당 사용자의 상세 역할을 조회합니다.
          const docRef = doc(db, "users", firebaseUser.uid);
          const docSnap = await getDoc(docRef);

          if (docSnap.exists()) {
            // DB에 가입 정보 프로필이 있으면 상태에 저장합니다.
            setUser(docSnap.data() as UserProfile);
          } else {
            // 회원가입 프로세스 실패 등으로 프로필이 누락된 비정상적인 상황에 대응합니다.
            console.error("Firestore에서 사용자 프로필을 찾을 수 없습니다.");
            setUser(null);
          }
        } else {
          // B. 로그아웃된 경우: 사용자 정보 및 역할을 제거합니다.
          setUser(null);
        }
      } catch (error) {
        console.error("인증 상태 로딩 중 오류 발생:", error);
        setUser(null);
      } finally {
        // 데이터 조회가 끝나면 로딩 상태를 완료로 변경하여 화면 잠금을 풉니다.
        setLoading(false);
      }
    });

    // 컴포넌트가 사라질 때(Unmount) 리스너 구독을 취소하여 메모리 누수를 방지합니다.
    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * 3. 커스텀 훅 (useAuth)
 * 
 * 개발자들이 다른 페이지 컴포넌트 안에서 아주 편리하게 
 * 'const { user } = useAuth()' 형태로 사용자 정보를 꺼내 쓰도록 도와줍니다.
 */
export function useAuth() {
  return useContext(AuthContext);
}
