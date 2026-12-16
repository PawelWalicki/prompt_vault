import { cookies } from "next/headers"
import crypto from "node:crypto"
export const SESSION_COOKIE_NAME = "pv_session"

function getSecret() {
    const secret = process.env.AUTH_SECRET
    if(!secret){
        throw new Error("No secret found!")
    }
    return secret
}

function toBase64Url(input: string | Buffer): string {
    const base64 =
        typeof input === "string"
            ? Buffer.from(input, "utf8").toString("base64")
            : input.toString("base64")

    return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function fromBase64Url(input: string): string {
    const padded = input.replace(/-/g, "+").replace(/_/g, "/")
    const padLen = (4 - (padded.length % 4)) % 4
    const normalized = padded + "=".repeat(padLen)
    return Buffer.from(normalized, "base64").toString("utf8")
}

export function createSessionToken(){
    const payload = Buffer.from(
        JSON.stringify({role:"editor", exp: Date.now() + 1000 * 60 *60*24*7})
    ).toString("base64url")

    const signature = crypto
        .createHmac("sha256", getSecret())
        .update(payload)
        .digest("base64url")

    return `${payload}.${signature}`
}

export function verifySessionToken(token: string | undefined): boolean {
    if(!token) return false

    const parts = token.split(".")
    if(parts.length !== 2) return false

    const [payload, signature] = parts
    const expectedSignature = toBase64Url(
        crypto.createHmac("sha256", getSecret()).update(payload).digest()
    )

    if(signature !== expectedSignature) return false
    try{
        const data= JSON.parse(fromBase64Url(payload))
        return data.exp > Date.now()
    } catch {
        return false
    }
}

export async function isAuthenticated() {
    const cookieStore = await cookies()
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value
    return verifySessionToken(token)

}