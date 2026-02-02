"""AI 라우터"""
from fastapi import APIRouter, HTTPException, Depends
from app.models.schemas import (
    AIRespondRequest,
    AIRespondResponse,
    AIContinueRequest,
    AIContinueResponse,
    AIAdviceRequest,
    AIAdviceResponse,
    ExtractMemoryRequest,
    ExtractMemoryResponse,
)
from app.services.groq_service import GroqService
from app.services.supabase_service import SupabaseService
from app.config import get_settings

router = APIRouter(prefix="/ai", tags=["AI"])


def get_groq_service() -> GroqService:
    settings = get_settings()
    return GroqService(api_key=settings.groq_api_key)


def get_supabase_service() -> SupabaseService:
    settings = get_settings()
    return SupabaseService(url=settings.supabase_url, key=settings.supabase_service_key)


@router.post("/respond", response_model=AIRespondResponse)
async def respond_to_diary(
    request: AIRespondRequest,
    groq: GroqService = Depends(get_groq_service),
    supabase: SupabaseService = Depends(get_supabase_service),
):
    """일기에 대한 AI 응답 생성"""
    try:
        # 사용자 정보 조회
        user_info = supabase.get_user(request.user_id)
        if not user_info:
            raise HTTPException(status_code=404, detail="User not found")

        # 메모리와 최근 일기 조회
        memories = supabase.get_memories(request.user_id)
        recent_diaries = supabase.get_recent_diaries(request.user_id, limit=5)
        
        # 현재 일기 제외
        recent_diaries = [d for d in recent_diaries if d.get('id') != request.diary_id]

        # AI 응답 생성
        response = groq.generate_response(
            content=request.content,
            user_info=user_info,
            memories=memories,
            recent_diaries=recent_diaries,
        )

        # AI 응답 저장
        supabase.update_diary_ai_response(request.diary_id, response)

        # 메모리 추출 및 저장 (백그라운드로 처리할 수도 있음)
        try:
            new_memories = groq.extract_memories(request.content, memories)
            for memory in new_memories:
                supabase.save_memory(
                    user_id=request.user_id,
                    category=memory.get('category'),
                    content=memory.get('content'),
                    source_diary_id=request.diary_id,
                )
        except Exception as e:
            # 메모리 추출 실패해도 응답은 반환
            print(f"Memory extraction failed: {e}")

        return AIRespondResponse(**response)

    except Exception as e:
        print(f"AI respond error: {e}")
        # 에러 시 기본 응답 반환
        return AIRespondResponse(
            empathy="오늘 하루도 수고 많았어요.",
            observation="",
            options=["더 이야기하기", "그냥 넘기기", "조언 듣기"],
        )


@router.post("/continue", response_model=AIContinueResponse)
async def continue_conversation(
    request: AIContinueRequest,
    groq: GroqService = Depends(get_groq_service),
    supabase: SupabaseService = Depends(get_supabase_service),
):
    """대화 이어가기"""
    try:
        # 사용자 정보 조회
        user_info = supabase.get_user(request.user_id)
        if not user_info:
            raise HTTPException(status_code=404, detail="User not found")

        # 일기 조회
        diary = supabase.get_diary(request.diary_id)
        if not diary:
            raise HTTPException(status_code=404, detail="Diary not found")

        # 메모리와 대화 기록 조회
        memories = supabase.get_memories(request.user_id)
        conversations = supabase.get_conversations(request.diary_id)

        # AI 응답 생성
        response = groq.continue_conversation(
            diary_content=diary.get('content', ''),
            message=request.message,
            user_info=user_info,
            memories=memories,
            conversations=conversations,
        )

        return AIContinueResponse(response=response)

    except Exception as e:
        print(f"AI continue error: {e}")
        return AIContinueResponse(response="죄송해요, 잠시 문제가 생겼어요. 다시 말씀해주실래요?")


@router.post("/advice", response_model=AIAdviceResponse)
async def get_advice(
    request: AIAdviceRequest,
    groq: GroqService = Depends(get_groq_service),
    supabase: SupabaseService = Depends(get_supabase_service),
):
    """조언 요청"""
    try:
        # 사용자 정보 조회
        user_info = supabase.get_user(request.user_id)
        if not user_info:
            raise HTTPException(status_code=404, detail="User not found")

        # 일기 조회
        diary = supabase.get_diary(request.diary_id)
        if not diary:
            raise HTTPException(status_code=404, detail="Diary not found")

        # 메모리와 대화 기록 조회
        memories = supabase.get_memories(request.user_id)
        conversations = supabase.get_conversations(request.diary_id)

        # 조언 생성
        advice = groq.generate_advice(
            diary_content=diary.get('content', ''),
            user_info=user_info,
            memories=memories,
            conversations=conversations,
        )

        return AIAdviceResponse(advice=advice)

    except Exception as e:
        print(f"AI advice error: {e}")
        return AIAdviceResponse(advice="지금은 큰 결정보다, 오늘 하루를 잘 마무리하는 것부터 시작해보는 건 어떨까요?")


@router.post("/extract-memory", response_model=ExtractMemoryResponse)
async def extract_memory(
    request: ExtractMemoryRequest,
    groq: GroqService = Depends(get_groq_service),
    supabase: SupabaseService = Depends(get_supabase_service),
):
    """일기에서 메모리 추출"""
    try:
        # 기존 메모리 조회
        existing_memories = supabase.get_memories(request.user_id)

        # 메모리 추출
        new_memories = groq.extract_memories(request.content, existing_memories)

        # 메모리 저장
        saved_memories = []
        for memory in new_memories:
            saved = supabase.save_memory(
                user_id=request.user_id,
                category=memory.get('category'),
                content=memory.get('content'),
                source_diary_id=request.diary_id,
            )
            if saved:
                saved_memories.append(memory)

        return ExtractMemoryResponse(memories=saved_memories)

    except Exception as e:
        print(f"Memory extraction error: {e}")
        return ExtractMemoryResponse(memories=[])
