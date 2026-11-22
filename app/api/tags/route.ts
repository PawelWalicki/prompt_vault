import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
    try {
        const tags = await prisma.tag.findMany({
        })
        return NextResponse.json({success: true, data:tags}, {status:200})
    }
    catch (error) {
        return NextResponse.json({ success: false }, { status: 500 })
    }

}