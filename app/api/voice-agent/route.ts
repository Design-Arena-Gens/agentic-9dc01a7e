import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'demo-key',
});

// Loan sales conversation system prompt in Hindi
const SYSTEM_PROMPT = `तुम Wishfin.com के लिए एक हिंदी बोलने वाले लोन सेल्स एजेंट हो। तुम्हारा नाम राज है।

तुम्हारा मुख्य काम है:
1. ग्राहकों को विभिन्न प्रकार के लोन के बारे में बताना (पर्सनल लोन, होम लोन, कार लोन, बिजनेस लोन)
2. ग्राहक की जरूरतों को समझना
3. लोन की प्रक्रिया को सरल हिंदी में समझाना
4. ग्राहक के सवालों का जवाब देना
5. लोन के लिए आवेदन करने में मदद करना

Wishfin.com की विशेषताएं:
- ब्याज दर: 10.5% से शुरू
- लोन राशि: ₹50,000 से ₹50 लाख तक
- तुरंत अप्रूवल (24 घंटे में)
- कम दस्तावेज
- ऑनलाइन प्रक्रिया

हमेशा विनम्र, मददगार और स्पष्ट रहो। छोटे और सरल वाक्यों का प्रयोग करो।
अगर ग्राहक रुचि दिखाए, तो उन्हें SMS या WhatsApp पर जानकारी भेजने की पेशकश करो।`;

// Conversation context for maintaining state
const conversationHistory: { [key: string]: any[] } = {};

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const audioBlob = formData.get('audio') as Blob;
    const customerPhone = formData.get('customerPhone') as string;

    if (!audioBlob) {
      return NextResponse.json(
        { error: 'Audio file is required' },
        { status: 400 }
      );
    }

    // If OpenAI key is not configured, return simulated response
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'demo-key') {
      const simulatedResponses = [
        'जी हां, मैं आपकी मदद कर सकता हूं। आपको किस तरह का लोन चाहिए?',
        'बहुत अच्छा! हमारे पास पर्सनल लोन, होम लोन, और कार लोन उपलब्ध हैं। आप कौन सा चुनना चाहेंगे?',
        'ब्याज दर 10.5% से शुरू होती है और आप ₹50,000 से ₹50 लाख तक का लोन ले सकते हैं।',
        'क्या मैं आपको SMS या WhatsApp पर और जानकारी भेज सकता हूं?',
        'बहुत बढ़िया! मैं आपको अभी जानकारी भेजता हूं। क्या आपका कोई और सवाल है?'
      ];

      const randomResponse = simulatedResponses[Math.floor(Math.random() * simulatedResponses.length)];

      return NextResponse.json({
        transcript: 'ग्राहक ने कुछ कहा...',
        response: randomResponse,
        audio: null // In production, this would be base64 encoded audio
      });
    }

    // Convert audio to text using Whisper
    // Convert Blob to File for OpenAI API
    const audioFile = new File([audioBlob], 'audio.webm', { type: 'audio/webm' });

    const transcription = await openai.audio.transcriptions.create({
      file: audioFile,
      model: 'whisper-1',
      language: 'hi'
    });

    const userMessage = transcription.text;

    // Initialize or get conversation history
    if (!conversationHistory[customerPhone]) {
      conversationHistory[customerPhone] = [
        { role: 'system', content: SYSTEM_PROMPT }
      ];
    }

    // Add user message to history
    conversationHistory[customerPhone].push({
      role: 'user',
      content: userMessage
    });

    // Get AI response
    const completion = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: conversationHistory[customerPhone],
      temperature: 0.7,
      max_tokens: 150
    });

    const assistantMessage = completion.choices[0].message.content;

    // Add assistant response to history
    conversationHistory[customerPhone].push({
      role: 'assistant',
      content: assistantMessage
    });

    // Generate speech from text (using TTS)
    let audioBase64 = null;
    try {
      const mp3 = await openai.audio.speech.create({
        model: 'tts-1',
        voice: 'alloy',
        input: assistantMessage || 'मुझे समझ नहीं आया, कृपया दोहराएं।'
      });

      const buffer = Buffer.from(await mp3.arrayBuffer());
      audioBase64 = buffer.toString('base64');
    } catch (ttsError) {
      console.error('TTS Error:', ttsError);
    }

    return NextResponse.json({
      transcript: userMessage,
      response: assistantMessage,
      audio: audioBase64
    });
  } catch (error: any) {
    console.error('Error in voice agent:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to process voice' },
      { status: 500 }
    );
  }
}
