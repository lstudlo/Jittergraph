import { NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export async function GET() {
  try {
    const startTime = Date.now();

    // macOS ping command: send 1 packet with 1 second timeout
    const { stdout } = await execAsync('ping -c 1 -W 1000 8.8.8.8');

    const endTime = Date.now();

    // Parse ping output for RTT
    const timeMatch = stdout.match(/time=(\d+\.?\d*)/);
    const latency = timeMatch ? parseFloat(timeMatch[1]) : null;

    if (latency === null) {
      return NextResponse.json({
        success: false,
        error: 'Could not parse ping response',
        timestamp: endTime,
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      latency,
      timestamp: endTime,
      host: '8.8.8.8',
    });

  } catch (error) {
    // Ping failed (timeout or unreachable)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Ping failed',
      timestamp: Date.now(),
      latency: null,
    }, { status: 200 }); // Return 200 to allow client to continue monitoring
  }
}
