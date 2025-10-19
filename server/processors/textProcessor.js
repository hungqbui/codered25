/**
 * Process plain text files
 * @param {Buffer} buffer - The text file buffer
 * @returns {Object} Processed result with text content
 */
export const processText = (buffer) => {
  try {
    console.log('Processing text file...');
    const text = buffer.toString('utf8');
    
    return {
      success: true,
      text: text,
      processorType: 'text'
    };
  } catch (error) {
    console.error('Text processing error:', error);
    return {
      success: false,
      error: error.message,
      processorType: 'text'
    };
  }
};
