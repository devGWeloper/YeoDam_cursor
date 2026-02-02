"""Groq AI 서비스"""
import json
import re
from groq import Groq
from app.prompts.templates import (
    SYSTEM_PROMPT,
    RESPOND_PROMPT,
    CONTINUE_PROMPT,
    ADVICE_PROMPT,
    EXTRACT_MEMORY_PROMPT,
    format_memories_section,
    format_recent_diaries_section,
    format_conversation_history,
)


class GroqService:
    def __init__(self, api_key: str):
        self.client = Groq(api_key=api_key)
        self.model = "llama-3.1-70b-versatile"  # 또는 "mixtral-8x7b-32768"

    def _call_groq(self, prompt: str, max_tokens: int = 1024) -> str:
        """Groq API 호출"""
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": prompt},
            ],
            max_tokens=max_tokens,
            temperature=0.7,
        )
        return response.choices[0].message.content

    def _extract_json(self, text: str) -> dict:
        """텍스트에서 JSON 추출"""
        # JSON 블록 찾기
        json_match = re.search(r'\{[\s\S]*\}', text)
        if json_match:
            try:
                return json.loads(json_match.group())
            except json.JSONDecodeError:
                pass
        
        # 실패 시 기본값 반환
        return {}

    def generate_response(
        self,
        content: str,
        user_info: dict,
        memories: list,
        recent_diaries: list,
    ) -> dict:
        """일기에 대한 AI 응답 생성"""
        
        # 사용자 상태 한글 변환
        state_map = {
            'good': '괜찮음',
            'okay': '그냥 그럼',
            'hard': '버거움',
        }
        feature_map = {
            'record': '기록',
            'comfort': '위로',
            'empathy': '공감',
            'advice': '조언',
        }
        
        current_state = state_map.get(user_info.get('current_state', ''), '알 수 없음')
        desired_feature = feature_map.get(user_info.get('desired_feature', ''), '알 수 없음')
        
        prompt = RESPOND_PROMPT.format(
            nickname=user_info.get('nickname') or '친구',
            current_state=current_state,
            desired_feature=desired_feature,
            memories_section=format_memories_section(memories),
            recent_diaries_section=format_recent_diaries_section(recent_diaries),
            content=content,
        )
        
        response_text = self._call_groq(prompt)
        result = self._extract_json(response_text)
        
        # 기본값 설정
        return {
            'empathy': result.get('empathy', '오늘 하루도 수고 많았어요.'),
            'observation': result.get('observation', ''),
            'options': result.get('options', ['더 이야기하기', '그냥 넘기기', '조언 듣기']),
        }

    def continue_conversation(
        self,
        diary_content: str,
        message: str,
        user_info: dict,
        memories: list,
        conversations: list,
    ) -> str:
        """대화 이어가기"""
        
        state_map = {
            'good': '괜찮음',
            'okay': '그냥 그럼',
            'hard': '버거움',
        }
        feature_map = {
            'record': '기록',
            'comfort': '위로',
            'empathy': '공감',
            'advice': '조언',
        }
        
        prompt = CONTINUE_PROMPT.format(
            nickname=user_info.get('nickname') or '친구',
            current_state=state_map.get(user_info.get('current_state', ''), '알 수 없음'),
            desired_feature=feature_map.get(user_info.get('desired_feature', ''), '알 수 없음'),
            memories_section=format_memories_section(memories),
            diary_content=diary_content,
            conversation_history=format_conversation_history(conversations),
            message=message,
        )
        
        return self._call_groq(prompt, max_tokens=512)

    def generate_advice(
        self,
        diary_content: str,
        user_info: dict,
        memories: list,
        conversations: list,
    ) -> str:
        """조언 생성"""
        
        state_map = {
            'good': '괜찮음',
            'okay': '그냥 그럼',
            'hard': '버거움',
        }
        feature_map = {
            'record': '기록',
            'comfort': '위로',
            'empathy': '공감',
            'advice': '조언',
        }
        
        conversation_section = ""
        if conversations:
            conversation_section = f"대화 내용:\n{format_conversation_history(conversations)}"
        
        prompt = ADVICE_PROMPT.format(
            nickname=user_info.get('nickname') or '친구',
            current_state=state_map.get(user_info.get('current_state', ''), '알 수 없음'),
            desired_feature=feature_map.get(user_info.get('desired_feature', ''), '알 수 없음'),
            memories_section=format_memories_section(memories),
            diary_content=diary_content,
            conversation_section=conversation_section,
        )
        
        return self._call_groq(prompt, max_tokens=512)

    def extract_memories(
        self,
        content: str,
        existing_memories: list,
    ) -> list:
        """일기에서 메모리 추출"""
        
        existing_str = "\n".join([
            f"- [{m.get('category')}] {m.get('content')}"
            for m in existing_memories
        ]) if existing_memories else "없음"
        
        prompt = EXTRACT_MEMORY_PROMPT.format(
            content=content,
            existing_memories=existing_str,
        )
        
        response_text = self._call_groq(prompt, max_tokens=512)
        result = self._extract_json(response_text)
        
        return result.get('memories', [])
