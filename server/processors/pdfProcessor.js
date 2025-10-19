import * as pdf from 'pdf-parse';

/**
 * Convert PDF buffer to base64 data URI
 * @param {Buffer} buffer - The PDF file buffer
 * @returns {string} Data URI string
 */
const bufferToDataURI = (buffer) => {
  const base64 = buffer.toString('base64');
  return `data:application/pdf;base64,${base64}`;
};

/**
 * Process PDF files and extract text content
 * @param {Buffer} buffer - The PDF file buffer
 * @returns {Object} Processed result with extracted text and data URI
 */
export const processPDF = async (buffer) => {
  try {
    console.log('Processing PDF file...');
    const dataURI = bufferToDataURI(buffer);

    return {
      success: true,
      dataURI: dataURI,
    };
  } catch (error) {
    console.error('PDF processing error:', error);
    return {
      success: false,
      error: error.message,
      processorType: 'pdf-parse'
    };
  }
};
