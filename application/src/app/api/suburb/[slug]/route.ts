import { NextRequest, NextResponse } from 'next/server'

// Suburb data API — wired up in M5
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return NextResponse.json({ message: `Suburb API for ${slug} — coming in M5` }, { status: 501 })
}
