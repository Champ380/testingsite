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
    const formData = await req.formData();

    const firstName = formData.get("first_name")?.toString();
    const lastName = formData.get("last_name")?.toString();
    const middleInitial = formData.get("middle_initial")?.toString();
    const suffix = formData.get("suffix")?.toString();

    const dateOfBirth = formData.get("date_of_birth")?.toString();
    const gender = formData.get("gender")?.toString();

    const street = formData.get("street")?.toString();
    const purok = formData.get("purok")?.toString();
    const barangay = formData.get("barangay")?.toString();

    const contactNumber =
      formData.get("contact_number")?.toString();

    const email = formData.get("email")?.toString();

    const validIdType =
      formData.get("valid_id_type")?.toString();

    const frontId =
      formData.get("front_id") as File;

    const backId =
      formData.get("back_id") as File;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // =====================================
    // CHECK EXISTING PENDING APPLICATION
    // =====================================

    const { data: pendingUser } =
      await supabase
        .from("temp_users")
        .select("id")
        .eq("email", email)
        .maybeSingle();

    if (pendingUser) {
      throw new Error(
        "A pending application already exists for this email."
      );
    }

    // =====================================
    // CHECK EXISTING APPROVED USER
    // =====================================

    const { data: approvedUser } =
      await supabase
        .from("users")
        .select("id")
        .eq("email", email)
        .maybeSingle();

    if (approvedUser) {
      throw new Error(
        "This email is already registered."
      );
    }

    // =====================================
    // FILE VALIDATION
    // =====================================

    if (!frontId || !backId) {
      throw new Error(
        "Both front and back IDs are required."
      );
    }

    const bucket = "pending-valid-ids";

    // =====================================
    // UPLOAD FRONT ID
    // =====================================

    const frontExt =
      frontId.name.split(".").pop();

    const frontPath =
      `front-${crypto.randomUUID()}.${frontExt}`;

    const { error: frontError } =
      await supabase.storage
        .from(bucket)
        .upload(frontPath, frontId, {
          upsert: false,
        });

    if (frontError) {
      throw frontError;
    }

    // =====================================
    // UPLOAD BACK ID
    // =====================================

    const backExt =
      backId.name.split(".").pop();

    const backPath =
      `back-${crypto.randomUUID()}.${backExt}`;

    const { error: backError } =
      await supabase.storage
        .from(bucket)
        .upload(backPath, backId, {
          upsert: false,
        });

    if (backError) {
      await supabase.storage
        .from(bucket)
        .remove([frontPath]);

      throw backError;
    }

    // =====================================
    // INSERT TEMP USER
    // =====================================

    const { error: insertError } =
      await supabase
        .from("temp_users")
        .insert({
          first_name: firstName,
          last_name: lastName,
          middle_initial: middleInitial,
          suffix: suffix,

          date_of_birth: dateOfBirth,
          gender: gender,

          street: street,
          purok: purok,
          barangay: barangay,

          contact_number: contactNumber,

          email: email,

          valid_id_type: validIdType,

          valid_id_bucket: bucket,

          valid_id_front_path: frontPath,
          valid_id_back_path: backPath,

          role: "resident",

          status: "pending",
        });

    if (insertError) {
      await supabase.storage
        .from(bucket)
        .remove([
          frontPath,
          backPath,
        ]);

      throw insertError;
    }

    return new Response(
      JSON.stringify({
        success: true,
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (err) {
    console.error(err);

    return new Response(
      JSON.stringify({
        error:
          err instanceof Error
            ? err.message
            : "Unknown error",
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

