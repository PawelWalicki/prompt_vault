import { createSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth"
import { NextResponse } from "next/server"
export async function POST(request: Request) {
    try{
        const body = await request.json()
        const {login, password} = body
        if(!process.env.AUTH_PASSWORD){
            return NextResponse.json(
                {success: false, error: "Error in configuration"},{status:500}
            )
        }
        if(password !== process.env.AUTH_PASSWORD || login !== "admin"){
            return NextResponse.json({success: false, error: "Wrong login or/and password"}, {status:401})
        }
        const token = createSessionToken()

        const response = NextResponse.json({success: true}, {status: 200})
        response.cookies.set(SESSION_COOKIE_NAME, token, {
            httpOnly:true,
            sameSite:"lax",
            secure: process.env.NODE_ENV == "production",
            path:"/",
            maxAge: 60*60*24*7
        })
        return response
    }
    catch(error){
        return NextResponse.json({success: "false", error: "Internal server error"}, {status: 500})
    }
}