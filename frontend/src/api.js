import axios from 'axios';

export const fetchNotes = async () => {
  const res = await axios.get('/notes');
  return res.data;
};

export const getNote = async (id) => {
  const res = await axios.get(`/notes/${id}`);
  return res.data;
};

export const createNote = async (data) => {
  await axios.post('/notes', data);
};

export const deleteNote = async (id) => {
  await axios.delete(`/notes/${id}`);
};

export const downloadNotePDF = async (id, title) => {
  const res = await axios.get(`/notes/${id}/download`, { responseType: 'blob' });
  const blob = new Blob([res.data], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

export const uploadMedia = async (fileOrBlob, filename) => {
  const form = new FormData();
  form.append('file', fileOrBlob, filename);
  const res = await axios.post('/media/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } });
  return res.data.id;
};

export const updateNote = async (id, data) => {
  await axios.put(`/notes/${id}`, data);
};
