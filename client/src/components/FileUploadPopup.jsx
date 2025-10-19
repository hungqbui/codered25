import React from 'react';
import './FileUploadPopup.css';

const FileUploadPopup = ({ onClose, onFileUpload }) => {
  const handleFileChange = (e) => {
    const uploadedFiles = Array.from(e.target.files);

    const mapped = uploadedFiles.map(file => ({
      file: file,
      originalName: file.name,
      isLoading: true
    }));

    onFileUpload(mapped);
    onClose();
  };

  return (
    <div className="popup-overlay" onClick={onClose}>
      <div className="popup-content" onClick={(e) => e.stopPropagation()}>
        <div className="popup-header">
          <h3>Upload Files</h3>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        <div className="popup-body">
          <p>Select files to upload to the assistant.</p>
          <label htmlFor="popup-file-upload" className="upload-label">
            Choose Files
          </label>
          <input
            id="popup-file-upload"
            type="file"
            multiple
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
        </div>
      </div>
    </div>
  );
};

export default FileUploadPopup;
