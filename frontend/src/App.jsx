import { useEffect, useState } from 'react';
import NoteForm from './components/NoteForm';
import NotesList from './components/NotesList';
import { fetchNotes } from './api';

function App() {
  const [notes, setNotes] = useState([]);

  const loadNotes = async () => {
    const data = await fetchNotes();
    setNotes(data);
  };

  useEffect(() => {
    loadNotes();
  }, []);

  return (
    <div className="max-w-4xl mx-auto p-6 bg-gray-50 min-h-screen">
      <h1 className="text-4xl font-bold text-center mb-6 text-blue-700">PyNotes</h1>
      <NoteForm onNoteCreated={loadNotes} />
      <NotesList notes={notes} onDeleted={loadNotes} />
    </div>
  );
}

export default App;
