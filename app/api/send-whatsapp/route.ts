import { NextRequest, NextResponse } from 'next/server';
import twilio from 'twilio';

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioWhatsAppNumber = process.env.TWILIO_WHATSAPP_NUMBER;

export async function POST(request: NextRequest) {
  try {
    const { to, message } = await request.json();

    if (!to || !message) {
      return NextResponse.json(
        { success: false, error: 'Phone number and message are required' },
        { status: 400 }
      );
    }

    // Format phone number for WhatsApp (must include whatsapp: prefix)
    const whatsappTo = to.startsWith('whatsapp:') ? to : `whatsapp:${to}`;

    // If Twilio credentials are not configured, simulate success
    if (!accountSid || !authToken || !twilioWhatsAppNumber) {
      console.log('WhatsApp would be sent to:', whatsappTo);
      console.log('Message:', message);
      return NextResponse.json({
        success: true,
        message: 'WhatsApp sent (simulated - configure Twilio credentials)',
        sid: 'simulated_' + Date.now()
      });
    }

    const client = twilio(accountSid, authToken);

    const whatsapp = await client.messages.create({
      body: message,
      from: twilioWhatsAppNumber,
      to: whatsappTo
    });

    return NextResponse.json({
      success: true,
      message: 'WhatsApp sent successfully',
      sid: whatsapp.sid
    });
  } catch (error: any) {
    console.error('Error sending WhatsApp:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to send WhatsApp' },
      { status: 500 }
    );
  }
}
