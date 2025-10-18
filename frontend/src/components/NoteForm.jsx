import { useRef, useState } from 'react';
import { createNote, uploadMedia } from '../api';

export default function NoteForm({ onNoteCreated }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [audioBlob, setAudioBlob] = useState(null);
  const [recording, setRecording] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  const onImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return setImageFile(null);
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      e.target.value = '';
      return;
    }
    setImageFile(file);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        setAudioBlob(new Blob(chunksRef.current, { type: 'audio/webm' }));
        stream.getTracks().forEach(track => track.stop());
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setRecording(true);
    } catch {
      alert('Microphone permission denied or recording failed.');
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const clearAudio = () => setAudioBlob(null);
  const clearImage = () => setImageFile(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return alert('Title and content required.');
    setSubmitting(true);
    try {
      const image_id = imageFile ? await uploadMedia(imageFile, imageFile.name) : null;
      const audio_id = audioBlob ? await uploadMedia(audioBlob, 'recording.webm') : null;
      await createNote({ title, content, image_id, audio_id });
      setTitle(''); setContent(''); setImageFile(null); setAudioBlob(null);
      onNoteCreated();
    } finally {
      setSubmitting(false);
    }
  };

  return (
<form
  onSubmit={handleSubmit}
  className="bg-white p-8 rounded-2xl shadow-lg space-y-6 max-w-2xl mx-auto"
>
  <h2 className="text-2xl font-bold text-gray-700 text-center">Create a New Note</h2>

  {/* Title */}
  <input
    type="text"
    placeholder="Title"
    value={title}
    onChange={(e) => setTitle(e.target.value)}
    className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:ring-2 focus:ring-blue-400 focus:outline-none text-gray-700 placeholder-gray-400"
  />

  {/* Content */}
  <textarea
    placeholder="Content"
    value={content}
    onChange={(e) => setContent(e.target.value)}
    className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:ring-2 focus:ring-blue-400 focus:outline-none text-gray-700 placeholder-gray-400 resize-none h-32"
  />

  {/* Media Section */}
  <div className="flex flex-col sm:flex-row gap-6 items-start">
    {/* Image Upload */}
    <div className="flex flex-col w-full sm:w-1/2">
      <label className="mb-2 font-medium text-gray-600">Upload Image</label>
      <input
        type="file"
        accept="image/*"
        onChange={onImageChange}
        className="border border-gray-300 rounded-lg px-3 py-2 cursor-pointer hover:border-blue-400"
      />
      {imageFile && (
        <div className="flex items-center justify-between mt-2 bg-gray-100 p-2 rounded-md">
          <span className="text-sm text-gray-700 truncate">{imageFile.name}</span>
          <button
            type="button"
            onClick={clearImage}
            className="text-red-500 font-semibold hover:underline"
          >
            Remove
          </button>
        </div>
      )}
    </div>

    {/* Audio Recorder */}
    <div className="flex flex-col w-full sm:w-1/2 gap-2">
      <label className="mb-2 font-medium text-gray-600">Audio Note</label>
      <div className="flex gap-2">
        {!recording ? (
          <button
            type="button"
            onClick={startRecording}
            className="flex-1 px-4 py-2 bg-green-500 hover:bg-green-600 text-white font-medium rounded-lg shadow"
          >
            Record
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 text-white font-medium rounded-lg shadow"
          >
            Stop
          </button>
        )}
      </div>

      {audioBlob && (
        <div className="flex items-center justify-between mt-2 bg-gray-100 p-2 rounded-md">
          <audio
            controls
            src={URL.createObjectURL(audioBlob)}
            className="w-full"
            controlsList="nodownload noplaybackrate"
            onContextMenu={(e) => e.preventDefault()}
          />
          <button
            type="button"
            onClick={clearAudio}
            className="text-red-500 font-semibold hover:underline ml-2"
          >
            Remove
          </button>
        </div>
      )}
    </div>
  </div>

  {/* Submit Button */}
  <button
    type="submit"
    disabled={submitting}
    className="w-full py-3 bg-blue-600 text-white font-semibold rounded-lg shadow hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-200"
  >
    {submitting ? 'Saving...' : 'Create Note'}
  </button>
</form>

  );
}
