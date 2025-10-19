import axios from "./init.js";

export const uploadFile = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  try {
    const response = await axios.post('/documents/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    console.error("Error uploading file:", error);
    throw error;
  }
};

export const deleteFile = async (fileId) => {
  try {
    const response = await axios.delete(`/documents/${fileId}`);
    return response.data;
  } catch (error) {
    console.error("Error deleting file:", error);
    throw error;
  }
}

export const fetchUserFiles = async () => {
  try {
    const response = await axios.get('/userdata/files');
    return response.data;
  } catch (error) {
    console.error("Error fetching user files:", error);
    throw error;
  }
};