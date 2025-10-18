from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class NoteCreate(BaseModel):
    title: str
    content: str
    image_id: Optional[str] = None
    audio_id: Optional[str] = None

class NoteUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    image_id: Optional[str] = None
    audio_id: Optional[str] = None

class NoteDB(NoteCreate):
    id: str
    created_at: datetime
