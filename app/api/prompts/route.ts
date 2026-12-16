import { createSessionToken } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"


export async function GET() {
    console.log(createSessionToken())
    try {
        const prompts = await prisma.prompt.findMany({
            include: {
                category: true,
                tags: {
                    include: { tag: true }
                }
            },
            orderBy: {
                createdAt: "desc"
            }
        })
        return NextResponse.json({ success: true, data: prompts }, { status: 200 })
    }
    catch {
        return NextResponse.json({ success: false }, { status: 400 })
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const { title, description, systemPrompt, userPrompt, targetModel, categoryId, tagIds } = body

        if(!title || !description || !systemPrompt || !userPrompt || !targetModel || !categoryId || !tagIds) {
            return NextResponse.json({error: "lack of fields"}, {status: 400})
        }
        const newPrompt = await prisma.prompt.create({
            data: {
                title,
                description,
                userPrompt,
                targetModel,
                categoryId,
                systemPrompt,
                tags: { create:
                    tagIds.map((tagId: string) => ({tag: {connect: {id: tagId}}}))
                 }
            },
            include: {
                category: true,
                tags: {
                    include: {tag: true}
                }
            }
        })
        return NextResponse.json({ data: newPrompt }, { status: 201 })
    } catch (e) {
        console.log(e)
    }
}