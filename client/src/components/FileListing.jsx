import RemoveIcon from '@mui/icons-material/Remove';
import CircularProgress from '@mui/material/CircularProgress';

import { useSelectedFiles } from '../contexts/SelectedFilesContext';

const FileListing = ({ index, file, onDelete, isLoading }) => {
    const { selectedFiles, setSelectedFiles } = useSelectedFiles();

    return <div key={index} className={`file-item ${selectedFiles.includes(file) ? 'selected' : ''}`} >
        <div className={`file-info `} onClick={() => {
        if (!isLoading) {
            console.log(file)
            if (selectedFiles.includes(file)) {
                setSelectedFiles(selectedFiles.filter(f => f !== file));
            } else {
                setSelectedFiles([...selectedFiles, file]);
            }
        }
    }}>
            <span className="file-icon">📄</span>
            <span className="file-name">{file.originalName}</span>
        </div>
        {isLoading ? <CircularProgress size={20} /> :
            <button
                className="delete-btn"
                onClick={() => onDelete(file._id)}
                disabled={isLoading}
            >
                <RemoveIcon />
            </button>
        }
    </div>
}

export default FileListing;