from pydantic import BaseModel
from typing import Optional, List
from enum import Enum


class MemoryCategory(str, Enum):
    emotion = "emotion"
    preference = "preference"
    fact = "fact"
    stress = "stress"


class AIRespondRequest(BaseModel):
    diary_id: str
    content: str
    user_id: str


class AIRespondResponse(BaseModel):
    empathy: str
    observation: str
    options: List[str]


class AIContinueRequest(BaseModel):
    diary_id: str
    message: str
    user_id: str


class AIContinueResponse(BaseModel):
    response: str


class AIAdviceRequest(BaseModel):
    diary_id: str
    user_id: str


class AIAdviceResponse(BaseModel):
    advice: str


class ExtractMemoryRequest(BaseModel):
    diary_id: str
    content: str
    user_id: str


class MemoryItem(BaseModel):
    category: MemoryCategory
    content: str


class ExtractMemoryResponse(BaseModel):
    memories: List[MemoryItem]


class UserInfo(BaseModel):
    id: str
    nickname: Optional[str] = None
    current_state: Optional[str] = None
    desired_feature: Optional[str] = None
    age: Optional[int] = None
    occupation: Optional[str] = None
    interests: Optional[List[str]] = None


class DiaryInfo(BaseModel):
    id: str
    content: str
    created_at: str


class MemoryInfo(BaseModel):
    category: str
    content: str


class ConversationInfo(BaseModel):
    role: str
    content: str
