import { useContext, createContext, useState } from 'react';

const SelectedFilesContext = createContext();

export const SelectedFilesProvider = ({ children }) => {
  const [selectedFiles, setSelectedFiles] = useState([]);

  return (
    <SelectedFilesContext.Provider value={{ selectedFiles, setSelectedFiles }}>
      {children}
    </SelectedFilesContext.Provider>
  );
};

export const useSelectedFiles = () => {
  return useContext(SelectedFilesContext);
};