import mammoth from 'mammoth';

/**
 * Convert DOCX buffer to base64 data URI
 * @param {Buffer} buffer - The DOCX file buffer
 * @returns {string} Data URI string
 */
const bufferToDataURI = (buffer) => {
  const base64 = buffer.toString('base64');
  return `data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,${base64}`;
};

/**
 * Process DOCX files and extract text content
 * @param {Buffer} buffer - The DOCX file buffer
 * @returns {Object} Processed result with extracted text and data URI
 */
export const processDOCX = async (buffer) => {
  try {
    console.log('Processing DOCX file...');
    const dataURI = bufferToDataURI(buffer);
    
    return {
      success: true,
      dataURI: dataURI,
      processorType: 'docx'
    };
  } catch (error) {
    console.error('DOCX processing error:', error);
    return {
      success: false,
      error: error.message,
      processorType: 'docx'
    };
  }
};
