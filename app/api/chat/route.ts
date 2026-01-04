import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { message, agent_id } = body

    if (!message || !agent_id) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: message and agent_id' },
        { status: 400 }
      )
    }

    // Call the Lyzr agent API
    const agentResponse = await fetch('https://api.lyzr.ai/v1/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.LYZR_API_KEY || ''}`,
      },
      body: JSON.stringify({
        agent_id: agent_id,
        message: message,
      }),
    })

    if (!agentResponse.ok) {
      const errorText = await agentResponse.text()
      console.error('Agent API error:', errorText)
      return NextResponse.json(
        { success: false, error: 'Failed to get response from agent' },
        { status: agentResponse.status }
      )
    }

    const agentData = await agentResponse.json()

    // Extract the message from the agent response
    // The agent typically returns: { data: { response: "..." } } or { response: "..." }
    let assistantMessage = ''

    if (agentData.data?.response) {
      assistantMessage = agentData.data.response
    } else if (agentData.response) {
      assistantMessage = agentData.response
    } else if (typeof agentData === 'string') {
      assistantMessage = agentData
    } else {
      assistantMessage = JSON.stringify(agentData)
    }

    return NextResponse.json({
      success: true,
      message: assistantMessage,
    })
  } catch (error) {
    console.error('Chat API error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Internal server error'
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    )
  }
}
