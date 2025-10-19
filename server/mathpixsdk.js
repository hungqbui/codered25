import axios from 'axios';


const MATHPIX_APP_ID = process.env.app_id || 'your_app_id';
const MATHPIX_APP_KEY = process.env.app_key || 'your_app_key';

const img2latex = async (imagePath) => {
    let src;
    
    let body = {
        src: src,
        formats: ["latex_styled"],
    };

    try {
        const response = await axios.post('https://api.mathpix.com/v3/text', body, {
            headers: {
                'app_id': MATHPIX_APP_ID,
                'app_key': MATHPIX_APP_KEY,
                'Content-Type': 'application/json'
            }
        });

        return response.data;
    } catch (error) {
        console.error('Mathpix API Error:', error.response?.data || error.message);
        throw error;
    }
};

import FormData from "form-data"
import fs from "fs"
const pdfUpload = async (filePath) => {

    const body = {
        "math_inline_delimiters": ["$", "$"],
        "rm_spaces": true
    }

    const formData = new FormData();
    formData.append('file', fs.createReadStream(filePath));
    formData.append('options_json', JSON.stringify(body));

    try {
        const response = await axios.post('https://api.mathpix.com/v3/pdf', formData, {
            headers: {
                'app_id': MATHPIX_APP_ID,
                'app_key': MATHPIX_APP_KEY,
                ...formData.getHeaders()
            }
        });


        return response.data["pdf_id"];
    } catch (error) {
        console.log('Mathpix API Error:', error.response?.data || error.message);
        // throw error;
    }
};

const checkStatus = async (pdfID) => {
    const response = await axios.get(`https://api.mathpix.com/v3/pdf/${pdfID}`, {
        headers: {
            'app_id': MATHPIX_APP_ID,
            'app_key': MATHPIX_APP_KEY,
        },
    });
    return response.data;
};

const parsedLines = async (pdfID) => {

    // Block while status != 'completed'
    let stat = await checkStatus(pdfID);
    console.log("PDF Status:", stat.status);
    while (stat.status !== 'completed') {
        await new Promise(resolve => setTimeout(resolve, 2000));
        stat = await checkStatus(pdfID);
    }

    const response = await axios.get(`https://api.mathpix.com/v3/pdf/${pdfID}.lines.json`, {
        headers: {
            'app_id': process.env.app_id,
            'app_key': process.env.app_key,
        },
    });
    return response.data;
}

export { img2latex, pdfUpload, parsedLines };
