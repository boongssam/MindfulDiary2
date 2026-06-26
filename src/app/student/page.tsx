"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { signOutUser } from "@/lib/auth-helpers";
import { collection, addDoc, query, where, orderBy, getDocs, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { DiaryEntry } from "@/types/diary";
import { 
  Sparkles, LogOut, BookOpen, Send, History, Heart, 
  Smile, Frown, Flame, AlertCircle, Compass 
} from "lucide-react";

/**
 * 학생 전용 일기 쓰기 및 히스토리 조회 화면
 */
export default function StudentPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  // 입력 양식 상태 변수
  const [content, setContent] = useState("");
  
  // 비동기 처리 상태 변수
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentResult, setCurrentResult] = useState<{ emotion: string; aiReply: string } | null>(null);
  
  // 과거 일기 기록 상태 변수
  const [diaryList, setDiaryList] = useState<DiaryEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [selectedDiary, setSelectedDiary] = useState<DiaryEntry | null>(null);

  // 1. 학생 권한 가드: 로그인 상태 및 권한을 실시간 검증합니다.
  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push("/");
      } else if (user.role !== "student") {
        router.push("/teacher"); // 교사라면 교사용 페이지로 이탈시킴
      } else {
        // 학생이 정상 로그인 상태인 경우 과거 일기 내역을 로드합니다.
        fetchDiaries();
      }
    }
  }, [user, loading, router]);

  /**
   * Firestore에서 현재 로그인한 학생이 썼던 과거 일기 목록을 긁어옵니다.
   */
  const fetchDiaries = async () => {
    if (!user) return;
    setHistoryLoading(true);
    try {
      // diaries 컬렉션에서 studentUid가 일치하는 문서들을 생성시간 역순(최신순)으로 정렬하여 조회
      const q = query(
        collection(db, "diaries"),
        where("studentUid", "==", user.uid),
        orderBy("createdAt", "desc")
      );
      const querySnapshot = await getDocs(q);
      const list: DiaryEntry[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        list.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt ? data.createdAt.toDate() : new Date(), // Firestore Timestamp를 JS Date로 변환
        } as DiaryEntry);
      });
      setDiaryList(list);
    } catch (error) {
      console.error("과거 일기 목록을 불러오는 도중 오류 발생:", error);
    } finally {
      setHistoryLoading(false);
    }
  };

  /**
   * 일기 제출 및 AI 분석 트리거 핸들러
   */
  const handleSaveDiary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !user) return;

    setIsAnalyzing(true);
    setCurrentResult(null);

    try {
      // 1. Next.js WAS 백엔드(/api/diary/analyze)로 일기 분석 API 호출
      const response = await fetch("/api/diary/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      if (!response.ok) {
        throw new Error("AI 분석 요청에 실패했습니다.");
      }

      const result = await response.json(); // { emotion, aiReply }

      // 2. 분석 완료된 데이터와 일기 본문을 묶어 Firestore 'diaries' 컬렉션에 추가 기록
      await addDoc(collection(db, "diaries"), {
        studentUid: user.uid,
        studentName: user.name,
        content: content,
        emotion: result.emotion,
        aiReply: result.aiReply,
        createdAt: serverTimestamp(), // 정확한 서버 타임스탬프 부여
      });

      // 3. 현재 화면에 AI 답변 결과 카드 노출
      setCurrentResult({
        emotion: result.emotion,
        aiReply: result.aiReply,
      });

      // 4. 성공 시 입력 영역 초기화 및 히스토리 리스트 갱신
      setContent("");
      fetchDiaries();

    } catch (error: any) {
      alert(error.message || "오류가 발생했습니다. 다시 시도해 주세요.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  /**
   * 로그아웃 처리 핸들러
   */
  const handleLogout = async () => {
    if (confirm("정말 로그아웃 하시겠습니까?")) {
      await signOutUser();
      router.push("/");
    }
  };

  /**
   * 감정 상태별 아이콘과 뱃지 색상을 반환하는 유틸리티
   */
  const getEmotionDetails = (emotion: string) => {
    switch (emotion) {
      case "기쁨":
        return { icon: <Smile className="h-4 w-4" />, bg: "bg-yellow-500/10 text-yellow-300 border-yellow-500/35" };
      case "슬픔":
        return { icon: <Frown className="h-4 w-4" />, bg: "bg-blue-500/10 text-blue-300 border-blue-500/35" };
      case "화남":
        return { icon: <Flame className="h-4 w-4" />, bg: "bg-red-500/10 text-red-300 border-red-500/35" };
      case "불안":
        return { icon: <AlertCircle className="h-4 w-4" />, bg: "bg-orange-500/10 text-orange-300 border-orange-500/35" };
      case "평온":
        default:
        return { icon: <Compass className="h-4 w-4" />, bg: "bg-purple-500/10 text-purple-300 border-purple-500/35" };
    }
  };

  // 로딩 가드 중일 때는 페이지 깜빡임 제어
  if (loading || !user || user.role !== "student") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070514]">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      {/* 1. 상단 글로벌 네비게이션 헤더 */}
      <header className="glass-card rounded-none border-b border-white/5 py-4 px-6 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-xl text-primary">
              <BookOpen className="h-5 w-5" />
            </div>
            <h1 className="text-lg font-bold text-white tracking-wide text-glow">
              {user.name} 학생의 마음 방
            </h1>
          </div>
          
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-white/5 hover:bg-red-950/20 text-gray-300 hover:text-red-400 border border-white/5 hover:border-red-500/20 transition-all"
          >
            <LogOut className="h-3.5 w-3.5" />
            로그아웃
          </button>
        </div>
      </header>

      {/* 2. 메인 바디 영역 (좌우 2분할 레이아웃) */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* [A] 좌측 2칸: 일기 작성 및 AI 피드백 노출 공간 */}
        <div className="md:col-span-2 space-y-8">
          
          {/* 일기 작성 카드 */}
          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Heart className="h-5 w-5 text-secondary fill-secondary" />
              <h2 className="text-lg font-bold text-white">오늘 어떤 하루를 보냈나요?</h2>
            </div>

            <form onSubmit={handleSaveDiary} className="space-y-4">
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="오늘 하루의 기분, 기뻤던 일, 혹은 힘들었던 고민들을 솔직하게 적어보세요. AI 상담 선생님이 가만히 들어줄게요..."
                className="w-full h-48 p-4 glass-input text-sm resize-none leading-relaxed"
                maxLength={1000}
                required
                disabled={isAnalyzing}
              />
              
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">
                  {content.length} / 1000자
                </span>
                
                <button
                  type="submit"
                  disabled={isAnalyzing || !content.trim()}
                  className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-semibold text-white transition-all ${
                    isAnalyzing || !content.trim()
                      ? "bg-gray-800 text-gray-500 cursor-not-allowed border border-white/5"
                      : "bg-gradient-to-r from-primary to-secondary hover:brightness-110 shadow-lg shadow-primary/20"
                  }`}
                >
                  {isAnalyzing ? (
                    <>
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
                      AI 선생님 분석 중...
                    </>
                  ) : (
                    <>
                      일기 제출하고 답장받기
                      <Send className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* AI 피드백 답장 편지 카드 (실시간 제출 완료 시 등장) */}
          {currentResult && (
            <div className="glass-card p-6 border-primary/30 bg-primary/5 animate-[fadeIn_0.4s_ease-out] relative overflow-hidden">
              {/* 장식용 발광 별 데코 */}
              <div className="absolute top-4 right-4 text-secondary/30">
                <Sparkles className="h-8 w-8 animate-pulse" />
              </div>

              <div className="flex items-center gap-3 mb-4">
                <span className="text-xs text-gray-400">분석된 오늘의 내 감정:</span>
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${getEmotionDetails(currentResult.emotion).bg}`}>
                  {getEmotionDetails(currentResult.emotion).icon}
                  {currentResult.emotion}
                </span>
              </div>

              <div className="space-y-3">
                <h3 className="font-bold text-white text-sm flex items-center gap-1.5">
                  💌 AI 마음 상담 선생님의 편지
                </h3>
                <p className="text-sm text-gray-100 leading-relaxed bg-white/5 p-4 rounded-xl border border-white/5 whitespace-pre-line">
                  {currentResult.aiReply}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* [B] 우측 1칸: 과거 일기 타임라인 */}
        <div className="space-y-6">
          <div className="glass-card p-6 h-[calc(100vh-12rem)] flex flex-col">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/5">
              <History className="h-5 w-5 text-gray-400" />
              <h2 className="text-lg font-bold text-white">나의 마음 기록첩</h2>
            </div>

            {/* 타임라인 목록 영역 */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {historyLoading ? (
                <div className="flex h-full items-center justify-center">
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent"></span>
                </div>
              ) : diaryList.length === 0 ? (
                <div className="text-center text-xs text-gray-500 py-12">
                  작성된 일기가 없습니다.<br />첫 일기를 작성해 보세요.
                </div>
              ) : (
                diaryList.map((diary) => (
                  <button
                    key={diary.id}
                    onClick={() => setSelectedDiary(diary)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all glass-card-interactive flex flex-col gap-2 ${
                      selectedDiary?.id === diary.id
                        ? "bg-primary/10 border-primary/40 shadow-lg shadow-primary/15"
                        : "bg-white/3 border-white/5"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-gray-400">
                        {diary.createdAt ? new Date(diary.createdAt).toLocaleDateString("ko-KR", {
                          month: "short",
                          day: "numeric",
                          weekday: "short"
                        }) : ""}
                      </span>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] border ${getEmotionDetails(diary.emotion).bg}`}>
                        {getEmotionDetails(diary.emotion).icon}
                        {diary.emotion}
                      </span>
                    </div>
                    <p className="text-xs text-gray-200 line-clamp-2 leading-relaxed">
                      {diary.content}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      </main>

      {/* 3. 과거 일기 상세 내용 팝업 모달 */}
      {selectedDiary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
          <div className="w-full max-w-2xl glass-card p-6 border-white/10 relative">
            
            {/* 상단 닫기 */}
            <div className="flex items-center justify-between mb-5 pb-3 border-b border-white/5">
              <span className="text-xs text-gray-400">
                {selectedDiary.createdAt ? new Date(selectedDiary.createdAt).toLocaleString("ko-KR", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit"
                }) : ""} 작성 기록
              </span>
              <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs border ${getEmotionDetails(selectedDiary.emotion).bg}`}>
                {getEmotionDetails(selectedDiary.emotion).icon}
                {selectedDiary.emotion}
              </span>
            </div>

            {/* 본문 레이아웃 */}
            <div className="space-y-5 max-h-[60vh] overflow-y-auto pr-1">
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold text-gray-400">내가 쓴 일기</h4>
                <div className="text-sm text-gray-100 bg-white/3 p-4 rounded-xl border border-white/5 whitespace-pre-line leading-relaxed">
                  {selectedDiary.content}
                </div>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-xs font-bold text-primary">상담 선생님의 공감 편지</h4>
                <div className="text-sm text-gray-100 bg-primary/5 p-4 rounded-xl border border-primary/20 whitespace-pre-line leading-relaxed">
                  {selectedDiary.aiReply}
                </div>
              </div>
            </div>

            {/* 하단 닫기 버튼 */}
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setSelectedDiary(null)}
                className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/5 transition-all"
              >
                기록첩 닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
