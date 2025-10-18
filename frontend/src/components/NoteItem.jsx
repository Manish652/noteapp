import { useState } from 'react';
import { downloadNotePDF, deleteNote } from '../api';

export default function NoteItem({ note, onDeleted }) {
  const [expanded, setExpanded] = useState(false);

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this note?')) return;
    await deleteNote(note.id);
    onDeleted();
  };

  const handleDownload = () => downloadNotePDF(note.id, note.title);

  return (
    <div className="bg-white p-4 rounded-lg shadow-md flex flex-col gap-2">
      {/* Title (click to expand) */}
      <div
        onClick={() => setExpanded(!expanded)}
        className="cursor-pointer flex justify-between items-center"
      >
        <h3 className="font-semibold text-lg">{note.title}</h3>
        <span className="text-gray-500">{expanded ? '▲' : '▼'}</span>
      </div>

      {/* Expanded Content */}
      {expanded && (
        <div className="mt-2 flex flex-col sm:flex-row sm:justify-between gap-4">
          <div className="flex-1 space-y-2">
            <p>{note.content}</p>
            {note.image_url && (
              <img
                src={note.image_url}
                alt="note"
                className="max-w-xs rounded-md mt-2"
              />
            )}
            {note.audio_url && (
              <audio
                controls
                src={note.audio_url}
                className="mt-2 w-full sm:w-64"
                controlsList="nodownload noplaybackrate"
                onContextMenu={(e) => e.preventDefault()}
              />
            )}
          </div>

          <div className="flex flex-col gap-2 mt-2 sm:mt-0">
            <button
              onClick={handleDownload}
              className="px-3 py-1 bg-blue-500 text-white rounded-md hover:bg-blue-600"
            >
              Download
            </button>
            <button
              onClick={handleDelete}
              className="px-3 py-1 bg-red-500 text-white rounded-md hover:bg-red-600"
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
