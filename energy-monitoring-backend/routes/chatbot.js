const express = require('express');
const router = express.Router();
const axios = require('axios'); // You'll need to install axios if you haven't: npm install axios

// Make sure this matches the port you run your FastAPI app on
const PYTHON_CHATBOT_API_URL = process.env.PYTHON_CHATBOT_API_URL || 'http://localhost:8001/api/chat';

router.post('/chat', async (req, res) => {
    const userMessage = req.body.message;
    if (!userMessage) {
        return res.status(400).json({ error: "Message is required." });
    }

    try {
        // Forward the user's message to the Python FastAPI chatbot service
        const pythonResponse = await axios.post(PYTHON_CHATBOT_API_URL, {
            message: userMessage
        });
        // Send the Python chatbot's answer back to the React frontend
        res.json({ answer: pythonResponse.data.answer });
    } catch (error) {
        console.error("Error communicating with Python chatbot service:", error.message);
        // Detailed error logging for debugging
        if (error.response) {
            console.error("Python API response data:", error.response.data);
            console.error("Python API response status:", error.response.status);
        }
        res.status(500).json({ error: "Failed to get response from chatbot service." });
    }
});

module.exports = router;