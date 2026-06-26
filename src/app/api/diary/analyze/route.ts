import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

/**
 * .env.local 파일에서 발급받은 Gemini API Key를 불러옵니다.
 * 서버 전용 변수이므로 클라이언트에 절대 노출되지 않습니다.
 */
const apiKey = process.env.GEMINI_API_KEY;

// API Key가 설정되어 있지 않은 경우, 친절한 경고를 로그에 출력합니다.
if (!apiKey || apiKey === "YOUR_GEMINI_API_KEY_HERE") {
  console.warn("⚠️ [Gemini API] API Key가 설정되지 않았습니다. .env.local 파일을 확인해 주세요.");
}

// Google Generative AI 인스턴스를 안전하게 초기화합니다.
const genAI = new GoogleGenerativeAI(apiKey || "");

/**
 * POST /api/diary/analyze
 * 
 * 학생이 일기를 전송하면, 이 일기를 분석하여 감정 태그와 위로 편지를 반환합니다.
 */
export async function POST(request: Request) {
  try {
    // 1. 클라이언트가 보낸 일기 본문(content)을 파싱합니다.
    const { content } = await request.json();

    if (!content || content.trim() === "") {
      return NextResponse.json(
        { error: "일기 내용이 비어있습니다. 분석할 수 없습니다." },
        { status: 400 }
      );
    }

    if (!apiKey || apiKey === "YOUR_GEMINI_API_KEY_HERE") {
      // API Key가 준비되지 않은 개발 초기 단계를 위한 테스트 가상 응답(Mock Response)
      return NextResponse.json({
        emotion: "평온",
        aiReply: "안녕하세요! 지금은 AI 선생님의 통신 열쇠(API Key)가 연결되지 않은 데모 모드입니다. .env.local 파일에 실제 Gemini API Key를 입력하시면 따뜻한 실제 위로 편지를 전달해 드릴 수 있어요. 오늘 하루 고생 많았어요!",
      });
    }

    // 2. Gemini 1.5 Flash 최신 경량 모델을 선택합니다.
    // 텍스트 분석 및 실시간 대화 피드백용으로 속도와 가성비가 가장 뛰어난 모델입니다.
    const model = genAI.getGenerativeModel({
      model: "gemini-3-flash-preview",
      // 구조화된 JSON 데이터만 뽑아내기 위해 응답 타입을 JSON으로 강제합니다.
      generationConfig: {
        responseMimeType: "application/json",
      },
    });

    // 3. AI에게 역할을 부여할 프롬프트(Prompt)를 구성합니다.
    const systemPrompt = `
      너는 학교에서 상처받거나 지친 학생들의 이야기를 들어주는 따뜻하고 공감 어린 '전문 상담교사(상담 선생님)'야.
      학생이 오늘 쓴 일기 내용을 읽고, 아래의 엄격한 가이드라인에 따라 마음을 치유해주는 답장을 보내줘.

      [가이드라인]
      1. 학생의 감정 상태를 분석하여 다음 5가지 단어 중 가장 알맞은 1가지를 고르시오: '기쁨', '슬픔', '화남', '불안', '평온'
      2. 학생에게 다정한 존댓말(~했군요, ~해요, 응원할게요)을 사용하여 3~5문장 내외의 마음을 다독이는 따뜻한 위로와 격려 편지를 쓰시오.
      3. 절대 다그치거나 훈계하지 말고, 학생의 감정을 온전히 수용하고 지지해 주시오.
      4. 응답은 반드시 다른 텍스트 없이 아래의 완벽한 JSON 포맷 하나로만 이루어져야 합니다.

      [응답 JSON 규격]
      {
        "emotion": "분석한 감정 단어 1개 (기쁨, 슬픔, 화남, 불안, 평온 중 하나)",
        "aiReply": "따뜻한 공감 편지 내용 (3~5문장)"
      }
    `;

    // 4. 시스템 지침과 함께 학생의 일기를 합쳐 Gemini API에 질문을 던집니다.
    const prompt = `
      ${systemPrompt}
      
      [학생의 오늘 일기]
      "${content}"
    `;

    const result = await model.generateContent(prompt);
    let responseText = result.response.text();

    // 혹시라도 AI가 마크다운(```json) 기호를 붙여서 응답할 경우를 대비해 강제로 제거합니다.
    responseText = responseText.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();

    // 5. AI가 응답한 JSON 문자열을 실제 자바스크립트 객체로 파싱합니다.
    let analysisResult;
    try {
      analysisResult = JSON.parse(responseText);
    } catch (parseError) {
      console.error("❌ [Gemini API] JSON 파싱 에러! AI 원본 응답:", responseText);
      throw new Error("AI 응답 형식이 잘못되었습니다 (JSON Parse Error).");
    }

    // 6. 성공적으로 파싱된 감정 및 답변 데이터를 프론트엔드로 반환합니다.
    return NextResponse.json({
      emotion: analysisResult.emotion || "평온",
      aiReply: analysisResult.aiReply || "오늘 하루도 참 고생이 많았어요. 제가 항상 곁에서 들어줄게요.",
    });

  } catch (error: any) {
    console.error("❌ [Gemini API] 일기 분석 도중 에러 발생:", error.message || error);
    return NextResponse.json(
      { error: `AI 분석 에러: ${error.message || "알 수 없는 오류"}` },
      { status: 500 }
    );
  }
}
