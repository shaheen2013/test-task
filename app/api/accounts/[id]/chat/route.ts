import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { getUserById } from '@/lib/db/organization-storage';
import { getAllAccounts, getAllOpportunities } from '@/lib/db/sync-storage';

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: accountId } = await params;
    const { message } = await request.json();

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Message is required' },
        { status: 400 }
      );
    }

    // Get authenticated user
    const userId = request.cookies.get('sf_user_id')?.value;
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const user = await getUserById(userId);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Fetch account data from database
    const accounts = await getAllAccounts(user.organization_id);
    const account = accounts.find((a) => a.id === accountId);

    if (!account) {
      return NextResponse.json(
        { success: false, error: 'Account not found' },
        { status: 404 }
      );
    }

    // Fetch related opportunities
    const allOpportunities = await getAllOpportunities(user.organization_id);
    const opportunities = allOpportunities.filter((opp) => opp.account_id === accountId);

    // Calculate metrics
    const openOpportunities = opportunities.filter((opp) => !opp.is_closed);
    const closedWonOpportunities = opportunities.filter((opp) => opp.is_won);
    const totalPipelineValue = openOpportunities.reduce((sum, opp) => sum + (opp.amount || 0), 0);
    const totalClosedValue = closedWonOpportunities.reduce((sum, opp) => sum + (opp.amount || 0), 0);

    // Build structured context (THIS IS THE KEY - DATA GROUNDING)
    const structuredContext = {
      account: {
        id: account.id,
        name: account.name,
        industry: account.industry,
        account_type: account.account_type,
        website: account.website,
        phone: account.phone,
        annual_revenue: account.annual_revenue,
        number_of_employees: account.number_of_employees,
        last_activity_date: account.last_activity_date,
        billing_address: {
          street: account.billing_street,
          city: account.billing_city,
          state: account.billing_state,
          postal_code: account.billing_postal_code,
          country: account.billing_country,
        },
        description: account.description,
      },
      opportunities: {
        total_count: opportunities.length,
        open_count: openOpportunities.length,
        closed_won_count: closedWonOpportunities.length,
        total_pipeline_value: totalPipelineValue,
        total_closed_value: totalClosedValue,
        open_opportunities: openOpportunities.map((opp) => ({
          id: opp.id,
          name: opp.name,
          stage: opp.stage,
          amount: opp.amount,
          probability: opp.probability,
          close_date: opp.close_date,
          forecast_category: opp.forecast_category,
        })),
        closed_won_opportunities: closedWonOpportunities.map((opp) => ({
          id: opp.id,
          name: opp.name,
          amount: opp.amount,
          close_date: opp.close_date,
        })),
      },
      summary: {
        last_activity_date: account.last_activity_date,
        total_opportunities: opportunities.length,
        open_opportunities: openOpportunities.length,
        pipeline_value: totalPipelineValue,
      },
    };

    // System prompt with strict grounding instructions
    const systemPrompt = `You are a helpful CRM assistant for ${account.name}. 

CRITICAL INSTRUCTIONS:
1. Answer questions in NATURAL, CONVERSATIONAL language - NOT in JSON format
2. ONLY use the structured data provided below - this is your ONLY source of truth
3. If information is not in the data, say "I don't have that information in the current data"
4. DO NOT make assumptions, invent data, or hallucinate information
5. Be concise, friendly, and professional
6. Format numbers nicely: use commas for thousands, show currency as "$X,XXX"
7. Format dates in a readable format like "February 19, 2026"
8. When listing items, use bullet points with clear formatting
9. DO NOT use markdown formatting like ** for bold or * for italic - use plain text only

AVAILABLE DATA:
${JSON.stringify(structuredContext, null, 2)}

Remember: Respond in plain English, NOT JSON. Be conversational and helpful. No markdown formatting.`;

    // Call Gemini API
    const model = genAI.getGenerativeModel({ 
      model: 'gemini-2.5-flash',
      generationConfig: {
        temperature: 0.1, // Low temperature for factual responses
        topP: 0.8,
        topK: 40,
        maxOutputTokens: 1024,
      },
    });

    const chat = model.startChat({
      history: [
        {
          role: 'user',
          parts: [{ text: systemPrompt }],
        },
        {
          role: 'model',
          parts: [{ text: 'I understand. I will provide conversational, natural language responses based only on the data provided, without making assumptions or returning JSON format.' }],
        },
      ],
    });

    const result = await chat.sendMessage(message);
    const response = result.response;
    const responseText = response.text();

    return NextResponse.json({
      success: true,
      response: responseText,
      context: {
        account_name: account.name,
        opportunities_count: opportunities.length,
        data_timestamp: new Date().toISOString(),
      },
    });

  } catch (error) {
    console.error('Chat error:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to process chat message',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
