import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"


type RouteContext = {
    params: Promise<{ id: string }>
}

export async function GET(_request: Request, context: RouteContext) {
    try {
        const params = await context.params
        const { id } = params
        const prompts = await prisma.prompt.findUnique({
            where: { id: id },
            include: {
                category: true,
                tags: {
                    include: { tag: true }
                }
            }
        })

        // pobierz z prisma prompt ktory ma id o wartosci id
        if (!prompts) {
            return NextResponse.json({status: "Not found"}, { status: 404 })
        }
        return NextResponse.json({ data: prompts }, { status: 200 })
    } catch (e) {

    }
}
