import { MongoDBAtlasVectorSearch } from "@langchain/mongodb";
import {  MongoClient, ObjectId } from "mongodb";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";


import dotenv from 'dotenv';
dotenv.config({ path: "../.env" });

const client = new MongoClient(process.env.MONGO_URI || "");
const collection = client
    .db(process.env.MONGO_DB_NAME)
    .collection(process.env.MONGO_COLLECTION);
const embeddings = new GoogleGenerativeAIEmbeddings({
    apiKey: process.env.GEMINI_API_KEY,
    modelName: "gemini-embedding-001",
});

export const getVectorStore = async () => {

    const vectorStore = new MongoDBAtlasVectorSearch(embeddings, {
        collection: collection,
        indexName: "vector_index", // The name of the Atlas search index. Defaults to "default"
        textKey: "content", // The name of the collection field containing the raw content. Defaults to "text"
        embeddingKey: "embedding", // The name of the collection field containing the embedded text. Defaults to "embedding"
    });

    return vectorStore;
}

export const retrieveDocuments = async (query, userId, fileIds = []) => {
    const vectorStore = await getVectorStore(userId);
    let preFilter = {
        userId: { $eq: new ObjectId(userId) },
    }
    if (fileIds.length > 0) {
        preFilter.fileId = { $in: fileIds.map(id => new ObjectId(id)) };
    }
    const filter = {
        preFilter: preFilter
    }

    // const docs = await vectorStore.similaritySearch(query, 5);
    const docs = await vectorStore.similaritySearch(query, 5, filter);
    return docs;
};


export default { getVectorStore, retrieveDocuments };
