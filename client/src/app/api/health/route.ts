
import { NextResponse } from "next/server";

export async function GET() {
    try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL;

        if (!apiUrl) {
            return NextResponse.json(
                { success: false, message: "Backend API URL is missing." },
                { status: 500 }
            );
        }

        const response = await fetch(
            `${apiUrl.replace(/\/$/, "")}/health`,
            { cache: "no-store" }
        );

        const data = await response.json();

        return NextResponse.json(data, {
            status: response.status
        });
    } catch (error) {
        console.error("Health check failed:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Unable to reach the backend server."
            },
            { status: 502 }
        );
    }
}
