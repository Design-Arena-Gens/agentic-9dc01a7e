import { NextRequest, NextResponse } from 'next/server';
import twilio from 'twilio';

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

export async function POST(request: NextRequest) {
  try {
    const { to, message } = await request.json();

    if (!to || !message) {
      return NextResponse.json(
        { success: false, error: 'Phone number and message are required' },
        { status: 400 }
      );
    }

    // If Twilio credentials are not configured, simulate success
    if (!accountSid || !authToken || !twilioPhoneNumber) {
      console.log('SMS would be sent to:', to);
      console.log('Message:', message);
      return NextResponse.json({
        success: true,
        message: 'SMS sent (simulated - configure Twilio credentials)',
        sid: 'simulated_' + Date.now()
      });
    }

    const client = twilio(accountSid, authToken);

    const sms = await client.messages.create({
      body: message,
      from: twilioPhoneNumber,
      to: to
    });

    return NextResponse.json({
      success: true,
      message: 'SMS sent successfully',
      sid: sms.sid
    });
  } catch (error: any) {
    console.error('Error sending SMS:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to send SMS' },
      { status: 500 }
    );
  }
}
