import { NextResponse } from "next/server";

// Email/password sign-up is disabled: the product is Google-only ("only one way in").
// Unverified email registration would also let anyone pre-claim another person's address.
export async function POST() {
  return NextResponse.json(
    { error: "REGISTRATION_DISABLED", message: "Please sign in with Google." },
    { status: 410 },
  );
}
