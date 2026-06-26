"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { signInUser } from "@/lib/auth-helpers";
import { Sparkles, Mail, Lock, LogIn, Heart } from "lucide-react";

/**
 * 서비스 메인 랜딩 및 로그인 페이지
 */
export default function HomePage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  // 입력 필드 상태 관리
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // UI 피드백 상태
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 세션이 감지되면 권한에 맞는 전용 대시보드로 자동 연결합니다.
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
   * 로그인 처리 핸들러
   */
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);

    if (!email || !password) {
      setErrorMsg("이메일과 비밀번호를 모두 입력해 주세요.");
      setIsSubmitting(false);
      return;
    }

    try {
      // lib/auth-helpers의 signInUser 호출
      await signInUser({ email, password });
      // 성공 시 useEffect에 의해 각 권한 페이지로 리다이렉트됩니다.
    } catch (error: any) {
      console.error("로그인 에러:", error);
      // Firebase 로그인 관련 오류 코드를 한글로 정제합니다.
      if (error.code === "auth/invalid-credential" || error.code === "auth/user-not-found" || error.code === "auth/wrong-password") {
        setErrorMsg("이메일 주소 또는 비밀번호가 일치하지 않습니다.");
      } else if (error.code === "auth/too-many-requests") {
        setErrorMsg("로그인 시도가 너무 많아 일시적으로 차단되었습니다. 잠시 후 다시 시도해 주세요.");
      } else {
        setErrorMsg("로그인 도중 오류가 발생했습니다. 입력 정보를 확인해 주세요.");
      }
      setIsSubmitting(false);
    }
  };

  // 초기 상태 로딩 시 깜빡임 방지용 로딩 스피너
  if (loading || (user && !isSubmitting)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070514]">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row min-h-screen items-center justify-center px-4 py-12 gap-12 max-w-5xl mx-auto">
      
      {/* 1. 왼쪽: 서비스 소개 구역 */}
      <div className="flex-1 text-center md:text-left space-y-6 max-w-md">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold tracking-wider">
          <Sparkles className="h-3.5 w-3.5" />
          AI 마음 치유 공간
        </div>
        
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-tight text-glow">
          오늘 당신의 마음에<br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">
            따뜻한 별
          </span>
          을 띄웁니다.
        </h1>
        
        <p className="text-base text-gray-300 leading-relaxed">
          마음 일기장은 학생들이 마음속의 솔직한 생각들을 써 내려가는 따뜻한 은하수 공간입니다.
          여러분이 일기를 쓰면, AI 상담 선생님이 진심 어린 감정 분석과 함께 깊은 공감의 위로 편지를 전해 드립니다.
        </p>

        <div className="flex items-center justify-center md:justify-start gap-2.5 text-xs text-gray-400">
          <Heart className="h-4 w-4 text-secondary fill-secondary animate-pulse" />
          <span>선생님이 여러분의 소중한 마음 일기를 지켜보고 응원합니다.</span>
        </div>
      </div>

      {/* 2. 오른쪽: 로그인 폼 카드 구역 */}
      <div className="w-full max-w-md glass-card p-8 relative">
        {/* 장식용 뒷배경 라이트 오라 */}
        <div className="absolute -bottom-12 -right-12 w-36 h-36 bg-secondary/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="mb-6">
          <h2 className="text-xl font-bold text-white">마음 일기장 로그인</h2>
          <p className="text-xs text-gray-400 mt-1">등록된 계정 정보로 로그인해 주세요.</p>
        </div>

        {errorMsg && (
          <div className="mb-5 p-4 rounded-xl bg-red-950/40 border border-red-500/30 text-red-200 text-sm text-center">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          {/* 이메일 주소 */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-1.5">이메일 주소</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
                <Mail className="h-4 w-4" />
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@school.com"
                className="w-full pl-10 pr-4 py-3 glass-input text-sm"
                required
              />
            </div>
          </div>

          {/* 비밀번호 */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-1.5">비밀번호</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
                <Lock className="h-4 w-4" />
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-3 glass-input text-sm"
                required
              />
            </div>
          </div>

          {/* 로그인 버튼 */}
          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full py-3.5 px-4 rounded-xl text-sm font-semibold text-white transition-all flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover shadow-lg shadow-primary/20 hover:shadow-primary/40`}
          >
            {isSubmitting ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
            ) : (
              <>
                입장하기
                <LogIn className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {/* 회원가입으로 전환하는 푸터 */}
        <div className="text-center mt-6 text-sm text-gray-400">
          처음 오셨나요?{" "}
          <Link href="/register" className="font-semibold text-secondary hover:underline hover:text-white transition-colors">
            무료 회원가입
          </Link>
        </div>
      </div>
      
    </div>
  );
}
