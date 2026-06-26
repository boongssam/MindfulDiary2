/**
 * 학생들이 작성한 일기와 AI의 분석 결과가 데이터베이스에 보관될 때의 데이터 규격
 */
export interface DiaryEntry {
  id?: string;            // Firestore 문서의 고유 ID (데이터를 읽어올 때 매핑)
  studentUid: string;     // 일기를 작성한 학생의 고유 식별 UID
  studentName: string;    // 일기를 작성한 학생의 실명
  content: string;        // 일기 본문 내용
  emotion: string;        // Gemini가 분석해 준 대표 감정 (기쁨, 슬픔, 화남, 불안, 평온)
  aiReply: string;        // Gemini가 작성해 준 따뜻한 공감 편지 본문
  createdAt: any;         // 작성 시각 (Firestore의 Timestamp 객체 혹은 Date)
}
