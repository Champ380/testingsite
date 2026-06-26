import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {

  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  try {

    const { email } = await req.json();

    const supabaseUrl =
      "https://oqejihubrffoipiibgue.supabase.co";

    const serviceRoleKey =
      Deno.env.get("SERVICE_ROLE_KEY") ?? "";

    const supabaseAdmin =
      createClient(
        supabaseUrl,
        serviceRoleKey
      );

    const { error } =
      await supabaseAdmin.auth.admin
        .inviteUserByEmail(
          email,
          {
            redirectTo:
              "http://localhost:5173/set-password.html"
          }
        );

    if (error) throw error;

    return new Response(
      JSON.stringify({
        success: true
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );

  } catch (error: any) {

    return new Response(
      JSON.stringify({
        success: false,
        error: error.message
      }),
      {
        status: 400,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );

  }

});