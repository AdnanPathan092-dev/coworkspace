
import { NextResponse } from "next/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

async function proxyRequest(
    request: Request,
    method: "GET" | "POST"
) {
    try {
        if (!API_URL) {
            return NextResponse.json(
                { success: false, message: "Backend API URL is missing." },
                { status: 500 }
            );
        }

        const headers: HeadersInit = {
            "Content-Type": "application/json",
        };

        const authorization = request.headers.get("authorization");

        if (authorization) {
            headers["Authorization"] = authorization;
        }

        const options: RequestInit = {
            method,
            headers,
            cache: "no-store",
        };

        if (method === "POST") {
            options.body = await request.text();
        }

        const response = await fetch(
            `${API_URL.replace(/\/$/, "")}/workspaces`,
            options
        );

        const data = await response.json();

        return NextResponse.json(data, {
            status: response.status,
        });
    } catch (error) {
        console.error("Workspace API proxy error:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Unable to communicate with the backend.",
            },
            { status: 502 }
        );
    }
}

export async function GET(request: Request) {
    return proxyRequest(request, "GET");
}

export async function POST(request: Request) {
    return proxyRequest(request, "POST");
}
