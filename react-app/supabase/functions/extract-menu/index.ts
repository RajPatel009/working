// Supabase Edge Function: extract-menu
// Calls Gemini Flash strictly on the server after verifying the caller is an authenticated admin.
// Deploy with: supabase functions deploy extract-menu
// Set secret:  supabase secrets set GEMINI_API_KEY=your_key_here

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY')

    if (!supabaseUrl || !supabaseAnonKey || !geminiApiKey) {
      return new Response(
        JSON.stringify({ error: 'Server missing SUPABASE or GEMINI_API_KEY configuration.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    })

    const {
      data: { user },
      error: userErr,
    } = await supabase.auth.getUser()

    if (userErr || !user) {
      return new Response(JSON.stringify({ error: 'Invalid session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profile?.role !== 'admin') {
      return new Response(JSON.stringify({ error: 'Admin access required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const body = (await req.json()) as { imageBase64?: string; mimeType?: string }
    const rawBase64 = body.imageBase64 ?? ''
    const mimeType = body.mimeType === 'image/png' || body.mimeType === 'image/webp' ? body.mimeType : 'image/jpeg'

    if (!rawBase64 || rawBase64.length > 3_000_000) {
      return new Response(JSON.stringify({ error: 'Invalid or oversized image payload' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const cleanBase64 = rawBase64.includes(',') ? rawBase64.split(',')[1] : rawBase64

    const prompt = [
      'Extract all menu items from this Indian restaurant/cafe/bar/dhaba menu photo.',
      'Return ONLY a valid JSON array (no markdown fences) of objects with these exact keys:',
      '- sectionName: string (e.g. "Thalis & Mains", "Starters", "Drinks")',
      '- name: string (dish name)',
      '- price: number (INR dine-in price as integer)',
      '- isVeg: boolean',
      '- isAlcohol: boolean',
      '- dishRole: one of "main" | "starter" | "side" | "bread_rice" | "drink" | "dessert"',
      '- serves: number (1 for single portion, 2+ if menu says serves 2 or family pack)',
    ].join('\n')

    const geminiResp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: mimeType, data: cleanBase64 } },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1,
          },
        }),
      },
    )

    if (!geminiResp.ok) {
      const errText = await geminiResp.text()
      return new Response(
        JSON.stringify({ error: `Gemini error: ${geminiResp.status}`, detail: errText }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    const payload = await geminiResp.json()
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text ?? '[]'
    const items = JSON.parse(rawText)

    return new Response(JSON.stringify({ items }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Extraction failed' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})
