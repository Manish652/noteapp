import NoteItem from './NoteItem';

export default function NotesList({ notes, onDeleted }) {
  if (notes.length === 0) {
    return <p className="text-center text-gray-500">No notes found.</p>;
  }

  return (
    <div className="mt-8 space-y-4">
      {notes.map(note => (
        <NoteItem key={note.id} note={note} onDeleted={onDeleted} />
      ))}
    </div>
  );
}
