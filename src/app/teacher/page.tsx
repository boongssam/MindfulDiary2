"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { signOutUser } from "@/lib/auth-helpers";
import { collection, query, orderBy, getDocs, doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { DiaryEntry } from "@/types/diary";
import { 
  GraduationCap, LogOut, Search, Filter, Calendar, FileText, 
  Smile, Frown, Flame, AlertCircle, Compass, Sparkles, MessageSquare, ClipboardEdit
} from "lucide-react";

/**
 * 교사용 일기 통합 조회 및 감정 통계 대시보드 페이지
 */
export default function TeacherPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  // 데이터 상태 변수
  const [allDiaries, setAllDiaries] = useState<DiaryEntry[]>([]);
  const [diariesLoading, setDiariesLoading] = useState(true);

  // 검색 및 필터링 상태 변수
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEmotionFilter, setSelectedEmotionFilter] = useState<string | null>(null);

  // 상세 보기 및 메모용 모달 상태
  const [activeDiary, setActiveDiary] = useState<DiaryEntry | null>(null);
  const [careMemo, setCareMemo] = useState("");
  const [isUpdatingMemo, setIsUpdatingMemo] = useState(false);

  // 1. 교사 권한 가드: 로그인 유무 및 교사 권한 여부를 체크합니다.
  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push("/");
      } else if (user.role !== "teacher") {
        router.push("/student"); // 학생이라면 학생용 화면으로 추방
      } else {
        // 교사 권한 검증 성공 시 전체 데이터 로드
        fetchAllDiaries();
      }
    }
  }, [user, loading, router]);

  /**
   * Firestore에서 모든 학생들이 쓴 일기장 데이터를 일괄 조회합니다.
   */
  const fetchAllDiaries = async () => {
    setDiariesLoading(true);
    try {
      const q = query(
        collection(db, "diaries"),
        orderBy("createdAt", "desc")
      );
      const querySnapshot = await getDocs(q);
      const list: DiaryEntry[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        list.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt ? data.createdAt.toDate() : new Date(),
        } as DiaryEntry);
      });
      setAllDiaries(list);
    } catch (error) {
      console.error("전체 일기 목록 로딩 중 에러:", error);
    } finally {
      setDiariesLoading(false);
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
   * [교사 메모 저장 기능] Firestore의 특정 일기 문서에 보살핌 메모를 기입/갱신합니다.
   */
  const handleSaveMemo = async () => {
    if (!activeDiary?.id) return;
    setIsUpdatingMemo(true);
    try {
      const diaryRef = doc(db, "diaries", activeDiary.id);
      
      // 1. Firestore 문서 필드 업데이트
      await updateDoc(diaryRef, {
        teacherMemo: careMemo,
      });

      // 2. 현재 열린 상세 정보 모달 상태 갱신
      setActiveDiary((prev) => prev ? { ...prev, teacherMemo: careMemo } as any : null);

      // 3. 메인 목록 데이터 갱신
      setAllDiaries((prevList) => 
        prevList.map((diary) => 
          diary.id === activeDiary.id ? { ...diary, teacherMemo: careMemo } as any : diary
        )
      );
      alert("보살핌 메모가 안전하게 저장되었습니다.");
    } catch (error) {
      console.error("교사 메모 업데이트 중 실패:", error);
      alert("메모 저장 중 오류가 발생했습니다.");
    } finally {
      setIsUpdatingMemo(false);
    }
  };

  /**
   * 특정 일기를 선택하여 상세 모달창을 띄우는 함수
   */
  const handleOpenDetailModal = (diary: any) => {
    setActiveDiary(diary);
    setCareMemo(diary.teacherMemo || ""); // 작성된 기존 메모가 있다면 불러오고, 없으면 공백
  };

  /**
   * 감정 통계 카드 연산을 수행합니다.
   */
  const getEmotionStats = () => {
    const stats = { 기쁨: 0, 슬픔: 0, 화남: 0, 불안: 0, 평온: 0 };
    allDiaries.forEach((d) => {
      const emo = d.emotion as keyof typeof stats;
      if (stats[emo] !== undefined) {
        stats[emo]++;
      }
    });
    return stats;
  };

  const emotionStats = getEmotionStats();

  /**
   * 감정 상태별 UI 리소스를 매핑합니다.
   */
  const getEmotionDetails = (emotion: string) => {
    switch (emotion) {
      case "기쁨":
        return { icon: <Smile className="h-4 w-4" />, bg: "bg-yellow-500/10 text-yellow-300 border-yellow-500/35", colorClass: "text-yellow-400" };
      case "슬픔":
        return { icon: <Frown className="h-4 w-4" />, bg: "bg-blue-500/10 text-blue-300 border-blue-500/35", colorClass: "text-blue-400" };
      case "화남":
        return { icon: <Flame className="h-4 w-4" />, bg: "bg-red-500/10 text-red-300 border-red-500/35", colorClass: "text-red-400" };
      case "불안":
        return { icon: <AlertCircle className="h-4 w-4" />, bg: "bg-orange-500/10 text-orange-300 border-orange-500/35", colorClass: "text-orange-400" };
      case "평온":
      default:
        return { icon: <Compass className="h-4 w-4" />, bg: "bg-purple-500/10 text-purple-300 border-purple-500/35", colorClass: "text-purple-400" };
    }
  };

  // 실시간 검색어 및 감정 필터를 거친 실제 노출 리스트
  const filteredDiaries = allDiaries.filter((diary) => {
    const matchesSearch = diary.studentName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          diary.content.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesEmotion = selectedEmotionFilter ? diary.emotion === selectedEmotionFilter : true;
    return matchesSearch && matchesEmotion;
  });

  // 로딩 시 깜빡임 차단
  if (loading || !user || user.role !== "teacher") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070514]">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      {/* 1. 상단 네비게이션 헤더 */}
      <header className="glass-card rounded-none border-b border-white/5 py-4 px-6 sticky top-0 z-45">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-secondary/15 rounded-xl text-secondary border border-secondary/25">
              <GraduationCap className="h-5 w-5" />
            </div>
            <h1 className="text-lg font-bold text-white tracking-wide text-glow">
              {user.name} 선생님의 마음 대시보드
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

      {/* 2. 대시보드 바디 */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 space-y-8">
        
        {/* [A] 상단: 마음 신호등 (학급 감정 현황판) */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-white">
            <Sparkles className="h-5 w-5 text-primary" />
            <h2 className="text-base font-bold">우리 학급 오늘의 마음 신호등</h2>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            {(["기쁨", "슬픔", "화남", "불안", "평온"] as const).map((emo) => {
              const count = emotionStats[emo];
              const details = getEmotionDetails(emo);
              const isSelected = selectedEmotionFilter === emo;
              
              return (
                <button
                  key={emo}
                  onClick={() => setSelectedEmotionFilter(isSelected ? null : emo)}
                  className={`p-4 rounded-xl border transition-all text-left flex flex-col justify-between h-24 ${
                    isSelected
                      ? "bg-white/10 border-white/30 shadow-lg shadow-white/5 scale-[1.03]"
                      : "glass-card glass-card-interactive"
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className={`p-1.5 rounded-lg bg-white/5 ${details.colorClass}`}>
                      {details.icon}
                    </span>
                    <span className="text-xs font-semibold text-gray-400">{emo}</span>
                  </div>
                  <div className="flex items-baseline gap-1 mt-2">
                    <span className="text-2xl font-extrabold text-white">{count}</span>
                    <span className="text-xs text-gray-400">건</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* [B] 중간: 검색 및 필터 컨트롤바 */}
        <section className="glass-card p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:max-w-md">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="학생 실명 또는 일기 본문 검색..."
              className="w-full pl-10 pr-4 py-2.5 glass-input text-xs"
            />
          </div>

          <div className="flex items-center gap-2.5 w-full md:w-auto justify-end">
            {selectedEmotionFilter && (
              <button
                onClick={() => setSelectedEmotionFilter(null)}
                className="text-[10px] px-2.5 py-1.5 rounded-lg border border-white/10 bg-white/5 text-gray-300 hover:text-white transition-all flex items-center gap-1"
              >
                필터 초기화
              </button>
            )}
            
            <div className="flex items-center gap-1.5 text-xs text-gray-400">
              <Filter className="h-3.5 w-3.5" />
              <span>검색 결과: <b className="text-white">{filteredDiaries.length}</b>건</span>
            </div>
          </div>
        </section>

        {/* [C] 하단: 학생 일기 리스트 테이블 */}
        <section className="glass-card overflow-hidden">
          {diariesLoading ? (
            <div className="flex py-20 items-center justify-center">
              <span className="h-8 w-8 animate-spin rounded-full border-3 border-secondary border-t-transparent"></span>
            </div>
          ) : filteredDiaries.length === 0 ? (
            <div className="text-center text-xs text-gray-500 py-20">
              조회 조건에 만족하는 학생의 일기 기록이 존재하지 않습니다.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-white/5 border-b border-white/5 text-gray-400 font-semibold">
                    <th className="py-4 px-6">작성 학생</th>
                    <th className="py-4 px-4">감정 분석</th>
                    <th className="py-4 px-4">일기 요약</th>
                    <th className="py-4 px-4">작성 일시</th>
                    <th className="py-4 px-4 text-center">관찰 관리</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredDiaries.map((diary: any) => {
                    const emoDetails = getEmotionDetails(diary.emotion);
                    return (
                      <tr 
                        key={diary.id} 
                        className="hover:bg-white/2 transition-colors cursor-pointer"
                        onClick={() => handleOpenDetailModal(diary)}
                      >
                        <td className="py-4 px-6 font-bold text-white">
                          {diary.studentName}
                        </td>
                        <td className="py-4 px-4">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] border ${emoDetails.bg}`}>
                            {emoDetails.icon}
                            {diary.emotion}
                          </span>
                        </td>
                        <td className="py-4 px-4 max-w-xs md:max-w-md truncate text-gray-300">
                          {diary.content}
                        </td>
                        <td className="py-4 px-4 text-gray-400">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-gray-500" />
                            {diary.createdAt ? new Date(diary.createdAt).toLocaleDateString("ko-KR", {
                              month: "2-digit",
                              day: "2-digit",
                              hour: "2-digit",
                              minute: "2-digit"
                            }) : ""}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation(); // 행 클릭 이벤트 버블링 방지
                              handleOpenDetailModal(diary);
                            }}
                            className={`px-3 py-1.5 rounded-lg font-semibold border transition-all text-[10px] ${
                              diary.teacherMemo 
                                ? "bg-secondary/15 text-secondary border-secondary/25 hover:bg-secondary/25"
                                : "bg-white/5 text-gray-300 border-white/10 hover:bg-white/10"
                            }`}
                          >
                            {diary.teacherMemo ? "관리 중" : "열람하기"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {/* 3. 일기 상세 분석 및 교사 피드백 메모 모달 */}
      {activeDiary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
          <div className="w-full max-w-4xl glass-card p-6 border-white/10 relative max-h-[90vh] flex flex-col">
            
            {/* 모달 상단 정보 */}
            <div className="flex items-center justify-between mb-5 pb-3 border-b border-white/5 flex-shrink-0">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <FileText className="h-5 w-5 text-secondary" />
                  {activeDiary.studentName} 학생의 일기 상세 관찰
                </h3>
                <p className="text-[10px] text-gray-400 mt-1">
                  작성 시각: {activeDiary.createdAt ? new Date(activeDiary.createdAt).toLocaleString("ko-KR") : ""}
                </p>
              </div>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${getEmotionDetails(activeDiary.emotion).bg}`}>
                {getEmotionDetails(activeDiary.emotion).icon}
                {activeDiary.emotion}
              </span>
            </div>

            {/* 모달 본문 (일기 내용 vs AI 답변 나란히 배치 및 교사용 보살핌 메모) */}
            <div className="flex-1 overflow-y-auto space-y-6 pr-1 my-2">
              
              {/* 왼쪽: 일기 본문 | 오른쪽: AI 공감 편지 (2단 레이아웃) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold text-gray-400 flex items-center gap-1">
                    <MessageSquare className="h-3.5 w-3.5" />
                    학생 작성 본문
                  </h4>
                  <div className="text-xs text-gray-200 bg-white/3 p-4 rounded-xl border border-white/5 whitespace-pre-line leading-relaxed h-52 overflow-y-auto">
                    {activeDiary.content}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold text-primary flex items-center gap-1">
                    💌 AI 상담 선생님 편지
                  </h4>
                  <div className="text-xs text-gray-200 bg-primary/5 p-4 rounded-xl border border-primary/20 whitespace-pre-line leading-relaxed h-52 overflow-y-auto">
                    {activeDiary.aiReply}
                  </div>
                </div>
              </div>

              {/* 하단: 교사 개별 보살핌 메모 작성 영역 */}
              <div className="space-y-1.5 border-t border-white/5 pt-4">
                <h4 className="text-xs font-bold text-secondary flex items-center gap-1">
                  <ClipboardEdit className="h-3.5 w-3.5" />
                  교사 보살핌 개입 기록 (비공개 메모)
                </h4>
                <p className="text-[10px] text-gray-400">
                  학생 상담 기록이나 조치 사항을 비공개 메모로 기록해 두실 수 있습니다. (학생 화면에는 절대 노출되지 않습니다.)
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={careMemo}
                    onChange={(e) => setCareMemo(e.target.value)}
                    placeholder="예: 방과 후에 가볍게 면담하고 격려해 주었음. 교우 관계 모니터링 필요."
                    className="flex-1 px-4 py-3 glass-input text-xs"
                    disabled={isUpdatingMemo}
                  />
                  <button
                    onClick={handleSaveMemo}
                    disabled={isUpdatingMemo}
                    className="px-5 py-3 bg-secondary hover:bg-secondary-hover text-white text-xs font-semibold rounded-xl shadow-lg shadow-secondary/20 transition-all flex items-center justify-center"
                  >
                    {isUpdatingMemo ? (
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
                    ) : (
                      "메모 저장"
                    )}
                  </button>
                </div>
              </div>

            </div>

            {/* 모달 하단 닫기 */}
            <div className="mt-4 pt-4 border-t border-white/5 flex justify-end flex-shrink-0">
              <button
                onClick={() => setActiveDiary(null)}
                className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/5 transition-all"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
