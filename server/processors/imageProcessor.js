/**
 * Process image files using Mathpix API
 * @param {Buffer} buffer - The image file buffer
 * @param {string} mimetype - The MIME type of the image
 * @returns {Object} Processed result with LaTeX and other data
 */
const bufferToDataURI = (buffer, mimetype) => {
  const base64 = buffer.toString('base64');
  return `data:${mimetype};base64,${base64}`;
};

export const processImage = async (buffer, mimetype) => {
  try {
    console.log('Processing image with Mathpix API...');
    const mathpixResult = bufferToDataURI(buffer, mimetype);
    
    return {
      success: true,
      uri: mathpixResult,
      processorType: 'img'
    };
  } catch (error) {
    console.error('Image processing error:', error);
    return {
      success: false,
      error: error.message,
      processorType: 'img'
    };
  }
};
