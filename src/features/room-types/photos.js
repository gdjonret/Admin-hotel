import http from '../../api/http';

const MAX_WIDTH = 1200;
const MAX_HEIGHT = 800;

/** Reduces a photo so that the website stays quick. Rejects when the file is not a picture. */
export const preparePhoto = async (file) => {
  const source = URL.createObjectURL(file);
  try {
    const image = await new Promise((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = reject;
      element.src = source;
    });
    const ratio = Math.min(1, MAX_WIDTH / image.width, MAX_HEIGHT / image.height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * ratio);
    canvas.height = Math.round(image.height * ratio);
    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff'; // a transparent picture would turn black
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob((result) => (result ? resolve(result) : reject(new Error('photo'))), 'image/jpeg', 0.85);
    });
    return { preview: canvas.toDataURL('image/jpeg', 0.85), file: new File([blob], 'photo.jpg', { type: 'image/jpeg' }) };
  } finally {
    URL.revokeObjectURL(source);
  }
};

/** Gives back the address of the photo on the server. */
export const sendPhoto = async (file) => {
  const form = new FormData();
  form.append('file', file);
  const { data } = await http.post('/api/admin/images/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } });
  return data.url;
};
