'use client';

import { useState, useRef, useEffect } from 'react';

export default function Home() {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState<string[]>([]);
  const [audioLevel, setAudioLevel] = useState(0);
  const [customerPhone, setCustomerPhone] = useState('');
  const [smsMessage, setSmsMessage] = useState('');
  const [whatsappMessage, setWhatsappMessage] = useState('');
  const [callStatus, setCallStatus] = useState<'idle' | 'active' | 'completed'>('idle');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Setup audio context for visualization
      audioContextRef.current = new AudioContext();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
      source.connect(analyserRef.current);

      // Start visualizing
      visualize();

      // Setup media recorder
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await processAudio(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setCallStatus('active');
      setTranscript(prev => [...prev, 'एजेंट: नमस्ते, मैं Wishfin.com से बोल रहा हूं। क्या आप लोन के बारे में जानकारी लेना चाहेंगे?']);
    } catch (error) {
      console.error('Error starting recording:', error);
      alert('माइक्रोफोन एक्सेस की अनुमति दें');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);

      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }

      if (audioContextRef.current) {
        audioContextRef.current.close();
      }

      setCallStatus('completed');
      setTranscript(prev => [...prev, 'एजेंट: धन्यवाद! हमसे संपर्क करने के लिए शुक्रिया। जल्द ही आपसे बात करेंगे।']);
    }
  };

  const visualize = () => {
    if (!analyserRef.current || !isRecording) return;

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);

    const updateLevel = () => {
      if (!analyserRef.current || !isRecording) return;

      analyserRef.current.getByteFrequencyData(dataArray);
      const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
      setAudioLevel(average / 255 * 100);

      requestAnimationFrame(updateLevel);
    };

    updateLevel();
  };

  const processAudio = async (audioBlob: Blob) => {
    try {
      const formData = new FormData();
      formData.append('audio', audioBlob);
      formData.append('customerPhone', customerPhone);

      const response = await fetch('/api/voice-agent', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (data.transcript) {
        setTranscript(prev => [...prev, `ग्राहक: ${data.transcript}`, `एजेंट: ${data.response}`]);
      }

      if (data.audio) {
        playAudio(data.audio);
      }
    } catch (error) {
      console.error('Error processing audio:', error);
    }
  };

  const playAudio = (base64Audio: string) => {
    const audio = new Audio(`data:audio/mp3;base64,${base64Audio}`);
    audio.play();
  };

  const sendSMS = async () => {
    if (!customerPhone || !smsMessage) {
      alert('कृपया फोन नंबर और संदेश दर्ज करें');
      return;
    }

    try {
      const response = await fetch('/api/send-sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: customerPhone,
          message: smsMessage,
        }),
      });

      const data = await response.json();

      if (data.success) {
        alert('SMS भेज दिया गया');
        setTranscript(prev => [...prev, `📱 SMS भेजा: ${smsMessage}`]);
        setSmsMessage('');
      } else {
        alert('SMS भेजने में त्रुटि');
      }
    } catch (error) {
      console.error('Error sending SMS:', error);
      alert('SMS भेजने में त्रुटि');
    }
  };

  const sendWhatsApp = async () => {
    if (!customerPhone || !whatsappMessage) {
      alert('कृपया फोन नंबर और संदेश दर्ज करें');
      return;
    }

    try {
      const response = await fetch('/api/send-whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: customerPhone,
          message: whatsappMessage,
        }),
      });

      const data = await response.json();

      if (data.success) {
        alert('WhatsApp संदेश भेज दिया गया');
        setTranscript(prev => [...prev, `💬 WhatsApp भेजा: ${whatsappMessage}`]);
        setWhatsappMessage('');
      } else {
        alert('WhatsApp भेजने में त्रुटि');
      }
    } catch (error) {
      console.error('Error sending WhatsApp:', error);
      alert('WhatsApp भेजने में त्रुटि');
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: '20px',
      fontFamily: 'Arial, sans-serif'
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        background: 'white',
        borderRadius: '20px',
        padding: '30px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
      }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <h1 style={{
            fontSize: '36px',
            color: '#667eea',
            margin: '0 0 10px 0',
            fontWeight: 'bold'
          }}>
            🎯 Wishfin.com Voice Sales Agent
          </h1>
          <p style={{ color: '#666', fontSize: '18px' }}>
            हिंदी में लोन बिक्री एजेंट - SMS & WhatsApp Integration
          </p>
        </div>

        {/* Customer Phone Input */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{
            display: 'block',
            marginBottom: '8px',
            fontWeight: 'bold',
            color: '#333'
          }}>
            ग्राहक का फोन नंबर (Customer Phone):
          </label>
          <input
            type="tel"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="+919876543210"
            style={{
              width: '100%',
              padding: '12px',
              fontSize: '16px',
              border: '2px solid #ddd',
              borderRadius: '8px',
              boxSizing: 'border-box'
            }}
          />
        </div>

        {/* Call Status */}
        <div style={{
          padding: '15px',
          background: callStatus === 'active' ? '#d4edda' : callStatus === 'completed' ? '#cce5ff' : '#f8f9fa',
          borderRadius: '8px',
          marginBottom: '20px',
          textAlign: 'center',
          fontWeight: 'bold',
          fontSize: '18px'
        }}>
          स्थिति: {callStatus === 'idle' && '⚪ तैयार'}
          {callStatus === 'active' && '🟢 कॉल चालू है'}
          {callStatus === 'completed' && '🔵 कॉल पूरी हुई'}
        </div>

        {/* Voice Controls */}
        <div style={{
          display: 'flex',
          gap: '15px',
          justifyContent: 'center',
          marginBottom: '30px'
        }}>
          <button
            onClick={startRecording}
            disabled={isRecording || !customerPhone}
            style={{
              padding: '15px 40px',
              fontSize: '18px',
              fontWeight: 'bold',
              color: 'white',
              background: isRecording || !customerPhone ? '#ccc' : '#28a745',
              border: 'none',
              borderRadius: '50px',
              cursor: isRecording || !customerPhone ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
              transition: 'all 0.3s'
            }}
          >
            🎤 कॉल शुरू करें
          </button>

          <button
            onClick={stopRecording}
            disabled={!isRecording}
            style={{
              padding: '15px 40px',
              fontSize: '18px',
              fontWeight: 'bold',
              color: 'white',
              background: !isRecording ? '#ccc' : '#dc3545',
              border: 'none',
              borderRadius: '50px',
              cursor: !isRecording ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
              transition: 'all 0.3s'
            }}
          >
            ⏹️ कॉल समाप्त करें
          </button>
        </div>

        {/* Audio Visualizer */}
        {isRecording && (
          <div style={{ marginBottom: '30px' }}>
            <div style={{
              height: '60px',
              background: '#f0f0f0',
              borderRadius: '30px',
              overflow: 'hidden',
              position: 'relative'
            }}>
              <div style={{
                height: '100%',
                width: `${audioLevel}%`,
                background: 'linear-gradient(90deg, #667eea, #764ba2)',
                transition: 'width 0.1s',
                borderRadius: '30px'
              }} />
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                fontWeight: 'bold',
                color: '#333'
              }}>
                🎙️ रिकॉर्डिंग... {Math.round(audioLevel)}%
              </div>
            </div>
          </div>
        )}

        {/* Conversation Transcript */}
        <div style={{ marginBottom: '30px' }}>
          <h3 style={{
            fontSize: '20px',
            marginBottom: '15px',
            color: '#333'
          }}>
            📝 बातचीत (Conversation):
          </h3>
          <div style={{
            background: '#f8f9fa',
            borderRadius: '12px',
            padding: '20px',
            maxHeight: '300px',
            overflowY: 'auto',
            border: '2px solid #e9ecef'
          }}>
            {transcript.length === 0 ? (
              <p style={{ color: '#999', textAlign: 'center' }}>
                कॉल शुरू करने के लिए ऊपर बटन दबाएं...
              </p>
            ) : (
              transcript.map((line, index) => (
                <div
                  key={index}
                  style={{
                    padding: '10px',
                    marginBottom: '8px',
                    background: line.startsWith('एजेंट:') ? '#e3f2fd' :
                               line.startsWith('ग्राहक:') ? '#fff3cd' : '#d1ecf1',
                    borderRadius: '8px',
                    borderLeft: line.startsWith('एजेंट:') ? '4px solid #2196F3' :
                               line.startsWith('ग्राहक:') ? '4px solid #ffc107' : '4px solid #17a2b8'
                  }}
                >
                  {line}
                </div>
              ))
            )}
          </div>
        </div>

        {/* SMS Section */}
        <div style={{
          marginBottom: '20px',
          padding: '20px',
          background: '#fff9e6',
          borderRadius: '12px',
          border: '2px solid #ffd700'
        }}>
          <h3 style={{
            fontSize: '20px',
            marginBottom: '15px',
            color: '#333'
          }}>
            📱 SMS भेजें (Send SMS):
          </h3>
          <textarea
            value={smsMessage}
            onChange={(e) => setSmsMessage(e.target.value)}
            placeholder="यहाँ SMS संदेश लिखें..."
            rows={3}
            style={{
              width: '100%',
              padding: '12px',
              fontSize: '16px',
              border: '2px solid #ddd',
              borderRadius: '8px',
              marginBottom: '10px',
              boxSizing: 'border-box',
              fontFamily: 'Arial, sans-serif'
            }}
          />
          <button
            onClick={sendSMS}
            disabled={!customerPhone || !smsMessage}
            style={{
              padding: '12px 30px',
              fontSize: '16px',
              fontWeight: 'bold',
              color: 'white',
              background: (!customerPhone || !smsMessage) ? '#ccc' : '#ffc107',
              border: 'none',
              borderRadius: '8px',
              cursor: (!customerPhone || !smsMessage) ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 15px rgba(0,0,0,0.2)'
            }}
          >
            📤 SMS भेजें
          </button>
        </div>

        {/* WhatsApp Section */}
        <div style={{
          padding: '20px',
          background: '#e6f9e6',
          borderRadius: '12px',
          border: '2px solid #25D366'
        }}>
          <h3 style={{
            fontSize: '20px',
            marginBottom: '15px',
            color: '#333'
          }}>
            💬 WhatsApp भेजें (Send WhatsApp):
          </h3>
          <textarea
            value={whatsappMessage}
            onChange={(e) => setWhatsappMessage(e.target.value)}
            placeholder="यहाँ WhatsApp संदेश लिखें..."
            rows={3}
            style={{
              width: '100%',
              padding: '12px',
              fontSize: '16px',
              border: '2px solid #ddd',
              borderRadius: '8px',
              marginBottom: '10px',
              boxSizing: 'border-box',
              fontFamily: 'Arial, sans-serif'
            }}
          />
          <button
            onClick={sendWhatsApp}
            disabled={!customerPhone || !whatsappMessage}
            style={{
              padding: '12px 30px',
              fontSize: '16px',
              fontWeight: 'bold',
              color: 'white',
              background: (!customerPhone || !whatsappMessage) ? '#ccc' : '#25D366',
              border: 'none',
              borderRadius: '8px',
              cursor: (!customerPhone || !whatsappMessage) ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 15px rgba(0,0,0,0.2)'
            }}
          >
            📤 WhatsApp भेजें
          </button>
        </div>

        {/* Footer */}
        <div style={{
          marginTop: '30px',
          textAlign: 'center',
          color: '#999',
          fontSize: '14px'
        }}>
          <p>Powered by Wishfin.com | AI Voice Sales Agent</p>
          <p style={{ marginTop: '5px' }}>
            🔒 सुरक्षित और गोपनीय | 🇮🇳 Made in India
          </p>
        </div>
      </div>
    </div>
  );
}
