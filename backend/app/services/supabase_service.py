"""Supabase 서비스"""
from supabase import create_client, Client


class SupabaseService:
    def __init__(self, url: str, key: str):
        self.client: Client = create_client(url, key)

    def get_user(self, user_id: str) -> dict | None:
        """사용자 정보 조회"""
        response = self.client.table('users').select('*').eq('id', user_id).single().execute()
        return response.data

    def get_memories(self, user_id: str) -> list:
        """활성화된 메모리 조회"""
        response = self.client.table('memories').select('*').eq('user_id', user_id).eq('is_active', True).execute()
        return response.data or []

    def get_recent_diaries(self, user_id: str, limit: int = 5) -> list:
        """최근 일기 조회"""
        response = (
            self.client.table('diaries')
            .select('*')
            .eq('user_id', user_id)
            .order('created_at', desc=True)
            .limit(limit)
            .execute()
        )
        return response.data or []

    def get_diary(self, diary_id: str) -> dict | None:
        """일기 조회"""
        response = self.client.table('diaries').select('*').eq('id', diary_id).single().execute()
        return response.data

    def get_conversations(self, diary_id: str) -> list:
        """대화 기록 조회"""
        response = (
            self.client.table('conversations')
            .select('*')
            .eq('diary_id', diary_id)
            .order('created_at', desc=False)
            .execute()
        )
        return response.data or []

    def save_memory(self, user_id: str, category: str, content: str, source_diary_id: str | None = None) -> dict:
        """메모리 저장"""
        response = self.client.table('memories').insert({
            'user_id': user_id,
            'category': category,
            'content': content,
            'source_diary_id': source_diary_id,
        }).execute()
        return response.data[0] if response.data else {}

    def update_diary_ai_response(self, diary_id: str, ai_response: dict) -> dict:
        """일기의 AI 응답 업데이트"""
        response = (
            self.client.table('diaries')
            .update({'ai_response': ai_response})
            .eq('id', diary_id)
            .execute()
        )
        return response.data[0] if response.data else {}
