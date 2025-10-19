import { pdfUpload, streamPDF} from './mathpixsdk.js'
import FormData from "form-data"
import fs from "fs"

import axios from 'axios';

import dotenv from 'dotenv';
dotenv.config();

const options = {
  conversion_formats: {
    docx: true,
    "tex.zip": true
  },
  math_inline_delimiters: ["$", "$"],
  rm_spaces: true
};

const formData = new FormData();
const bin = fs.createReadStream("./Resume.pdf")
formData.append('options_json', JSON.stringify(options));
formData.append('file', bin);
