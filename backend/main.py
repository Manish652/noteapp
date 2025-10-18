from fastapi import FastAPI, HTTPException, UploadFile, File, Response
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from models import NoteCreate, NoteUpdate
from database import notes_collection, bucket
from bson import ObjectId
from datetime import datetime
import os
from io import BytesIO
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
from reportlab.lib.utils import ImageReader

app = FastAPI(title="PyNotes API")

# CORS for local frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = os.path.dirname(__file__)
FRONTEND_DIR = os.path.abspath(os.path.join(BASE_DIR, "..", "frontend"))
app.mount("/static", StaticFiles(directory=FRONTEND_DIR), name="static")

@app.get("/")
async def serve_index():
    index_path = os.path.join(FRONTEND_DIR, "index.html")
    if not os.path.exists(index_path):
        raise HTTPException(status_code=404, detail="Frontend not found")
    return FileResponse(index_path, media_type='text/html')

@app.post("/media/upload")
async def upload_media(file: UploadFile = File(...)):
    try:
        data = await file.read()
        content_type = file.content_type or "application/octet-stream"
        file_id = await bucket.upload_from_stream(
            file.filename or "upload.bin",
            data,
            metadata={"content_type": content_type},
        )
        return {"id": str(file_id)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Upload failed: {e}")

@app.get("/media/{file_id}")
async def get_media(file_id: str):
    try:
        oid = ObjectId(file_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid media id")
    try:
        stream = await bucket.open_download_stream(oid)
        data = await stream.read()
        content_type = (stream.metadata or {}).get("content_type", "application/octet-stream")
        return Response(content=data, media_type=content_type)
    except Exception:
        raise HTTPException(status_code=404, detail="Media not found")
@app.post("/notes")
async def create_note(note: NoteCreate):
    note_dict = note.dict()
    note_dict["created_at"] = datetime.utcnow()
    result = await notes_collection.insert_one(note_dict)
    return {"id": str(result.inserted_id)}

@app.get("/notes")
async def get_notes():
    notes = []
    async for note in notes_collection.find():
        note["id"] = str(note["_id"])
        del note["_id"]
        if note.get("image_id"):
            note["image_url"] = f"/media/{note['image_id']}"
        if note.get("audio_id"):
            note["audio_url"] = f"/media/{note['audio_id']}"
        notes.append(note)
    return notes

@app.get("/notes/{note_id}")
async def get_note(note_id: str):
    try:
        oid = ObjectId(note_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid note id")
    note = await notes_collection.find_one({"_id": oid})
    if note:
        note["id"] = str(note["_id"])
        del note["_id"]
        if note.get("image_id"):
            note["image_url"] = f"/media/{note['image_id']}"
        if note.get("audio_id"):
            note["audio_url"] = f"/media/{note['audio_id']}"
        return note
    raise HTTPException(status_code=404, detail="Note not found")

@app.delete("/notes/{note_id}")
async def delete_note(note_id: str):
    try:
        oid = ObjectId(note_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid note id")
    result = await notes_collection.delete_one({"_id": oid})
    if result.deleted_count == 1:
        return {"status": "deleted"}
    raise HTTPException(status_code=404, detail="Note not found")

@app.put("/notes/{note_id}")
async def update_note(note_id: str, update: NoteUpdate):
    try:
        oid = ObjectId(note_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid note id")
    update_dict = {k: v for k, v in update.dict(exclude_none=True).items()}
    if not update_dict:
        return {"status": "no_changes"}
    result = await notes_collection.update_one({"_id": oid}, {"$set": update_dict})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Note not found")
    return {"status": "updated"}

@app.get("/notes/{note_id}/download")
async def download_note(note_id: str):
    try:
        oid = ObjectId(note_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid note id")

    note = await notes_collection.find_one({"_id": oid})
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    title = note.get('title', 'Note')
    content = note.get('content', '')
    image_bytes = None

    img_id = note.get('image_id')
    if img_id:
        try:
            stream = await bucket.open_download_stream(ObjectId(img_id))
            image_bytes = await stream.read()
        except Exception:
            image_bytes = None

    buffer = BytesIO()
    c = canvas.Canvas(buffer, pagesize=letter)
    width, height = letter

    c.setFont("Helvetica-Bold", 18)
    c.drawString(72, height - 72, title)

    c.setFont("Helvetica", 12)
    text_obj = c.beginText(72, height - 100)
    max_chars = 90
    for paragraph in content.split("\n"):
        while paragraph:
            line = paragraph[:max_chars]
            paragraph = paragraph[max_chars:]
            text_obj.textLine(line)
        text_obj.textLine("")
    c.drawText(text_obj)

    if image_bytes:
        try:
            img = ImageReader(BytesIO(image_bytes))
            img_width, img_height = img.getSize()
            max_w = width - 144
            max_h = height / 2
            scale = min(max_w / img_width, max_h / img_height)
            draw_w = img_width * scale
            draw_h = img_height * scale
            c.drawImage(img, 72, 100, width=draw_w, height=draw_h, preserveAspectRatio=True, mask='auto')
        except Exception:
            pass

    c.showPage()
    c.save()
    pdf_bytes = buffer.getvalue()
    buffer.close()

    pdf_filename = f"{title}.pdf"
    headers = {
        "Content-Disposition": f"attachment; filename=\"{pdf_filename}\""
    }
    return Response(content=pdf_bytes, media_type='application/pdf', headers=headers)