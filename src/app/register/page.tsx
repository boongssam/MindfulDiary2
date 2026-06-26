"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { signUpUser } from "@/lib/auth-helpers";
import { UserRole } from "@/types/auth";
import { Sparkles, GraduationCap, User, Mail, Lock, KeyRound, ArrowRight } from "lucide-react";

/**
 * 회원가입 컴포넌트
 */
export default function RegisterPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  // 입력 양식 상태 변수 관리
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<UserRole>("student");
  const [teacherCode, setTeacherCode] = useState("");

  // UI 피드백을 위한 상태 변수
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 이미 로그인한 사용자라면 역할에 맞게 자동으로 대시보드로 튕겨냅니다. (Client-side Guard)
  useEffect(() => {
    if (!loading && user) {
      if (user.role === "teacher") {
        router.push("/teacher");
      } else {
        router.push("/student");
      }
    }
  }, [user, loading, router]);

  /**
   * 회원가입 폼 제출 핸들러
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);

    // 기본 데이터 유효성 검사
    if (!email || !password || !name) {
      setErrorMsg("모든 필수 입력 필드를 채워주세요.");
      setIsSubmitting(false);
      return;
    }

    if (password.length < 6) {
      setErrorMsg("비밀번호는 최소 6자 이상이어야 합니다.");
      setIsSubmitting(false);
      return;
    }

    if (role === "teacher" && !teacherCode) {
      setErrorMsg("교사 가입 시에는 교사 인증 코드가 필수입니다.");
      setIsSubmitting(false);
      return;
    }

    try {
      // lib/auth-helpers의 signUpUser 호출
      await signUpUser({
        email,
        password,
        name,
        role,
        teacherCode: role === "teacher" ? teacherCode : undefined,
      });

      // 가입 성공 시 useEffect에 의해 권한 대시보드로 자동 이동됩니다.
    } catch (error: any) {
      console.error("회원가입 에러:", error);
      // Firebase 에러 코드 한국어 정제
      if (error.code === "auth/email-already-in-use") {
        setErrorMsg("이미 사용 중인 이메일 주소입니다.");
      } else if (error.code === "auth/invalid-email") {
        setErrorMsg("올바르지 않은 이메일 형식입니다.");
      } else if (error.code === "auth/weak-password") {
        setErrorMsg("비밀번호가 지나치게 취약합니다.");
      } else {
        setErrorMsg(error.message || "가입 도중 예기치 못한 에러가 발생했습니다.");
      }
      setIsSubmitting(false);
    }
  };

  // 초기 로딩 상태에서는 화면 깜빡임 방지를 위해 로딩 스피너만 렌더링합니다.
  if (loading || (user && !isSubmitting)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070514]">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md glass-card p-8 relative overflow-hidden">
        {/* 상단 몽환적인 발광 오라 데코레이션 */}
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-primary/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-12 -left-12 w-32 h-32 bg-secondary/15 rounded-full blur-3xl pointer-events-none"></div>

        {/* 타이틀 헤더 */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3 bg-primary/10 rounded-2xl text-primary mb-3">
            <Sparkles className="h-6 w-6 animate-pulse" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white text-glow">마음 일기장 회원가입</h2>
          <p className="text-sm text-gray-400 mt-1">오늘 당신의 마음 이야기를 들려주세요</p>
        </div>

        {/* 오류 에러 메시지 알림판 */}
        {errorMsg && (
          <div className="mb-6 p-4 rounded-xl bg-red-950/40 border border-red-500/30 text-red-200 text-sm text-center">
            {errorMsg}
          </div>
        )}

        {/* 회원가입 폼 */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* 가입 역할 탭 토글 */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">가입 역할</label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-white/5 rounded-xl border border-white/5">
              <button
                type="button"
                onClick={() => { setRole("student"); setErrorMsg(null); }}
                className={`flex items-center justify-center py-2.5 rounded-lg text-sm font-medium transition-all ${
                  role === "student"
                    ? "bg-primary text-white shadow-lg shadow-primary/25"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                <User className="h-4 w-4 mr-2" />
                학생 가입
              </button>
              <button
                type="button"
                onClick={() => { setRole("teacher"); setErrorMsg(null); }}
                className={`flex items-center justify-center py-2.5 rounded-lg text-sm font-medium transition-all ${
                  role === "teacher"
                    ? "bg-secondary text-white shadow-lg shadow-secondary/25"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                <GraduationCap className="h-4 w-4 mr-2" />
                교사 가입
              </button>
            </div>
          </div>

          {/* 이름 입력 */}
          <div className="relative">
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-1.5">이름 (실명)</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
                <User className="h-4 w-4" />
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="홍길동"
                className="w-full pl-10 pr-4 py-3 glass-input text-sm"
                required
              />
            </div>
          </div>

          {/* 이메일 입력 */}
          <div className="relative">
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-1.5">이메일 주소</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
                <Mail className="h-4 w-4" />
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@school.com"
                className="w-full pl-10 pr-4 py-3 glass-input text-sm"
                required
              />
            </div>
          </div>

          {/* 비밀번호 입력 */}
          <div className="relative">
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-1.5">비밀번호</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
                <Lock className="h-4 w-4" />
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="6자 이상 입력"
                className="w-full pl-10 pr-4 py-3 glass-input text-sm"
                required
              />
            </div>
          </div>

          {/* 교사용 인증 코드 입력 (교사 선택시에만 슬라이드로 활성화) */}
          {role === "teacher" && (
            <div className="relative animate-[slideDown_0.2s_ease-out]">
              <label className="block text-xs font-semibold text-secondary uppercase tracking-wider mb-1.5">교사 검증 암호코드</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-secondary/75">
                  <KeyRound className="h-4 w-4" />
                </span>
                <input
                  type="password"
                  value={teacherCode}
                  onChange={(e) => setTeacherCode(e.target.value)}
                  placeholder="지정된 교사 코드를 입력하세요"
                  className="w-full pl-10 pr-4 py-3 glass-input text-sm border-secondary/35 focus:border-secondary focus:box-shadow-secondary"
                  required={role === "teacher"}
                />
              </div>
            </div>
          )}

          {/* 가입 제출 버튼 */}
          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full py-3.5 px-4 rounded-xl text-sm font-semibold text-white transition-all flex items-center justify-center gap-2 ${
              isSubmitting
                ? "bg-gray-700 cursor-not-allowed"
                : role === "teacher"
                ? "bg-secondary hover:bg-secondary-hover shadow-lg shadow-secondary/25 hover:shadow-secondary/45"
                : "bg-primary hover:bg-primary-hover shadow-lg shadow-primary/25 hover:shadow-primary/45"
            }`}
          >
            {isSubmitting ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
            ) : (
              <>
                가입 완료하기
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {/* 하단 로그인 이동 푸터 */}
        <div className="text-center mt-6 text-sm text-gray-400">
          이미 계정이 있으신가요?{" "}
          <Link href="/" className="font-semibold text-primary hover:underline hover:text-white transition-colors">
            로그인하기
          </Link>
        </div>
      </div>
    </div>
  );
}
